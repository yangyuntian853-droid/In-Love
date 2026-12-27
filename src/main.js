import {traces} from './traces.js'
import {roomTour} from './tour.js'
import {doorstep} from './doorstep.js'
import {objectView} from './object-view.js'
import {advanceGesture,setDrawer} from './objects.js'
import {outside,solids,shell} from './space.js'
import {cinema} from './cinema.js'
import {decor,populate,hits,views,clearDesk,deskCover,advanceReturn,returnToPresent} from './objects.js'
import {load,state} from './store.js'
import {hasGLB,forgetGLB} from './glb.js'
import {prepareTripo} from './tripo-client.js'
import {roomDrag} from './drag.js'
import {init,openPage,closePage,art,filmLetter,revealPostcard,objectLinks} from './library.js'
import {spineAt} from './bindings.js'
import {readingOrder} from './postcard.js'
import {T,pi} from './base.js'
import {createMovement,maxFov} from './movement.js'
import {deskView} from './desk-view.js'
import {arrange,deskChair,setMonth} from './home.js'
import {batch,makeRenderer} from './render.js'
import {entrance} from './entrance.js'
import {initSound} from './sound.js'
import {initSoundControls} from './sound-controls.js'
import {clips} from './audio/clips.js'
const $=s=>document.querySelector(s),canvas=$('canvas'),hint=$('#hint'),help=$('#help'),pad=$('#pad')
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const cam=new T.PerspectiveCamera(63,1,3,3000)
const carry=roomDrag(cam,{art,openPage,refresh,wake})
const v=new T.Vector2(),held=new Set(),joy=new T.Vector2()
let door,film,priorView,trail,single,animating=false,drawerTimer,flight
let x,z,y,yaw,pitch,height,fov,renderer,movement,active=0,last=0,look=null,stick=null
const defaultFov=()=>clamp(2*Math.atan(.94*innerHeight/innerWidth)*180/pi,51,78)
const sync=()=>{
 $('#low').setAttribute('aria-pressed',String(height<110));$('#zoom').setAttribute('aria-pressed',String(fov<baseAngle()-3))
}
function arrive([xx,yy,zz,a,b],angle){
 [x,z]=movement.place(xx,zz)
 y=height=yy;yaw=a;pitch=b;cam.fov=fov=angle
}
const sit=$('#sit'),deskBar=$('#desktop')
let seated=false,returnPose=null,transition=null
const closeToDesk=()=>Math.hypot(x+14,z+184)<116&&z< -86
const seatedView=()=>deskView(innerWidth,innerHeight)
const baseAngle=()=>seated?seatedView()[5]:defaultFov()
let reading='',focus=0,fromDesk=false
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const welcome=$('#wait').cloneNode(true)
initSoundControls(initSound(clips))
let entry=entrance($('#wait'),reduce,wake)
const readSpine=readingOrder()
let tour
document.addEventListener('click',e=>{if(e.target!==canvas)readSpine(-1)},true)
function bookOrigin(kind){
 if(!seated||transition||focus>.05)return
 const cover=deskCover(kind)
 if(!cover)return
 // Project the cover itself: the back edge is farther from a seated eye.
 function point(u,v){
  const p=cover(u,v).project(cam)
  return new T.Vector2(innerWidth*(1+p.x)/2,innerHeight*(1-p.y)/2)
 }
 const mid=point(0,0),right=point(1,0).sub(point(-1,0)),down=point(0,1).sub(point(0,-1))
 return {x:mid.x,y:mid.y,w:right.length(),h:Math.abs(right.cross(down))/right.length(),angle:Math.atan2(right.y,right.x)}
}
function tabletop(kind=''){
 if(kind===reading)return
 fromDesk=seated&&!transition
 reading=kind
 clearDesk(kind)
 renderer?.refresh()
 if(!fromDesk||reduce.matches)focus=kind?1:0
 wake()
}
function applyFocus(dt){
 const end=reading?1:0
 focus+=clamp(end-focus,-dt*2.55,dt*2.55)
 if(focus>0){
 const u=focus*focus*(3-2*focus)
 cam.position.lerp(new T.Vector3(-21,141,-238),u)
 cam.rotation.set(pitch+(-pi/2-pitch)*u,yaw*(1-u),0,'YXZ')
 cam.fov+=(41-cam.fov)*u
 }
 return end!==focus
}
function seatUI(){
 if(deskChair.visible===seated){
  deskChair.visible=!seated
  renderer?.refresh()
 }
 document.body.classList.toggle('seated',seated)
 deskBar.hidden=!seated
 sit.hidden=seated||!!transition||!closeToDesk()
}
function leaveSeat(){
 transition=null;seated=false;returnPose=null;focus=0
 seatUI()
}
function toggleSeat(){
 if(film?.active||transition||dialog.open||(!seated&&!closeToDesk()))return
 pause()
 tags.hidden=true;$('#pins').setAttribute('aria-pressed','false')
 const from=[x,y,z,yaw,pitch,cam.fov]
 if(!seated)returnPose=from
 seated=!seated
 const to=seated?seatedView():returnPose
 transition={from,to,start:performance.now(),duration:matchMedia('(prefers-reduced-motion: reduce)').matches?1:740}
 seatUI();wake()
}
sit.onclick=$('#stand').onclick=toggleSeat
function moveSeat(t){
 const {from,to,start,duration}=transition
 const p=clamp((t-start)/duration,0,1),u=p*p*(3-2*p)
 const delta=to[3]-from[3]
 const mix=i=>from[i]+(to[i]-from[i])*u
 x=mix(0);z=mix(2);y=mix(1)+19*Math.sin(pi*u)
 yaw=from[3]+Math.atan2(Math.sin(delta),Math.cos(delta))*u
 pitch=mix(4);cam.fov=mix(5)
 if(p===1){
 ;[x,y,z,yaw,pitch,fov]=to
 height=y;transition=null
 if(!seated)returnPose=null
 sync()
 }
}
function reset(){
 if(!movement)return
 readSpine(-1)
 leaveSeat();arrive(views.front,defaultFov())
 v.set(0,0);held.clear();sync();wake()
}
function wake(){if(renderer&&!active){last=performance.now();active=requestAnimationFrame(loop)}}
const more=$('#moreTools'),tools=$('#roomTools')
function toggleTools(on){
 tools.hidden=!on;more.setAttribute('aria-expanded',String(on))
 if(!on){help.hidden=true;$('#info').setAttribute('aria-expanded','false')}
}
more.onclick=()=>{hint.classList.add('off');toggleTools(tools.hidden)}
document.querySelector('nav').addEventListener('focusout',e=>{
 if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))toggleTools(false)
})
function hide(){hint.classList.add('off');toggleTools(false)}
// Interpolate the rendered camera only. The walker and the seated pose are
// already at their destination, so a resize or interrupted flight is safe.
function glide(){
 if(reduce.matches)return
 flight={start:performance.now(),eye:cam.position.clone(),rotation:cam.quaternion.clone(),angle:cam.fov}
 wake()
}
function fly(t){
 if(!flight)return false
 const p=clamp((t-flight.start)/620,0,1)
 if(p===1||reduce.matches){flight=null;return false}
 const left=1-p*p*(3-2*p)
 cam.position.lerp(flight.eye,left)
 cam.quaternion.slerp(flight.rotation,left)
 cam.fov+=(flight.angle-cam.fov)*left
 return true
}
function action(id){
 hide()
 if(id==='home')reset()
 if(transition)return
 if(id==='low'&&!seated)height=height>=110?86:146
 if(id==='zoom'){
  const home=baseAngle()
  if(fov<home-3){
   fov=home
   if(seated)[x,,z]=seatedView()
  }else fov=seated?Math.max(27,home*.55):27
 }
 sync();wake()
}
for(let id of ['home','low','zoom'])$('#'+id).onclick=()=>action(id)
$('#info').onclick=()=>{hint.classList.add('off');help.hidden=!help.hidden;$('#info').setAttribute('aria-expanded',String(!help.hidden))}
function loop(t){
 active=0
 let delta=(t-last)/1000,dt=clamp(delta,.005,.075);last=t
 let run=false
 if(film?.projecting()){
 const baseFov=cam.fov
 run=film.paint(cam,t);cam.updateProjectionMatrix()
 renderer.draw(run,delta);cam.fov=baseFov
 if(run)active=requestAnimationFrame(loop)
 return
 }
 if(transition){moveSeat(t);run=!!transition}else{
 let key=k=>held.has(k)?1:0
 let a=key('KeyD')-key('KeyA')+joy.x,b=key('KeyW')-key('KeyS')+key('ArrowUp')-key('ArrowDown')-joy.y
 let turn=key('ArrowLeft')-key('ArrowRight')
 yaw+=turn*dt*1.72*cam.fov/62
 pitch=clamp(pitch,seated?-pi/2:-1.518,1.51)
 let speed=(height<110?85:155)*(key('ShiftLeft')?1.53:1)/Math.max(1,Math.hypot(a,b))
 let k=1-Math.exp(-dt*16)
 v.x+=(a*speed-v.x)*k;v.y+=(b*speed-v.y)*k
 let co=Math.cos(yaw),si=Math.sin(yaw)
 if(!seated)[x,z]=movement.move(x,z,(v.x*co-v.y*si)*dt,(-v.y*co-v.x*si)*dt)
 const limit=maxFov(cam.aspect,cam.near),target=Math.min(fov,limit)
 y+=(height-y)*k;cam.fov=Math.min(limit,cam.fov+(target-cam.fov)*k)
 run=!!(turn||a||b||look&&!look.drag||v.length()>.35||Math.abs(height-y)>.08||Math.abs(target-cam.fov)>.07)
 if(!run){y=height;cam.fov=target;v.set(0,0)}
 }
 if(advanceReturn(t))run=true
 const playing=advanceGesture(t)
 if(!playing)single?.settled()
 if(animating&&!playing)renderer.refresh()
 animating=playing
 if(playing)run=true
 seatUI()
 cam.position.set(x,y,z);cam.rotation.set(pitch,yaw,0,'YXZ')
 const normalFov=cam.fov
 run=applyFocus(dt)||run
 run=door?.advance(t)||run
 run=fly(t)||run
 const entering=entry.pose(cam)
 cam.updateProjectionMatrix()
 renderer.draw(run||entering,delta);updateTags();trail?.project();tour?.project(!!flight);cam.fov=normalFov
 if(run)active=requestAnimationFrame(loop)
}
const commands={KeyR:'home',KeyC:'low',KeyZ:'zoom'}
addEventListener('keydown',e=>{
 if(dialog.open||single?.key(e)||film?.key(e)||trail?.key(e)||tour?.key(e))return
 if(flight)flight=null
 if(!film?.active&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!transition&&!look?.drag&&!e.repeat&&['KeyH','KeyG'].includes(e.code)){
  openPage(e.code==='KeyH'?'people':'guide');return
 }
 if(e.code==='KeyP'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat&&!transition&&!look?.drag){screening();return}
 if(look?.drag){
 if(e.code==='Escape'){carry.finish();look=null;wake()}
 return
 }
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if(transition)return
 if(e.code==='KeyE'||(seated&&e.code==='Escape')){
 if(!e.repeat)toggleSeat()
 return
 }
 if(seated&&['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyC'].includes(e.code))return
 if(e.code==='Escape')hide()
 if(commands[e.code]&&!e.repeat)action(commands[e.code])
 if(!['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft'].includes(e.code))return
 if(height<80)height=86
 e.preventDefault();hide();held.add(e.code);wake()
})
addEventListener('keyup',e=>held.delete(e.code))
function release(){stick=null;joy.set(0,0);pad.firstChild.style.transform='none'}
addEventListener('blur',()=>{carry.finish();release();look=null;held.clear();v.set(0,0);wake()})
const writingPlane=new T.Plane(new T.Vector3(0,1,0),-77.5)
function deskPoint(px,py){
 ray.setFromCamera({x:2*px/innerWidth-1,y:1-2*py/innerHeight},cam)
 if(ray.ray.direction.y>-.24)return
 return ray.ray.intersectPlane(writingPlane,new T.Vector3())
}
canvas.onpointerdown=e=>{
 if(film?.projecting()||transition||look||e.button!==0)return
 if((single?.active()||tour?.active())&&flight)return
 flight=null
 hide();canvas.setPointerCapture(e.pointerId);tip.hidden=true
 const record=film?.inRoom()||trail?.active()||single?.active()||tour?.active()?null:pick(e)?.record
 look={record,id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};wake()
}
canvas.onpointermove=e=>{
 if(film?.projecting()||trail?.closeup())return
 if(tour?.active()&&!look){
  canvas.style.cursor=tour.locked()?(tour.matches(pick(e))?'pointer':'default'):'grab'
  return
 }
 if(single?.active()){
  if(!look){
   if(e.pointerType==='mouse')canvas.style.cursor=single.cursor(pick(e))
   return
  }
  if(look.id!==e.pointerId)return
  if(!look.moved&&Math.hypot(e.clientX-look.startX,e.clientY-look.startY)<5)return
  look.moved=true;single.drag(e.clientX-look.x);look.x=e.clientX
  return
 }
 if(!look){
 if(e.pointerType==='mouse'){
 const hit=pick(e);canvas.style.cursor=hit?'pointer':'grab'
 tip.hidden=!hit
 if(hit){tip.textContent=hit.name+(hit.record&&!film?.inRoom()&&!trail?.active()?' · 拖动换位':'');tip.style.left=clamp(e.clientX,76,innerWidth-76)+'px';tip.style.top=Math.max(46,e.clientY)+'px'}
 }
 return
 }
 if(look.id!==e.pointerId)return
 if(!look.moved&&Math.hypot(e.clientX-look.startX,e.clientY-look.startY)<5)return
 look.moved=true
 if(tour?.locked())return
 tour?.practiced()
 canvas.style.cursor='grabbing'
 if(look.record){
 if(!look.drag){
 held.clear();v.set(0,0);release()
 carry.begin(look.record,{clientX:look.startX,clientY:look.startY})
 look.drag=true
 }
 carry.update(e,pick(e));return
 }
 let scale=cam.fov*pi/180/Math.min(innerHeight,innerWidth)*1.43
 if(seated){
 // Track the point under the pointer on the oblique writing plane.
 const from=deskPoint(look.x,look.y),to=deskPoint(e.clientX,e.clientY)
 if(from&&to){
  x=clamp(x+from.x-to.x,-65,42)
  z=clamp(z+from.z-to.z,-192,-157)
 }
 }else{
 yaw-=(e.clientX-look.x)*scale;pitch=clamp(pitch-(e.clientY-look.y)*scale,-1.518,1.51)
 }
 look.x=e.clientX;look.y=e.clientY;wake()
}
canvas.onpointerleave=()=>tip.hidden=true
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{
 if(look?.id!==e.pointerId)return
 if(look.drag){
 look=null;canvas.style.cursor='grab'
 if(e.type==='pointerup'){carry.update(e,pick(e));carry.drop()}else carry.finish()
 wake();return
 }
 const click=!look.moved&&e.type==='pointerup'
 look=null;canvas.style.cursor='grab';wake()
 const hit=click&&pick(e)
 if(tour?.active()){if(click)tour.pick(hit);return}
 if(single?.active()){if(click)single.pick(hit);return}
 // pick() has just set the ray. Only completed, otherwise unclaimed room
 // clicks can read a spine. Pointer moves and marker generation never do.
 if(click){
  const free=!hit&&!seated&&!transition&&!dialog.open&&!film?.active&&!trail?.active()
  if(readSpine(free?spineAt(ray):-1))return revealPostcard(e.clientX,e.clientY)
 }
 if(trail?.active()){if(click&&hit)trail.pick(hit);return}
 if(hit&&film?.inRoom()){
  if(hit.doit==='cinema')film.open()
  else film.read(hit.record||state.rows.find(r=>hit.doit==='read:'+r.id))
 }else if(hit?.doit==='sit')toggleSeat()
 else if(hit)roomAction(hit.doit)
}
function stickMove(e){
 if(stick!==e.pointerId)return
 if(height<80)height=86
 let r=pad.getBoundingClientRect()
 joy.set((e.clientX-r.x-r.width/2)/37,(e.clientY-r.y-r.height/2)/37).clampLength(0,1)
 if(joy.length()>.12)tour?.practiced()
 pad.firstChild.style.transform='translate('+joy.x*34+'px,'+joy.y*34+'px)';wake()
}
pad.onpointerdown=e=>{hide();stick=e.pointerId;pad.setPointerCapture(stick);stickMove(e)}
pad.onpointermove=stickMove
pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=e=>{if(stick===e.pointerId)release()}
canvas.onwheel=e=>{e.preventDefault();if(look?.drag||transition||film?.projecting()||trail?.closeup()||single?.active()||tour?.locked())return;hide();fov=clamp(fov+e.deltaY*(e.deltaMode?1.4:.062),18,seated?baseAngle():84);sync();wake()}
let lastBase=defaultFov()
addEventListener('resize',()=>{
 if(!renderer)return
 if(look?.drag){carry.finish();look=null}
 if(seated){
  const next=seatedView()
  if(transition)transition.to=next
  else {[x,y,z,yaw,pitch,fov]=next;height=y;cam.fov=fov}
 }
 else if(Math.abs(fov-lastBase)<.01)cam.fov=fov=defaultFov()
 flight=null;lastBase=defaultFov();renderer.resize();trail?.refit();single?.refit();tour?.refit();sync();wake()
})
const dialog=$('#panel'),tip=$('#tip'),tags=$('#tags'),ray=new T.Raycaster()
const chairBox=new T.Box3(new T.Vector3(-39,38,-201),new T.Vector3(11,91,-148))
function pick(e){
 ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},cam)
 if(transition)return
 let result,best=Infinity
 if(!film?.inRoom()&&!seated&&closeToDesk()){
 const chair=ray.ray.intersectBox(chairBox,new T.Vector3())
 if(chair){result={name:'坐下',doit:'sit'};best=chair.distanceTo(cam.position)}
 }
 const targets=door&&!seated&&!film?.active&&!trail?.active()&&!single?.active()?[...hits,...door.hits()]:hits
 for(const h of targets){
 if(film?.inRoom()&&h.doit!=='cinema'&&!h.doit.startsWith('read:'))continue
 const p=h.intersect?h.intersect(ray.ray):ray.ray.intersectBox(h.box,new T.Vector3())
 if(p&&(p.distanceTo(cam.position)<best||h.doit==='far'&&result?.doit==='sit')){best=p.distanceTo(cam.position);result=h}
 }
 return result
}
function updateTags(){
 if(tags.hidden)return
 const targets=door?[...hits,...door.hits()]:hits
 if(tags.children.length!==targets.length){
 tags.replaceChildren(...targets.map(()=>{
 const b=document.createElement('button');b.onclick=()=>roomAction(b.dataset.command);return b
 }))
 }
 targets.forEach((h,i)=>{
 const p=h.box.getCenter(new T.Vector3()).project(cam)
 let b=tags.children[i];b.dataset.command=h.doit;b.title=h.name;b.setAttribute('aria-label',h.name)
 b.hidden=Math.abs(p.x)>.96||Math.abs(p.y)>.91||Math.abs(p.z)>1
 b.style.transform='translate('+((1+p.x)*innerWidth/2-13)+'px,'+((1-p.y)*innerHeight/2-13)+'px)'
 })
}
$('#pins').onclick=()=>{hide();tags.hidden=!tags.hidden;$('#pins').setAttribute('aria-pressed',String(!tags.hidden));updateTags()}
function rest(){
 carry.finish();carry.clearBar();hide();release();look=null;held.clear();v.set(0,0);tip.hidden=true
}
function drawer(on){setDrawer(on,performance.now());wake()}
function pause(overlay=false){
 flight=null
 readSpine(-1)
 if(drawerTimer){clearTimeout(drawerTimer);drawerTimer=null;drawer(false)}
 rest();trail?.stop()
 if(overlay)single?.suspend()
 else single?.stop(false)
}
function roomAction(cmd){
 if(cmd.startsWith('read:')&&hits.some(h=>h.doit===cmd&&h.record?.kind==='item'))return openPage('inspect:'+cmd.slice(5))
 if(cmd!=='far'||reduce.matches)return openPage(cmd)
 pause();drawer(true)
 drawerTimer=setTimeout(()=>{drawerTimer=null;openPage(cmd)},510)
}
function visit(id){
 closePage();pause();leaveSeat()
 if(id==='front')return reset()
 const view=views[id]||views.front,f=view[5]
 arrive(view,innerHeight>innerWidth?Math.min(88,f+24):f)
 sync();wake()
}
// Loading never blocks entry to the room. The current view may be a fitting
// or a past month by the time a file arrives, so never replay captured rows.
let fittingRoom=false,displayed
const loading=new Map(),unavailable=new Set(),recent=new Set()
function trimModels(latest){
 // Allow quick back-and-forth between a pair of boxed keepsakes. A visible
 // model is never evicted, and a live turntable retains its own reference.
 if(latest){recent.delete(latest);recent.add(latest)}
 const idle=[...recent].filter(id=>!displayed.assets.has(id))
 for(const id of idle.slice(0,-2)){
  recent.delete(id)
  forgetGLB(id)
 }
}
function drawRoom(){
 const {rows,past,refit}=displayed
 const changed=populate(rows,wake,past,!state.user)
 if(changed)renderer?.refresh()
 if(refit)return refit()
 if(single?.active()){
  if(changed)single.refit()
 }else if(tour?.active())tour.light()
 else if(!past&&!film?.active&&!door?.active())trail?.daylight()
 updateTags();wake()
}
function prepareModel(id){
 if(hasGLB(id)){
  trimModels(id)
  if(unavailable.delete(id)&&displayed.assets.has(id))drawRoom()
  return Promise.resolve()
 }
 if(loading.has(id))return loading.get(id)
 const job=prepareTripo(id).then(()=>{
  if(!hasGLB(id))throw Error('模型暂时无法读取')
  unavailable.delete(id)
  trimModels(id)
  if(displayed.assets.has(id))drawRoom()
 }).catch(error=>{
  unavailable.add(id)
  throw error
 }).finally(()=>{
  loading.delete(id)
  loadVisible()
 })
 loading.set(id,job)
 return job
}
function loadVisible(){
 // Bound simultaneous texture decodes. On a failure keep the clickable
 // parcel until the user retries from the item's detail page.
 for(const id of displayed.assets){
  if(loading.size>=2)break
  if(!hasGLB(id)&&!unavailable.has(id)&&!loading.has(id))prepareModel(id).catch(()=>{})
 }
}
function showRoom(rows,past,refit){
 const assets=new Set()
 for(const m of rows){
  if(m.kind!=='item'||m.key!=='tripo')continue
  if(m.slot!=null)assets.add(m.asset)
  if(hasGLB(m.asset))recent.add(m.asset)
 }
 for(const id of unavailable)if(!assets.has(id))unavailable.delete(id)
 door?.visible(!past&&!film?.active&&!fittingRoom)
 displayed={rows,past,refit,assets}
 trimModels()
 drawRoom()
 loadVisible()
}
function refresh(rows=state.rows,past=false){
 if(fittingRoom)return wake()
 showRoom(rows,past)
}
const pose=()=>({x,y,z,yaw,pitch,fov,height,pins:!tags.hidden,seated,returnPose,aspect:cam.aspect})
function prepareView(){
 advanceReturn(Infinity);focus=0;reading='';clearDesk('')
 const before=pose()
 leaveSeat()
 tags.hidden=true;$('#pins').setAttribute('aria-pressed','false')
 return before
}
function restore(before){
 tour?.resume()
 ;({x,y,z,yaw,pitch,fov,height,seated,returnPose}=before)
 if(seated&&before.aspect!==cam.aspect){[x,y,z,yaw,pitch,fov]=seatedView();height=y}
 cam.fov=fov;seatUI()
 tags.hidden=!before.pins;$('#pins').setAttribute('aria-pressed',String(before.pins))
 sync();wake()
}
function fitting(){
 const before=prepareView()
 let pending
 fittingRoom=true
 function refit(){
  if(!pending)return
  const {placed,note}=pending,hit=hits.find(h=>h.record?.id===placed.id)
  if(!hit)return
  cam.clearViewOffset()
  const side=innerWidth>=840
  approach(placed,hit,note?(side?'side':'above'):'')
  if(note){
   // Keep the new object beside its paper note (above the note on a phone).
   const dx=side?Math.min(innerWidth*.255,310):0
   const dy=side?-.095*innerHeight:.20*innerHeight
   cam.setViewOffset(innerWidth,innerHeight,dx,dy,innerWidth,innerHeight)
  }
  renderer.illuminate([hit.box],.25)
 }
 function preview({rows,placed},note=false){
  pending={placed,note}
  showRoom(rows,false,refit)
 }
 window.addEventListener('resize',refit)
 return {preview,end(){
  window.removeEventListener('resize',refit)
  cam.clearViewOffset()
  fittingRoom=false
  renderer.illuminate([])
  refresh();restore(before)
 }}
}
function screening(id,options){
 if(!film||film.active||transition)return
 pause()
 door.visible(false)
 priorView=prepareView()
 renderer.illuminate([])
 film.startFilm(id,options)
}
function approach(m,hit,note=''){
 rest()
 if(m.kind==='text'||m.slot==null){
  const view=views[hit.view]||views.front
  arrive(view,view[5])
 }else visitMemory(m)
 // Keep the object in the upper half, clear of the caption on small screens.
 const target=hit.box.getCenter(new T.Vector3()),size=hit.box.getSize(new T.Vector3())
 const dx=target.x-x,dz=target.z-z,dy=target.y-y,distance=Math.hypot(dx,dz,dy)
 const width=m.kind==='photo'?size.z:Math.hypot(size.x,size.z)
 const elevation=Math.atan2(dy,Math.hypot(dx,dz))
 const vertical=size.y*Math.cos(elevation)+Math.max(size.x,size.z)*Math.abs(Math.sin(elevation))*.78
 const span=Math.max(vertical*(note==='above'?4.35:innerHeight<500?3.35:note==='single'?2.32:2.52),width/(cam.aspect*(note==='side'?.36:.68)))
 const angle=clamp(2*Math.atan(span/(2*distance))*180/pi,note==='single'?10:19,82)
 const tilt=elevation-Math.atan((innerHeight<550?.27:.24)*Math.tan(angle*pi/360))
 arrive([x,y,z,Math.atan2(-dx,-dz),Math.max(-1.5,tilt)],angle)
 sync();wake()
}
function overview(stops){
 rest();reset()
 // Face a lone object even if the only memory is beside the door, behind
 // the default camera or on a side wall outside a portrait viewport.
 const view=stops[0].hit.view
 if(stops.every(s=>s.hit.view===view)&&views[view]&&['wall','music','chest','shelf'].includes(view)){
  const coords=views[view]
  arrive(coords,Math.min(88,coords[5]+(cam.aspect<1?23:0)))
 }
 sync();wake()
}
function visitMemory(m){
 if(m.kind==='text')return visit(m.type==='letters'?'desk':'shelf')
 if(m.slot==null)return visit('chest')
 const hit=hits.find(h=>h.record?.id===m.id)
 if(!hit)return visit('front')
 const target=hit.box.getCenter(new T.Vector3())
 const poses=[[0,101,64],[-110,129,185],[5,98,12],[-127,93,21],[-126,143,-171],[99,142,-170],[-126,110,-166],[-68,122,-155],[170,122,-159],[32,121,-153],[4,34,-10],[53,111,-147]]
 const [cx,cy,cz]=m.kind==='photo'?[139,Math.max(90,Math.min(165,target.y)),target.z]:poses[m.slot]
 const [px,pz]=movement.place(cx,cz)
 const dx=target.x-px,dz=target.z-pz
 const a=Math.atan2(-dx,-dz),b=Math.atan2(target.y-cy,Math.hypot(dx,dz))
 arrive([px,cy,pz,a,b],innerHeight>innerWidth?68:49)
 sync();wake()
}
function restorePose(after){
 door.visible(true)
 if(after&&!reduce.matches)returnToPresent(after,performance.now())
 if(!priorView)return
 restore(priorView);priorView=null
 trail.daylight()
}
function tourViewpoint(view,animate,front=false){
 rest();flight=null
 if(animate)glide()
 arrive(view,front?defaultFov():view[5])
 sync();wake()
}
async function replayTour(){
 if(tour.active()||$('#wait'))return
 // Reuse the current room so replay keeps the user's seat and unsaved work.
 const origin=prepareView()
 tourViewpoint(views.front,false,true)
 const wait=welcome.cloneNode(true)
 document.body.append(wait)
 entry=entrance(wait,reduce,wake,'#tour')
 await entry.play()
 tour.start(origin)
}
async function start(){
 try{
 await Promise.all([outside,load()])
 const showSamples=!state.user
 shell();arrange(showSamples);decor(showSamples);batch()
 movement=createMovement(solids);reset()
 init({refresh,visit,pause,fitting,screening,drawer,prepareModel,onModelReady:trimModels,get door(){return door},tour:replayTour,
  trace:m=>trail.start(m),inspect:m=>single.start(m),resumeObject:()=>single?.resume(),
  tabletop,bookOrigin,syncHands(month){setMonth(month);wake()}});refresh()
 renderer=makeRenderer(canvas,cam)
 trail=traces({cam,renderer,wake,open:openPage,begin:prepareView,restore,approach,overviewPose:overview})
 door=doorstep({cam,renderer,wake,begin:prepareView,restore,glide,daylight:trail.daylight,reduce})
 single=objectView({renderer,wake,open:openPage,begin:prepareView,restore,approach,glide,
  links:objectLinks,daylight:trail.daylight,prepareModel,stow:carry.stow})
 film=cinema({wake,pause,render:renderer,refresh,restorePose,visit:visitMemory,add:()=>openPage('add'),send:filmLetter})
 tour=roomTour({cam,renderer,hint,door,begin:prepareView,showView:tourViewpoint,daylight:trail.daylight,
  open:cmd=>cmd==='far'?openPage(cmd):roomAction(cmd),
  occupied:()=>dialog.open||film.active||single.active()||trail.active()||door.active()||fittingRoom,
  restore(before){
   rest();flight=null;canvas.style.cursor='grab'
   if(!before.seated&&before.aspect!==cam.aspect)before.fov=defaultFov()
   restore(before)
  }})
 if(getComputedStyle(pad).display!=='none')hint.textContent='摇杆行走　·　拖动环顾　·　放映机在门边的唱片柜上'
 loop(performance.now())
 trail.daylight(true);wake()
 await entry.play()
 document.body.dataset.ready='true'
 if(location.hash==='#dream')openPage('dream')
 const route=location.hash.slice(1)
 tour.enter(route)
 if(!tour.active())setTimeout(()=>hint.classList.add('off'),7600)
 if(['inbox','guide','album','diary','gift','unwrap'].includes(route))openPage(route)
 if((route==='gift'&&state.user)||route==='unwrap'||route==='tour')history.replaceState(null,'',location.pathname+location.search)
 if(location.hash==='#desk'){visit('desk');toggleSeat()}
 }catch(e){console.error(e);entry.fail()}
}
requestAnimationFrame(()=>requestAnimationFrame(start))
