import {state,save,backup,restore,recover,flush} from './store.js'
import {readModels,importModels,ModelBackupError} from './model-backup.js'
import {tripoStatus} from './tripo-client.js'
import {expired,lifetime} from './recovery.js'
import {readingControls} from './reading.js'
import {soundSettings} from './sound-controls.js'
import {connected} from './service.js'
import {icons} from './cine-icons.js'

const day=86400000
const deleted=()=>state.index.filter(e=>e.ref!=='before'&&!expired(e,Date.now()))
const snapshot=()=>state.index.find(e=>e.ref==='before')
const date=at=>new Date(at).toLocaleString('zh-CN',{year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
export function safeguards({panel,btn,show,esc,act,toast,kind,open,replace,lock}){
 let incoming,undo=[],undoTimer,showTimer,slow=false,working=false
 const warning=document.createElement('div')
 warning.id='saveState'
 warning.setAttribute('aria-live','polite')
 warning.hidden=true
 document.body.append(warning)
 const button=(cmd,body)=>'<button type="button" data-protect="'+cmd+'">'+body+'</button>'
 const stored=()=>state.user?'已保存至本机账号':'已保存至此浏览器'
 function status(){
  const failed=!state.saved
  const text=state.pending?'正在保存…':state.conflict&&!state.dirty?'当前页面已过期':failed?'未保存':stored()
  const label=panel.querySelector('.saveLabel')
  if(label)label.textContent=text
  const host=panel.open?panel:document.body
  if(warning.parentElement!==host)host.append(warning)
  warning.hidden=!failed&&!slow
  warning.className=failed?'saveProblem':''
  if(warning.hidden){warning.replaceChildren();return}
  if(failed){
   warning.innerHTML='<div><strong>'+text+'</strong> '+esc(state.error||'请先导出备份')+'</div><div>'+
    (state.conflict?'':button('retry','重试保存'))+button('export','导出备份')+
    (state.conflict||state.dirty?button('reload','重新载入'):'')+'</div>'
   for(const b of warning.querySelectorAll('button'))b.disabled=working||!!state.pending
  }else warning.textContent=text
 }
 warning.onclick=async e=>{
  if(working)return
  const cmd=e.target.closest('button')?.dataset.protect
  if(cmd==='export')return exportBackup()
  if(cmd==='reload'&&!state.pending){
   if(!confirm(state.dirty?'重新载入会丢失此页未保存的修改，请先导出备份。确定重新载入吗？':'将打开最新存档，尚未提交的表单内容会丢失。确定重新载入吗？'))return
   state.dirty=false
   location.reload()
  }
  if(cmd==='retry'&&!state.pending){
   await save()
   if(state.saved)toast(stored())
  }
 }
 window.addEventListener('room-saving',()=>{
  clearTimeout(showTimer)
  if(!state.pending)slow=false
  else if(!slow)showTimer=setTimeout(()=>{slow=!!state.pending;status()},350)
  status()
 })
 status()
 const trashLink=()=>btn('trash',icons.RotateCcw+'最近删除'+(deleted().length?' · '+deleted().length:''),'binLink')
 function settings(){
  const before=snapshot()
  show('设置与备份','<div class="keepSettings">'+
   readingControls()+soundSettings()+
   '<div class="safeBlock"><div class="safeTitle"><strong>立体信物</strong><small class="modelStatus"></small></div>'+
   '<p class="modelSetup" hidden>双击「设置立体信物.command」完成设置，再用「打开爱里.command」进入小屋。</p>'+
   act(btn('dream','找回记忆里的它'))+'</div>'+
   '<div class="safeBlock"><div class="safeTitle"><strong>房间备份</strong><small class="saveLabel"></small></div>'+
   '<p>'+ (state.user?'当前小屋保存在本机账号里。':connected?'游客回忆保存在这个浏览器里，立体信物也会保存在本机服务中。':'游客回忆保存在这个浏览器里。')+
   '备份包含当前回忆、照片、录音和 3D 模型，不含最近删除、房间快照、邮箱和草稿。</p>'+
   act(btn('export','导出备份','primary'),btn('import','导入备份'))+'</div>'+
   (before?'<div class="safeBlock"><strong>'+(before.source==='swap'?'上一个房间':'导入前的房间')+'</strong>'+
     '<p>'+date(before.at)+'　·　'+before.count+' 段回忆</p>'+act(btn('reviewSwap','恢复这个房间'),btn('forget','移除快照','danger'))+'</div>':'')+
   '<div class="safeBlock"><strong>整理回忆</strong>'+act(trashLink(),state.rows.some(m=>m.sample)?btn('clean','移除示例回忆'):'')+'</div></div>')
  const models=panel.querySelector('.modelStatus'),setup=panel.querySelector('.modelSetup')
  models.textContent=connected?'正在检查…':'离线体验'
  setup.hidden=connected
  if(connected)tripoStatus().then(info=>{
   models.textContent=info.ready?'已就绪':'未配置'
   setup.hidden=info.ready
  }).catch(()=>{models.textContent='请检查本机服务'})
 }
 const entry=ref=>deleted().find(e=>e.ref===ref)
 function bin(){
  const items=deleted()
  show('最近删除','<div class="recently"><p>删除后保留 30 天。原位置已有物件或照片时，恢复的回忆会先收进收藏箱。</p>'+
    (items.map(m=>'<div class="recoverRow"><div><strong>'+esc(m.title)+'</strong><small>'+
     esc([m.who,kind(m),m.when,'还剩 '+Math.max(1,Math.ceil((m.at+lifetime-Date.now())/day))+' 天'].filter(Boolean).join(' · '))+'</small></div>'+
     btn('restoreRow:'+m.ref,'恢复','primary')+btn('purge:'+m.ref,'彻底删除','danger')+'</div>').join('')||
     '<div class="nothingLost">'+icons.Heart+'还没有删除的回忆</div>')+'</div>')
 }
 function remove(m){
  show('移到最近删除','<p>要把「'+esc(m.title)+'」移到最近删除吗？30 天内可以在收藏箱里恢复。</p>'+
    act(btn('back','取消'),btn('remove:'+m.id,'移到最近删除','danger')))
 }
 const errorBox=()=>'<p class="changeError" role="alert" hidden></p>'
 function route(k,id,m){
  if(k==='settings'){incoming=null;settings()}
  else if(k==='trash')bin()
  else if(k==='clean')show('移除示例回忆','<p>未编辑的示例将移到最近删除，30 天内可以恢复。自己添加或编辑过的回忆会保留。</p>'+act(btn('back','取消'),btn('clearSamples','确认移除','danger')))
  else if(k==='delete'&&m)remove(m)
  else if(k==='purge'){
   const row=entry(id)
   if(!row){bin();return true}
   show('彻底删除回忆','<p>将从最近删除中永久移除「'+esc(row.title)+'」。这一步无法撤销。</p>'+act(btn('back','取消'),btn('purgeNow:'+row.ref,'确认彻底删除','danger')))
  }else if(k==='importPreview'&&incoming){
   const {rows,models}=incoming
   const count=kind=>rows.filter(m=>m.kind===kind).length
   show('导入备份','<div class="importPreview"><strong>'+rows.length+' 段回忆</strong><p>'+
    count('item')+' 件信物　·　'+count('photo')+' 张照片　·　'+count('text')+' 篇文字</p></div>'+
    (models.size?'<p>已校验 '+models.size+' 个立体信物。确认后会将它们恢复到'+(state.user?'本机账号':connected?'当前浏览器和本机小屋服务':'当前浏览器')+'。</p>':'')+
    '<p>导入将替换当前的 '+state.rows.length+' 段回忆。小屋会先保留当前房间，可在「设置与备份」中回退。</p>'+
    (snapshot()?'<p class="warn">这次导入会替换上一次的房间快照。</p>':'')+
    act(btn('back','取消'),btn('acceptImport','保留快照并导入','primary')))
  }else if(k==='reviewSwap'&&snapshot()){
   show('恢复房间','<p>恢复 '+date(snapshot().at)+' 保存的 '+snapshot().count+' 段回忆？现在的 '+state.rows.length+' 段回忆会成为新的快照，可以随时切换回来。</p>'+
   act(btn('back','取消'),btn('swapRooms','确认恢复房间','primary')))
  }else if(k==='forget')show('移除房间快照','<p>只移除上一次保留的快照，当前房间不会改变。移除后无法再切回那个房间。</p>'+act(btn('back','取消'),btn('forgetNow','确认移除快照','danger')))
  else return false
  panel.querySelector('section').insertAdjacentHTML('afterbegin',errorBox())
  return true
 }
 function report(text){
  const note=panel.querySelector('.changeError')
  if(!note)return toast(text)
  note.textContent=text;note.hidden=false;note.scrollIntoView({block:'nearest'})
 }
 function setWorking(on){
  working=on;lock(on);status()
  const previous=panel.querySelector('.changeError')
  if(on&&previous)previous.hidden=true
 }
 function progressNote(text){
  const note=document.createElement('p')
  note.setAttribute('role','status')
  note.textContent=text
  if(panel.open)panel.querySelector('header').after(note)
  else warning.append(note)
  return note
 }
 async function exportBackup(){
  if(working)return
  setWorking(true)
  const note=progressNote('正在准备备份…')
  try{
   await backup(text=>{note.textContent=text})
  }catch(e){
   report('未能导出完整备份。'+(e instanceof ModelBackupError?e.message:'请检查可用空间后重试。'))
  }finally{note.remove();setWorking(false)}
 }
 async function preview(file){
  if(!file||working)return
  setWorking(true)
  const progress=progressNote('正在检查备份…')
  try{
   const data=JSON.parse(await file.text()),rows=restore(data)
   const photos=rows.filter(m=>m.kind==='photo')
   for(const [i,m] of photos.entries()){
    progress.textContent='正在检查照片 '+(i+1)+' / '+photos.length
    const image=new Image();image.src=m.image
    try{await image.decode()}finally{image.removeAttribute('src')}
   }
   const models=await readModels(rows,data.models,text=>{progress.textContent=text})
   incoming={rows,models,owner:state.user?.id}
  }catch(e){
   incoming=null
   report((e instanceof ModelBackupError?e.message:'无法读取这份备份，请检查文件格式和照片。')+'原房间未改变。')
  }finally{progress.remove();setWorking(false)}
  if(incoming)open('importPreview')
 }
 function clearUndo(){
  undo=[];clearTimeout(undoTimer);panel.querySelector('.recoveryUndo')?.remove()
 }
 function offerUndo(refs){
  clearUndo();undo=refs
  panel.querySelector('header').insertAdjacentHTML('afterend','<div class="recoveryUndo" role="status">'+
   '<span>'+refs.length+' 段回忆已移到最近删除</span>'+btn('undoDelete','撤销删除')+'</div>')
  undoTimer=setTimeout(clearUndo,12000)
 }
 async function change(op){
  setWorking(true)
  let note
  try{
   if(op.name==='import'&&incoming.models.size){
    const {models,owner}=incoming
    await flush()
    if(!state.saved||state.pending)throw Error('请先保存当前修改，再继续。')
    if(state.user?.id!==owner)throw Error('当前账号已切换，请重新选择备份。')
    note=progressNote('正在恢复 3D 模型…')
    await importModels(models,owner,text=>{note.textContent=text})
    if(state.user?.id!==owner)throw Error('当前账号已切换，请重新选择备份。')
    note.textContent='正在恢复房间…'
   }
   const {refs,boxed,copied}=await recover(op)
   clearUndo()
   if(op.name==='delete'||op.name==='samples'){
    replace('list:timeline')
    offerUndo(refs)
   }else if(op.name==='restore'){
    replace('list:timeline')
    toast(boxed?'原位置已被使用，已恢复到收藏箱':copied?'已保留同名记录，恢复为副本':'已恢复回忆')
   }else if(op.name==='import'||op.name==='swap'){
    incoming=null
    replace('settings',true)
    toast(op.name==='swap'?'已切回房间，当前版本也已保留':'已导入，原房间已保留')
   }else{
    replace(op.name==='purge'?'trash':'settings')
    toast(op.name==='purge'?'已彻底删除':'已移除快照')
   }
  }catch(e){
   if(state.saved)report('操作未完成。'+e.message)
   else status()
  }finally{note?.remove();setWorking(false)}
 }
 function handle(k,id){
  if(working)return true
  if(k==='export')exportBackup()
  else if(k==='import'){
   const input=document.querySelector('#import')
   input.value='';input.click()
  }else if(k==='remove')change({name:'delete',id})
  else if(k==='clearSamples')change({name:'samples'})
  else if(k==='undoDelete'&&undo.length)change({name:'restore',refs:undo.slice()})
  else if(k==='restoreRow')change({name:'restore',refs:[id]})
  else if(k==='purgeNow')change({name:'purge',ref:id})
  else if(k==='swapRooms')change({name:'swap'})
  else if(k==='forgetNow')change({name:'forget'})
  else if(k==='acceptImport'&&incoming)change({name:'import',rows:incoming.rows})
  else return false
  return true
 }
 document.querySelector('#import').onchange=e=>preview(e.target.files[0])
 return {route,handle,status,trashLink,leave(){incoming=null;clearUndo()}}
}
