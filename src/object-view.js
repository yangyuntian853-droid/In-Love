import {hits,gestureLabel,playGesture,cancelGesture,turnObject} from './objects.js'
import {state,save} from './store.js'
import {escapeHTML as esc} from './service.js'
import {icons} from './cine-icons.js'
import {readingControls} from './reading.js'
import {hasGLB} from './glb.js'

const button=(action,text,cls='')=>'<button type="button" class="'+cls+'" data-single="'+action+'">'+text+'</button>'
const go=(cmd,text,cls='')=>'<button type="button" class="'+cls+'" data-go="'+cmd+'">'+text+'</button>'
const focus=el=>el?.focus({preventScroll:true})
const seen=new Set()

// A short pair of sentences can share a caption without breaking mid-phrase.
function lines(text){
 const pair=/^([^。！？\n]{1,26}[。！？])([^。！？\n]{1,26}[。！？])$/.exec(text)
 return pair&&text.length>23?esc(pair[1])+'<br class="sentenceBreak">'+esc(pair[2]):esc(text)
}

// This view owns just one placed object. The multi-stop "爱的来处" tour has
// its own navigation and can only be entered deliberately, via the name.
export function objectView({renderer,wake,open,begin,restore,approach,glide,links,daylight,prepareModel,stow}){
 const root=document.querySelector('#single'),get=q=>root.querySelector(q)
 let m,before,source,after=false,playing=false,angle=0,suspended=false
 const active=()=>!!m
 const model=()=>m.key==='tripo'||m.key==='custom'
 const missing=()=>m.key==='tripo'&&!hasGLB(m.asset)
 const match=hit=>!!m&&hit?.record?.id===m.id
 const menuOpen=()=>!get('#singleMenu').hidden
 const letter=()=>go('write:'+m.id,icons.Mail+'<span>'+esc(m.who?'写给'+m.who:'写一封信')+'</span>','singleLetter')
 const field=()=>get('textarea')
 const dirty=()=>!!field()&&field().value!==(m.now||'')
 const measure=()=>{
  const text=get('.singleText')
  if(!text||root.classList.contains('expanded'))return
  const more=get('.singleExpand')
  more.hidden=text.scrollHeight<=text.clientHeight+1
  text.tabIndex=more.hidden?-1:0
 }
 const observer=new ResizeObserver(measure)
 function start(row){
  if(!hits.some(h=>h.record?.id===row.id))return open('read:'+row.id)
  source=document.activeElement
  before=begin();m=row
  angle=0;playing=after=suspended=false
  document.body.dataset.trail='single'
  root.hidden=false
  root.innerHTML='<div class="singleHead">'+
   '<button type="button" class="singleMore" data-single="more" aria-label="更多操作" title="更多操作" aria-controls="singleMenu" aria-expanded="false">•••</button>'+
   '<button type="button" class="singleClose" data-single="exit" aria-label="关闭特写" title="关闭特写 · Esc">'+icons.X+'</button></div>'+
   '<div id="singleMenu" role="group" aria-label="信物操作" hidden></div>'+
   '<div class="singleStory" aria-live="polite"></div>'
  glide();refit();caption()
  focus(root)
 }
 function refit(){
  if(!m)return
  const hit=hits.find(match)
  if(!hit)return stop(false)
  m=hit.record
  approach(m,hit,'single')
  renderer.illuminate([hit.box],.82)
  if(get('.singleRetry')&&!missing()&&!field())caption()
  wake()
 }
 function stop(animate=true){
  if(!m)return
  if(animate&&dirty()&&!confirm('还没有记下这段话，确定放弃吗？'))return
  get('audio')?.pause();observer.disconnect()
  cancelGesture()
  if(model())turnObject(m,0)
  renderer.refresh()
  root.hidden=true;root.replaceChildren();root.className=''
  delete document.body.dataset.trail
  m=null;playing=suspended=false
  if(animate)glide()
  restore(before);daylight()
  if(animate&&source?.isConnected)focus(source)
  before=source=null
 }
 function suspend(){
  if(!m)return
  suspended=true
  get('audio')?.pause()
  menu(false)
 }
 function resume(){
  if(!m||!suspended)return
  suspended=false
  const current=hits.find(match)?.record
  if(!current)return stop(false)
  m=current
  if(!field())caption()
  focus(root)
 }
 function menu(on){
  const drawer=get('#singleMenu')
  drawer.hidden=!on
  get('.singleMore').setAttribute('aria-expanded',String(on))
  get('.singleStory').inert=on
  if(!on)return
  const associated=links(m)
  drawer.innerHTML='<strong>'+esc(m.title)+'</strong>'+
   (associated?'<div class="singleLinks">'+associated+'</div>':'')+
   (after?button('story',m.now?'重读故事':'重温这一刻'):'')+
   (!after||!m.now?letter():'')+
   (after&&!m.now&&(m.story||m.voice)?'':button('later',m.now?'补记后来':'写下后来'))+
   go('edit:'+m.id,'编辑回忆')+
   go('cinema:'+m.id,'从这里放映')+
   go('place:'+m.id,'移动位置')+button('stow','收进收藏箱')+
   (m.key==='tripo'?(state.user?go('wrap:'+m.id,'送给朋友'):'')+go('downloadGLB:'+m.id,'下载 GLB'):'')+readingControls()
  drawer.scrollTop=0
  focus(drawer.querySelector('button'))
 }
 function expand(on){
  root.classList.toggle('expanded',on)
  get('.singleExpand').textContent=on?'收起':'展开全文'
  get('.singleExpand').setAttribute('aria-expanded',String(on))
  get('.singleText').scrollTop=0
  if(!on)measure()
 }
 function caption(){
  observer.disconnect()
  root.classList.remove('expanded','writing')
  get('audio')?.pause()
  root.setAttribute('aria-label',m.title+' · 信物特写')
  const story=get('.singleStory')
  const [year,month]=m.when.split('-')
  const who=m.who?' <span aria-hidden="true">·</span> '+go('shine:'+m.id,esc(m.who),'singleName'):''
  const readingLater=after&&m.now
  const head=readingLater?'后来，我也……':year+' 年 '+Number(month)+' 月'+who
  const text=readingLater?m.now:m.story
  const sound=!readingLater&&m.voice?'<audio controls preload="none" aria-label="听这段回忆" src="'+esc(m.voice)+'"></audio>':''
  let action
  if(readingLater)action=letter()
  else if(after)action=!text&&!m.voice?go('edit:'+m.id,icons.PenLine+'留一句话或声音'):
   button('later',icons.PenLine+'后来，你也有了这样的习惯吗？','singlePrompt')
  else if(missing())action=button('retry','重新加载立体模型','singleRetry')
  else action=button('touch',esc(gestureLabel(m)||'拖动旋转，轻点转一转'),'singlePrompt'+(seen.has(m.key)?' familiar':''))
  story.innerHTML='<div class="singleMeta">'+head+'</div>'+
   (text?'<p class="singleText">'+lines(text)+'</p><button type="button" hidden class="singleExpand" data-single="expand" aria-expanded="false">展开全文</button>':
    !sound?'<p class="singleTitle">'+esc(m.title)+'</p>':'')+
   sound+'<div class="singleAction">'+action+'</div>'
  get('.singleName')?.setAttribute('title','点亮'+m.who+'的回忆')
  if(text){observer.observe(get('.singleText'));measure()}
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   story.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:450,easing:'ease-out'})
 }
 function writeLater(){
  menu(false);get('audio')?.pause();observer.disconnect()
  root.classList.remove('expanded')
  root.classList.add('writing')
  get('.singleStory').innerHTML='<form class="singleNote"><label for="singleNow">后来，我也……</label>'+
   '<textarea id="singleNow" rows="3" maxlength="12000" placeholder="今天，我也……"></textarea>'+
   '<div>'+button('cancel','取消')+'<button type="submit">'+icons.Check+'记在小屋里</button></div></form>'
  const box=field()
  box.value=m.now||''
  focus(box);box.setSelectionRange(box.value.length,box.value.length)
  get('form').onsubmit=async e=>{
   e.preventDefault()
   const next=box.value.trim(),row=m
   if(next===(row.now||'')){caption();focus(root);return}
   row.now=next;row.sample=false
   after=!!next;caption();focus(root)
   // save() handles conflicts, retries and backup through the room's status UI.
   await save()
   if(row===m&&!suspended&&state.saved&&!field()){
    const label=get('.singleMeta')
    if(label&&after){
     label.textContent='已记在小屋里'
     setTimeout(()=>{if(label.isConnected)label.textContent='后来，我也……'},1400)
    }
   }
  }
 }
 function rotate(delta){
  if(!model()||missing()||menuOpen()||field())return
  if(!turnObject(m,angle+delta))return
  angle+=delta
  renderer.refresh();wake()
  seen.add(m.key)
  if(!after){after=true;caption();focus(root)}
 }
 function perform(){
  if(playing||field())return
  if(root.classList.contains('expanded'))expand(false)
  if(model())return rotate(Math.PI/4)
  if(!playGesture(m))return
  playing=true
  seen.add(m.key)
  get('.singleAction').style.visibility='hidden'
  renderer.refresh();wake()
 }
 function settled(){
  if(!playing)return
  playing=false;after=true
  if(!suspended&&!field()){
   const inStory=get('.singleStory').contains(document.activeElement)
   caption()
   if(inStory)focus(root)
  }
 }
 function pick(hit){
  if(menuOpen()){menu(false);focus(get('.singleMore'));return}
  if(field()){field().blur();return}
  if(!match(hit))return stop()
  perform()
 }
 function key(e){
  if(!m)return false
  if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return true
  if(e.key==='Escape'){
   e.preventDefault()
   if(e.repeat)return true
   if(menuOpen()){menu(false);focus(get('.singleMore'))}
   else if(field())cancel()
   else if(root.classList.contains('expanded'))expand(false)
   else stop()
   return true
  }
  if(field()||menuOpen()||e.target.closest?.('audio'))return true
  if(e.code==='KeyP'&&!e.repeat)open('cinema:'+m.id)
  if(model()&&['ArrowLeft','ArrowRight'].includes(e.code)){
   e.preventDefault();rotate(e.code==='ArrowLeft'?-.28:.28)
  }
  if((e.target===root||e.target===document.body)&&['Enter','Space'].includes(e.code)){
   e.preventDefault();if(!e.repeat)perform()
  }
  return true
 }
 function cancel(){
  if(dirty()&&!confirm('要放弃这次补记吗？'))return
  caption();focus(root)
 }
 root.onclick=async e=>{
  const b=e.target.closest('[data-single]')
  if(!b)return
  const cmd=b.dataset.single
  if(cmd==='exit')return stop()
  if(cmd==='stow'){const row=m;stop();return stow(row)}
  if(cmd==='more')return menu(!menuOpen())
  if(cmd==='touch')return perform()
  if(cmd==='expand')return expand(!root.classList.contains('expanded'))
  if(cmd==='story'){
   menu(false);after=false;playing=false
   cancelGesture();renderer.refresh();wake()
   caption();focus(root);return
  }
  if(cmd==='later')return writeLater()
  if(cmd==='cancel')return cancel()
  if(cmd==='retry'){
   b.textContent='正在读取模型…';b.disabled=true
   try{await prepareModel(m.asset)}
   catch{b.textContent='暂时无法读取，轻点重试';b.disabled=false}
  }
 }
 window.addEventListener('beforeunload',e=>{if(dirty()){e.preventDefault();e.returnValue=''}})
 return {active,start,stop,refit,suspend,resume,settled,key,pick,
  cursor:hit=>field()||menuOpen()?'default':match(hit)?model()?'grab':'pointer':'default',
  drag:dx=>rotate(dx*6/Math.min(innerWidth,620))}
}
