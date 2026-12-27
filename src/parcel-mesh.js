import {T,V,pi,tau,box,group,mesh,mat,ao,surface,noise,cyl,ring,tube} from './base.js'
import {batch} from './render.js'

const paperAndSilk={
 rose:['#ffebce','#a42339'],
 honey:['#ffcea0','#e28b14'],
 sage:['#cee1be','#266853']
}
const clamp=t=>Math.min(1,Math.max(0,t))
const ease=t=>clamp(t)**2*(3-2*clamp(t))

function wrapping(){
 return surface(256,256,(c,w,h)=>{
  const img=c.createImageData(w,h)
  for(let i=0;i<w*h;i++){
   const x=i%w,y=i>>8,n=247+15*noise(x*.8,y*.8)+8*noise(x*.12,y*.25)
   img.data.set([n,n,n,255],4*i)
  }
  c.putImageData(img,0,0)
  c.fillStyle='rgba(178,124,54,.52)'
  for(const [x,y] of [[44,56],[172,184]]){
   c.beginPath()
   c.moveTo(x,y-9)
   for(const [a,b] of [[6,0],[0,9],[-6,0],[0,-9]])c.quadraticCurveTo(x,y,x+a,y+b)
   c.fill()
  }
  for(const [x,y] of [[124,64],[70,175],[230,95],[160,242],[27,213],[193,30]]){
   c.beginPath();c.arc(x,y,2,0,tau);c.fill()
  }
 })
}

