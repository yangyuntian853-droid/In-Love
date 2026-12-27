import {buildProjector,booth} from './projector.js'
export let projector
import {trunk} from './trunk.js'
import {volume,retitle} from './bindings.js'
import {T,scene,pi,V,mat,group,box,cyl,label,ao,surface} from './base.js'
import {walnut,oak,cream,paper,gold,black,frame,fabric} from './materials.js'
import {block} from './space.js'
import {batch} from './render.js'
import {designValid} from './design.js'
import {sculpt} from './sculpt.js'
import {cloneGLB,glbVersion,releaseGLB} from './glb.js'
import {models} from './models.js'
import {joint,reduced,startAction,advanceAction,cancelGesture} from './gestures.js'
export {gestureLabel,cancelGesture} from './gestures.js'
import {anchor,at} from './position.js'
import photos from './web/photos.webp'
export const special={}
export const wall=8
// x, surface height, z, yaw, usable width/depth/height, name, viewpoint
export const slots=[
 [-71,49,34,.57,35,30,26,'茶几 · 靠门一侧','table'],
 [-123,74,257,pi,54,36,36,'唱片柜','music'],
 [-62,49,4,-.44,24,22,20,'茶几 · 靠窗一侧','table'],
 [-177,49.4,-6,1.20,34,35,37,'沙发','table'],
 [-126,119,-254,0,46,31,32,'书架 · 左中','shelf'],
 [99,119,-254,0,49,31,33,'书架 · 右中','shelf'],
 [-126,80,-254,0,44,30,32,'书架 · 左下','shelf'],
 [-40,77.55,-266,0,24,21,43,'书桌 · 左后','desk'],
 [180,78,-257,0,30,30,34,'矮柜','clock'],
 [0,77.55,-267,0,19,18,23,'书桌 · 中间','desk'],
 [-71,17.34,-10,1.57,23,39,21,'茶几 · 下层','table'],
 [48,77.55,-228,-.46,16,14,19,'书桌 · 右侧','desk']
]
export const views={
 front:[4,133,264,.14,-.066,59],desk:[-64,136,-156,-.48,-.54,53],
 shelf:[-91,166,-79,.15,.125,63],wall:[-20,164,-4.5,-pi/2,.006,55],
 music:[-110,129,185,pi,-.37,70],chest:[43,98,63,-.983,-.309,51],
 clock:[152,155,-79,-.20,.12,51],table:[-4,100,89,.86,-.46,54],window:[-109,151,185,.85,.04,66],
 projector:[-30,139,193,2.476,-.36,47]
}
export const hits=[]
const dynamic=group(scene),art=[],spines=[]
const manual=(x,y,z,w,h,d,name,doit,view)=>{let o={box:new T.Box3().setFromCenterAndSize(V(x,y,z),V(w,h,d)),name,doit,view};hits.push(o);return o}
let solids=0
function chest(){
 trunk(group(scene,207,0,-45,-pi/2))
 block(207,-45,68,126)
 manual(207,35,-45,67,71,118,'收藏箱','box','chest')
}
const stationeryParts={}
// A face-out keepsake volume shares the same shelf as the six live journals.
function peopleBook(){
 const p=group(scene,-101.55,157.8,-241.5,-.045)
 const cover=fabric('#a23823')
 box(p,.14,15,0,19.36,29.35,3.2,paper,.24)
 for(const side of [-1,1])box(p,0,15,side*1.76,20,30,.42,cover,.14)
 box(p,-9.64,15,0,1.52,30,3.96,cover,.56)
 for(const y of [2.6,3.1,26.9,27.4])box(p,-9.65,y,0,1.61,.19,4.02,gold,.085)
 label(p,.46,15,2,18.4,29.5,(c,w,h)=>{
  c.strokeStyle=c.fillStyle='#ffe7a7';c.lineWidth=6
  c.strokeRect(42,36,w-84,h-72);c.lineWidth=2;c.strokeRect(57,50,w-114,h-100)
  c.textAlign='center';c.font='600 151px "Songti SC",STSong,serif'
  c.fillText('爱的来处',w/2,h*.625)
  c.font='58px Georgia';c.fillText('✧',w/2,h*.8)
  c.translate(w/2,h*.35)
  c.beginPath();c.moveTo(0,178)
  c.bezierCurveTo(-71,118,-226,21,-195,-82)
  c.bezierCurveTo(-169,-174,-55,-183,0,-100)
  c.bezierCurveTo(55,-183,169,-174,195,-82)
  c.bezierCurveTo(226,21,71,118,0,178)
  c.fill()
 },0,'#ffe4a1',.26)
 manual(-101.55,172.8,-241.5,20.7,30,5.8,'爱的来处','people','shelf')
}

