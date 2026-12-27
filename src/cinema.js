import {state,uid} from './store.js'
import {photoTag} from './photo-preview.js'
import {readingButton} from './reading.js'
import {soundToggle} from './sound-controls.js'
import {sound} from './sound.js'
import {localFrames,firstIndex,pastRows,side} from './film-pairs.js'
import {screen,still} from './screen.js'
import {slots,wall} from './objects.js'
import {icons} from './cine-icons.js'
import {draftShelf} from './drafts.js'
import {editReel} from './reel-editor.js'
import {validReel,visibleFrames,selectedFrames,privateFrame,isOpening,openingFrame,endingFrame,caption} from './reels.js'

const $=s=>document.querySelector(s)
const escape=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])
const clamp=(n,max)=>Math.max(0,Math.min(max,n))
const num=n=>String(n).padStart(2,'0')
const date=m=>m.when.slice(0,4)+' 年 '+Number(m.when.slice(5))+' 月'
const control=(id,i,caption,label=caption)=>'<button type="button" data-cine="'+id+'" title="'+label+'" aria-label="'+label+'">'+(icons[i]||'')+(caption?'<span>'+caption+'</span>':'')+'</button>'
const close=control('exit','X','结束放映')
const compose=control('compose','PenLine','写在片尾')
const quiet=matchMedia('(prefers-reduced-motion: reduce)')
export function cinema({wake,pause,render,refresh,visit,add,restorePose,send}){
 const root=$('#cinema'),show=screen(wake)
 const notes=draftShelf(state.user,'notes'),shelf=draftShelf(state.user,'reels',validReel)
 let mode='',frames=[],index=0,person='',playing=false,since=0,spin=0,start=0,last=0
 let timer,tick,drag,showing=null,cut=null,letter=null,stopProjector
 const current=()=>frames[index]
 const count=()=>frames.length-(cut?1:0)
 const inRoom=()=>mode==='past'
 const projecting=()=>mode==='film'
 const player=()=>$('#reelPlay')

 const movieBar=()=>$('#cue')
 function setMode(next){
  stopProjector?.()
  pause();stop();clearTimeout(tick);drag=null
  mode=next;root.hidden=!mode;root.replaceChildren()
  document.body.dataset.movie=mode
  if(mode!=='film'){
   show.clear();render.dim(0)
   if(!mode)refresh()
  }
  wake()
 }
 function exit(){
  if(showing?.saving)return
  const after=inRoom()?current().when:null
  setMode('');restorePose(after);root.classList.remove('writing');person='';showing=cut=letter=null
 }
 function startFilm(id,options={}){
  if(mode)return
  person=options.person||''
  frames=localFrames(visibleFrames(state.rows,person,id))
  index=firstIndex(frames,id,options.pairId)
  open()
  if(options.edit||!frames.length&&state.rows.length)edit(null,options.privateOnly)
 }
 function notify(text){
  root.querySelector('.filmToast')?.remove()
  const note=document.createElement('div')
  note.className='filmToast';note.role='status';note.textContent=text
  root.append(note);setTimeout(()=>note.remove(),2900)
 }
 function loadCut(value,who=''){
  stop();cut=value;person=who;index=0
  const chosen=cut?selectedFrames(state.rows,cut):visibleFrames(state.rows,person)
  frames=localFrames(chosen)
  if(cut)frames.unshift(openingFrame(cut))
  choices();spool();frame()
  if(cut&&chosen.length<cut.ids.length)notify('有回忆已移除，放映时将跳过')
  if(!count()&&state.rows.length)edit()
 }
 function choices(){
  const select=$('#filmWho')
  const people=[...new Set(state.rows.map(m=>m.who).filter(Boolean))]
  const saved=shelf.all().filter(r=>r.id!==cut?.id)
  if(cut)saved.unshift(cut)
  select.replaceChildren(new Option('所有人',''))
  for(const [n,w] of people.entries())select.add(new Option(w,'p'+n))
  if(saved.length){
   const group=document.createElement('optgroup');group.label='我的胶卷'
   for(const [n,r] of saved.entries())group.append(new Option(r.title,'r'+n))
   select.append(group)
  }
  select.value=cut?'r0':person?'p'+people.indexOf(person):''
  select.onchange=()=>{
   const key=select.value,n=Number(key.slice(1))
   select.blur()
   if(key.startsWith('r'))loadCut(saved[n])
   else loadCut(null,key?people[n]:'')
  }
 }
 function edit(ending,privateOnly=false){
  const name=ending?.person||person||''
  const featured=frames.find(m=>m.id===ending?.memoryId)||current()||frames[frames.length-1]
  const seed=cut?{...cut}:{
   id:uid(),person:name,title:name?'写给'+name.slice(0,23)+'的胶卷':'我的胶卷',
   ids:[...new Set((person?frames:[featured]).filter(m=>m&&!privateFrame(m)).map(m=>m.id))],
   opening:'',ending:''
  }
  if(ending){seed.ending=ending.body;seed.person=ending.person}
  if(privateOnly)seed.ids=[]
  editReel({sheet,rows:state.rows,reel:seed,shelf,privateOnly,
   play(reel,notice){
    dismiss();unwrite();loadCut(reel);notify(notice)
   },
   remove(){dismiss();unwrite();loadCut(null)}
  })
 }
 function open(){
  const returning=inRoom()
  setMode('film');if(returning)refresh()
  stopProjector=sound('projector')
  start=last=performance.now();spin=0
  root.innerHTML='<div class="filmTop"><label>'+icons.Film+'<select id="filmWho" aria-label="选择人物胶卷"></select></label>'+soundToggle()+close+'</div>'+
   '<button id="projection" aria-label="展开这段回忆"></button><div class="deck"><div id="cue"></div>'+
   '<div id="gate"><div id="reel" role="group" aria-label="拖动胶片选择回忆"></div></div>'+
   '<div class="transport">'+control('previous','SkipBack','','上一帧')+
   '<button id="reelPlay" data-cine="play" type="button"></button>'+control('next','SkipForward','','下一帧')+
   '<span id="counter"></span><div class="timeLeft"><div></div></div>'+control('edit','Film','自选胶卷')+compose+'</div></div>'+
   '<div id="spoken" aria-live="polite"></div>'
  choices()
  $('#projection').onclick=()=>isOpening(current())?play():current()?read(current()):write()
  root.onwheel=e=>{
   if(!projecting()||showing||letter||e.ctrlKey)return
   e.preventDefault()
   if(performance.now()-(root.wheelAt||0)<210)return
   const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
   if(Math.abs(d)>3){root.wheelAt=performance.now();seek(index+Math.sign(d))}
  }
  spool();frame()
 }
 function spool(){
  const reel=$('#reel')
  reel.replaceChildren()
  for(const [i,m] of [...frames,null].entries()){
   const b=document.createElement('button')
   b.dataset.frame=i;b.draggable=false
   const pair=m?.[side]
   b.title=isOpening(m)?'片头 · '+m.title:m?[date(m),pair?.label,pair?.author||m.who,m.title].filter(Boolean).join(' · '):'片尾 · 我爱你'
   b.setAttribute('aria-label',b.title)
   b.innerHTML=isOpening(m)?'<b>'+icons.Film+'</b><time>片头</time>':
    '<b>'+(m?(m.kind==='text'?(m.type==='letters'?'信':'记'):''):icons.Heart)+'</b><time>'+(m?m.when.slice(0,4):'片尾')+'</time>'
   if(pair){
    b.className=pair.back?'pairedBack':'pairedFront'
    b.querySelector('time').textContent=pair.label
   }
   reel.append(b)
   if(!m||isOpening(m))continue
   if(m.kind==='photo'){
    b.insertAdjacentHTML('afterbegin',photoTag(m))
    b.querySelector('b').hidden=true
    continue
   }
   Promise.resolve(still(m)).then(url=>{
    if(!url||!b.isConnected)return
    const img=new Image();img.alt='';img.draggable=false;img.loading='lazy';img.src=url
    b.prepend(img)
    b.querySelector('b').hidden=true
    if(!m.sample&&m.kind==='item')img.className='cutout'
   })
  }
  const gate=$('#gate')
  gate.onpointerdown=e=>{
   if(e.button!==0)return
   stop();gate.setPointerCapture(e.pointerId)
   drag={x:e.clientX,start:index,id:e.pointerId,cell:e.target.closest('[data-frame]')}
   reel.classList.add('scrub')
  }
  gate.onpointermove=e=>{
   if(!drag||e.pointerId!==drag.id)return
   const d=e.clientX-drag.x
   if(Math.abs(d)>5)drag.moved=true
   if(!drag.moved)return
   const dest=clamp(drag.start-d/reel.firstChild.offsetWidth,frames.length)
   if(index!==Math.round(dest))seek(Math.round(dest))
   center(dest)
  }
  gate.onlostpointercapture=gate.onpointercancel=gate.onpointerup=e=>{
   if(!drag||e.pointerId!==drag.id)return
   const {moved,cell}=drag;drag=null;reel.classList.remove('scrub')
   if(!moved&&cell&&e.type==='pointerup')seek(+cell.dataset.frame)
   else center(index)
  }
  // Keyboard/assistive activation has no pointer sequence.
  reel.onclick=e=>{
   const b=e.target.closest('[data-frame]')
   if(!e.detail&&b)seek(+b.dataset.frame)
  }
 }
 function center(at){
  const reel=$('#reel')
  if(reel)reel.style.transform='translateX('+(-(at+.5)*reel.firstChild.offsetWidth)+'px)'
 }
 function updatePlay(){
  const b=player()
  if(!b)return
  const label=playing?'暂停放映':current()?'自动放映':'重新放映'
  b.disabled=!frames.length
  b.title=label;b.setAttribute('aria-label',label)
  b.innerHTML=icons[playing?'Pause':current()?'Play':'RotateCcw']
  $('.timeLeft div').style.transition='none'
  $('.timeLeft div').style.width='0%'
 }
 function stop(){
  playing=false;clearTimeout(timer);updatePlay()
 }
 function schedule(){
  updatePlay()
  const ms=Math.max(6800,Math.min(15000,2400+120*((current()?.story||'').length+(current()?.now||'').length)))
  const track=$('.timeLeft div')
  track.getBoundingClientRect()
  track.style.transition='width '+ms+'ms linear';track.style.width='100%'
  timer=setTimeout(()=>{
   if(!playing)return
   index++;frame()
   if(current())schedule();else stop()
  },ms)
  wake()
 }
 function play(){
  if(!frames.length)return
  if(playing)return stop()
  if(!current()){index=0;frame()}
  playing=true;schedule()
 }
 function frame(){
  const m=current(),n=count(),position=index-(cut?1:0)
  const card=m||endingFrame(cut,person)
  $('#counter').textContent=isOpening(m)?'片头':m?num(position+1)+' / '+num(n):'片尾'
  const pair=m?.[side]
  const other=pair&&frames[index+(pair.back?-1:1)][side]
  $('#spoken').textContent=pair?[pair.label,pair.author,caption({...card,who:''})].join('　'):caption(card)
  for(const b of $('#reel').children){
   const on=+b.dataset.frame===index
   b.setAttribute('aria-current',on);b.tabIndex=on?0:-1
  }
  center(index)
  $('.transport [data-cine="previous"]').disabled=!index
  $('.transport [data-cine="next"]').disabled=!m
  movieBar().innerHTML=isOpening(m)?control('next','FastForward','看第一段回忆'):
   m?control('read','BookOpen','读故事')+control('past','Rewind',pair?'走进当月':'走进 '+date(m),pair?'走进当月，'+date(m):'走进 '+date(m))+
    (pair?control(pair.back?'previous':'next',pair.back?'ChevronLeft':'ChevronRight','看'+other.label):''):
   n?control('today','House','回到今天'):state.rows.length?control('edit','Film','选择放映内容'):control('add','Heart','添加第一段回忆')
  $('#projection').ariaLabel=isOpening(m)?'播放'+m.title:m?'展开'+m.title+'的回忆':'写下片尾的话'
  show.expose(card,position,n)
  since=performance.now();updatePlay();wake()
 }
 function seek(i){
  stop()
  const next=clamp(i,frames.length)
  if(next===index)return
  spin+=.45*Math.sign(next-index);index=next
  if(inRoom()&&isOpening(current()))open()
  else if(inRoom())past()
  else frame()
 }
 function past(){
  const m=current()
  if(!m)return exit()
  setMode('past')
  // Never repurpose the live rows. Borrow an empty spot for a stored
  // object for the duration of this frame only.
  const rows=pastRows(state.rows,m)
  let selected=m
  if(m.kind!=='text'&&m.slot==null){
   const options=m.kind==='item'?slots.map((_,i)=>i):Array.from({length:wall},(_,i)=>i)
   const slot=options.find(i=>!rows.some(r=>r.kind===m.kind&&r.slot===i))
   if(slot!=null)rows[rows.indexOf(m)]=selected={...m,slot}
  }
  refresh(rows,true)
  const count=rows.filter(r=>r.slot!=null&&r.kind==='item').length
  root.innerHTML='<div class="pastTop"><div><b>'+date(m)+'</b><small>'+count+' 件摆件在房间里</small></div>'+soundToggle()+control('today','House','回到今天')+'</div>'+
    '<div class="pastFoot">'+control('previous','ChevronLeft','','上一段回忆')+control('read','BookOpen',escape(m.title),'阅读当前回忆')+control('next','ChevronRight','','下一段回忆')+control('resume','Projector','继续放映')+'</div>'
  $('[data-cine="previous"]').disabled=index<=(cut?1:0)
  $('[data-cine="next"]').disabled=index===frames.length-1
  visit(selected)
 }
 function sheet(heading,content){
  stop()
  const d=document.createElement('dialog')
  d.className='filmLetter'
  d.setAttribute('aria-label',heading)
  d.innerHTML='<header><h1>'+escape(heading)+'</h1>'+control('close','X','','关闭')+'</header><section>'+content+'</section>'
  root.append(d);showing=d
  if(d.querySelector('article'))d.querySelector('header').lastElementChild.insertAdjacentHTML('beforebegin',readingButton())
  d.oncancel=e=>{e.preventDefault();dismiss()}
  d.onclick=e=>{if(e.target===d&&e.clientX!==0){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()}}
  d.showModal()
  return d
 }
 function dismiss(){
  if(showing?.saving)return
  showing?.querySelector('audio')?.pause()
  showing?.close();showing?.remove();showing=null
 }
 function read(m){
  if(!m)return
  pause()
  const d=sheet(m.title,'<div class="meta">'+escape([date(m),m[side]?.label,m[side]?.author||m.who,m.sample?'示例':''].filter(Boolean).join(' · '))+'</div>'+
   '<div class="still"></div>'+(m.voice?'<audio class="voicePlayback" controls preload="none" aria-label="听这段回忆" src="'+escape(m.voice)+'"></audio>':'')+
   '<article>'+escape(m.story||'')+'</article>'+
   (m.now?'<h4>后来，我也……</h4><article>'+escape(m.now)+'</article>':'')+
   '<div class="actions">'+control('reply','Heart','写给'+escape((m.who||'你').slice(0,12)),'写在片尾')+
   (projecting()?control('past','Rewind','走进那时的房间'):control('close','ArrowLeft','回到房间'))+'</div>')
  d.memory=m
  Promise.resolve(still(m)).then(src=>{
   if(!src||!d.isConnected)return
   const im=new Image();im.alt='';im.src=src;d.querySelector('.still').append(im)
  })
 }
 function write(memory){
  const m=memory||(count()?(isOpening(current())?frames[1]:current()||frames[frames.length-1]):null)
  const memoryId=m?.id||null
  const id=(cut?'reel_'+cut.id+'_':'frame_')+(memoryId||'empty')
  const saved=notes.get(id)
  const who=saved?.person??(cut?.person||m?.who||person)
  const body=saved?.body??cut?.ending??''
  const excerpt=m?'<div class="cutSource"><div><strong>'+escape(m.title)+' · '+escape(date(m))+'</strong><p>'+escape(m.story||m.now||'')+'</p></div></div>':''
  const hint=m?'想起「'+m.title+'」，我还想告诉你……':'有件小事，一直想和你说……'
  const d=sheet('我爱你，想亲口告诉你',excerpt+'<form id="lastWord"><label>写给<input maxlength="64" name="who" placeholder="想起了谁？" value="'+escape(who?.slice(0,64))+'"></label>'+
   '<label>想在这一幕之后说什么？<textarea name="message" rows="3" maxlength="66" required placeholder="'+escape(hint)+'">'+escape(body)+'</textarea></label>'+
   '<small role="status"></small><p>这段话会和「我爱你」一起投在幕布上。</p><div class="actions"><button class="primary" type="submit">投到幕布上</button>'+control('close','ArrowLeft','返回')+'</div></form>')
  if(m?.kind==='photo')d.querySelector('.cutSource').insertAdjacentHTML('afterbegin',photoTag(m))
  else if(m)Promise.resolve(still(m)).then(url=>{
   if(!url||!d.isConnected)return
   const img=new Image();img.alt='';img.src=url;d.querySelector('.cutSource').prepend(img)
  })
  const f=d.querySelector('form'),to=f.elements.who,text=f.elements.message,status=f.querySelector('[role=status]')
  function note(label){status.textContent=text.value.length+' / 66　'+label}
  note(saved?'已恢复这一幕的短笺':'')
  f.oninput=()=>{
   text.setCustomValidity('')
   const stored=text.value?notes.put({id,person:to.value,body:text.value,memoryId}):notes.remove(id)
   note(!stored?'仅保留在本页':text.value?'短笺已留在此浏览器':'')
  }
  f.onsubmit=e=>{
   e.preventDefault()
   if(!text.value.trim()){text.setCustomValidity('请写下你想说的话');f.reportValidity();return}
   const next={person:to.value.trim()||'你',body:text.value.trim(),memoryId}
   dismiss()
   if(inRoom())open()
   preview(next)
  }
 }
 function preview(next){
  stop()
  letter=next
  const card=endingFrame({person:next.person,ending:next.body})
  show.expose(card,index,frames.length)
  root.classList.add('writing')
  $('#projection').disabled=true
  $('#spoken').textContent=caption(card)
  movieBar().innerHTML=control('cancel','ArrowLeft','返回胶片')+control('rewrite','PenLine','修改')+control('save','Film','用作片尾')+control('send','Mail','写成一封信')
  since=performance.now();wake()
 }
 function unwrite(){
  root.classList.remove('writing')
  $('#projection').disabled=false;letter=null
 }
 function toLetter(){
  if(!letter)return
  const {body,person,memoryId}=letter
  exit()
  send({person,body:/我爱你[。！!]?$/u.test(body)?body:body+'\n\n我爱你。',memoryId})
 }
 root.onclick=e=>{
  const b=e.target.closest('[data-cine]')
  if(!b||b.disabled||showing?.saving)return
  const memory=showing?.memory
  switch(b.dataset.cine){
   case 'exit':case 'today':exit();break
   case 'resume':open();break
   case 'add':exit();add();break
   case 'play':play();break
   case 'past':dismiss();past();break
   case 'previous':seek(index-1);break
   case 'next':seek(index+1);break
   case 'read':read(current());break
   case 'close':dismiss();break
   case 'reply':dismiss();write(memory);break
   case 'edit':edit();break
   case 'compose':write();break
   case 'rewrite':write(state.rows.find(m=>m.id===letter?.memoryId));break
   case 'cancel':unwrite();frame();break
   case 'save':edit(letter);break
   case 'send':toLetter();break
  }
 }
 function key(e){
  if(!mode)return false
  if(showing||e.metaKey||e.ctrlKey||e.altKey)return true
  if(e.key==='Escape'||e.code==='KeyP'){
   e.preventDefault()
   if(letter){unwrite();frame()}else exit()
   return true
  }
  if(inRoom())return false
  if(e.target.tagName==='SELECT'||(e.code==='Space'&&e.target.matches('[data-sound-toggle]')))return true
  if(letter)return true
  if(e.key==='End'||e.key==='Home'){e.preventDefault();seek(e.key==='Home'?0:frames.length)}
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)play()}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();seek(index+(e.key==='ArrowLeft'?-1:1))}
  return true
 }
 function paint(cam,t){
  const [w,h,cy]=show.fit(cam)
  const p=$('#projection')
  p.style.cssText='left:'+(50-w*50)+'%;width:'+w*100+'%;top:'+(cy-h*.5)*100+'%;height:'+h*100+'%'
  const ease=k=>k*k*(3-2*k)
  const q=quiet.matches?1:clamp((t-start)/1150,1)
  const bright=quiet.matches?1:clamp((t-since)/300,1)
  const steady=playing&&!quiet.matches
  if(steady||q<1)spin+=clamp(t-last,165)*.0017
  last=t
  const dim=ease(clamp(q*1.6,1))
  render.dim(dim)
  show.draw(ease(q),spin,ease(clamp((q-.69)*3.25,1))*(.65+.35*bright),quiet.matches?0:t*.001)
  if(q<1||bright<1)return true
  if(steady){
   clearTimeout(tick);tick=setTimeout(wake,45)
  }
  return false
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&projecting())stop()})
 addEventListener('resize',()=>{if(projecting())center(index)})
 return {startFilm,paint,projecting,inRoom,key,read,open,get active(){return !!mode}}
}
