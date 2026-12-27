// Render an already validated description. The root is left at identity so
// the cabinet and the room can batch, rotate and scale it independently.
import {T,V,pi,tau,mat,group,mesh,box,cyl,ball,lathe,tube,plane,surface} from './base.js'

const finish={ceramic:[.25,.06],metal:[.31,.43],wood:[.56,.03],fabric:[.91,0],plastic:[.36,.04]}
const sides=[-1,1]

// Locally seeded patina. Editing a colour or visiting another room must not
// rearrange the chips in the enamel, or advance the room's random stream.
function paint(c,w,h,s){
 let seed=341
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 c.fillStyle=s.body;c.fillRect(0,0,w,h)
 if(s.material==='wood'){
  for(let i=0;i<h;i++){
   const y=random()*h,t=random()*tau
   c.beginPath();c.moveTo(0,y)
   for(let x=1;x<=24;x++)c.lineTo(x*w/24,y+Math.cos(t+x*.31)*2+Math.sin(y+x*.38))
   c.strokeStyle=i%4?'#36150917':'#ffebbb32';c.lineWidth=random()*1.6;c.stroke()
  }
 }else if(s.material==='fabric'){
  for(let x=0;x<w;x+=4){c.fillStyle='#5332211e';c.fillRect(x,0,2,h)}
  for(let y=0;y<h;y+=4){c.fillStyle='#fff3dd23';c.fillRect(0,y,w,1)}
 }
 for(let i=0;i<s.wear*38;i++){
  const x=i===0?w*.64:random()*w,y=i===0?h*.09:(i%2?random():1-random()**5)*h
  const r=(i===0?9:1+random()*5)*Math.sqrt(s.wear)
  for(let k=0;k<12;k++){
   c.fillStyle=k%3?'#58311fb5':'#dfb785ab'
   c.beginPath();c.ellipse(x+r*(random()-.5)*2,y+r*(random()-.5),r*.56,r*.26,random()*2,0,tau);c.fill()
  }
 }
 for(let i=0;i<s.wear*55;i++){
  const x=random()*w,y=random()*h
  c.strokeStyle=i%2?'#52342340':'#ffebc958';c.lineWidth=.8
  c.beginPath();c.moveTo(x,y);c.lineTo(x+random()*18,y+random()*7-3.5);c.stroke()
 }
}
function oval(c,color,x,y,w,h=w,angle=0){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fill()
}
function motif(c,s,x,y,size){
 if(s.motif==='none')return
 const ink=s.accent
 c.save();c.translate(x,y);c.scale(size/100,size/100)
 if(s.motif==='flower'){
  c.strokeStyle='#527448';c.lineWidth=4;c.lineCap='round'
  for(const [x,y,r] of [[-38,-36,32],[36,-3,25],[23,-62,16]]){
   c.beginPath();c.moveTo(0,81);c.quadraticCurveTo(x*.25,22,x,y);c.stroke()
   for(let j=0;j<6;j++){
    const a=j*pi/3+.22
    oval(c,ink,x+Math.cos(a)*r*.58,y+Math.sin(a)*r*.58,r*.58,r*.36,a)
   }
   oval(c,'#fac660',x,y,r*.27);oval(c,'#ab5627',x+1,y+1,r*.13)
  }
  oval(c,'#4e7344',-38,31,32,10,.55)
  oval(c,'#78964a',28,54,28,9,-.58)
  oval(c,'#597348',-18,62,17,6,.48)
 }else if(s.motif==='heart'){
  c.fillStyle=ink;c.beginPath();c.moveTo(0,76)
  c.bezierCurveTo(-136,-5,-56,-108,0,-47);c.bezierCurveTo(56,-108,136,-5,0,76);c.fill()
  oval(c,'#fff3d6b3',-45,-37,11,5,-.78)
 }else if(s.motif==='star'){
  c.fillStyle=ink;c.beginPath()
  for(let i=0;i<10;i++){
   const a=i*pi/5,r=i%2?40:90
   c.lineTo(Math.sin(a)*r,-Math.cos(a)*r)
  }
  c.closePath();c.fill()
 }else if(s.motif==='dot'){
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)oval(c,ink,52*i,52*j,17)
 }else if(s.motif==='stripe'){
  c.fillStyle=ink;c.rotate(.46)
  for(const i of [-1,0,1])c.fillRect(i*48-11,-70,22,140)
 }
 c.restore()
}