let drawer
export function letterDrawer(desk){
 const node=group(desk,32.7,65,29)
 box(node,0,0,0,63,13.3,2.8,oak,.47)
 cyl(node,.3,0,3,1.4,4,gold,'z')
 box(node,17,0,1.52,18.6,6.5,.45,gold,.2)
 box(node,17,0,1.8,16.6,5.05,.18,cream,.07)
 label(node,17,0,1.94,15.5,4.6,(c,w,h)=>{
  c.fillStyle='#762d1e';c.textAlign='center'
  c.font='bold 202px "Songti SC",STSong,serif';c.fillText('未 寄 出',w/2,h*.75)
 })
 box(node,0,-5,-12,59,1,22,walnut)
 for(const side of [-1,1])box(node,side*29,0,-12,1,11,22,oak,.19)
 for(const s of [-1,1]){
  const pile=group(node,s*13.6,0,-10.3,.043*s)
  box(pile,0,-2.1,0,23,4.7,14.8,paper,.22)
  box(pile,.46,.4,.37,22,.47,14,cream,.16)
  label(pile,.46,.66,.37,22,14,(c,w,h)=>{
   c.strokeStyle='#b59771';c.lineWidth=5
   c.beginPath();c.moveTo(0,0);c.lineTo(w/2,h*.61);c.lineTo(w,0);c.stroke()
  },-pi/2)
  cyl(pile,.46,.78,1.5,1.45,.27,mat('#9e3522',.37))
 }
 joint(node,'letterDrawer')
 const hit=manual(18.7,65,-215,63,13.3,9,'未寄出的信','far','desk')
 drawer={node,hit,open:0,to:0}
}
export function setDrawer(open,now=performance.now()){
 if(!drawer||drawer.to===Number(open))return
 Object.assign(drawer,{to:Number(open),from:drawer.open,now,ms:reduced()?0:open?470:350})
 advanceDrawer(now)
}
function advanceDrawer(now){
 if(!drawer||drawer.open===drawer.to)return false
 const {node,hit,from,to,ms}=drawer
 const u=ms?Math.max(0,Math.min(1,(now-drawer.now)/ms)):1
 drawer.open=u===1?to:from+(to-from)*u*u*(3-2*u)
 const offset=drawer.open*19
 node.position.z=29+offset;node.updateMatrix()
 hit.box.min.z=-219.5+offset;hit.box.max.z=-210.5+offset
 return u<1
}
function register(key,node,width,depth,top){
 node.traverse(o=>{o.userData.movable=true})
 if(width)node.userData.cover={width,depth,top}
 stationeryParts[key]=node
}
// Use the same dimensions and world transform as the cover in the room.
export function deskCover(key){
 const node=stationeryParts[key]
 if(!node?.userData.cover)return
 const {width,depth,top}=node.userData.cover
 return (u,v)=>node.localToWorld(V(u*width/2,top,v*depth/2))
}
export function clearDesk(kind){
 for(const [key,node] of Object.entries(stationeryParts))node.visible=key!==kind
}
function stationery(){
 const p=group(scene,-14,77.56,-245)
 function notebook(x,z,w,h,ang,title,color,cmd){
 const q=group(p,x,0,z,ang)
 box(q,0,1.6,0,w,2.7,h,paper,.45)
 const cover=fabric(color)
 for(let y of [.27,3])box(q,0,y,0,w+.55,.5,h+.35,cover,.19)
 box(q,-w/2,1.56,0,1.2,3.21,h+.3,cover,.43)
 label(q,0,3.27,0,w*.89,h*.88,(c,W,H)=>{
 c.strokeStyle=c.fillStyle='#ffdda1';c.lineWidth=7;c.strokeRect(32,30,W-64,H-60)
 c.font='bold 158px serif';c.textAlign='center';c.fillText(title,512,H*.47)
 c.font='53px Georgia';c.fillText(cmd==='album'?'P H O T O G R A P H S':'M Y    D I A R Y',512,H*.63)
 },-pi/2)
 register(cmd,q,w+.55,h+.35,3.27)
 manual(-14+x,80,-245+z,w+1,6,h+1,title,cmd,'desk')
 }
 notebook(-54,15,22,26,-.058,'日 记','#85412e','diary')
 notebook(-54,-15,26,23,.046,'相 册','#274a41','album')
 const q=group(p,40,0,17,.112)
 box(q,0,.35,0,22,.6,14,cream,.25)
 label(q,0,.68,0,22,14,(c,w,h)=>{
 c.lineWidth=5;c.strokeStyle='#af886d';c.beginPath();c.moveTo(0,0);c.lineTo(w/2,h*.63);c.lineTo(w,0);c.stroke()
 c.fillStyle='#a53a26';c.beginPath();c.arc(w/2,h*.58,70,0,pi*2);c.fill()
 c.fillStyle='#ffdda1';c.textAlign='center';c.font='70px serif';c.fillText('♥',w/2,h*.58+24)
 },-pi/2)
 manual(26,79,-228,22,4,14,'手写信','letters','desk')
 const pen=group(p,25,.65,16,.13)
 cyl(pen,0,0,0,.68,16,black,'z');cyl(pen,0,0,-3,.76,.49,gold,'z');cyl(pen,0,0,8.8,.13,1.8,gold,'z',.66)
 register('letters',q,22,14,.68);register('pen',pen)
 const widths=[8.8,7.9,9.4,7.5,8.7,8.2],heights=[29,27.4,31.2,26.3,28.5,29.5]
 let left=-161
 for(let i=0;i<6;i++){
 const w=widths[i]*.9,h=heights[i],x=left+w/2,z=-253.3+Math.sin(i*2.7)
 const book=volume(scene,w,h,23,i,true)
 book.position.set(x,157.8,z)
 spines.push({hit:manual(x,157.8+h/2,z,w+.42,h,24.6,'书架 · 文字集','texts','shelf')})
 left+=w+.48
 }
 peopleBook()
 manual(-126,171,-258,68,31,22,'书架 · 文字集','texts','shelf')
}
export function decor(showSamples=true){
 chest();stationery();postbox()
 projector=buildProjector()
 manual(booth.x,booth.top+24*booth.scale,booth.z,26,50*booth.scale,54*booth.scale,'放映机','cinema','projector')
 manual(198,186,-275,57,115,21,'摆钟 · 按月查找','timeline','clock')
 if(!showSamples){
  // Use the desk album's binding in place of the two dated sample prints.
  const album=stationeryParts.album.clone()
  album.position.set(-77,49,63);album.rotation.y=1.28;album.scale.setScalar(.70)
  scene.add(album)
 }
 manual(-77,50,64,22,3.4,25,'翻开相册','album','desk')
 const p=group(scene,253,0,-4.5,-pi/2)
 for(let i=0;i<wall;i++){
 let [x,y]=anchor(i)
 const map=surface(640,531,()=>{})
 const rim=frame(p,x,y,1.55,68,58,map,i%3===0?oak:walnut,.079)
 rim.traverse(o=>o.userData.movable=true)
 art.push({rim,map,hit:manual(250,y,-4.5+x,6,59,68,'照片墙','album','wall')})
 }
 solids=hits.length
}
// Preview only the rim and photograph. Leave the picking bounds where the
// gesture began until the user releases the frame.
export function previewFrame(i,position){
 const {rim}=art[i]
 const [x,y]=at(i,position)
 rim.position.set(x,y,1.55);rim.updateMatrix()
}
function blankPrint(c){
 const {width:w,height:h}=c.canvas
 c.save()
 const sheet=c.createLinearGradient(0,0,w,h)
 sheet.addColorStop(0,'#fffaf0');sheet.addColorStop(1,'#f4e8d3')
 c.fillStyle=sheet
 c.shadowColor='#72472455';c.shadowBlur=8;c.shadowOffsetY=3
 c.fillRect(12,12,w-24,h-24)
 // Folded corners echo the mounts in the album.
 c.shadowBlur=3;c.shadowOffsetY=2
 for(const sx of [-1,1])for(const sy of [-1,1]){
  c.save()
  c.translate(sx>0?7:w-7,sy>0?7:h-7);c.scale(sx,sy)
  const fold=c.createLinearGradient(0,0,27,27)
  fold.addColorStop(0,'#9e7d54');fold.addColorStop(.82,'#c2a376')
  fold.addColorStop(.9,'#efce99');fold.addColorStop(1,'#997149')
  c.fillStyle=fold
  c.beginPath();c.moveTo(0,0);c.lineTo(54,0);c.lineTo(0,54);c.fill()
  c.restore()
 }
 c.restore()
}
function decorateWall(records,wake,past,showSamples){
 let notes=records.slice().reverse().filter(x=>x.kind==='text').sort((a,b)=>b.when.localeCompare(a.when))
 spines.forEach(({hit},i)=>{
 hit.name=notes[i]?.title||'书架 · 文字集'
 hit.doit=notes[i]?'read:'+notes[i].id:'texts'
 retitle(i,notes[i]?.title||['日记','书信','散文','小诗','笔记','随想'][i])
 })
 let changed=false
 art.forEach((entry,i)=>{
 const {map,rim,hit}=entry
 const m=records.find(x=>x.kind==='photo'&&x.slot===i)
 if(rim.visible!==(!past||!!m)){rim.visible=!past||!!m;changed=true}
 const [x,y]=at(i,m)
 if(rim.position.x!==x||rim.position.y!==y){
 rim.position.set(x,y,1.55);rim.updateMatrix()
 hit.box.setFromCenterAndSize(V(250,y,-4.5+x),V(6,59,68))
 changed=true
 }
 hit.frame=i;hit.record=m
 hit.name=m?.title||'挂上照片';hit.doit=m?'read:'+m.id:'upload:'+i
 const src=m?m.image||null:showSamples?photos:null
 if(entry.print?.src===src)return
 const print=entry.print={src}
 const c=map.image.getContext('2d');c.fillStyle='#eee1c3';c.fillRect(0,0,640,531);map.needsUpdate=true
 if(!src){blankPrint(c);return}
 const img=new Image()
 img.onload=()=>{
 if(entry.print!==print)return
 if(m){
 let s=Math.min(640/img.width,531/img.height),w=img.width*s,h=img.height*s
 c.drawImage(img,(640-w)/2,(531-h)/2,w,h)
 }else{
 const w=img.width/4,h=img.height/2
 c.drawImage(img,(i%4)*w+2,Math.floor(i/4)*h+h*.09,w-4,h*.82,0,0,640,531)
 }
 map.needsUpdate=true;wake()
 };img.src=src
 })
 return changed
}
const cache=new Map()
// Hand-built designs own their geometry. Cabinet and Tripo models have
// separate caches, so their shared materials never pass through this helper.
export function releaseDesign(root){
 const owned=new Set()
 root.traverse(n=>{
  if(!n.isMesh)return
  owned.add(n.geometry);owned.add(n.material)
  if(n.material.map)owned.add(n.material.map)
 })
 for(const part of owned)part.dispose()
}
let parcel
function tripoModel(id){
 const model=cloneGLB(id)
 if(model){
  model.traverse(o=>{
   const m=o.material
   if(m?.isMeshStandardMaterial&&!m.envMap){
    m.envMap=gold.envMap
    m.envMapIntensity=.66
   }
  })
  return model
 }
 // Keep the position clickable while its asset is loading or unavailable.
 if(!parcel){
  parcel=new T.Group()
  parcel.userData.missingAsset=true
  const ribbon=mat('#9c3929',.43)
  box(parcel,0,5,0,14,10,12,cream,.48)
  box(parcel,0,5,0,1.7,10.12,12.12,ribbon,.13)
  box(parcel,0,5,0,14.12,10.16,1.7,ribbon,.13)
  cyl(parcel,0,10.33,0,1.3,.48,gold)
  batch(parcel);parcel.matrixAutoUpdate=true
 }
 return parcel.clone()
}
export function prop(key,design){
 if(key==='tripo')return tripoModel(design)
 if(key==='custom'){
  if(!designValid(design))throw Error('无法读取信物造型')
  const shape=sculpt(design)
  batch(shape);shape.matrixAutoUpdate=true
  shape.updateMatrixWorld(true)
  return shape
 }
 if(!cache.has(key)){
 let shape=special[key]||new T.Group()
 if(!special[key])models[key](shape)
 batch(shape);shape.matrixAutoUpdate=true;shape.updateMatrixWorld(true)
 cache.set(key,shape)
 }
 return cache.get(key).clone()
}
const placed=new Map()
// The slot group sits on the vertical axis through the fitted bounds.
// Turn it, including its contact shadow, without touching the cached model.
export function turnObject(m,radians){
 if(!Number.isFinite(radians)||m?.kind!=='item'||(m.key!=='custom'&&m.key!=='tripo'))return false
 const actor=placed.get(m.id)
 if(!actor||actor.key!==m.key||actor.slot!==m.slot||actor.asset!==m.asset||actor.body.userData.missingAsset)return false
 const pivot=actor.body.parent
 pivot.rotation.y=radians
 pivot.updateMatrix()
 return true
}
export function playGesture(m,now=performance.now()){
 const actor=placed.get(m?.id)
 return startAction(actor?.key===m?.key?actor?.body:null,m,now)
}
export function advanceGesture(now){
 const moving=advanceAction(now)
 return advanceDrawer(now)||moving
}
let previous=''
export function populate(records,wake,past=false,showSamples=true){
 const shifted=decorateWall(records,wake,past,showSamples)
 const items=records.filter(m=>m.kind==='item'&&m.slot!=null)
 const code=JSON.stringify(items.map(m=>[m.id,m.key,m.when,m.slot,m.title,m.design,m.asset,glbVersion(m.asset)]))
 if(code===previous){
  // Imports and previews may replace a row without changing its geometry.
  for(let i=0;i<items.length;i++)hits[solids+i].record=items[i]
  return shifted
 }
 previous=code
 cancelGesture()
 const reusable=new Map(placed)
 for(const actor of placed.values())if(actor.key==='tripo')releaseGLB(actor.body)
 placed.clear()
 returning=[]
 hits.length=solids
 dynamic.traverse(o=>{if(o.userData.contact){o.geometry.dispose();o.material.dispose()}})
 dynamic.clear()
 for(const m of items){
 let [x,y,z,a,w,d,h,name,view]=slots[m.slot]
 const g=group(dynamic,x,y,z),old=reusable.get(m.id)
 // An unrelated GLB finishing its load can rebuild every slot mid-drag.
 if(old?.key===m.key&&old.slot===m.slot&&old.asset===m.asset&&old.design===m.design)
  g.rotation.y=old.body.parent.rotation.y
 let body
 if(old?.key==='custom'&&m.key==='custom'&&old.design===m.design){
  reusable.delete(m.id)
  body=old.body;body.removeFromParent()
  body.position.set(0,0,0);body.scale.setScalar(1);body.rotation.set(0,0,0)
 }else body=prop(m.key,m.key==='tripo'?m.asset:m.design)
 placed.set(m.id,{body,key:m.key,design:m.design,asset:m.asset,slot:m.slot})
 if(body.userData.missingAsset)g.rotation.y=0
 g.userData.when=m.when
 // Measure the displayed orientation, ignoring flat shadows, before
 // fitting a keepsake to its real, world-aligned clearances.
 body.rotation.y=a
 body.updateMatrixWorld(true)
 const b=new T.Box3()
 // A GLB may be entirely glass. It has no built-in shadow planes to omit.
 if(m.key==='tripo')b.setFromObject(body,true)
 else body.traverse(o=>{if(o.isMesh&&!o.material.transparent)b.union(new T.Box3().setFromObject(o,true))})
 const sz=b.getSize(V()),mid=b.getCenter(V())
 const s=Math.min(w/sz.x,(m.key==='mug'?Math.min(h,12.4):h)/sz.y,d/sz.z)
 g.add(body);body.scale.setScalar(s);body.position.set(-s*mid.x,-s*b.min.y,-s*mid.z)
 ao(g,0,.045,0,sz.x*s*1.38,sz.z*s*1.29,.68,3).userData.contact=true
 g.updateWorldMatrix(true,true)
 b.min.set(x-s*sz.x/2,y,z-s*sz.z/2)
 b.max.set(x+s*sz.x/2,y+s*sz.y,z+s*sz.z/2)
 hits.push({record:m,box:b.expandByScalar(1),name:m.title,doit:'read:'+m.id,view})
 }
 for(const actor of reusable.values())if(actor.key==='custom')releaseDesign(actor.body)
 return true
}

