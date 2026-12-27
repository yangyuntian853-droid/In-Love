import {V} from './base.js'
import {hits,views} from './objects.js'
import {state} from './store.js'
import {icons} from './cine-icons.js'
import {tourArt} from './tour-art.js'
import {tourStops,tourAction,tourView,offerTour,rememberTour} from './tour-route.js'

const hand='<svg viewBox="0 0 46 35" aria-hidden="true"><path d="M12 14H2l4-4m-4 4 4 4m27-4h11l-4-4m4 4-4 4"/><path fill="#fff2d4" stroke="#5d3824" d="M19 29l-7-9c-2-4 1-6 4-3l2 2V6a2.4 2.4 0 0 1 5 0v8-3q3-3 5 1 3-1 4 2 5-1 4 6l-2 9q-7 3-15 0Z"/></svg>'
const number=i=>String(i).padStart(2,'0')
const touchMode=()=>matchMedia('(pointer:coarse),(max-width:650px)').matches
const focus=node=>node.focus({preventScroll:true})

export function roomTour({cam,renderer,door,begin,restore,showView,open,occupied,daylight,hint}){
 const root=document.createElement('div')
 root.id='roomTour';root.hidden=true;root.tabIndex=-1
 root.setAttribute('role','region');root.setAttribute('aria-label','新手导览')
 document.body.append(root)
 const get=q=>root.querySelector(q)
 const seen=new Set(),point=V()
 let before,waiting=false,index,stop,pins=[],tipTimer
 const active=()=>!!before&&!waiting
 const roaming=()=>active()&&index===0
 const route=()=>tourStops(hits,touchMode(),door.lessonHit,!state.rows.length)
 const locked=()=>active()&&index!==0

 // Close only the coaching UI while trying a real interaction. The room's
 // normal reader, object close-up and projector each keep their own controls.
 function visible(on){
  root.hidden=!on
  if(on)document.body.dataset.tour=stop.id
  else delete document.body.dataset.tour
 }
 function light(){
  if(locked()){
   // Keep large furniture from bleaching the whole wall with its halo.
   const lights=stop.targets.map(({hit:{box}})=>{
    const size=box.getSize(point).length()
    if(size<=80)return box
    return box.clone().setFromCenterAndSize(box.getCenter(V()),point.multiplyScalar(80/size))
   })
   renderer.illuminate(lights,.38)
  }
  else if(roaming())daylight()
 }
 function refit(animate=false){
  if(roaming()&&!seen.has('front'))get('.tourLine p').textContent=route()[0].text
  if(!locked())return
  const reserved=innerHeight-get('.tourNote').getBoundingClientRect().top
  showView(tourView(stop,views,innerWidth,innerHeight,reserved),animate)
 }
 function project(flying){
  if(!locked())return
  const wrap=get('.tourTargets')
  wrap.hidden=flying
  if(flying)return
  for(const {button,hit} of pins){
   hit.box.getCenter(point)
   if(hit.doit==='timeline')point.y=217
   point.project(cam)
   const x=(point.x+1)*innerWidth/2,y=(1-point.y)*innerHeight/2
   // Keep the stem anchored to the mesh while the label clears the
   // screen edges and the two buttons in the upper corners.
   const nearEdge=x<218||x>innerWidth-170
   const ceiling=nearEdge?(innerHeight<=510?87:105):45
   button.style.setProperty('--x',x+'px')
   button.style.transform='translate(var(--x),'+y+'px)'
   button.classList.toggle('below',y<ceiling+16)
   button.style.setProperty('--lift',Math.max(18,Math.min(innerHeight<490?36:62,y-ceiling))+'px')
  }
 }
 function paint(i,animate){
  const stops=route()
  if(i===stops.length)return finish(true)
  index=i;stop=stops[index]
  door.lesson(stop.id==='parcel')
  const last=i===stops.length-1
  const done=seen.has(stop.id)
  const count=number(i+1)+' / '+number(stops.length)
  const progress=stops.map((s,n)=>'<i class="'+(n===i?'here':n<i?'past':'')+'"></i>').join('')
  root.innerHTML=`
   <div class="tourBadge"><span>新手导览</span><b>${stop.place}</b>${done?icons.Check:''}</div>
   <button class="tourSkip" data-tour="skip">跳过导览 ${icons.X}</button>
   <div class="tourTargets" hidden></div>
   ${!i&&!done?'<div class="tourHand">'+hand+'拖动环顾</div>':''}
   <div class="tourNote">
    <div class="tourLine">
     ${tourArt(stop.art||stop.id)}
     <div aria-live="polite" aria-atomic="true">
      <h2>${stop.title}</h2>
      <p>${done?stop.tip:stop.text}</p>
     </div>
    </div>
    <div class="tourFoot">
     ${i?'<button class="tourPrev" data-tour="prev" aria-label="上一站" title="上一站">'+icons.ChevronLeft+'</button>':''}
     <div class="tourProgress" role="progressbar" aria-label="导览进度" aria-valuemin="1" aria-valuemax="${stops.length}" aria-valuenow="${i+1}">${progress}<span>${count}</span></div>
     <button class="tourNext" data-tour="next">${last?'自由探索':i?'下一站':'带我逛逛'} ${last?icons.Check:icons.ChevronRight}</button>
    </div>
   </div>`
  visible(true)
  pins=stop.targets.map(({hit,label,cmd},n)=>{
   const button=document.createElement('button')
   button.type='button';button.dataset.spot=n
   button.innerHTML='<span>'+label+icons.ChevronRight+'</span><i></i>'
   get('.tourTargets').append(button)
   return {hit,cmd,button}
  })
  if(!i)showView(views.front,animate,true)
  else refit(animate)
  light()
  focus(root)
 }
 function start(origin){
  if(before)return
  clearTimeout(tipTimer);hint.classList.remove('tourHint')
  before=origin??begin();waiting=false;seen.clear()
  paint(0,false)
 }
 function enter(route){
  if(offerTour(route))start()
 }
 function finish(completed=false){
  if(!before)return
  const origin=before
  before=null;waiting=false;pins=[]
  door.lesson(false)
  visible(false);root.replaceChildren()
  rememberTour()
  restore(origin);daylight()
  hint.textContent=completed?'点右上角的小屋工具，用图钉找物件。点「添加回忆」留下你的故事。':'想再逛一次，点左上角「房间导览」里的「新手导览」。'
  hint.classList.add('tourHint')
  hint.classList.remove('off')
  tipTimer=setTimeout(()=>{
   hint.classList.add('off')
   hint.classList.remove('tourHint')
  },5200)
 }
 function practiced(){
  if(!roaming()||seen.has(stop.id))return
  seen.add(stop.id)
  get('.tourHand')?.remove()
  get('.tourBadge').insertAdjacentHTML('beforeend',icons.Check)
  get('.tourLine p').textContent=stop.tip
 }
 function attempt(cmd){
  if(!cmd||!locked()||get('.tourTargets').hidden)return
  seen.add(stop.id)
  waiting=true;visible(false)
  daylight()
  open(cmd)
  resume()
 }
 function resume(){
  // Opening a book can in turn open a letter, film or close-up. Let all
  // synchronous handoffs finish before deciding the room is free again.
  if(!waiting)return
  queueMicrotask(()=>{
   if(!waiting||occupied())return
   waiting=false;paint(index,false)
  })
 }
 document.querySelector('#panel').addEventListener('close',resume)
 function key(e){
  if(!active())return false
  if(e.ctrlKey||e.metaKey||e.altKey)return true
  if(e.code==='Escape'){
   e.preventDefault()
   if(!e.repeat)finish()
  }else if(locked()&&['ArrowLeft','ArrowRight'].includes(e.code)){
   e.preventDefault()
   if(!e.repeat)paint(index+(e.code==='ArrowRight'?1:-1),true)
  }else if((e.target===root||e.target===document.body)&&['Enter','Space'].includes(e.code)){
   e.preventDefault()
   if(!e.repeat)paint(index+1,true)
  }else if(roaming()&&['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft'].includes(e.code)){
   if(e.code!=='ShiftLeft')practiced()
   return false
  }
  return true
 }
 root.onclick=e=>{
  const button=e.target.closest('button')
  if(!button||!active())return
  const cmd=button.dataset.tour
  if(cmd==='skip')return finish()
  if(cmd==='next'||cmd==='prev')return paint(index+(cmd==='next'?1:-1),true)
  attempt(pins[button.dataset.spot]?.cmd)
 }
 return {active,locked,enter,start,light,refit,project,practiced,key,resume,
  pick:hit=>attempt(tourAction(stop,hit)),matches:hit=>!!tourAction(stop,hit)}
}
