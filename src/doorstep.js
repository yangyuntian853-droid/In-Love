import {T,V,scene,pi} from './base.js'
import {prop} from './objects.js'
import {releaseGLB} from './glb.js'
import {parcelMesh} from './parcel-mesh.js'
import {giftIcon} from './gift-wrap.js'
import {call,state} from './store.js'

const center=V(80,0,240)
const clamp=n=>Math.max(0,Math.min(1,n))
const ease=n=>n*n*(3-2*n)
const layouts=[[0,0,1,0],[-40,4,.7,-.18],[40,7,.75,.16]]

// Physical deliveries live at the door, independent of the twelve memory slots.
// Previewing an opened parcel never modifies the room or consumes a slot.
export function doorstep({cam,renderer,wake,begin,restore,glide,daylight,reduce}){
 const badge=document.createElement('button')
 badge.id='doorBell';badge.dataset.go='door';badge.hidden=true
 document.body.append(badge)
 const display=new T.Group()
 scene.add(display)
 // The guide uses a stable picking target, never an actual delivery. Keep
 // polling in the background so leaving the lesson restores the latest list.
 const lessonHit={name:'示例包裹',doit:'practice',
  box:new T.Box3().setFromCenterAndSize(center.clone().add(V(0,17,0)),V(43,34,36))}
 let teaching=false
 let items=[],packages=[],version=0,closeup,model,motion,progress=0,rotation=0
 const hitBoxes=()=>packages.map(p=>p.hit)
 function clear(){
  motion=null;progress=rotation=0
  if(model){model.removeFromParent();releaseGLB(model);model=null}
  for(const p of packages)p.dispose()
  packages=[]
 }
 function draw(list){
  clear()
  packages=list.slice(0,layouts.length).map((item,i)=>{
   const [dx,dz,size,yaw]=layouts[i]
   const box=parcelMesh(item.style)
   box.root.position.copy(center).add(V(dx,0,dz))
   box.root.rotation.y=pi+yaw
   box.root.scale.setScalar(size)
   display.add(box.root)
   const middle=box.root.position.clone().add(V(0,17*size,0))
   box.hit=teaching?lessonHit:{name:'来自'+item.from+'的包裹',doit:'door:'+item.id,
    box:new T.Box3().setFromCenterAndSize(middle,V(43,34,36).multiplyScalar(size))}
   return box
  })
  renderer.refresh();wake()
 }
 function atDoor(){
  draw(teaching?[{style:'rose'}]:items)
 }
 function lesson(on){
  if(teaching===on)return
  teaching=on
  if(!closeup)atDoor()
 }
 function update(list){
  if(JSON.stringify(list)===JSON.stringify(items))return
  items=list
  badge.hidden=!items.length
  badge.innerHTML=giftIcon+'<span>'+(items.length>1?'门前有 '+items.length+' 个包裹':'门前有个包裹')+'</span>'
  if(!closeup&&!teaching)atDoor()
 }
 async function sync(){
  if(!state.user||document.hidden)return
  const request=++version
  // An unreachable service should never remove a delivery from view.
  try{
   const data=await call('parcels')
   if(request===version)update(data.items)
  }catch(error){if(request===version&&error.status===401)update([])}
 }
 if(state.user){
  sync()
  addEventListener('focus',sync)
  document.addEventListener('visibilitychange',sync)
  setInterval(sync,15000)
 }
 function select(item){
  if(!closeup){
   closeup=begin()
   glide()
  }
  draw([item])
  renderer.illuminate([packages[0].hit.box],.51)
 }
 function leave(){
  if(!closeup)return
  cam.clearViewOffset()
  const before=closeup
  closeup=null
  atDoor()
  restore(before);daylight()
 }
 function reveal(asset,immediate,finish){
  const body=teaching?prop('bear'):prop('tripo',asset)
  if(body.userData.missingAsset)throw Error('这件礼物还没有加载好。')
  model=body
  packages[0].root.add(body)
  body.visible=false
  renderer.illuminate([new T.Box3().setFromCenterAndSize(V(80,33,240),V(44,65,40))],.62)
  motion={start:performance.now(),immediate,finish}
  wake()
 }
 function advance(time){
  if(!closeup)return false
  if(motion){
   progress=motion.immediate||reduce.matches?1:clamp((time-motion.start)/1450)
   packages[0].pose(progress)
   const rise=clamp((progress-.48)/.52),u=ease(rise)
   model.visible=rise>0
   model.scale.setScalar((.92+.62*u)*(teaching?.6:1))
   model.position.y=3+25*u+1.6*Math.sin(u*pi)
   model.rotation.y=rotation-.64*(1-u)
   if(progress===1){
    const {finish}=motion
    motion=null
    renderer.refresh()
    finish()
   }
  }
  const u=ease(clamp((progress-.22)/.78))
  const side=innerWidth>=740&&cam.aspect>=1.3
  cam.position.set(54,74-6*u,154)
  cam.lookAt(80,10+22*u,240)
  const height=Math.max(85,66/cam.aspect)
  cam.fov=2*Math.atan(height/(2*cam.position.distanceTo(V(80,10+22*u,240))))*180/pi
  cam.setViewOffset(innerWidth,innerHeight,side?innerWidth*.185*u:0,side?0:innerHeight*.115*u,innerWidth,innerHeight)
  return !!motion
 }
 function rotate(delta){
  if(!model||motion)return
  rotation+=delta;model.rotation.y=rotation;renderer.refresh();wake()
 }
 function received(id){
  version++
  update(items.filter(item=>item.id!==id))
 }
 function visible(on){
  if(display.visible!==on){display.visible=on;renderer.refresh()}
 }
 return {sync,select,leave,reveal,advance,rotate,received,visible,lesson,lessonHit,
  active:()=>!!closeup,list:()=>items,hits:()=>display.visible&&!closeup?hitBoxes():[]}
}