// Wrap the pigment around the actual curved surface. Remap UV vertically to
// height so closely spaced rings along a lip don't distort the pattern.
function vessel(p,s,b,outer,ry,scale,lit=false){
 const map=surface(768,320,(c,w,h)=>{
  paint(c,w,h,s)
  if(s.motif==='stripe'){
   c.fillStyle=s.accent
   for(const d of [-32,0,32])c.fillRect(0,h*ry+d-9,w,18)
  }else{
   const count=s.motif==='dot'?6:3
   for(let i=-Math.floor(count/2);i<=Math.floor(count/2);i++)motif(c,s,w/2+i*w/count,h*ry,scale)
  }
 })
 const enamel=mat('#ffffff',b.roughness,b.metalness,{map})
 if(lit){enamel.emissive.set(s.body);enamel.emissiveIntensity=.23;enamel.side=T.DoubleSide}
 const o=lathe(p,0,0,0,outer,enamel,64)
 o.rotation.y=pi
 const {uv,position}=o.geometry.attributes,y=outer.at(-1)[1],start=outer[0][1]
 for(let i=0;i<uv.count;i++)uv.setY(i,(position.getY(i)-start)/(y-start))
 return o
}
function hoop(p,y,r,t,m){
 const o=mesh(p,new T.TorusGeometry(r,t,8,56),m,0,y,0)
 o.rotation.x=-pi/2
}
function mug(p,s,{body,trim}){
 const q=group(p,0,0,0,.32)
 vessel(q,s,body,[[0,0],[3.72,0],[3.96,.07],[4.12,.28],[4.18,.59],[4.3,8.63],[4.38,8.9]],.49,105)
 lathe(q,0,0,0,[[4.38,8.9],[4.08,8.88],[4.04,8.7],[3.91,.84],[3.83,.59],[3.55,.36],[0,.36]],body,64)
 hoop(q,8.89,4.29,.26,trim)
 hoop(q,.27,4.07,.085,trim)
 tube(q,[[4.02,7.39,0],[5.8,7.82,0],[7.24,7.14,0],[7.58,5.51,0],[7.06,3.38,0],[5.79,2.01,0],[4,1.82,0]],.47,body,36,12)
 for(const y of [1.84,7.41])ball(q,4.2,y,0,.44,.71,.66,body,16)
}
function jar(p,s,{body,trim,accent}){
 const bottle=s.shape==='bottle'
 const contour=bottle?
  [[0,0],[3.5,0],[3.87,.24],[4,.79],[4,10.7],[3.93,11.4],[3.68,11.96],[2.05,13.49],[1.82,14],[1.8,16.86]]:
  [[0,0],[3.2,0],[3.54,.18],[3.58,.61],[4.62,2],[5.31,3.45],[5.7,5.14],[5.65,7.05],[5.1,8.54],[4.25,9.72],[2.92,10.96],[2.14,12.31],[1.95,13.78],[2.05,15.07],[2.54,16.15]]
 vessel(p,s,body,contour,.63,84)
 hoop(p,.34,bottle?3.86:3.48,.12,trim)
 if(bottle){
  hoop(p,11.06,3.96,.12,trim);hoop(p,1.28,3.99,.11,trim)
  cyl(p,0,16.59,0,2.1,1.12,trim)
  cyl(p,0,17.92,0,1.98,1.56,accent,'y',1.84)
  hoop(p,18.54,1.97,.082,trim)
 }else{
  lathe(p,0,0,0,[[2.54,16.15],[2.28,16.15],[1.76,15],[1.62,13.78],[1.79,12.33],[2.8,10.6],[3.68,9.3],[0,7.5]],body,48)
  hoop(p,16.18,2.42,.21,trim)
  hoop(p,12.76,2.09,.12,trim);hoop(p,12.46,2.14,.08,trim)
 }
}
function lamp(p,s,{body,trim,accent}){
 lathe(p,0,0,0,[[0,0],[5.82,0],[6,.28],[6,.64],[5.72,1.19],[4.5,1.58],[2.31,1.94],[1.65,2.5],[1,2.9],[.73,3.52],[.52,5],[.52,16],[0,16]],trim,48)
 hoop(p,.77,5.96,.12,accent)
 for(const y of [4.05,12.48])ball(p,0,y,0,.91,.36,.91,accent)
 cyl(p,0,15.23,0,1.11,2.33,trim)
 ball(p,0,16.97,0,1.67,2.28,1.67,mat('#fff0c9',.32,0,{emissive:'#ffda8c',emissiveIntensity:.76}))
 tube(p,[[1,15,0],[4.37,15,0],[4.32,12,.06],[4.31,9.28,0]],.072,trim,24,6)
 ball(p,4.31,9.25,0,.28,.59,.28,accent)
 vessel(p,s,body,[[8.4,12.43],[5.36,21.58]],.49,89,true)
 for(const [y,r] of [[12.43,8.4],[21.58,5.36]])hoop(p,y,r,.18,trim)
}

