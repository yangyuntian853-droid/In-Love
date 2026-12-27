import {catalog,moods} from './data.js'
import {voiceNote} from './voice.js'

export function editObject({panel,show,esc,btn,toast,finish,rows=[]},m){
 const title=catalog[m.key]?.[0]||(m.key==='tripo'?'立体信物':'定制信物')
 const people=new Set([m.who,...rows.map(row=>row.who),'自己'].filter(Boolean))
 const names=Array.from(people,name=>'<option value="'+esc(name)+'"></option>').join('')
 const moodOptions=moods.map((name,i)=>'<option value="'+i+'">'+esc(name)+'</option>').join('')
 show('编辑回忆','<form class="objectEditor">'+
  '<label class="objectStory">故事<span>'+esc(m.title||title)+'</span>'+
   '<textarea name="story" aria-label="故事" rows="4" maxlength="12000" placeholder="看到它，你想起了什么？"></textarea></label>'+
  '<div class="talk afterword"></div>'+
  '<details><summary>后来，我也……</summary>'+
   '<textarea name="now" aria-label="后来，我也……" rows="3" maxlength="12000" placeholder="这件小事，后来给你留下了什么习惯？"></textarea>'+
   (m.sourceMailId?'<small>这段话只留在自己的小屋里。</small>':'')+'</details>'+
  '<details><summary>标题、人物、时间与心情</summary>'+
   '<label>标题<input name="title" maxlength="64" placeholder="'+esc(title)+'"></label>'+
   '<label>人物<input name="who" maxlength="64" list="objectPeople" autocomplete="off" placeholder="名字或称呼"></label>'+
   '<datalist id="objectPeople">'+names+'</datalist>'+
   '<div class="objectWhen"><label>时间<input name="when" type="month" min="0001-01" max="9999-12" placeholder="2025-09" required></label>'+
   '<label>心情<select name="mood"><option value="">不标记</option>'+moodOptions+'</select></label></div></details>'+
  '<div class="objectActions">'+btn('delete:'+m.id,'删除这段回忆','danger')+btn('back','取消')+
   '<button type="submit" class="primary">保存</button></div></form>')
 const form=panel.querySelector('.objectEditor'),submit=form.querySelector('[type="submit"]')
 const fields=form.elements
 for(const key of ['story','now','title','who','when','mood'])fields[key].value=m[key]??''
 let recording=false,saving=false
 const voice=voiceNote(form.querySelector('.talk'),m.voice,busy=>{
  recording=busy
  submit.disabled=busy||saving
 })
 const values=()=>({...Object.fromEntries(new FormData(form)),voice:voice.value})
 const original=values()
 const changed=data=>Object.keys(original).some(k=>data[k]!==original[k])
 const dirty=()=>!saving&&(recording||changed(values()))

 // Keep changes local until save, including a new take or a removed recording.
 function leave(e){
  if(e.type==='click'){
   if(e.target===panel){
    const r=panel.getBoundingClientRect()
    if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)return
   }else if(!e.target.closest('[data-go]'))return
  }
  if(saving||dirty()&&!confirm('这次修改还没有保存。要放弃修改吗？')){
   e.preventDefault()
   e.stopImmediatePropagation()
  }
 }
 function unload(e){if(dirty()){e.preventDefault();e.returnValue=''}}
 panel.addEventListener('click',leave,true)
 panel.addEventListener('cancel',leave,true)
 window.addEventListener('beforeunload',unload)
 // Native month validation may run after the user collapses the fields.
 form.addEventListener('invalid',e=>{
  const group=e.target.closest('details')
  if(group)group.open=true
 },true)
 form.onsubmit=async e=>{
  e.preventDefault()
  if(recording||saving)return
  const data=values()
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(data.when)||data.when<'0001-01'){
   fields.when.closest('details').open=true
   fields.when.focus()
   return toast('请填写年月，例如 2025-09')
  }
  if(changed(data)){
   data.title=data.title.trim()||title
   data.who=data.who.trim()
   data.mood=data.mood===''?null:Number(data.mood)
   Object.assign(m,data,{sample:false})
   if(!m.voice)delete m.voice
  }
  saving=true
  form.inert=true
  try{await finish()}
  finally{saving=false;form.inert=false}
 }
 return ()=>{
  panel.removeEventListener('click',leave,true)
  panel.removeEventListener('cancel',leave,true)
  window.removeEventListener('beforeunload',unload)
  voice.dispose()
 }
}
