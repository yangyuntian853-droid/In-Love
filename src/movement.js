// Distances in cm. The same horizontal footprint protects all camera heights.
const radius=18, limitX=253-radius, limitZ=285-radius
const clamp=(n,r)=>Math.max(-r,Math.min(r,n))

// Keep the entire near plane inside an 8 cm sphere, even on ultrawide windows.
export function maxFov(aspect,near){
 return 360/Math.PI*Math.atan(Math.sqrt((8/near)**2-1)/Math.hypot(aspect,1))
}

export function createMovement(solids){
 const obstacles=[
  ...solids,
  // Continuous recess along the left wall, including both curtain returns.
  {x:-238,z:0,w:15,d:190},
  // The trailing vine extends in front of the left bookcase.
  {x:-206,z:-220,w:36,d:14},
  // Close the isolated sliver between the record cabinet, plant and wall.
  {x:-233,z:259,w:20,d:26}
 ]

 // At this cross section each rounded footprint blocks one interval. Stop at
 // its first edge, so a second contact can never push us through the first.
 function sweep(p,q,delta,axis,cross,width,depth,limit){
  if(!delta)return p
  let next=clamp(p+delta,limit)
  for(const box of obstacles){
   const offset=Math.max(0,Math.abs(q-box[cross])-box[depth])
   if(offset>=radius-1e-8)continue
   const reach=box[width]+Math.sqrt(radius*radius-offset*offset)
   next=p<box[axis]?Math.min(next,box[axis]-reach):Math.max(next,box[axis]+reach)
  }
  return next
 }
 function move(x,z,dx,dz){
  const steps=Math.ceil(Math.hypot(dx,dz)/4)
  for(let i=0;i<steps;i++){
   x=sweep(x,z,dx/steps,'x','z','w','d',limitX)
   z=sweep(z,x,dz/steps,'z','x','d','w',limitZ)
  }
  return [x,z]
 }
 function canStand(x,z){
  return Math.abs(x)<=limitX&&Math.abs(z)<=limitZ&&obstacles.every(box=>{
   const a=Math.max(0,Math.abs(x-box.x)-box.w),b=Math.max(0,Math.abs(z-box.z)-box.d)
   return a*a+b*b>=radius*radius-1e-6
  })
 }
 // Keep a bookmark usable if a prop or its collision footprint moves later.
 function place(x,z){
  if(canStand(x,z))return [x,z]
  for(let i=1;i<=60;i++){
   for(const [a,b] of [[x-i,z],[x+i,z],[x,z-i],[x,z+i]])if(canStand(a,b))return [a,b]
  }
  return [0,0]
 }
 return {move,place,canStand,obstacles}
}
