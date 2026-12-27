import {V} from './base.js'
import {state} from './store.js'
import {icons} from './cine-icons.js'
import {hits,gestureLabel,playGesture,cancelGesture} from './objects.js'
import {escapeHTML as esc} from './service.js'
import {trailFor,dailyKeepsake} from './trace-data.js'

const root=document.querySelector('#traces')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const button=(cmd,title,icon='',label=title,cls='')=>'<button type="button" class="'+cls+'" data-trace="'+cmd+'" aria-label="'+esc(label)+'">'+(icons[icon]||'')+(title?'<span>'+esc(title)+'</span>':'')+'</button>'
const close=button('close','','X','结束寻找','traceExit')
const prev=button('prev','','ChevronLeft','上一件'),next=button('next','','ChevronRight','下一件')

export function traces({cam,renderer,wake,open,begin,restore,approach,overviewPose}){
 let who='',stops=[],selected=-1,pins=[],saved,performed=false,glint=''
 const active=()=>!!saved
 const closeup=()=>active()&&selected!==-1
 const current=()=>stops[selected]?.row
 function daylight(choose=false){
  if(active())return
  if(choose){
   const key='sunroom:glint:'+(state.user?.id||'guest')
   let last=''
   try{last=sessionStorage.getItem(key)}catch{}
   const visible=hits.filter(h=>h.record?.kind==='item'&&h.record.slot!==10).filter(h=>{
    const pos=h.box.getCenter(V()).project(cam)
    return Math.abs(pos.z)<1&&Math.abs(pos.x)<.88&&Math.abs(pos.y)<.73
   })
   glint=dailyKeepsake(visible.map(h=>h.record),last)?.id
   try{if(glint)sessionStorage.setItem(key,glint)}catch{}
  }
  const home=glint&&hits.find(h=>h.record?.id===glint)
  renderer.illuminate(home?[home.box]:[],0)
 }
 function stop(){
  if(!active())return
  const back=saved
  selected=-1;saved=null;who='';pins=[];stops=[]
  cancelGesture();renderer.refresh()
  root.hidden=true;root.replaceChildren()
  delete document.body.dataset.trail
  restore(back);daylight();wake()
 }
 function start(m){
  stop()
  const {anchors,stops:items}=trailFor(m.who,m.who?state.rows:[m],hits)
  if(!items.length)return open('read:'+m.id)
  who=m.who||'';stops=items
  saved=begin()
  root.hidden=false
  overview(anchors)
 }
 function overview(anchors){
  selected=-1;overviewPose(stops)
  cancelGesture();renderer.refresh()
  if(!anchors)anchors=who?trailFor(who,state.rows,hits).anchors:new Map([[stops[0].hit,[stops[0].row]]])
  document.body.dataset.trail='room'
  root.innerHTML='<div class="traceHead">'+button('people','人物','ChevronLeft','返回人物')+'<div class="traceTitle"><strong>'+esc(who||'你')+'</strong><small>'+(who==='自己'?'后来，我也学会了爱自己。':'后来，我也像你那样去爱。')+'</small></div>'+close+'</div>'+
   '<div class="traceDock"><p>'+stops.length+' 段回忆，藏在亮起的地方</p><div>'+button('first','走近看看','Heart','走近看看','bright')+button('film','放映胶卷','Projector')+'</div></div>'
  pins=[]
  for(const [hit,rows] of anchors){
   const label=rows.length>1?hit.name+' · '+rows.length:rows[0].title
   const index=stops.findIndex(s=>s.hit===hit)
   root.insertAdjacentHTML('beforeend',button('see:'+index,label,'','走近'+label,'tracePin'))
   pins.push({hit,b:root.lastElementChild})
  }
  renderer.illuminate([...anchors.keys()].map(h=>h.box))
  root.querySelector('[data-trace="first"]').focus({preventScroll:true})
  wake()
 }
 function project(){
  if(!active()||closeup())return
  const used=[]
  for(const {hit,b} of pins){
   const p=hit.box.getCenter(V()).project(cam)
   const x=(1+p.x)*innerWidth/2,y=(1-p.y)*innerHeight/2
   b.hidden=Math.abs(p.z)>1||x<12||x>innerWidth-12||y<90||y>innerHeight-98
   if(b.hidden)continue
   const pos=Math.max(64,Math.min(innerWidth-64,x))
   let dy=0
   for(let i=0;i<3&&used.some(([u,v])=>Math.abs(u-pos)<120&&Math.abs(v-y+dy)<38);i++)dy+=39
   if(y-dy<96){b.hidden=true;continue}
   used.push([pos,y-dy])
   b.style.setProperty('--drop',dy+23+'px')
   b.style.setProperty('--nudge',x-pos+'px')
   b.style.left=pos+'px';b.style.top=y+'px'
  }
 }
 function light(m){
  const action=gestureLabel(m)
  const after=performed||!action
  const text=after&&m.now?m.now:performed?'这件小事，后来也变成了你的习惯吗？':m.story
  const lead=performed||after&&m.now?'后来，我也……':[m.when.replace('-',' / '),m.title].join('　·　')
  return '<div class="traceCaption" aria-live="polite"><small>'+esc(lead)+'</small>'+
   '<p tabindex="0">'+esc(text||'在这里，记下你想起的那件小事。')+'</p></div><div class="traceActions">'+
   (!after?button('do',action,'Heart',action,'bright'):button('later',m.now?'补记后来':'写下后来','PenLine',m.now?'补记后来':'写下后来','bright'))+
   button('read','读故事','BookOpen')+button('write','写信','Mail','从这段回忆写信')+
   '</div>'
 }
 function detail(index){
  const {row:m,hit}=stops[selected=(index+stops.length)%stops.length]
  performed=false
  cancelGesture();renderer.refresh()
  document.body.dataset.trail='near'
  pins=[]
  renderer.illuminate([hit.box],.74)
  approach(m,hit)
  if(!reduced.matches)document.querySelector('canvas').animate([{opacity:.36},{opacity:1}],{duration:450,easing:'ease-out'})
  root.innerHTML='<div class="traceHead">'+(who?button('all','全部','ChevronLeft','回到亮起的房间'):button('read','返回','ChevronLeft','回到这件信物'))+
   '<div class="tracePager">'+(stops.length>1?prev:'')+'<div class="traceTitle"><strong>'+esc(who||m.title)+'</strong><small>'+(selected+1)+' / '+stops.length+'</small></div>'+(stops.length>1?next:'')+'</div>'+close+'</div>'+
   '<div class="traceStory">'+light(m)+'</div>'
  root.querySelector('.traceActions button').focus({preventScroll:true})
  wake()
 }
 function perform(){
  if(performed||!closeup()||!playGesture(current(),performance.now()))return
  performed=true
  const story=root.querySelector('.traceStory')
  story.innerHTML=light(current())
  if(!reduced.matches)story.querySelector('.traceCaption').animate([{opacity:.05,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:680,delay:450,fill:'backwards'})
  story.querySelector('.traceActions button').focus({preventScroll:true})
  wake()
 }
 function pick(hit){
  if(closeup())return hit===stops[selected].hit&&perform()
  if(hit?.doit==='cinema')return play()
  const i=stops.findIndex(s=>s.hit===hit)
  if(i!==-1)detail(i)
 }
 function play(){open((who?'reel:':'cinema:')+(current()||stops[0].row).id)}
 function key(e){
  if(!active()||e.ctrlKey||e.metaKey||e.altKey)return false
  if(e.code==='Escape'){if(closeup()&&who)overview();else stop();return true}
  if(e.code==='KeyP'){play();return true}
  if(closeup()&&['ArrowLeft','ArrowRight'].includes(e.code)){
   e.preventDefault();detail(selected+(e.code==='ArrowLeft'?-1:1));return true
  }
  return closeup()||['KeyE','KeyR','KeyC','KeyH','KeyG'].includes(e.code)
 }
 root.onclick=e=>{
  const cmd=e.target.closest('[data-trace]')?.dataset.trace
  if(!cmd)return
  const [k,i]=cmd.split(':')
  if(k==='close')return stop()
  if(k==='all')return overview()
  if(k==='people')return open('people')
  if(k==='film')return play()
  if(k==='first'||k==='see')return detail(Number(i||0))
  if(k==='next'||k==='prev')return detail(selected+(k==='next'?1:-1))
  if(k==='do')return perform()
  if(current())open(k+':'+current().id)
 }
 return {active,closeup,daylight,project,pick,key,start,stop,play,refit:()=>{if(closeup())approach(current(),stops[selected].hit)}}
}
