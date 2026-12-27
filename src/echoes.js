import {state,call,flush,save,uid,today,compress} from './store.js'
import {escapeHTML as esc} from './service.js'
import {setLetterLight} from './objects.js'
import {snapshot,collectedPair,collectPair,matchSource} from './echo-data.js'
import {icons} from './cine-icons.js'
import {catalog} from './data.js'
import props from './props.json'
import lake from './web/lake.webp'
import {draftShelf} from './drafts.js'

const later='后来，我也这样了',photo='那天，在我这边'
const lamp='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 13h18L16 3H8zM12 13v8M7 21h10M18 13v4"/></svg>'
const flip='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9c3-6 15-6 18 0m0-5v5h-5M3 15c3 6 15 6 18 0M3 20v-5h5"/></svg>'
const samplePhoto={id:-1,kind:'invite',signature:'阿禾',body:'',opened:1}
const title=m=>m.kind==='later'?later:photo
const demoHint='<small class="echoNote">游客示例 · 只在这里体验，不会寄给任何人。</small>'
const panel=document.querySelector('#panel')
const picture=image=>'<img alt="那天的照片" src="'+esc(image)+'">'
const print=image=>'<figure class="echoPrint">'+picture(image)+'</figure>'
const token=key=>'<img class="echoToken" alt="'+esc(catalog[key][0])+'" src="'+props[key]+'">'
const find=id=>state.rows.find(r=>r.id===id)
const busyMessage='小屋还没保存好，请先重试保存。'

