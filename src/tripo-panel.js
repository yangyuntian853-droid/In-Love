import {wrapping} from './gift-wrap.js'
import {icons} from './cine-icons.js'
import {tripoStatus,tripoStart,tripoSample,tripoPoll,prepareTripo,downloadTripo} from './tripo-client.js'

// Do not fetch the reference or even embed its URL in an image. Only the
// provider, after approval, should contact the host of the requested image.
function publicImage(value){
 if(value.length>8192||!/^https:\/\//i.test(value)||/[\s\\#]/.test(value))return false
 try{
  const {hostname,username,password,port}=new URL(value)
  return !username&&!password&&!port&&/^([a-z0-9-]+\.)+[a-z][a-z0-9-]*$/i.test(hostname)
   &&!/\.(local|localhost|internal)$/.test(hostname)
 }catch{return false}
}

const cover=`
 <div class="tripoCover" hidden>
  <svg viewBox="0 0 222 183" aria-hidden="true">
   <ellipse cx="111" cy="150" rx="76" ry="18" fill="#91561d0b" stroke="#b97e424d"/>
   <ellipse cx="111" cy="150" rx="60" ry="12" stroke="#bf854048" stroke-dasharray="3 5"/>
   <path d="M47 60l64-34 64 34v68l-64 34-64-34zM47 60l64 34 64-34M111 94v68" stroke="#b27e4c" stroke-dasharray="3 5"/>
   <path fill="#fff8e6" d="M58 64l53-28 53 28-53 28z"/>
   <path fill="#f9dfb5" d="M58 64l53 28v57l-53-28z"/>
   <path fill="#e8ab72" d="M164 64l-53 28v57l53-28z"/>
   <path d="M58 64l53 28 53-28M111 92v57" stroke="#fff2db" stroke-width="2"/>
   <path d="M71 97c0-9 9-9 14 2 6-5 14 3 14 12 0 8-8 12-14 15-6-9-14-21-14-29Z" fill="#b3472c" stroke="none"/>
   <path d="M181 24c1 8 4 12 11 13-7 1-10 5-11 13-1-8-4-12-11-13 7-1 10-5 11-13ZM38 84q1 7 7 8-6 1-7 8-1-7-7-8 6-1 7-8Z" fill="#dc8b36" stroke="none"/>
  </svg>
  <div><h2>制作立体信物</h2><p>用一段描述或一张图片，<br>找回它在记忆里的模样。</p></div>
 </div>`

const setup='双击「设置立体信物.command」，按提示完成设置，再回来点击「重新检查」。'
const offline='先双击「设置立体信物.command」完成设置，再双击「打开爱里.command」进入本机版。'
const problem=(e,fallback)=>e?.status&&e.message?e.message:fallback

export function tripoPanel({root,stage,initial,keep,gifting,online,message,preview}){
 const get=q=>root.querySelector(q)
 const footer=get('.dreamFinish'),model=get('.dreamModel')
 get('.dreamDisplay').insertAdjacentHTML('beforeend',cover)
 get('.dreamTalk [role=status]').insertAdjacentHTML('beforebegin','<div class="tripoArea"></div>')
 const area=get('.tripoArea'),art=get('.tripoCover'),find=q=>area.querySelector(q)
 if(gifting){
  art.classList.add('wrapArtwork')
  art.dataset.wrap='rose'
  art.querySelector('svg').outerHTML=wrapping
  art.querySelector('h2').textContent='一份专属礼物'
  art.querySelector('p').textContent='先做一件立体信物，再选好包装，写下想对朋友说的话。'
 }
 let active=true,view=0,timer,ready=false,checking=online,statusFailed=false
 let submitting=false,error='',job=null,result=null,creating=false,image=false,canKeep=false
 let text='',imageUrl='',lastFailure='',sample=false
 if(initial?.asset){
  const {asset,title,who,story}=initial
  result={asset,title,who:who||'',story:story||''}
 }

 // A late preview or poll must never replace a newer screen.
 function screen(markup){
  clearTimeout(timer)
  footer.hidden=model.hidden=true
  canKeep=art.hidden=false
  stage?.clear()
  area.innerHTML=markup
  message('')
  root.parentElement.scrollTop=0
  return ++view
 }
 function leave(){
  active=false;view++;clearTimeout(timer)
 }
 function update(next){
  if(next?.state==='done'&&next.asset){
   if(result?.asset!==next.asset)result={title:next.title?.trim().slice(0,32)||'我的信物',who:'',story:'',asset:next.asset}
   creating=false
  }else if(!next?.id||!['pending','running'].includes(next.state)){
   throw Error('没有收到有效的任务')
  }
  job=next
 }
 async function check(){
  if(!online||submitting)return
  let refresh=!result||creating
  checking=true;error=''
  if(active&&refresh)render()
  try{
   const response=await tripoStatus()
   ready=response.ready===true
   sample=!!response.sample
   lastFailure=response.lastError||''
   statusFailed=false
   if(!result||creating){
    refresh=true
    if(response.job&&(!result||result.asset!==response.job.asset)){
     const firstVisit=gifting&&!result&&!job&&response.job.state==='done'
     update(response.job)
     if(firstVisit)creating=true
    }
    else job=null
   }
  }catch{
   sample=ready=false;statusFailed=true
  }finally{
   checking=false
   if(active&&(refresh||creating))render()
  }
 }
 function render(){
  if(!active)return
  if(submitting)return waiting('正在提交制作请求…')
  if(error){
   screen('<h2>请先核对制作进度</h2><p>本次请求不会自动重新提交。</p><button type="button">查看进度</button>')
   find('button').onclick=check
   return message(error,true)
  }
  if(result&&!creating)return showResult()
  if(checking)return waiting('正在检查制作设置…')
  if(ready&&job&&job.state!=='done')return follow()
  if(!ready){
   screen(`<h2>${statusFailed?'暂时无法检查制作设置':online?'请先完成制作设置':'请在本机版制作信物'}</h2>
    <p>${statusFailed?'请检查本机小屋服务是否已启动，再试一次。':online?setup:offline}</p>
    ${online?'<button type="button" class="tripoCheck">重新检查</button>':'<a class="dreamLink" target="_blank" rel="noopener noreferrer" href="http://127.0.0.1:4397/#dream">进入本机版 ↗</a>'}`)
   if(online)find('.tripoCheck').onclick=check
  }else compose()
  if(sample&&(!result||gifting)){
   const token=view
   area.insertAdjacentHTML('beforeend','<button type="button" class="tripoSample">预览示例 · 抱心小木猫</button>')
   const button=find('.tripoSample')
   button.onclick=async()=>{
    button.disabled=true
    try{
     const {asset}=await tripoSample()
     if(view!==token)return
     result={asset,title:'抱心小木猫',who:'',story:''}
     creating=false;render()
    }catch{
     if(view===token)message('暂时无法读取示例模型，请检查本机服务。',true)
    }finally{button.disabled=false}
   }
  }
  if(result){
   area.insertAdjacentHTML('beforeend','<button type="button" class="tripoPrevious">返回上一件</button>')
   if(gifting)find('.tripoPrevious').textContent='用上次制作的信物'
   find('.tripoPrevious').onclick=()=>{creating=false;render()}
  }
 }
 function compose(){
  screen(`<div class="tripoChoice" role="group" aria-label="输入方式">
    <button type="button" aria-pressed="${!image}">${icons.PenLine}文字描述</button>
    <button type="button" aria-pressed="${image}">${icons.ArrowUpRight}图片链接</button>
   </div>
   <label for="tripoInput">${image?'物件的公开图片链接':gifting?'你想送一件什么样的礼物？':'你记得它长什么样吗？'}</label>
   <div class="dreamPaper">
    ${image?'<input id="tripoInput" type="url" autocomplete="off" spellcheck="false" aria-describedby="tripoRule" placeholder="https://…" />':
     '<textarea id="tripoInput" rows="3" maxlength="400" autocomplete="off" aria-describedby="tripoRule" placeholder="一把旧木吉他，琴身是蜂蜜色的，右下角贴着一颗蓝星星…"></textarea>'}
    <div class="dreamSend"><small></small><button type="button" class="primary">下一步${icons.ChevronRight}</button></div>
   </div>
   <p class="tripoNote" id="tripoRule">${image?'仅支持公网可访问的 HTTPS 直链（JPEG 或 PNG）。请勿使用私密照片。':'请勿填写隐私信息。下一步可以核对描述。'}</p>`)
  const [words,link]=find('.tripoChoice').children
  const input=find('#tripoInput'),submit=find('.primary')
  input.value=image?imageUrl:text
  input.oninput=()=>{
   if(image)imageUrl=input.value
   else text=input.value
   find('small').textContent=image?'':text.length+' / 400'
   submit.disabled=!input.value.trim()
   message('')
  }
  input.oninput()
  if(lastFailure)message(lastFailure,true)
  function choose(useImage){
   image=useImage;render()
   find('#tripoInput').focus()
  }
  words.onclick=()=>choose(false)
  link.onclick=()=>choose(true)
  submit.onclick=()=>{
   const value=input.value.trim()
   if(!value)return
   if(/sk-[a-z0-9_.-]{16,}/i.test(value))return message('请不要把密钥写在这里。',true)
   if(image&&!publicImage(value))return message('请粘贴可公开访问的 HTTPS 图片直链，不要包含登录信息。',true)
   if(!image&&value.length>400)return message('每次最多写 400 个字。',true)
   review(image?{imageUrl:value}:{text:value})
  }
  input.onkeydown=e=>{
   if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)&&!e.isComposing){e.preventDefault();submit.click()}
  }
  if(matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true})
 }
 function review(payload){
  const token=screen(`<h2>${gifting?'确认制作这件礼物？':'确认制作立体信物？'}</h2>
   <p>${image?'确认后，第三方云端服务将通过这个链接读取图片。':'确认后会将这段描述发送给第三方云端服务。'}</p>
   <p class="tripoQuote" tabindex="0"></p>
   <p class="tripoNote">提交后无法取消，失败不会自动重试。${result?'新任务会替换上次预览，请先收藏或下载。':''}</p>
   <div class="tripoActions"><button type="button" class="primary">确认制作</button>
   <button type="button" class="tripoCancel">返回修改</button></div>`)
  find('.tripoQuote').textContent=payload.text||payload.imageUrl
  find('.tripoCancel').onclick=render
  find('.tripoCancel').focus({preventScroll:true})
  find('.primary').onclick=async e=>{
   if(!e.isTrusted||e.detail>1||token!==view||!active||submitting)return
   lastFailure='';submitting=true;render()
   try{
    update(await tripoStart(payload))
    text=imageUrl=''
   }catch(e){
    error=problem(e,'未能确认是否提交成功。')
   }finally{
    submitting=false;render()
   }
  }
 }
 function waiting(title){
  const token=screen('<h2 class="tripoWaiting" aria-live="polite"></h2><p></p>')
  find('h2').textContent=title
  return token
 }
 function follow(){
  const title=()=>job.state==='pending'?'信物正在排队…':'正在制作信物…'
  const token=waiting(title())
  find('p').textContent='可以先回小屋。下次打开「'+(gifting?'定制礼物':'制作立体信物')+'」会继续查看进度。'
  async function poll(){
   if(token!==view)return
   try{
    const next=await tripoPoll(job.id)
    if(token!==view)return
    update(next)
    if(job.state==='done')return render()
    find('h2').textContent=title()
    timer=setTimeout(poll,15000)
   }catch(e){
    if(token!==view)return
    error=problem(e,'暂时无法查看生成进度。')
    render()
   }
  }
  timer=setTimeout(poll,10000)
 }
 async function showResult(){
  const token=screen(`<div class="tripoTitle"><h2>给信物起个名字</h2>
   <button class="tripoDownload" type="button">下载 GLB</button></div>
   <div class="tripoDetails">
    <input maxlength="32" aria-label="信物名称" placeholder="信物名称" required>
    <input maxlength="32" aria-label="想起了谁" placeholder="想起了谁（选填）">
    <textarea maxlength="360" aria-label="回忆正文" rows="3" placeholder="留下你记得的事（选填）"></textarea>
   </div>
   <p class="tripoNote">名字和回忆不会发送给云端制作服务。收进收藏箱或摆进房间后，信物和故事会一起保存。</p>`)
  if(gifting){
   find('.tripoTitle h2').textContent='给礼物起个名字'
   find('.tripoDetails').classList.add('giftName')
   find('.tripoDetails').replaceChildren(find('.tripoDetails input'))
   const title=find('.tripoDetails input')
   title.placeholder=title.ariaLabel='礼物名称'
   find('.tripoNote').textContent='下一步挑选包装、填写收件人和赠言。确认寄出后，包裹会出现在对方门前。'
  }
  for(const [index,key] of (gifting?['title']:['title','who','story']).entries()){
   const input=find('.tripoDetails').children[index]
   input.value=result[key]
   input.oninput=()=>{result[key]=input.value}
  }
  const {asset}=result,download=find('.tripoDownload')
  download.onclick=async()=>{
   download.disabled=true
   try{await downloadTripo(asset)}
   catch(e){if(token===view)message(problem(e,'暂时无法下载 GLB，请稍后再试。'),true)}
   finally{download.disabled=false}
  }
  message('正在读取立体模型…')
  try{
   await prepareTripo(asset)
   if(token!==view)return
   if(!preview(result))throw Error()
   art.hidden=canKeep=true
   model.hidden=footer.hidden=false
   message('')
  }catch(e){
   if(token!==view)return
   message(problem(e,'模型已生成，暂时无法预览。你也可以先下载 GLB。'),true)
   area.insertAdjacentHTML('beforeend','<button type="button" class="tripoRetry">重新加载预览</button><button type="button" class="tripoNew">再做一件</button>')
   find('.tripoRetry').onclick=render
   find('.tripoNew').onclick=next
  }
 }
 function finish(box){
  if(!active||!canKeep)return
  const {title,who,story,asset}=result
  if(!title.trim()){
   message(gifting?'给礼物起一个名字吧。':'给信物起一个名字吧。',true)
   find('.tripoDetails input').focus();return
  }
  keep({title:title.trim(),who:who.trim(),story:story.trim(),asset},box)
 }
 function next(){
  creating=true;render()
 }
 if(result||!online)render()
 if(online)check()
 return {leave,next,finish}
}