// A small opaque print with a double fillet for book covers and box lids.
function inlay(p,s,m,y,w,d){
 const map=surface(384,Math.round(384*d/w),(c,W,H)=>{
  paint(c,W,H,s)
  c.strokeStyle=s.trim
  for(const a of [5,11]){c.lineWidth=a===5?3:1;c.strokeRect(a,a,W-2*a,H-2*a)}
  for(const x of [22,W-22])for(const y of [22,H-22])oval(c,s.accent,x,y,4)
  motif(c,s,W/2,H/2,Math.min(W,H)*.42)
 })
 plane(p,0,y,0,w,d,mat('#ffffff',m.roughness,m.metalness,{map}),-pi/2)
}
function chest(p,s,{body,trim,accent}){
 for(const i of sides)for(const j of sides)ball(p,8.11*i,.48,5.06*j,.79,.48,.79,trim,12)
 box(p,0,4.1,0,19,7,13,body,.54)
 box(p,0,7.62,0,19,.49,13,trim,.17)
 box(p,0,9.06,0,19.18,2.45,13.18,body,.51)
 inlay(p,s,body,10.31,17.89,11.9)
 for(const i of sides){
  cyl(p,6.5*i,7.74,-6.54,.38,2.77,trim,'x',.38,18)
  box(p,8.39*i,4.05,6.51,.28,6.47,.12,trim)
 }
 box(p,0,7.33,6.63,3.7,3.55,.29,trim,.14)
 box(p,0,7.1,6.88,1.64,2.22,.35,accent,.16)
 cyl(p,0,6.7,7.15,.35,.4,trim,'z',.35,18)
}
function book(p,s,{body,trim,accent}){
 const paper=surface(96,128,(c,w,h)=>{
  c.fillStyle='#f1dfba';c.fillRect(0,0,w,h)
  for(let i=0;i<h;i+=3){c.fillStyle=i%2?'#b795634c':'#8c623853';c.fillRect(0,i,w,1)}
 })
 box(p,0,1.98,0,16.28,3.26,22.59,mat('#fff',.87,0,{map:paper}),.1)
 for(const y of [.19,3.77])box(p,0,y,0,17.24,.38,23.38,body,.17)
 box(p,-8.25,1.98,0,1.86,3.96,23.35,body,.7)
 for(const z of [-10,-9,9,10])box(p,-8.27,1.98,z,1.99,4.04,.23,trim,.09)
 inlay(p,s,body,3.98,14.34,21.67)
 box(p,3.05,2.44,12.36,1.32,.12,2.32,accent,.05)
}
function frame(p,s,{body,trim,accent}){
 box(p,0,1,0,19.5,2,6.2,body,.62)
 box(p,0,1.89,0,18.5,.48,5.5,trim,.22)
 const q=group(p,0,1.74,1)
 q.rotation.x=-.12
 box(q,0,10.51,0,17.4,21.56,1.62,body,.54)
 for(const i of sides){
  box(q,7.25*i,10.51,.85,.45,18.34,.34,trim,.14)
  box(q,0,10.51+9.19*i,.85,14.9,.44,.34,trim,.14)
  for(const j of sides)cyl(q,7.93*i,10.51+9.95*j,.86,.21,.15,accent,'z',.21,12)
 }
 const map=surface(320,412,(c,w,h)=>{
  c.fillStyle='#fff3d9';c.fillRect(0,0,w,h)
  c.save();c.beginPath();c.rect(20,20,w-40,h-40);c.clip()
  const sky=c.createLinearGradient(0,20,0,304)
  sky.addColorStop(0,'#7daaaa');sky.addColorStop(.85,'#fdd5a2')
  c.fillStyle=sky;c.fillRect(20,20,w-40,h-40)
  oval(c,'#ffe5a8',225,204,40)
  for(const [x,y,col] of [[90,343,'#82957b'],[282,398,'#516d5a'],[39,456,'#314e46']]){
   oval(c,col,x,y,262,126,x>100?-.32:.2)
  }
  c.restore();motif(c,s,w/2,121,74)
 })
 plane(q,0,10.51,.84,14.2,18.1,mat('#ffffff',.5,0,{map}))
}
function parts(p,s){
 const colors=new Map()
 const patina=s.wear||s.material==='wood'||s.material==='fabric'?
  surface(192,128,(c,w,h)=>paint(c,w,h,{...s,body:'#ffffff'})):null
 // Keep decoration off windows and wheels. Choose the largest painted
 // part, falling back to the largest solid if the palette was overridden.
 const score=o=>o.size[0]*o.size[1]*o.size[2]*(o.color===s.body?4:1)
 const panel=s.motif==='none'?null:s.parts.reduce((a,b)=>score(a)>score(b)?a:b)
 for(const part of s.parts){
  const {type,size:[w,h,d],at,color,rotation}=part
  let m=colors.get(color)
  if(part===panel){
   const map=surface(256,256,(c,w,h)=>{
    paint(c,w,h,{...s,body:color})
    motif(c,s,w/2,h/2,91)
   })
   m=mat('#ffffff',...finish[s.material],{map})
  }else if(!m){
   m=mat(color,...finish[s.material],{map:patina});colors.set(color,m)
  }
  let o
  if(type==='box')o=box(p,...at,w,h,d,m,.06*Math.min(w,h,d))
  else if(type==='sphere')o=ball(p,...at,w/2,h/2,d/2,m,20)
  else if(type==='torus'){
   o=mesh(p,new T.TorusGeometry(.4,.1,8,36),m,...at)
   o.scale.set(w,h,d/.2)
  }else{
   o=cyl(p,...at,type==='cone'?0:w/2,h,m,'y',w/2,28)
   o.scale.z=d/w
  }
  o.rotation.set(...rotation.map(a=>a*pi/180))
 }
}
const forms={mug,vase:jar,bottle:jar,lamp,box:chest,book,frame}

export function sculpt(s){
 const root=new T.Group(),content=group(root)
 if(s.shape==='parts')parts(content,s)
 else{
  const [rough,metal]=finish[s.material]
  const body=mat(s.body,rough,metal)
  if(['book','frame','box'].includes(s.shape)){
   body.color.set('#ffffff');body.map=surface(256,192,(c,w,h)=>paint(c,w,h,s))
  }
  forms[s.shape](content,s,{body,trim:mat(s.trim,.31,.28),accent:mat(s.accent,.37,.14)})
 }
 content.scale.set(s.width,s.height,s.width)
 const bounds=new T.Box3().setFromObject(content,true),center=bounds.getCenter(V())
 content.position.set(-center.x,-bounds.min.y,-center.z)
 return root
}