export function exchanges({open,close,show,btn,act,toast,refresh,current,sync,inbox,outbox}){
 const user=state.user
 const drafts=draftShelf(user,'echoes',d=>typeof d.body==='string'&&typeof d.target==='string')
 const mail=id=>inbox().find(m=>m.id===Number(id))
 const preview=()=>!user
 let lights=[],loading,photoCache
 const beacon=document.createElement('button')
 beacon.dataset.go='lamps';beacon.id='echoLamp';beacon.hidden=true
 beacon.innerHTML=lamp+'<span>有人为你留灯</span>'
 beacon.ariaLabel='有人为你留了一盏灯'
 document.querySelector('#brand').append(beacon)
 function setLights(next){
  lights=next
  beacon.hidden=!lights.length
  setLetterLight(!!lights.length)
 }
 function mailboxLight(){
  return lights.length?btn('lamps',lamp+'有人为你留了一盏灯'+icons.ChevronRight,'echoLink litLink'):''
 }
 function messages(m,incoming){
  if(!m.kind)return
  const line=m.kind==='invite'?'邀你写下照片的另一面':m.kind==='photo'?'写下了照片的另一面':'寄来了「后来」'
  return incoming?m.signature+line:title(m)+' · 致 '+m.target
 }
 function extra(m,incoming){
  const buttons=[]
  if(m.replyId)buttons.push(btn((incoming?'sent:':'received:')+m.replyId,icons.BookOpen+'读两个人的故事'))
  else if(incoming&&m.item)buttons.push(btn('answer:'+m.id,icons.PenLine+later))
  if(incoming)buttons.push(m.lit?'<small class="litNote">'+lamp+'已为这封信留过灯</small>':btn('light:'+m.id,lamp+'为你留一盏灯'))
  return buttons.length?'<div class="mailEcho">'+buttons.join('')+'</div>':''
 }
 function giftLetter(m){
  if(m.kind!=='item'||!Number.isSafeInteger(m.sourceMailId))return
  const letter=mail(m.sourceMailId)
  return letter?.item===m.key&&!letter.kind?letter:undefined
 }
 const canRespond=m=>{
  const original=giftLetter(m)
  return !!original&&!original.replyId
 }
 function onMemory(m){
  const links=[]
  const link=(cmd,name,icon)=>links.push(btn(cmd,icon+'<span>'+esc(name)+'</span>'+icons.ChevronRight,'echoLink'))
  const orig=giftLetter(m)
  if(orig&&!m.pairs?.some(p=>p.id===orig.replyId)){
   if(orig.replyId)link('sent:'+orig.replyId,'重读我寄出的「后来」',icons.Mail)
   else link('answer:'+orig.id,later,icons.PenLine)
  }
  for(const p of m.pairs||[])link('together:'+m.id+':'+p.id,title(p)+' · '+p.firstBy+' 与 '+p.secondBy,flip)
  for(const message of inbox()){
   if(message.sourceId===m.id&&message.parentId&&!collectedPair(state.rows,snapshot(message)))
    link('received:'+message.id,message.signature+' 的回信 · '+title(message),icons.Mail)
  }
  if(m.kind==='photo')link('invite:'+m.id,'那天，在我这边 · 邀请写另一面',icons.MessageCircleHeart)
  if(m.type==='letters'&&Number.isSafeInteger(m.mailId)&&mail(m.mailId)&&!mail(m.mailId).kind&&!mail(m.mailId).lit)link('light:'+m.mailId,'为你留一盏灯',lamp)
  return links.join('')
 }
 async function photoOf(m){
  if(preview())return lake
  const key=m.parentId||m.id
  if(photoCache?.key===key)return photoCache.image
  const {image}=await call('mailphoto',{id:m.id})
  photoCache={key,image}
  return image
 }
 function photoPage(m,render){
  const page=current()
  show(photo,'<p role="status">正在取出照片…</p>')
  const marker=panel.querySelector('section')
  photoOf(m).then(image=>{
   if(current()===page&&marker.isConnected)render(image)
  }).catch(e=>{
   if(marker.isConnected)show(photo,'<p class="warn">'+esc(e.message)+'</p>'+act(btn(page,'重试')))
  })
 }
 // One write per click. Closing a dialog while a request is in flight never
 // pulls a reader back out of the room.
 async function perform(button,task){
  if(loading)return
  loading=button;button.disabled=true
  try{await task(()=>button.isConnected)}
  catch(e){
   if(button.isConnected)toast(e.message)
   if(e.status===409)sync().catch(()=>{})
  }finally{button.disabled=false;loading=null}
 }
 function editor({source,original,image}){
  const inviting=!!source,isPhoto=!!image
  if(inviting&&!user){
   show(photo,print(image)+'<p class="postNote">选一位也记得那天的人。你们分别写好，再翻看对方记得的那一面。</p>'+
    act(btn('account','登录或注册','primary'),btn('received:-1','体验示例邀请')))
   return
  }
  const row=!isPhoto&&state.rows.find(r=>r.kind==='item'&&r.sourceMailId===original.id&&r.key===original.item)
  const id=inviting?'invite_'+source.id:'reply_'+(original.id<0?'sample':original.id)
  const draft=drafts.get(id)
  const to=inviting?'':original.signature+(original.author?' @'+original.author:'')
  const intro=inviting?'只寄这张照片和下方新写的文字。对方写完自己的那一面，才能读到你的。':
   isPhoto?original.signature+'寄来一张照片。写下你记得的那天，寄回后就能翻看对方的那一面。':
   '最近哪一刻，你发现自己也做了同一件小事？'
  show(isPhoto?photo:later,(isPhoto?print(image):
    '<div class="echoPast">'+token(original.item)+'<div><strong>'+esc(original.signature)+'的来信</strong><p>'+esc(original.body)+'</p></div></div>')+
   '<p class="postNote">'+esc(intro)+'</p><form class="postForm writeLetter echoForm">'+
   (inviting?'<label>邀请谁一起回忆？<input name="target" required maxlength="25" autocomplete="off" value="'+esc(draft?.target)+'" placeholder="对方的小屋账号"></label>':'')+
   '<label>'+(isPhoto?'那天，我记得……':'后来，我也……')+
   '<textarea name="body" required maxlength="12000" rows="4" placeholder="'+(isPhoto?'照片里没拍到的是……':'有一天，我发现自己也和你一样……')+'">'+esc(draft?.body??row?.now??'')+'</textarea></label>'+
   (preview()?demoHint:'<small class="echoNote">'+esc(inviting?'只邀请本机小屋账号。':'只把上面写的这段话署名寄给 '+to+'。每封信可以回应一次。')+'</small>')+
   '<div class="actions">'+(!isPhoto?'<button type="button" class="privateLater">只留在小屋</button>':'')+
   '<button type="submit" class="primary">'+(preview()?'查看示例回音':inviting?'寄出照片邀请':'寄回给'+esc(original.signature))+'</button></div>'+
   '<small role="status">'+(draft?'已恢复这台设备上的草稿':'未寄出的文字仅暂存在此浏览器')+'</small></form>')
  const form=panel.querySelector('.echoForm'),body=form.elements.body,submit=form.querySelector('[type=submit]')
  const target=()=>form.elements.target?.value.trim().replace(/^@/,'')||''
  form.oninput=()=>{
   const saved=drafts.put({id,body:body.value,target:target()})
   form.querySelector('[role=status]').textContent=saved?'已在此浏览器暂存，重新打开可续写':'草稿只能暂存在此页'
  }
  const local=form.querySelector('.privateLater')
  if(local){
   local.onclick=()=>perform(local,async active=>{
    if(!body.value.trim())throw Error('先写下一件小事吧')
    if(row?.now&&body.value.trim()!==row.now&&!confirm('用这段话更新这件信物上原有的「后来」？'))return
    const gift=row||makeGift(original)
    gift.now=body.value.trim();gift.sample=false
    await save();refresh()
    if(!state.saved)throw Error(state.error||busyMessage)
    drafts.remove(id)
    if(active()){close();open('read:'+gift.id);toast('已记在信物里，没有寄出')}
   })
  }
  form.onsubmit=e=>{
   e.preventDefault()
   perform(submit,async active=>{
    const text=body.value.trim(),account=target()
    if(!text)throw Error('请写下你记得的事')
    if(inviting&&!account)throw Error('请填写对方的小屋账号')
    const name=inviting?'@'+account:to
    if(user&&!confirm('确认把'+(inviting?'这张照片和':'')+'刚写的文字署名寄给 '+name+'？寄出后无法撤回。'))return
    let result
    if(inviting){
     await flush()
     if(!active())return
     if(!state.saved||state.dirty||find(source.id)?.image!==image)throw Error(busyMessage)
     result=await call('invite',{target:account,sourceId:source.id,body:text,rev:state.user.rev})
    }else if(user)result=await call('respond',{id:original.id,body:text})
    else result=sampleReply(original,text)
    drafts.remove(id)
    try{await sync()}catch{if(active()){close();toast('已寄出，稍后可刷新红邮箱查看')}return}
    if(active()){close();open('sent:'+result.id);if(user)toast(inviting?'已把照片邀请投进红邮箱':'已寄回你的故事')}
   })
  }
 }
 function makeGift(m){
  const r=state.rows.find(r=>r.sourceMailId===m.id&&r.kind==='item'&&r.key===m.item)
  if(r)return r
  const gift={id:uid(),kind:'item',when:today(),key:m.item,title:catalog[m.item][0],
   color:catalog[m.item][2],story:m.body,who:m.signature,slot:null,sourceMailId:m.id,
   sourceLetterId:state.rows.find(row=>row.mailId===m.id&&row.type==='letters')?.id}
  state.rows.push(gift)
  return gift
 }
 function sampleReply(m,text){
  const picture=m.kind==='invite'
  const result={kind:picture?'photo':'later',id:Date.now()*2+(picture?1:0),
   parentId:m.id,first:picture?'风太大了。你站在湖边替我按着帽子，我就这样拍下了这张照片。':m.body,
   firstBy:m.signature,signature:'我',target:m.signature,body:text,created:Date.now(),item:m.item}
  m.replyId=result.id
  outbox().unshift(result)
  return result
 }
 function answer(m){
  if(!m)return show('红邮箱','<p>找不到原来的信，请重新打开收信箱。</p>'+act(btn('inbox','收信箱')))
  if(m.replyId)return read(outbox().find(r=>r.id===m.replyId),false)
  if(m.kind==='invite')return photoPage(m,image=>editor({original:m,image}))
  editor({original:m})
 }
 function read(m,incoming){
  if(!m)return show('红邮箱','<p>请重新打开红邮箱。</p>'+act(btn('inbox','收信箱')))
  if(m.kind==='invite'){
   if(m.replyId){
    const reply=(incoming?outbox():inbox()).find(r=>r.id===m.replyId)
    if(reply)return read(reply,!incoming)
   }
   if(incoming)return answer(m)
   return photoPage(m,image=>show(photo,print(image)+'<h4>我寄给 @'+esc(m.target)+' 的那一面</h4><article>'+esc(m.body)+'</article><p>等对方也写下那一天，你们就能翻看彼此的回忆。</p>'+act(btn('outbox','寄出的信'))))
  }
  const display=image=>pairView(snapshot(m),image||m.item,null,m,incoming)
  if(m.kind==='photo')return photoPage(m,display)
  display()
 }
 function pairView(p,asset,owner,message,incoming){
  const isPhoto=p.kind==='photo',stored=owner||collectedPair(state.rows,p)
  const bound=stored||matchSource(state.rows,message,incoming,asset)
  const saveLabel=bound?'收在原来的'+(isPhoto?'照片上':'信物里'):isPhoto?'收进相册':'收进收藏箱'
  const actions=stored?act(btn('pairFilm:'+stored.id+':'+p.id,icons.Projector+'连续放映','primary'),btn('read:'+stored.id,isPhoto?'看这张照片':'看这件信物')):
    '<div class="actions"><button type="button" class="takePair primary">'+saveLabel+'</button></div>'
  const front=isPhoto?picture(asset):token(asset)
  function face(back){
   const by=back?p.secondBy:p.firstBy,text=back?p.second:p.first
   const subtitle=isPhoto?(back?'背面':'正面'):(back?'后来':'那时')
   return '<div class="echoFace '+(back?'reverse':'front')+'">'+
    (back?'':front)+'<div class="echoBy"><strong>'+esc(by)+'</strong><small>'+subtitle+'</small></div>'+
    '<article tabindex="0" aria-label="'+subtitle+'的故事">'+esc(text)+'</article>'+
    (back?'<div class="echoSeal">'+icons.Heart+' 我身上有你爱过的痕迹</div>':'')+'</div>'
  }
  show(title(p),'<div class="echoPair"><div class="echoTurn">'+face(false)+face(true)+'</div>'+
   '<button type="button" class="flipEcho"></button></div>'+actions+
   (!stored?'<small class="echoNote">收下后可在小屋里连续放映。原来的记录会保留。</small>':'')+
   (preview()&&message?demoHint:''))
  const turn=panel.querySelector('.echoTurn'),button=panel.querySelector('.flipEcho')
  function turnOver(back){
   turn.classList.toggle('back',back)
   for(const node of turn.children){
    node.inert=node.classList.contains('reverse')!==back
    node.setAttribute('aria-hidden',String(node.inert))
   }
   button.innerHTML=flip+(isPhoto?(back?'翻回正面':'翻到背面'):(back?'回到那时':'看后来的故事'))
   button.setAttribute('aria-pressed',String(back))
  }
  turnOver(false)
  button.onclick=()=>turnOver(!turn.classList.contains('back'))
  turn.onclick=e=>{if(!e.target.closest('article'))button.click()}
  const take=panel.querySelector('.takePair')
  if(take)take.onclick=()=>perform(take,async active=>{
   const image=isPhoto&&preview()?await compress(await (await fetch(asset)).blob()):asset
   if(!active())return
   const row=collectPair(state.rows,message,incoming,image,uid())
   await save();refresh()
   if(active()){
    const back=turn.classList.contains('back')
    pairView(p,image,row)
    if(back)panel.querySelector('.flipEcho').click()
    toast(state.saved?'已收好两个人的故事':state.error||busyMessage)
   }
  })
 }
 const glow=(text,sub)=>'<div class="echoGlow">'+lamp+'<strong>'+esc(text)+'</strong><span>'+esc(sub)+'</span></div>'
 function light(m){
  if(!m||m.kind||m.lit)return show('书桌台灯','<p>'+(m?.lit?'你已经为这封信留过灯了。':'请先从红邮箱打开一封来信。')+'</p>'+act(btn('inbox','红邮箱')))
  show('为你留一盏灯',glow('给'+m.signature+'留一盏灯','有些话，亮一盏灯就够了。')+
   '<form class="postForm lightForm"><p class="postNote">下次回到小屋，写信的人会看见书桌上的暖光。对方收下这束光后，台灯会恢复原来的亮度。</p>'+
   '<label class="check"><input type="checkbox" name="signed">签上我的名字 · '+esc(user?.nick||'我')+'</label>'+
   (preview()?'<small>游客演示 · 在自己的书桌上试看，不会寄出。</small>':'<small>默认匿名。每封来信可留一次灯。</small>')+
   '<button class="primary submit" type="submit">'+(user?'点亮对方的台灯':'在书桌上试看')+'</button></form>')
  const form=panel.querySelector('.lightForm')
  form.onsubmit=e=>{
   e.preventDefault()
   perform(form.querySelector('button'),async active=>{
    const signed=form.elements.signed.checked
    if(user){
     await call('light',{id:m.id,signed})
     m.lit=true
     if(mail(m.id))mail(m.id).lit=true
    }else setLights([{id:0,signature:signed?'我':'',created:Date.now()}])
    if(active()){
     if(user){close();open('received:'+m.id);toast('灯已留好，等对方回家')}
     else {open('visit:desk');refresh();toast('点一下书桌上的灯，看看对方会收到什么')}
    }
   })
  }
 }
 function lamps(){
  const entry=lights[0]
  if(!entry)return show('书桌台灯',glow('灯在这里，等你回家。','读完一封信，可以为写信的人留一盏灯。')+act(btn('inbox','去红邮箱','primary')))
  const name=entry.signature||'有人'
  show('书桌台灯',glow(name+'为你留了一盏灯',new Date(entry.created).toLocaleDateString('zh-CN')+(user?'':' · 留灯演示'))+
    '<p class="echoWelcome">欢迎回家。今晚，慢慢来。</p>'+
    '<div class="actions"><button type="button" class="primary dimEcho">'+(lights.length>1?'收下，看看下一盏':'收下这束光')+'</button></div>')
  const dim=panel.querySelector('.dimEcho')
  dim.onclick=()=>perform(dim,async active=>{
   if(user)await call('dim',{id:entry.id})
   setLights(lights.filter(l=>l.id!==entry.id))
   refresh()
   if(active())lights.length?lamps():close()
  })
 }
 function route(k,id,n){
  if(k==='together'){
   const row=find(id),pair=row?.pairs?.find(p=>p.id===Number(n))
   if(pair)pairView(pair,row.image||row.key,row)
   else show('两个人的故事','<p>这段回忆已不在小屋里。</p>')
  }else if(k==='invite'&&find(id)?.kind==='photo')editor({source:find(id),image:find(id).image})
  else if(k==='lamps')lamps()
  else if(k==='light'||k==='answer'){
   const action=k==='light'?light:answer
   if(!user||mail(id))action(mail(id))
   else{
    const page=current()
    show('红邮箱','<p>正在找回那封信…</p>')
    sync().then(()=>{if(page===current())action(mail(id))}).catch(e=>{
     if(page===current())show('红邮箱','<p>'+esc(e.message)+'</p>'+act(btn(page,'重试')))
    })
   }
  }else return false
  return true
 }
 if(!user)inbox().push({...samplePhoto})
 return {route,read,onMemory,messages,setLights,mailboxLight,extra,canRespond}
}