// Only transient model transforms change when the years catch up.
// Neither the saved rows nor their picking bounds are animated.
let returning=[]
export function returnToPresent(after,now){
 const newer=dynamic.children.filter(g=>g.userData.when>after).sort((a,b)=>a.userData.when.localeCompare(b.userData.when))
 returning=newer.map((g,i)=>({g,start:now+Math.min(86,620/newer.length)*i}))
}
export function advanceReturn(t){
 if(!returning.length)return false
 let run=false
 for(const {g,start} of returning){
  const k=Math.min(1,Math.max(0,(t-start)/430))
  g.scale.setScalar(Math.max(.0001,k*k*(3-2*k)))
  if(k<1)run=true
 }
 if(!run)returning=[]
 return run
}

// The small glow at the brass foot remains visible when zoomed past the shade.
let lightOn=false,paintLight
export function setLetterLight(on){
 lightOn=!!on
 paintLight?.(lightOn)
}
export function letterLight(desk,bulb,diffuser){
 const map=surface(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#fff5b6');g.addColorStop(.17,'#ffbd5eb0')
  g.addColorStop(.47,'#ff912e45');g.addColorStop(1,'#ff790000')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 const glow=group(desk)
 for(const [x,y,z,size,opacity] of [[-24,44,6,66,.93],[0,7,1,31,.56]]){
  const halo=new T.Sprite(new T.SpriteMaterial({map,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  halo.scale.set(size,size,1);halo.position.set(x,y,z);glow.add(halo)
 }
 const rim=new T.MeshBasicMaterial({color:0xffdc76})
 const indicator=cyl(glow,0,3.1,0,9,.27,rim)
 indicator.userData.movable=true;indicator.castShadow=false
 const normal=bulb.color.clone(),glass=diffuser.color.clone()
 const foot=desk.position.clone().add(V(0,4,0))
 const hit=manual(foot.x,foot.y,foot.z,22,9,22,'书桌台灯','lamps','desk')
 // Keep the space below the shade free so the neighboring photo, letter
 // and keepsakes stay reachable. One marker serves the whole lamp.
 const joint=foot.clone().add(V(9,39,0)),top=foot.clone().add(V(-17,54,4))
 const shade=new T.Box3().setFromCenterAndSize(top.clone().add(V(-4,-7,0)),V(25,21,24))
 hit.intersect=ray=>{
  let nearest=ray.intersectBox(hit.box,V())
  const check=p=>{
   if(p&&(!nearest||p.distanceToSquared(ray.origin)<nearest.distanceToSquared(ray.origin)))nearest=p
  }
  check(ray.intersectBox(shade,V()))
  for(const end of [foot,top]){
   const p=V()
   if(ray.distanceSqToSegment(joint,end,p)<12)check(p)
  }
  return nearest
 }
 paintLight=on=>{
  glow.visible=on
  // Cinema scales intensity independently during its fade to black.
  bulb.color.copy(normal).multiplyScalar(on?2.35:1)
  diffuser.color.copy(glass).multiplyScalar(on?2:1)
  hit.name=on?'有人为你留了一盏灯':'书桌台灯'
 }
 paintLight(lightOn)
}

// A small enamel letter box on the desk, between the two rear keepsake spots.
let flag
export function unread(on){
 if(flag)flag.visible=on
}
function postbox(){
 const p=group(scene,-19,77.56,-266,.07)
 const red=mat('#a5281c',.31,.18),trim=mat('#741d18',.4,.24)
 box(p,0,1,0,16,2,14,trim,.7)
 box(p,0,10.5,0,15,19,12,red,1.2)
 box(p,0,20.4,0,16,2.1,13.3,trim,.8)
 box(p,0,21.5,0,15,1.4,12.5,red,.68)
 box(p,0,15,6,11.6,2.1,.38,gold,.15)
 box(p,0,15,6.22,10.6,1.25,.12,black,.05)
 box(p,0,8,6,11,8,.45,trim,.2)
 box(p,0,8,6.3,10.4,7.4,.4,red,.17)
 cyl(p,0,5.6,6.6,.56,.5,gold,'z')
 label(p,0,9.3,6.54,9,3,(c,w,h)=>{
  c.textAlign='center';c.fillStyle='#ffe9b0';c.font='bold 212px Georgia';c.fillText('POST',w/2,h*.73)
 })
 flag=group(p,0,15,6.3)
 flag.rotation.x=-.65
 box(flag,0,0,2.7,9.2,.32,5.5,paper,.12)
 cyl(flag,0,.19,3,.85,.12,red)
 flag.traverse(o=>o.userData.movable=true)
 flag.visible=false
 manual(-19,89,-266,16,23,16,'红邮箱 · 收信箱','inbox','desk')
}
