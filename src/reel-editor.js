import {escapeHTML as esc} from './service.js'
import {projectName} from './brand.js'
import {libraryFrames,moveFrame,selectedFrames,privateFrame} from './reels.js'
import {filmDocument} from './reel-export.js'
import {still,printFrame} from './screen.js'
import {icons} from './cine-icons.js'
import {photoTag} from './photo-preview.js'

const smallButton=(op,label,icon,disabled=false)=>'<button type="button" data-cut="'+op+'" aria-label="'+esc(label)+'" title="'+esc(label)+'"'+(disabled?' disabled':'')+'>'+icons[icon]+'</button>'
const block=(name,title,text,hint)=>'<label>'+title+'<textarea rows="2" maxlength="66" name="'+name+'" placeholder="'+hint+'">'+esc(text)+'</textarea></label>'

export function editReel({sheet,rows,reel,shelf,privateOnly,play,remove}){
 const picked=selectedFrames(rows,reel),missing=reel.ids.length-picked.length
 const ids=picked.map(m=>m.id)
 const existing=shelf.get(reel.id)
 const d=sheet('自选胶卷','<form id="cutForm">'+
  '<div class="cutPair"><label>胶卷名<input required maxlength="36" name="title" value="'+esc(reel.title)+'"></label>'+
  '<label>放给谁看<input maxlength="64" name="person" placeholder="你" value="'+esc(reel.person)+'"></label></div>'+
  '<div class="cutHeading"><strong>放映顺序</strong><span id="cutCount" aria-live="polite"></span></div>'+
  (missing?'<small class="warn">有 '+missing+' 段回忆已移除，本次跳过。</small>':'')+
  '<div class="cutList" id="cutOrder"></div>'+
  '<details id="cutMore"'+(!ids.length?' open':'')+'><summary>＋ 挑选回忆</summary>'+
  '<div class="cutList" id="cutPublic"></div>'+
  '<details id="cutPrivate"><summary>从日记、信件和随信物件中选</summary><div class="cutList"></div></details></details>'+
  '<div class="cutPair">'+block('opening','片头 · 选填',reel.opening,'想和你一起，再看一遍这些年。')+
  block('ending','片尾 · 选填',reel.ending,'最后，我想对你说……')+'</div>'+
  '<small>胶卷保存在当前浏览器，跟随原回忆的编辑。片尾会落款「我爱你」。</small>'+
  '</form>')
 d.classList.add('cutRoom')
 d.insertAdjacentHTML('beforeend','<footer><div role="alert"></div><div class="cutTools">'+
  '<button type="submit" form="cutForm" class="primary">保存并放映</button>'+
  '<button type="button" data-cut="preview">试映</button>'+
  '<button type="button" data-cut="export">导出电影</button>'+
  (existing?'<button type="button" class="danger" data-cut="delete">删除胶卷</button>':'')+
  '</div></footer>')
 const form=d.querySelector('form'),status=d.querySelector('[role=alert]')
 const byId=new Map(rows.map(m=>[m.id,m]))
 const available=libraryFrames(rows)
 const selected=d.querySelector('#cutOrder'),more=d.querySelector('#cutPublic'),closed=d.querySelector('#cutPrivate')
 function item(m,i){
  const el=document.createElement('div')
  el.className='cutRow';el.dataset.id=m.id
  const text='<span class="cutImage">'+(m.type==='letters'?'信':m.type==='diary'?'记':'')+'</span>'+
   '<span class="cutCopy"><b>'+esc(m.title)+'</b><small>'+esc([m.when,m.who,privateFrame(m)?'私藏':''].filter(Boolean).join(' · '))+'</small></span>'
  el.innerHTML=i==null?'<button type="button" data-cut="pick">'+text+'<span>＋</span></button>':
   '<em>'+String(i+1).padStart(2,'0')+'</em>'+text+
   smallButton('up','上移'+m.title,'ChevronLeft',i===0)+smallButton('down','下移'+m.title,'ChevronRight',i===ids.length-1)+smallButton('omit','移出'+m.title,'X')
  if(m.kind==='photo')el.querySelector('.cutImage').innerHTML=photoTag(m)
  else Promise.resolve(still(m)).then(src=>{
   if(!src||!el.isConnected)return
   const img=new Image();img.alt='';img.loading='lazy';img.src=src
   el.querySelector('.cutImage').replaceChildren(img)
  })
  return el
 }
 function list(){
  status.textContent=''
  const used=new Set(ids)
  selected.replaceChildren(...ids.map((id,i)=>item(byId.get(id),i)))
  if(!ids.length)selected.innerHTML='<p>挑一段想一起重温的回忆吧。</p>'
  const other=available.filter(m=>!used.has(m.id)&&!privateFrame(m))
  const priv=available.filter(m=>!used.has(m.id)&&privateFrame(m))
  more.replaceChildren(...other.map(m=>item(m)))
  if(!other.length)more.innerHTML='<small>没有其他普通回忆了。</small>'
  closed.hidden=!priv.length
  closed.querySelector('.cutList').replaceChildren(...priv.map(m=>item(m)))
  d.querySelector('#cutCount').textContent=ids.length+' 段'
 }
 list()
 if(privateOnly){closed.open=true;closed.scrollIntoView({block:'nearest'})}
 function values(){
  if(!form.reportValidity())return
  const fields=Object.fromEntries(new FormData(form))
  for(const key in fields)fields[key]=fields[key].trim()
  if(!fields.title){status.textContent='给这卷电影取个名字吧。';return}
  if(!ids.length){status.textContent='请先挑选至少一段回忆。';return}
  return {id:reel.id,ids:[...ids],...fields}
 }
 form.onsubmit=e=>{
  e.preventDefault()
  if(d.saving)return
  const cut=values()
  if(cut)play(cut,shelf.put(cut)?'胶卷已保存在此浏览器':'浏览器无法保存，胶卷仅在此页可用')
 }
 async function download(cut){
  const pickedPairs=cut.ids.some(id=>byId.get(id).pairs?.length)
  const privateCount=cut.ids.filter(id=>privateFrame(byId.get(id))).length
  if(!confirm('导出《'+cut.title+'》为离线 HTML？\n包含片头、片尾及选中的 '+ids.length+' 段回忆的画面和完整文字'+
   (privateCount?'，其中有 '+privateCount+' 段私藏':'')+'。'+
   (pickedPairs?'只导出原回忆，不含额外的双人放映帧。':'')+'拿到文件的人都能查看。'))return
  status.textContent='正在制作电影…'
  d.saving=true;form.inert=true;d.querySelector('.cutTools').inert=true
  try{
   const html=await filmDocument(cut,rows,printFrame)
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}))
   a.download=cut.title.replace(/[\\/:*?"<>|]/g,'_')+' · '+projectName+'.html'
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
   status.textContent='已请求下载。打开 HTML 文件即可离线观看。'
  }catch{status.textContent='未能导出，请减少片段后再试。'}
  finally{d.saving=false;form.inert=false;d.querySelector('.cutTools').inert=false}
 }
 d.addEventListener('click',e=>{
  const b=e.target.closest('[data-cut]')
  if(!b||d.saving)return
  const op=b.dataset.cut
  if(op==='delete'){
   if(!confirm('删除《'+existing.title+'》这卷胶片？原有回忆都会保留。'))return
   if(shelf.remove(existing.id))remove()
   else status.textContent='未能从浏览器删除，请检查存储设置。'
   return
  }
  if(op==='preview'||op==='export'){
   const cut=values()
   if(cut)op==='preview'?play(cut,'试映中，尚未保存'):download(cut)
   return
  }
  const row=b.closest('.cutRow'),id=row.dataset.id,i=ids.indexOf(id)
  const slot=[...row.parentElement.children].indexOf(row)
  const host=row.parentElement
  if(op==='pick'&&i<0)ids.push(id)
  if(op==='omit'&&i>=0)ids.splice(i,1)
  if(op==='up'||op==='down')moveFrame(ids,i,op==='up'?-1:1)
  list()
  const next=op==='up'||op==='down'?selected.children[ids.indexOf(id)]:host.children[Math.min(slot,host.children.length-1)]
  const button=next?.querySelector('[data-cut="'+op+'"]:enabled')||next?.querySelector('button:enabled')
  ;(button||d.querySelector('#cutMore summary')).focus()
 })
}