// Sweep fabric, with a slight crown across its width. The two selvedges
// follow the actual folded surface, including the turn around each loop.
function ribbon(parent,points,across,silk,gold,tail=false){
 const path=new T.CatmullRomCurve3(points.map(p=>V(...p)))
 const positions=[],index=[],edges=[[],[]],n=tail?24:38
 for(let i=0;i<=n;i++){
  const t=i/n,center=path.getPointAt(t),dir=path.getTangentAt(t)
  const width=tail?2.12:1.2+1.32*Math.sin(pi*t)
  const span=across.clone().addScaledVector(dir,-across.dot(dir)).normalize()
  span.applyAxisAngle(dir,Math.sin(t*tau)*(tail?.17:.43))
  const normal=V().crossVectors(dir,span)
  for(let k=0;k<=6;k++){
   const v=k/3-1
   const p=center.clone().addScaledVector(span,v*width).addScaledVector(normal,.16*(1-v*v))
   if(tail&&i===n)p.addScaledVector(dir,-1.55*(1-Math.abs(v)))
   positions.push(p.x,p.y,p.z)
   if(!k||k===6)edges[k/6].push(p.toArray())
   const j=i*7+k
   if(k&&i)index.push(j-8,j-1,j,j-8,j,j-7)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setIndex(index);geo.computeVertexNormals()
 mesh(parent,geo,silk)
 for(const edge of edges)tube(parent,edge,.055,gold,n,5)
}

function bowTie(silk,gold){
 const bow=new T.Group()
 for(const s of [-1,1]){
  ribbon(bow,[[s,1.5,0],[4.6*s,4.6,-.35],[10.3*s,6.6+.5*s,-.68],
   [13.5*s,4.7,-.35],[12.9*s,2.15,.1],[8.7*s,1.45,.34],[4*s,1,.3],[s,1.42,0]],
   V(0,0,1),silk,gold)
  ribbon(bow,[[s,1.2,1],[3.6*s,.98,4],[6.3*s,1.48,6.6],
   [9*s,.91,8.3],[11.5*s,.73,11.7+s]],V(1,0,-s),silk,gold,true)
 }
 box(bow,0,1.86,0,4.1,3.55,4.68,silk,1.25)
 for(const s of [-1,1])tube(bow,[[1.24*s,1,2.16],[1.24*s,2.5,2.35],
  [1.24*s,3.47,1.67],[1.24*s,3.65,0],[1.24*s,3.47,-1.67],[1.24*s,2.5,-2.35]],.057,gold,22,5)
 batch(bow);bow.matrixAutoUpdate=true
 return bow
}

function giftTag(base,gold,silk,ivory){
 const tag=group(base,6.5,13,16.02)
 tag.rotation.z=.22
 box(tag,0,0,0,5.74,7.16,.32,gold,.15)
 box(tag,0,0,.15,5.3,6.72,.16,ivory,.073)
 cyl(tag,0,2.34,.26,.32,.1,silk,'z')
 ring(tag,0,2.34,.31,.36,.095,gold)
 tube(base,[[1.6,19.9,15.79],[3.3,17.8,16.36],[5.98,15.35,16.47]],.103,gold,12,6)
 const heart=new T.Shape()
 heart.moveTo(0,-2.37)
 heart.bezierCurveTo(-3.7,.18,-1.08,2.12,0,.54)
 heart.bezierCurveTo(1.08,2.12,3.7,.18,0,-2.37)
 mesh(tag,new T.ShapeGeometry(heart),silk,0,0,.25)
}

function sparks(root){
 const map=surface(96,96,(c,w,h)=>{
  c.translate(w/2,h/2)
  const glow=c.createRadialGradient(0,0,1,0,0,48)
  glow.addColorStop(0,'#ffdb92');glow.addColorStop(.35,'#ffb84466');glow.addColorStop(1,'#ffa23500')
  c.fillStyle=glow;c.fillRect(-48,-48,96,96)
  c.fillStyle='#fff6ca';c.beginPath();c.moveTo(0,-43)
  for(const [x,y] of [[28,0],[0,43],[-28,0],[0,-43]])c.quadraticCurveTo(0,0,x,y)
  c.fill()
 })
 const material=new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const stars=Array.from({length:9},()=>new T.Sprite(material))
 root.add(...stars)
 function update(t){
  stars.forEach((sprite,i)=>{
   const u=clamp((t-.37-(i%4)*.049)/.47),a=i*tau*.382
   sprite.visible=u>0&&u<1
   if(!sprite.visible)return
   sprite.position.set(Math.cos(a)*(13+13*u),21+(19+i*2)*(2*u-u*u),Math.sin(a)*13)
   sprite.scale.setScalar((3.6+i%3)*Math.sin(pi*u))
  })
 }
 return {map,update}
}

export function parcelMesh(style='rose'){
 const [color,ribbonColor]=paperAndSilk[style]||paperAndSilk.rose
 const map=wrapping(),paper=mat(color,.77,0,{map,bumpMap:map,bumpScale:.12})
 paper.userData.finish={length:12,width:12}
 const silk=mat(ribbonColor,.32,.14,{side:T.DoubleSide})
 const gold=mat('#eeb55c',.3,.58),ivory=mat('#ffefc7',.85)
 const root=new T.Group(),base=new T.Group(),lid=new T.Group()
 // Frame the opening with four separate walls. The lid slips over the
 // outer ribbon, leaving the full interior clear for the gift to rise.
 function walls(parent,x,z,h,thickness){
  for(const s of [-1,1]){
   box(parent,0,h/2,s*(z-thickness/2),2*x,h,thickness,paper,.19)
   box(parent,s*(x-thickness/2),h/2,0,thickness,h,2*(z-thickness),paper,.18)
   for(const [offset,w,m] of [[0,4.8,silk],[-2.16,.105,gold],[2.16,.105,gold]]){
    const depth=offset?.13:.068
    box(parent,offset,h/2,s*(z+depth),w,h,.132,m,.048)
    box(parent,s*(x+depth),h/2,offset,.132,h,w,m,.048)
    if(parent===lid&&s===1){
     box(parent,offset,4.67+depth,0,w,.12,33.4,m,.045)
     box(parent,0,4.79+depth,offset,41.4,.12,w,m,.045)
    }
   }
  }
 }
 walls(base,19.6,15.6,21.6,.92)
 box(base,0,.56,0,37.5,1.1,29.5,ivory,.32)
 for(const s of [-1,1]){
  box(base,0,21.59,s*15.14,39,.12,.68,gold,.05)
  box(base,s*19.14,21.59,0,.68,.12,29.65,gold,.05)
  box(lid,0,.57,s*16.62,41.14,.32,.15,gold,.07)
  box(lid,s*20.62,.57,0,.15,.32,33.14,gold,.07)
 }
 giftTag(base,gold,silk,ivory)
 walls(lid,20.6,16.6,4.61,.65)
 box(lid,0,4.26,0,40,.7,32,paper,.3)
 batch(base);batch(lid);lid.matrixAutoUpdate=true
 const bow=bowTie(silk,gold)
 bow.position.y=4.9
 lid.add(bow);root.add(base,lid)
 ao(root,0,.045,0,61,51,.71,8)
 const shadow=ao(root,0,.047,0,57,47,.63,8)
 const light=sparks(root)
 function pose(progress){
  const t=clamp(progress),lift=ease((t-.04)/.32),slide=ease((t-.16)/.44)
  const drop=ease((t-.5)/.42),settle=clamp((t-.92)/.08)
  lid.position.set(-42.45*slide,19.62+18*lift-37.62*drop+.45*Math.sin(pi*settle),-2*slide)
  lid.rotation.set(.12*Math.sin(pi*slide),-.048*slide,.24*Math.sin(pi*slide))
  bow.rotation.y=-.108
  bow.scale.y=1-.12*Math.sin(tau*lift)+.1*Math.sin(tau*drop)-.1*Math.sin(tau*settle)
  shadow.position.x=lid.position.x;shadow.position.z=lid.position.z
  shadow.material.opacity=.64*drop**3
  light.update(t)
 }
 pose(0)
 // Only release geometry and materials created here. The environment and
 // contact-shadow textures belong to base.js; the rising gift to its caller.
 const owned=new Set([map,paper.normalMap,light.map])
 root.traverse(o=>{
  if(o.isMesh)owned.add(o.geometry)
  if(o.material)owned.add(o.material)
 })
 function dispose(){
  root.removeFromParent()
  for(const resource of owned)resource?.dispose()
  owned.clear()
 }
 return {root,pose,dispose}
}
