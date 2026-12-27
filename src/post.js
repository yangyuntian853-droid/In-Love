import {state,call,flush,uid,today,save} from './store.js'
import {modelIdentity} from './asset-io.js'
import {connected,escapeHTML as esc} from './service.js'
import {slogan} from './brand.js'
import {paper,download} from './letter.js'
import {icons} from './cine-icons.js'
import {catalog} from './data.js'
import {unread} from './objects.js'
import {exchanges} from './echoes.js'
import {draftShelf} from './drafts.js'
import desk from './web/deskplate.webp'
const $=s=>document.querySelector(s)
const people=()=>[...new Set(state.rows.map(m=>m.who).filter(Boolean))]
const safeLink=m=>location.origin+'/#letter='+m.link
const offline='双击项目里的「打开爱里.command」，再用浏览器打开 http://127.0.0.1:4397/，即可使用账号和收信箱。'
const input=(name,label,value='',max=24,extra='')=>'<label>'+label+'<input name="'+name+'" value="'+esc(value)+'" required maxlength="'+max+'" '+extra+'></label>'
const intro=(title,sub)=>'<div class="postHero" style="background-image:linear-gradient(90deg,#26160eee,#321d10a6 55%,#1c140816),url('+desk+')"><h2>'+esc(title)+'</h2><p>'+esc(sub)+'</p></div>'
const demo={id:0,signature:'阿禾',person:'你',item:'camera',body:'你总在合照前跑回镜头里，说拍照的人也要在照片里。\n\n今天和家人去海边，我按下了十秒倒计时，跑过去抱住了妈妈。\n\n谢谢你教会我这件小事。',opened:0}
// The enamel box, brass slot and flowers on the writing desk. The envelope
// slides out of the slot only while the room has unopened mail.
export const postboxArt=fresh=>`<svg class="postboxArt" aria-hidden="true" viewBox="0 0 204 124" stroke="none" fill="none">
 <defs>
  <linearGradient id="postRed" x1=".1" y1="0" x2=".7" y2="1">
   <stop stop-color="#f5764f"/><stop offset=".26" stop-color="#d84530"/><stop offset="1" stop-color="#a5251f"/>
  </linearGradient>
  <linearGradient id="postBrass" x1="0" y1="0" x2=".8" y2="1">
   <stop stop-color="#ffedb1"/><stop offset=".52" stop-color="#eeb76a"/><stop offset="1" stop-color="#b57138"/>
  </linearGradient>
  <g id="postFlower">
   <path fill="#e39634" d="M0-6Q-5-17-8-9L-6-5Q-17-7-12 0L-8 2Q-18 9-7 10L-3 7Q-2 19 4 10L5 6Q17 13 13 4L8 1Q20-3 11-7L6-5Q9-16 1-12Z"/>
   <path fill="#ffd169" d="M0-6Q3-18 6-11L5-4Q16-9 13-2L6 1Q17 5 8 8L3 5Q7 17 0 12L-2 6Q-8 16-9 8L-5 3Q-16 6-12 0L-6-2Q-17-11-5-9Z"/>
   <circle r="5.6" fill="#864527"/><circle cx="-1" cy="-1" r="4" fill="#603a27"/>
  </g>
 </defs>
 <ellipse cx="104" cy="109" rx="84" ry="7" fill="#d9aa6e" opacity=".28"/>
 <g fill="none" stroke="#899167" stroke-width="2">
  <path d="M61 105Q57 61 26 54M79 104Q55 74 57 32M135 108Q145 69 171 69"/>
 </g>
 <path fill="#939c69" d="M51 77Q53 48 36 43Q33 61 51 77M57 94Q39 67 15 76Q24 92 57 94M147 87Q153 72 143 57Q132 71 147 87M151 96Q179 73 192 80Q187 96 151 96"/>
 <path fill="#697f58" d="M57 87Q73 80 64 56Q49 66 57 87M54 105Q34 87 19 99Q33 111 54 105M147 106Q161 85 181 100Q165 109 147 106M150 84Q149 55 166 47Q169 64 150 84"/>
 <use href="#postFlower" transform="translate(26 55) rotate(-15) scale(.82)"/>
 <use href="#postFlower" transform="translate(56 33) rotate(23) scale(1.1)"/>
 <use href="#postFlower" transform="translate(172 67) scale(.76)"/>
 <g transform="rotate(-4 106 65)">
  <path fill="#872920" d="M70 25H139L145 32V105L137 110H70Z"/>
  <rect x="69" y="26" width="67" height="80" rx="4" fill="url(#postRed)"/>
  <rect x="67" y="104" width="71" height="6" rx="2" fill="#87241c"/>
  <path fill="#fa8664" d="M68 104H138V106H68Z"/>
  <path fill="#8e251b" d="M64 30V23L74 13H139L149 23V30Z"/>
  <path fill="#df5030" d="M64 22L74 13H139L149 22Z"/>
  <path fill="#f89063" d="M65 21L74 13H139L135 21Z"/>
  <rect x="64" y="21" width="74" height="8" rx="3" fill="url(#postRed)"/>
  <path d="M68 22H134M72 35V98" stroke="#ffb481" opacity=".7" stroke-width="1.5"/>
  <rect x="76" y="39" width="54" height="12" rx="2" fill="#902b21"/>
  <rect x="76" y="37" width="54" height="12" rx="2" fill="url(#postBrass)"/>
  <rect x="79" y="40" width="48" height="6" rx="1" fill="#4b271a"/>
  <rect x="78" y="56" width="50" height="41" rx="2" fill="#8c261d" stroke="#ee7250"/>
  <rect x="80" y="58" width="46" height="37" rx="1" fill="url(#postRed)"/>
  <text x="103" y="78" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-size="12" letter-spacing="1" fill="#ffebba">POST</text>
  <circle cx="103" cy="88" r="3.3" fill="#91291b"/><circle cx="103" cy="87" r="2.8" fill="url(#postBrass)"/>
  ${fresh?'<g><path d="M84 43H123L116 61H77Z" fill="#873024" opacity=".32"/><path d="M83 43H122L111 58H72Z" fill="#fff6df"/><path d="M73 57L99 49L110 57M83 43L96 52L121 43" fill="none" stroke="#d6aa6e" stroke-width="1"/><circle cx="96" cy="51" r="3.3" fill="#ad3320"/></g>':''}
 </g>
 <path fill="#cf8c49" d="M144 8Q146 15 151 15Q146 16 144 22Q143 16 138 15Q143 15 144 8M32 27Q32 31 36 32Q32 33 32 37Q31 33 28 32Q31 31 32 27M182 39L184 43L188 45L184 46L182 51L181 46L177 45L181 43Z"/>
</svg>`
export function postOffice({show,btn,act,toast,card,refresh,current,open,close}){
 let inbox=[demo],outbox=[],draft,blocked=false,editing=false
 const user=state.user
 const drafts=draftShelf(user)
 const identity=$('#identity'),post=$('#post')
 const echo=exchanges({show,btn,act,toast,refresh,current,open,close,sync,inbox:()=>inbox,outbox:()=>outbox})
 const routeNames=['account','login','join','profile','people','person','write','dear','resume','replyTo','review','inbox','outbox','far','received','sent']
 const menu=(cmd,title,desc,icon)=>btn(cmd,icons[icon]+'<span><strong>'+esc(title)+'</strong><small>'+esc(desc)+'</small></span>'+icons.ChevronRight,'postRow')
 function update(){
  identity.innerHTML=icons.Heart+'<span>'+esc(user?.nick||'我的小屋')+'</span>'
  identity.ariaLabel=user?'我的小屋，'+user.nick:'我的小屋，登录或注册'
  post.innerHTML=icons.Mail
  const count=inbox.filter(m=>!m.opened).length
  const fresh=count>0
  post.dataset.unread=String(count)
  post.classList.toggle('fresh',fresh)
  post.ariaLabel=fresh?'收信箱，有未读'+(user?'来信':'示例信'):'收信箱'
  unread(fresh)
 }
 let loadVersion=0
 async function sync(){
  if(user){
   const version=++loadVersion
   const result=await call('mail',{omitImages:true})
   if(version!==loadVersion)return
   echo.setLights(result.lamps||[])
   inbox=result.inbox;outbox=result.outbox
  }
  update()
 }
 function status(){
  update()
  identity.classList.toggle('saveError',!!state.error)
 }
 if(user){
  inbox=[]
  sync().then(refresh).catch(e=>toast(e.message))
  window.addEventListener('saved',status)
  window.addEventListener('focus',()=>{if(!document.body.dataset.movie)sync().then(refresh).catch(()=>{})})
 }
 update()
 const profileFields=()=>input('nick','昵称 · 也是寄信时的署名',user?.nick,16)+input('room','小屋名字',user?.room||'我的回忆小屋')
 const gate=()=>connected&&!state.serviceError?act(btn('join','创建我的小屋','primary'),btn('login','已有账号，登录')):'<p class="fine">'+esc(state.serviceError||offline)+'</p>'
 function account(){
  const about=user?'@'+user.account+'　·　'+(state.error|| (state.pending?'保存中':'已保存至本机账号')):state.error||'游客体验 · 回忆保存在此浏览器'
  show('我的小屋',intro(user?.room||'后来，我也像你那样去爱',slogan)+'<p class="profileLine">'+esc(about)+'</p>'+
   (user?'':gate())+
   '<div class="postList">'+menu('people','爱的来处',people().length+' 个名字，'+state.rows.length+' 段回忆','Heart')+
   menu('inbox','爱的回音',user?'读一读别人写给你的信':'拆开一封示例来信','Mail')+
   menu('write','把爱说给你听',drafts.all().length?'续写草稿，或另写一封信':'把那件一直记得的小事写下来','PenLine')+'</div>'+
   act(...(user?[btn('profile','修改资料')]:[]),btn('settings','设置与备份'),...(user?[btn('signout','退出登录')]:[])))
 }
 function form(title,html,submit,next){
  show(title,'<form class="postForm">'+html+'<p role="alert"></p><button type="submit" class="primary submit">'+submit+'</button></form>')
  const f=$('.postForm')
  f.onsubmit=async e=>{
   e.preventDefault()
   if(blocked)return
   const b=f.querySelector('[type=submit]')
   b.disabled=blocked=true
   try{await next(Object.fromEntries(new FormData(f)))}
   catch(e){f.querySelector('[role=alert]').textContent=e.message}
   finally{blocked=b.disabled=false}
  }
  return f
 }
 function auth(join,next){
  const existing=state.rows.filter(m=>!m.sample)
  const copy=existing.length?'<label class="check"><input type="checkbox" name="carry">复制我的 '+existing.length+' 段游客回忆（含照片、信件）</label><small>原件仍在游客小屋。共用电脑请注意隐私。</small>':''
  form(join?'创建我的小屋':'欢迎回家',
   input('account','账号 · 3 至 24 位字母、数字或下划线','',24,'minlength="3" pattern="[a-zA-Z0-9_]{3,24}" autocomplete="username"')+
   input('password','密码 · 至少 8 位','',128,'type="password" minlength="8" autocomplete="'+(join?'new':'current')+'-password"')+
   (join?profileFields()+'<small>书架和相框都留好了空位。示例回忆会留在游客小屋。</small>'+copy:'')+
   '<small>账号仅用于这台电脑上的小屋服务。请使用独立的测试密码。</small>',join?'领取小屋钥匙':'回到我的小屋',async d=>{
    if(join){
     d.rows=d.carry?existing:[]
     if(d.rows.some(m=>m.key==='tripo'))d.guest=modelIdentity().guest
    }
    await flush()
    if(state.dirty)throw Error('游客回忆尚未保存，请先重试或导出备份。')
    await call(join?'join':'login',d)
    if(next==='gift')history.replaceState(null,'','#gift')
    location.reload()
   })
 }
 function draftList(items){
  return '<div class="draftList">'+items.map(d=>menu('resume:'+d.id,'续写 · '+(d.person.trim()||'一封信'),d.body.trim().slice(0,38)||'等你写下第一句话','PenLine')).join('')+'</div>'
 }
 function compose(){
  const source=state.rows.find(m=>m.id===draft.memoryId)
  const gift=draft.item&&Object.hasOwn(catalog,draft.item)?'<label class="check"><input name="gift" type="checkbox" '+(draft.gift?'checked':'')+'>随信附上「'+esc(catalog[draft.item][0])+'」</label>':''
  const context=source?'<small class="letterSource">'+icons.BookOpen+esc([source.title,source.when].filter(Boolean).join('　·　'))+'</small>':''
  const f=form('写一封信',input('person','写给',draft.person,64,'placeholder="想起了谁？"')+
   context+'<label>那件我一直记得的小事<textarea name="body" rows="5" required maxlength="25000" placeholder="小时候，你总是……后来，我也……">'+esc(draft.body)+'</textarea></label>'+
   '<div class="loveTools">'+btn('love',icons.Heart+'在信末写上「我爱你」','appendLove')+gift+'</div>'+
   '<div class="draftStatus"><small role="status"></small>'+btn('discard','丢弃草稿','danger')+'</div>','预览这封信',d=>{
    if(!d.person.trim()||!d.body.trim())throw Error('请写下称呼和想说的话')
    if(d.person.length>64||d.body.length>25000)throw Error('称呼最多 64 字，正文最多 25000 字')
    Object.assign(draft,{person:d.person.trim(),body:d.body.trim(),signature:user?.nick||'我',gift:!!d.gift})
    drafts.put(draft)
    open('review')
   })
  f.classList.add('writeLetter')
  $('#panel').classList.add('mailbox','mailPage')
  const status=f.querySelector('[role=status]'),discard=f.querySelector('[data-go="discard"]')
  discard.hidden=!drafts.get(draft.id)
  status.textContent=drafts.temporary(draft.id)?'只能暂存于本页，关闭前请保存':discard.hidden?'自动存入本浏览器的草稿':'已恢复本浏览器的草稿'
  f.oninput=()=>{
   const {person,body,gift}=f.elements
   Object.assign(draft,{person:person.value,body:body.value,gift:!!gift?.checked})
   const saved=drafts.put(draft)
   discard.hidden=false
   const statusText=saved?'草稿已存于本浏览器':'只能暂存于本页，关闭前请保存'
   if(status.textContent!==statusText)status.textContent=statusText
  }
 }
 function startLetter(k,id){
  if(editing&&draft){editing=false;return compose()}
  if(k==='resume'){
   const saved=drafts.get(id)
   if(!saved)return mailbox('far')
   draft={...saved}
   return compose()
  }
  const row=state.rows.find(r=>r.id===id)
  const selected=k==='write'?row:null
  const reply=k==='replyTo'?inbox.find(m=>m.id===+id):null
  if(k==='replyTo'&&!reply)return mailbox('inbox')
  const item=selected?.kind==='item'&&!['custom','tripo'].includes(selected.key)?selected.key:selected?.giftItem
  draft={id:uid(),origin:current(),person:reply?.signature||row?.who||'',
   body:[selected?.story,selected?.now].filter(Boolean).join('\n\n'),reply:reply?.author,
   item,gift:!!item,giftSource:selected?.giftSource,original:selected?.type==='letters'?selected.id:null,memoryId:selected?.id}
  const pending=drafts.all().filter(d=>(k==='write'&&!id)||d.origin===current())
  if(!pending.length)return compose()
  show('还没写完的信','<p>草稿只留在这个浏览器里。另写一封也会保留之前的草稿。</p>'+
   act(btn('fresh',selected?'从「'+esc(selected.title)+'」重新写':'另写一封','primary'))+draftList(pending))
  $('#panel').classList.add('mailbox','mailPage')
 }
 function fromFilm({person,body,memoryId}){
  const m=state.rows.find(r=>r.id===memoryId)
  const d={id:uid(),person:person||'',body:body||'',origin:'film',memoryId,item:m?.kind==='item'&&!['custom','tripo'].includes(m.key)?m.key:null,gift:false}
  drafts.put(d)
  open('resume:'+d.id)
 }
 function review(){
  const letter={...draft,item:draft.gift?draft.item:null}
  const options=user?'<label>对方的小屋账号<input name="target" value="'+esc(draft.reply)+'" maxlength="24" placeholder="填写账号后，投进对方的红邮箱"></label>'+act(btn('direct','投进邮箱','primary'),btn('share','生成阅读链接'))+
    '<small>链接仅限本机浏览器体验。拿到链接的人都能读，可在「寄出的信」中停用。</small>':
    '<p>登录后可投递至本机账号，或生成阅读链接。游客可先留在书桌，注册时一并带入。</p>'
  show('见字如面',paper(letter)+act(btn('back','修改'),btn('keep','留在书桌 · 不寄出','primary'))+
   (drafts.temporary(draft.id)?'<small class="warn">草稿只能暂存于本页，关闭前请保存。</small>':'')+
   '<details class="delivery"><summary>交给对方</summary>'+options+
   act(btn('downloadLetter','导出单封信'))+'<small>只包含上方的文字和选中的信物。下载后可自行转交，拿到文件的人都可以离线拆阅。</small></details>')
  $('#panel').classList.add('mailbox','mailPage')
 }
 function letterRow(m,incoming){
  const fresh=incoming&&!m.opened
  const title=echo.messages(m,incoming)||(incoming?m.signature+' 写给你':'致 '+m.person)
  const note=!user?(m.kind?m.kind==='invite'?'示例邀请 · 那天，在我这边':'游客示例 · 仅在本页':'示例信'):
   incoming?'来自 @'+m.author:m.link?'阅读链接可用':'已投递至 @'+m.target
  const gift=m.item&&!m.kind&&Object.hasOwn(catalog,m.item)?' · 随信附上'+catalog[m.item][0]:''
  const date=m.created?'<time>'+new Date(m.created).toLocaleDateString('zh-CN')+'</time>':''
  return btn((incoming?'received:':'sent:')+m.id,
   '<span class="mailFold" aria-hidden="true"><i></i></span><span class="mailText"><strong>'+esc(title)+'</strong><small>'+esc(note+gift)+'</small></span>'+
   '<span class="mailWhen">'+(fresh?'<b>未读</b>':'')+date+'</span>'+icons.ChevronRight,
   'mailRow '+(fresh?'sealed':incoming?'opened':'posted'))
 }
 function mailbox(k){
  const incoming=k==='inbox',priv=k==='far'
  const fresh=inbox.filter(m=>!m.opened).length
  const tabs=[['inbox','收到的信'],['outbox','寄出的信'],['far','未寄出']]
  const nav='<div class="mailTabs" role="group" aria-label="信件分类">'+tabs.map(([name,label])=>btn(name,label)).join('')+'</div>'
  const caption=priv?'有些想念，写下来就好。':!incoming?'每次寄出，都在这里留一份原文。':
   fresh?'有 '+fresh+' 封'+(user?'新信':'示例信')+'等你拆开。':'见字如面。'
  let body=''
  if(priv){
   const local=state.rows.filter(m=>m.type==='letters'&&m.far).reverse()
   const pending=drafts.all()
   if(pending.length)body+='<h4>草稿 · 仅在本浏览器</h4>'+draftList(pending)
   body+=local.length?'<h4>留在书桌的信</h4>'+local.map(card).join(''):
    '<p class="empty">写完一封信，选「留在书桌」就能把它收在这里。</p>'
  }else{
   const messages=incoming?inbox:outbox
   if(incoming)body+=echo.mailboxLight()
   body+=messages.length?messages.map(m=>letterRow(m,incoming)).join(''):
    '<p class="empty">'+(incoming?'还没有来信。':'你还没有寄出过信。')+'</p>'
   if(!user)body+='<div class="mailGuest">'+(connected&&!state.serviceError?
    '<span>登录后可与本机的其他小屋通信</span>'+btn('login','登录')+btn('join','创建我的小屋'):gate())+'</div>'
  }
  const footer='<div class="mailFoot">'+btn('letters',icons.BookOpen+'书桌上的信')+
   (user&&!priv?btn('reloadMail',icons.RotateCcw+'刷新'):'')+btn('write',icons.PenLine+'写一封信','primary')+'</div>'
  const panel=$('#panel')
  const sameFolder=panel.open&&panel.classList.contains('mailHome')&&panel.querySelector('.mailTabs [aria-current]')?.dataset.go===k
  const scroll=sameFolder?panel.querySelector('section').scrollTop:0
  const focus=sameFolder&&panel.contains(document.activeElement)?document.activeElement.dataset.go:null
  show('红邮箱',nav+body+footer)
  panel.classList.add('mailbox','mailHome')
  const section=panel.querySelector('section')
  panel.querySelector('h1').insertAdjacentHTML('beforeend','<span aria-hidden="true">'+caption+'</span>')
  panel.querySelector('.close').insertAdjacentHTML('beforebegin',postboxArt(fresh))
  section.before(section.querySelector('.mailTabs'))
  section.after(section.querySelector('.mailFoot'))
  panel.querySelector('.mailTabs [data-go="'+k+'"]').setAttribute('aria-current','page')
  section.scrollTop=scroll
  if(focus)panel.querySelector('[data-go="'+CSS.escape(focus)+'"]')?.focus({preventScroll:true})
 }
 function read(k,id){
  const incoming=k==='received',m=(incoming?inbox:outbox).find(m=>m.id===+id)
  if(!m)return mailbox(incoming?'inbox':'outbox')
  if(incoming&&!m.opened){
   m.opened=1;update();refresh()
   if(user)call('read',{id:m.id}).catch(()=>{m.opened=0;update()})
  }
  if(m.kind)return echo.read(m,incoming)
  const collected=incoming&&state.rows.find(r=>r.mailId===m.id&&r.type==='letters')
  const gift=collected&&state.rows.find(r=>r.sourceLetterId===collected.id)
  const controls=incoming?act(collected?btn('read:'+collected.id,'读书桌上的信'):btn('collect:'+id,'放到书桌上','primary'),
   ...(gift?[btn('read:'+gift.id,'看随信的「'+esc(gift.title)+'」')]:[]),...(user?[btn('reply:'+id,'回信')]:[])):
   m.link?'<label>阅读链接 · 仅限本机<input readonly value="'+esc(safeLink(m))+'"></label>'+act(btn('copy','复制链接','primary'),btn('revoke:'+id,'停用链接','danger')):act(btn('outbox','查看寄出的信'))
  show(incoming?user?'收到的信':'示例来信':'致 '+m.person,paper(m)+echo.extra(m,incoming)+controls)
  $('#panel').classList.add('mailbox','mailPage')
 }
 function route(k,id,n){
  if(echo.route(k,id,n))return true
  if(!routeNames.includes(k))return false
  if(k==='account')account()
  if(k==='join'||k==='login')auth(k==='join',id)
  if(k==='profile')form('小屋与署名',profileFields(),'保存',async d=>{
   await call('profile',d);user.nick=d.nick.trim();user.room=d.room.trim();update();open('account')
  })
  if(k==='people')show('爱的来处','<p class="postNote">'+slogan+'</p><div class="personList">'+(people().map((name,i)=>{
   const rows=state.rows.filter(m=>m.who===name)
   return menu('person:'+i,name,rows.length+' 段 · '+rows.slice(0,2).map(m=>m.title).join('、'),'Heart')
  }).join('')||'<p>添加回忆后，这里会出现你写下的人。</p>')+'</div>')
  if(k==='person'){
   const name=people()[+id],rows=state.rows.filter(m=>m.who===name).sort((a,b)=>b.when.localeCompare(a.when))
   if(!name||!rows.length)return route('people')
   const first=rows[0].id
   show(name,'<div class="personActions">'+btn('shine:'+first,icons.Heart+'点亮房间','primary')+
    btn('reel:'+first,icons.Projector+'放映胶卷')+'</div>'+
    '<p class="postNote">想讲给你听的，是哪一件小事？</p>'+
    rows.map(m=>'<div class="memoryChoice">'+card(m)+btn('write:'+m.id,icons.PenLine+'从这里写')+'</div>').join('')+
    act(btn('dear:'+first,'写给'+esc(name)),btn('cut:'+first,'挑选胶片')))
  }
  if(['write','dear','resume','replyTo'].includes(k))startLetter(k,id)
  if(k==='review')review()
  if(['inbox','outbox','far'].includes(k)){
   mailbox(k)
   if(user&&k!=='far')sync().then(()=>{if(current()===k)mailbox(k);refresh()}).catch(e=>toast(e.message))
  }
  if(k==='received'||k==='sent')read(k,id)
  return true
 }
 async function action(k,id){
  if(blocked)return
  blocked=true
  try{
   if(k==='signout'){
    await flush()
    if(!state.saved&&!confirm('尚未保存的修改将会丢失。已导出备份，仍要退出吗？'))return
    await call('logout');state.saved=true;state.dirty=false;location.reload()
   }
   if(k==='downloadLetter')download({...draft,item:draft.gift?draft.item:null})
   if(k==='fresh')compose()
   if(k==='discard'&&draft&&confirm('丢弃这封草稿？其他的信和原来的回忆都会保留。')){
    if(!drafts.remove(draft.id))toast('无法清除本浏览器的草稿，请检查存储权限')
    else {draft=null;close();open('far')}
   }
   if(k==='love'){
    const t=$('.postForm textarea')
    if(!/我爱你[。！!]?$/u.test(t.value.trim())){
     const text=[t.value.trimEnd(),'我爱你。'].filter(Boolean).join('\n\n')
     if(text.length>t.maxLength)return toast('正文已满，先留几格给「我爱你」吧')
     t.value=text;t.dispatchEvent(new Event('input',{bubbles:true}))
    }
    t.focus();t.scrollTop=t.scrollHeight
   }
   if(k==='reloadMail'){const page=current();await sync();if(current()===page)mailbox(page);refresh()}
   if(k==='reply'){
    if(user&&!inbox.some(m=>m.id===+id))await sync()
    if(!user||!inbox.some(m=>m.id===+id))return toast('找不到对应的来信，请从红邮箱打开原信')
    open('replyTo:'+id)
   }
   if(k==='keep'||k==='collect'){
    const received=k==='collect',m=received?inbox.find(m=>m.id===+id):draft
    if(!m)return toast('找不到这封信，请重新打开')
    if(received&&state.rows.some(r=>r.mailId===m.id))return toast('这封信已经在书桌上了')
    const who=received?m.signature:m.person
    const row={id:uid(),kind:'text',type:'letters',title:(received?'来自 ':'致 ')+who,who,when:today(),story:m.body,mood:0}
    if(received){
     row.mailId=m.id;row.sample=!user
     if(m.item){
      const existing=state.rows.find(r=>r.kind==='item'&&r.sourceMailId===m.id)
      if(existing)existing.sourceLetterId=row.id
      else state.rows.push({...row,id:uid(),kind:'item',type:undefined,key:m.item,title:catalog[m.item][0],color:catalog[m.item][2],slot:null,mailId:undefined,sourceLetterId:row.id,sourceMailId:m.id})
     }
    }else{
     row.unsent=row.far=true
     if(m.gift){
      row.giftItem=m.item
      row.giftSource=state.rows.find(r=>r.kind==='item'&&r.key===m.item&&r.id===(m.giftSource||m.memoryId))?.id
     }
    }
    const previous=!received&&state.rows.find(r=>r.id===m.original&&!r.sample&&r.mailId==null&&r.story===row.story&&r.who===who)
    if(previous){previous.far=true;previous.giftItem=row.giftItem;previous.giftSource=row.giftSource;row.id=previous.id}
    else state.rows.push(row)
    await save();refresh()
    if(!received&&state.saved)drafts.remove(m.id)
    close();open('read:'+row.id)
    toast(state.saved?received?m.item?'信已放在书桌，随信物件已收进收藏箱':'信已放在书桌上':'信已收进书桌抽屉，没有寄出':state.error||'请先导出备份')
   }
   if(k==='direct'||k==='share'){
    const target=$('.delivery input').value.trim().replace(/^@/,'')
    if(k==='direct'&&!target)return toast('请先填写收信人的小屋账号')
    if(!confirm(k==='direct'?'确认把预览中的信投给 @'+target+'？投递后无法撤回。':'确认生成阅读链接？任何获得链接并能访问本机服务的人都可阅读这封信。'))return
    const letter=draft
    const source=k==='direct'&&letter.gift&&state.rows.find(m=>m.kind==='item'&&m.id===(letter.giftSource||letter.memoryId)&&m.key===letter.item)
    if(source){await flush();if(!state.saved||state.dirty)throw Error('请先保存这件信物再寄出')}
    const result=await call('post',{method:k==='direct'?'direct':'link',target,person:letter.person,body:letter.body,
     item:letter.gift?letter.item:null,...(source?{sourceId:source.id,rev:user.rev}:{})})
    drafts.remove(letter.id)
    const original=state.rows.find(m=>m.id===letter.original&&m.far&&m.who===letter.person&&m.story===letter.body)
    if(original){original.far=false;original.unsent=false;await save()}
    close();await sync();open('sent:'+result.id)
    if(!result.link)toast('已投进对方的红邮箱')
   }
   if(k==='copy'){
    const field=$('#panel input[readonly]')
    field.select()
    try{await navigator.clipboard.writeText(field.value);toast('阅读链接已复制')}catch{toast('链接已选中，请手动复制')}
   }
   if(k==='revoke'&&confirm('停用后，原链接将失效，这封信也会从寄件箱移除。')){
    await call('revoke',{id:+id});await sync();close();open('outbox')
   }
  }catch(e){toast(e.message)}
  finally{blocked=false}
 }
 const actions=['downloadLetter','signout','love','reloadMail','reply','keep','fresh','discard','collect','direct','share','copy','revoke']
 return {route,fromFilm,onMemory:echo.onMemory,canRespond:echo.canRespond,handle(k,id){
  if(actions.includes(k)){action(k,id);return true}
  editing=k==='back'&&current()==='review'
  return false
 }}
}
