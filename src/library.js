import {safeguards} from './safety.js'
import {preparePhotos,photoTag} from './photo-preview.js'
import {searchPage} from './search.js'
import {initReading,readingButton} from './reading.js'
import {editObject} from './object-editor.js'
import {keepsakeStudio,memoryNote,inspectModel} from './studio.js'
import {giftWrap} from './gift-wrap.js'
import {giftGate,openParcel} from './open-parcel.js'
import {downloadTripo} from './tripo-client.js'
import {letterReader} from './envelopes.js'
import {postcard} from './postcard.js'
import {postOffice} from './post.js'
import {arrangeBoard} from './arrange.js'
import {icons} from './cine-icons.js'
import {showGuide} from './guide.js'
import {roomMap} from './room-map.js'
import {bookList,bookForm} from './book-pages.js'
import {slots,wall} from './objects.js'
import {catalog,moods} from './data.js'
import {state,save,collectParcel,uid,today,free,occupant,compress,backup} from './store.js'
import props from './props.json'
import {timepiece} from './timepiece.js'
import {reader,pockets} from './reader.js'
const $=s=>document.querySelector(s),panel=$('#panel'),file=$('#photos')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(cmd,title,cls='')=>'<button type="button" class="'+cls+'" data-go="'+cmd+'">'+title+'</button>'
const act=(...args)=>'<div class="actions">'+args.join('')+'</div>'
const find=id=>state.rows.find(m=>m.id===id)
const ordered=()=>state.rows.slice().sort((a,b)=>b.when.localeCompare(a.when))
const headings={timeline:'全部回忆',box:'收藏箱',album:'相册',letters:'信件',diary:'日记',texts:'书架上的文字',add:'添加回忆',guide:'房间导览',settings:'设置与备份'}
const kind=m=>m.kind==='photo'?'照片':m.kind==='item'?(m.key==='tripo'?'立体信物':m.key==='custom'?'定制信物':catalog[m.key][0]):m.type==='letters'?'信件':'日记'
const loc=m=>m.kind==='text'?(m.type==='letters'?'书桌信件':'书架'):m.slot==null?'收藏箱':m.kind==='photo'?'相框 '+(m.slot+1):slots[m.slot][7]
export const art=(m,full=false)=>m.kind==='photo'&&!full?photoTag(m):m.kind==='text'?'<em>'+(m.type==='letters'?'信':'记')+'</em>':'<img alt="" src="'+esc(m.kind==='photo'?m.image:m.preview??props[m.key])+'">'
let giftDraft,letters,post,cleanup,book,targetPocket,tools,history=[],current='',toastTimer,preferred,safety,busy=false
function toast(str){
 clearTimeout(toastTimer)
 const t=$('#toast');t.textContent=str;t.hidden=false
 ;(panel.open?panel:document.body).append(t)
 toastTimer=setTimeout(()=>t.hidden=true,3600)
}
export function filmLetter(data){post.fromFilm(data)}
export function revealPostcard(x,y){
 tools.pause()
 show('断章',postcard())
 panel.style.setProperty('--fromX',(x-innerWidth/2)+'px')
 panel.style.setProperty('--fromY',(y-innerHeight/2)+'px')
 panel.classList.add('postcard')
}
export function closePage(){
 giftDraft=null
 tools.drawer(false)
 cleanup?.();cleanup=null
 panel.querySelector('audio')?.pause()
 tools.tabletop()
 document.body.append($('#toast'));panel.close();history=[];current=''
 delete memory.filters;delete memory.search
 safety.leave();safety.status()
 tools.resumeObject()
}
function show(title,body,wide=false,kind=''){
 panel.querySelector('audio')?.pause()
 cleanup?.();cleanup=null
 tools.drawer(current==='far')
 tools.tabletop(kind)
 document.body.append($('#toast'));$('#toast').hidden=true
 panel.setAttribute('aria-label',title)
 panel.className=wide?'wide':''
 panel.innerHTML='<header>'+(history.length?btn('back','‹','back'):'')+'<h1>'+esc(title)+'</h1>'+btn('close','×','close')+'</header><section>'+body+'</section>'
 panel.querySelector('.close').ariaLabel='关闭'
 if(history.length)panel.querySelector('.back').ariaLabel='返回'
 if(panel.querySelector('article'))panel.querySelector('header .close').insertAdjacentHTML('beforebegin',readingButton())
 if(!panel.open)panel.showModal()
 panel.querySelector('section').scrollTop=0
 safety?.status()
}
const notice=()=>state.serviceError?'<p class="warn">账号服务未连接，当前是游客小屋。'+esc(state.serviceError)+'</p>':''
function card(m){
 return btn('read:'+m.id,'<span class="pic">'+art(m)+'</span><span><strong>'+esc(m.title)+'</strong><small>'+esc([m.when,m.who,loc(m)].filter(Boolean).join(' · '))+'</small></span><i>›</i>','card')
}
function list(type){
 if(type==='timeline')return searchPage({rows:ordered(),show,btn,esc,card,kind,notice,memory})
 const rows=ordered().filter(m=>type==='box'&&m.kind!=='text'&&m.slot==null||type==='album'&&m.kind==='photo'||type==='texts'&&m.kind==='text'||m.type===type)
 if(type==='album'||type==='diary')return bookList(type,rows,{panel,show,btn,notice,esc,wall,art})
 let top=notice(),empty='这里还没有回忆。'
 if(type==='box'){
 top+='<p>已放置 '+state.rows.filter(m=>m.kind==='item'&&m.slot!=null).length+' / '+slots.length+' 件。摆不下的物件和照片会自动收在这里。</p>'+act(btn('items','添加物件'),btn('list:timeline','全部回忆'),safety.trashLink())
 empty=state.rows.length?'收藏箱是空的。可以从全部回忆里选一件回忆收起来。':'收藏箱还是空的。点「添加物件」，挑一件放进小屋吧。'
 }else top+=act(...(type==='texts'?[btn('new:diary','写日记'),btn('new:letters','写信')]:[btn('new:'+type,type==='letters'?'写一封信':'写日记','primary'),btn('texts','全部文字')]))
 const content=rows.length?rows.map(card).join(''):'<p class="empty">'+empty+'</p>'
 show(headings[type],top+'<div id="records">'+content+'</div>')
}
// Gifts and paired stories must remain reachable both in the room and in lists.
export function objectLinks(m){
 const letter=m.sourceLetterId&&find(m.sourceLetterId)
 const reply=state.user&&Number.isSafeInteger(letter?.mailId)&&letter.mailId>0
 return (letter?act(btn('read:'+letter.id,icons.Mail+'读随礼物来的信'),
  reply?btn('reply:'+letter.mailId,'给'+esc(letter.who)+'回信'):''):'')+post.onMemory(m)
}
function read(m){
 if(!m)return openPage('timeline')
 const tripo=m.kind==='item'&&m.key==='tripo'
 const modelControls=tripo?'<small role="status"></small><button type="button" hidden>重新加载模型</button>':''
 let info='<div class="meta">'+esc([m.when,m.who,moods[m.mood],loc(m),m.sample?'示例':''].filter(Boolean).join('　·　'))+'</div>'
 let desc=(m.kind==='text'?'':'<div class="hero '+m.kind+'">'+art(m,true)+modelControls+'</div>')+info+
 (m.voice?'<audio class="voicePlayback" controls preload="none" aria-label="听这段回忆" src="'+esc(m.voice)+'"></audio>':'')+
 (m.story?'<article>'+esc(m.story)+'</article>':m.kind==='item'||m.pairs?.length?'':'<article>还没有写下故事。</article>')+(m.now?'<h4>后来，我也……</h4><article>'+esc(m.now)+'</article>':'')
 if(m.kind==='item'){
  const placed=m.slot!=null
  const extra=[btn('edit:'+m.id,'编辑回忆'),btn('cinema:'+m.id,'从这里放映')]
  if(m.who)extra.push(btn('shine:'+m.id,'点亮房间'))
  if(placed)extra.push(btn('place:'+m.id,'移动位置'),btn('store:'+m.id,'收进收藏箱'))
  if(tripo&&state.user)extra.push(btn('wrap:'+m.id,'送给朋友'))
  if(tripo)extra.push(btn('downloadGLB:'+m.id,'下载 GLB'))
  const primary=placed?btn('inspect:'+m.id,'走近看看','primary'):btn('place:'+m.id,'摆回房间','primary')
  show(m.title,desc+objectLinks(m)+act(primary,btn('write:'+m.id,m.who?'写给'+esc(m.who):'写一封信'))+
    '<details class="itemTools"><summary>更多</summary>'+act(...extra)+'</details>')
  if(tripo)cleanup=inspectModel(panel.querySelector('.hero'),m,tools.prepareModel)
  return
 }
 const view=m.kind==='text'?(m.type==='letters'?'desk':'shelf'):'wall'
 const gift=m.type==='letters'&&state.rows.find(r=>r.kind==='item'&&r.sourceLetterId===m.id)
 const reply=state.user&&Number.isSafeInteger(m.mailId)&&m.mailId>0
 if(gift)desc+=act(btn('read:'+gift.id,'看看随信的'+esc(gift.title)))
 desc+=post.onMemory(m)
 const controls=[btn('cinema:'+m.id,'从这里放映')]
 if(m.type==='letters'&&reply)controls.push(btn('reply:'+m.mailId,'回信','primary'))
 else controls.push(btn('write:'+m.id,m.type==='letters'?'预览与寄出':'把这份爱告诉你','primary'))
 if(m.who)controls.push(btn('shine:'+m.id,'点亮房间'))
 if(m.kind!=='text'&&!post.canRespond(m))controls.push(btn('later:'+m.id,m.sourceMailId!=null?'补记自己的后来':'后来，我也……'))
 if(m.kind==='text')controls.push(btn('texts','书架文字'))
 if(m.kind==='text'||m.slot!=null)controls.push(btn('visit:'+view,'去看看'))
 if(m.kind!=='text'){
 controls.push(btn('place:'+m.id,m.slot!=null?'拖动换位置':'挂到墙上',''))
 if(m.slot!=null)controls.push(btn('store:'+m.id,'收进收藏箱'))
 }
 if(m.kind==='photo'||m.type==='diary'){
  const [play,share,...other]=controls
  const actions=act(btn('edit:'+m.id,icons.PenLine+'编辑'),play,share)
  const extra='<details class="recordExtras"><summary>更多操作</summary>'+act(...other,btn('delete:'+m.id,'删除','danger'))+'</details>'
  show(m.title,desc+actions+extra)
  panel.classList.add('bindery','recordPage',m.kind==='photo'?'prints':'entries')
  return
 }
 show(m.title,desc+act(...controls)+act(btn('edit:'+m.id,'编辑'),btn('delete:'+m.id,'删除','danger')))
}
async function downloadModel(m){
 const button=(panel.open?panel:$('#single')).querySelector('[data-go^="downloadGLB:"]')
 if(!button||button.disabled||m?.kind!=='item'||m.key!=='tripo')return
 button.disabled=true
 try{await downloadTripo(m.asset)}
 catch(error){if(button.isConnected)toast(error.message||'暂时无法下载 GLB，请稍后再试。')}
 finally{button.disabled=false}
}
function form(m){
 const isNew=!m.id
 bookForm(m,{panel,show,esc,art,moods})
 $('dialog form').onsubmit=async e=>{
 e.preventDefault()
 e.currentTarget.querySelector("button").disabled=true
 const d=Object.fromEntries(new FormData(e.currentTarget))
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(d.when)){e.currentTarget.querySelector('button').disabled=false;return toast('请填写年月，例如 2025-09')}
 if(!d.title.trim())d.title=kind(m)
 if(isNew){
 m.id=uid()
 state.rows.push(m)}
 Object.assign(m,d,{sample:false,mood:d.mood===""?null:Number(d.mood)})
 history=history.filter(s=>!s.startsWith('read:')&&!s.startsWith('edit:'))
 await commit('read:'+m.id,'已保存')
 }
}
function later(m){
 show('后来，我也……','<div class="memoryLine"><span class="pic">'+art(m)+'</span><span>'+esc([m.who,m.title].filter(Boolean).join(' · '))+'<small>'+esc(m.when)+'</small></span></div>'+
   '<article class="pastWords">'+esc(m.story||'')+'</article>'+
   '<form><label>这件小事，后来给你留下了什么习惯？<textarea rows="4" name="now" maxlength="12000" placeholder="今天，我也……">'+esc(m.now)+'</textarea></label>'+
   '<button class="primary submit">记在这段回忆里</button></form>')
 const f=panel.querySelector('form')
 f.onsubmit=async e=>{
  e.preventDefault()
  const text=f.elements.now.value.trim()
  if(text===(m.now||''))return goBack()
  f.querySelector('button').disabled=true
  m.now=text;m.sample=false
  history=history.filter(k=>k!=='read:'+m.id)
  await commit('read:'+m.id,'已记下')
 }
}
function placement(m){
 cleanup=arrangeBoard({selected:m,rows:state.rows,showSamples:!state.user,show,art,esc,btn,notice,changed:()=>commit()})
}
async function commit(to,msg){
 const origin=current
 const writing=save()
 tools.refresh()
 await writing
 if(current!==origin)return
 if(to)route(to)
 if(msg&&current===to&&state.saved)toast(msg)
}
const mailFolders=new Set(['inbox','outbox','far'])
const memory={}
async function keepGift(row){
 if(busy)return
 busy=true
 panel.inert=true
 try{
  const placed=await collectParcel(row)
  tools.door.received(row.sourceParcelId)
  closePage()
  tools.refresh()
  toast(placed.slot==null?'礼物已收进收藏箱':'礼物已摆在'+slots[placed.slot][7])
 }catch(error){
  tools.door.sync()
  toast(error.message)
  throw error
 }finally{panel.inert=false;busy=false}
}
function fitGift(incoming){
 current='fitGift'
 history=[]
 cleanup=keepsakeStudio({panel,show,btn,esc,tools,incoming,
  returnToParcel:()=>route('door:'+incoming.sourceParcelId),
  accept:result=>keepGift(result.placed)})
}
function route(cmd){
 current=cmd
 const [key,id,n]=cmd.split(':'),m=find(id)
 if(post.route(key,id,n))return
 if(key==='letters')return letters.show(id)
 if(['album','diary'].includes(key))return book.draw(key)
 if(key==='list')return list(id)
 if(key==='timeline')return timepiece({rows:ordered(),show,esc,btn,art,kind,notice,memory,syncHands:tools.syncHands})
 if(['box','texts'].includes(key))return list(key)
 if(key==='guide'){
  cleanup=showGuide({panel,show,notice,btn,esc,state})
  return
 }
 if(key==='roomMap'){
  show('房间地图',roomMap({btn,packages:tools.door.list().length}))
  panel.classList.add('atlas','roomPlan')
  return
 }
 if(key==='later'&&m)return later(m)
 if(safety.route(key,id,m))return
 if(key==='door'||key==='unwrap'||key==='practice'){
  const practice=key==='practice'
  cleanup=openParcel({panel,show,door:tools.door,prepareModel:tools.prepareModel,
   keep:keepGift,fit:fitGift,practice,
   back:practice?closePage:()=>history.at(-1)==='gift'?goBack():route('gift')},Number(id),key!=='door')
  return
 }
 if(key==='wrap'){
  const item=id?m:giftDraft
  if(!state.user||!item?.asset)return goBack()
  cleanup=giftWrap({panel,show,esc,toast,done(account){
   if(giftDraft&&!giftDraft.gifting)goBack()
   else closePage()
   toast('礼物已送到 @'+account+' 的小屋门前')
  }},item)
  return
 }
 if(key==='gift'&&!state.user)return giftGate({panel,show,btn})
 if(['add','items','item','dream','gift'].includes(key)){
  const resume=giftDraft
  giftDraft=null
  const gifting=key==='gift'
  cleanup=keepsakeStudio({panel,show,btn,esc,tools,gifting,resume,
   give(item){
    giftDraft={...item,gifting}
    openPage('wrap')
   },
   leaveGift(){
    if(['add','items','item'].includes(history.at(-1)))goBack()
    else route('add')
   },accept({rows,placed}){
   state.rows=rows
   history=[]
   route('kept:'+placed.id)
   save()
   tools.refresh()
  }},key==='dream'||gifting||resume?'dream':id)
  return
 }
 if(key==='new')return form({kind:'text',type:id,title:'',when:today(),mood:0})
 if(key==='kept'&&m?.kind==='item'){
  cleanup=memoryNote({panel,show,btn,esc,notice,tools,finish(){
   history=history.filter(s=>s!=='read:'+m.id)
   route('read:'+m.id)
   commit().then(()=>{
    if(current==='read:'+m.id&&state.saved)toast('已记下')
   })
  }},m,true)
  return
 }
 if(!m){history=[];return list('timeline')}
 if(key==='read'&&m.type==='letters')return letters.show(m.id,true)
 if(key==='read'||key==='details')return read(m)
 if(key==='edit'&&m.kind==='item'){
  cleanup=editObject({panel,show,btn,esc,toast,rows:state.rows,async finish(){
   await commit()
   if(current!==cmd)return
   goBack()
   if(state.saved)toast('已保存')
  }},m)
  return
 }
 if(key==='edit')return form(m)
 if(key==='place')return placement(m)
}
function goBack(){if(history.length)route(history.pop());else closePage()}
export function openPage(cmd){
 if(busy)return
 if(cmd==='new:letters')cmd='write'
 const [k,id]=cmd.split(':'),m=find(id)
 if(k==='downloadGLB')return downloadModel(m)
 // A paper overlay can be dismissed back to the same object and camera.
 const leave=['inspect','shine','cinema','reel','cut','choosePrivate','pairFilm','visit','place','store','items','add','dream','item','gift','door','unwrap','practice']
 tools.pause(!leave.includes(k))
 if(safety.handle(k,id)||post.handle(k,id)||letters.handle(k,id))return
 if(k==='pairFilm'){
  const pairId=Number(cmd.split(':')[2])
  if(!m?.pairs?.some(p=>p.id===pairId))return toast('请重新打开这段回忆')
  closePage();return tools.screening(id,{pairId})
 }
 if(k==='cinema'||k==='reel'||k==='cut'||k==='choosePrivate'){
  closePage()
  return tools.screening(k==='cinema'?id:undefined,{person:k==='cinema'?'':m?.who||'',edit:k==='cut'||k==='choosePrivate',privateOnly:k==='choosePrivate'})
 }
 if(k==='inspect'){
  if(m?.kind!=='item'||m.slot==null)return toast('这件信物没有摆在房间里')
  closePage();return tools.inspect(m)
 }
 if(k==='shine'){
  if(!m)return toast('这段回忆已经不在房间里了')
  closePage();return tools.trace(m)
 }
 if(k==='close')return closePage()
 if(k==='tour'){closePage();return tools.tour()}
 if(k==='back')return goBack()
 if(k==='visit')return tools.visit(id)
 if(k==='random'){
 if(!state.rows.length)return toast('先添加一段回忆吧')
 cmd='read:'+state.rows[Math.floor(Math.random()*state.rows.length)].id
 }
 if(k==='leaf')return book.jump(+id)
 if(k==='turn')return book.turn(+id)
 if(k==='upload'||k==='insert'){
 preferred=k==='upload'&&id!=null?+id:null
 targetPocket=k==='insert'?+id:null
 file.value='';file.click();return
 }
 if(k==='export')return backup()
 if(k==='store'){m.slot=null;history=[];return commit('box','已收入收藏箱')}
 // Mail folders are tabs. Back should leave the mailbox in one step.
 if(current&&current!==cmd&&!(mailFolders.has(current)&&mailFolders.has(cmd)))history.push(current)
 route(cmd)
}
export function init(api){
 tools=api
 initReading()
 preparePhotos(state.user)
 safety=safeguards({panel,btn,show,esc,act,toast,kind,open:openPage,lock(on){
  busy=on
  panel.toggleAttribute('aria-busy',on)
  for(const part of panel.querySelectorAll(':scope > header,:scope > section'))part.inert=on
 },replace(cmd,reset=false){
  if(reset){delete memory.filters;delete memory.search;delete memory.date;preparePhotos(state.user)}
  history=[];book.reset();api.refresh();route(cmd)
 }})
 post=postOffice({show,btn,act,card,toast,refresh:api.refresh,current:()=>current,open:openPage,close:closePage})
 letters=letterReader({show,btn,esc,canReply:m=>!!state.user&&Number.isSafeInteger(m.mailId)&&m.mailId>0,origin:tools.bookOrigin,records:()=>state.rows,notice,reflect:cmd=>{current=cmd}})
 book=reader({show,btn,esc,origin:tools.bookOrigin,records:()=>state.rows,showSamples:!state.user,notice,insert:(files,i)=>{preferred=null;addPhotos(files,i)}})
 document.addEventListener('click',e=>{
 const b=e.target.closest('[data-go]')
 if(b)openPage(b.dataset.go)
 if(e.target===panel&&!busy){
 let r=panel.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePage()
 }})
 panel.oncancel=e=>{e.preventDefault();if(!busy)closePage()}
 file.onchange=()=>addPhotos([...file.files],targetPocket)
 async function addPhotos(list,at){
 if(!list.length||busy)return
 const grid=pockets(state.rows)
 grid.forEach((m,i)=>m.pocket=i)
 let next=at??grid.length,firstAdded,firstId
 busy=true
 let added=0,hung=0
 show('整理照片','<p id="progress">正在准备照片…</p>')
 for(let [i,f] of list.entries()){
 $('#progress').textContent='正在整理第 '+(i+1)+' 张，共 '+list.length+' 张'
 try{
 const image=await compress(f)
 const slot=preferred!=null&&!occupant('photo',preferred)?preferred:free('photo')
 preferred=null
 while(grid[next])next++
 const row={id:uid(),kind:'photo',title:f.name.replace(/\.[^.]+$/,'').slice(0,64)||'照片',image,when:today(),slot,pocket:next}
 if(!added){firstAdded=next;firstId=row.id}
 grid[next++]=row;state.rows.push(row)
 added++;if(slot!=null)hung++
 }catch{}
 }
 if(added)book.locate(firstAdded)
 history=[];busy=false
 await commit(added?'place:'+firstId:'album',added<list.length?'无法读取 '+(list.length-added)+' 张':'')
 if(added&&current==='place:'+firstId){
 const status=$('#moveStatus')
 if(status)status.textContent='已上墙 '+hung+' 张'+(added>hung?' · 收藏箱 '+(added-hung)+' 张':'')+'，可直接拖动'
 }
 }
 if(state.serviceError)toast('账号服务未连接，当前是游客小屋')
}
