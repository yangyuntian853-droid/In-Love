import {recording} from './sound.js'

const maxBytes=1500000,seconds=45
const formats=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus','audio/webm','audio/ogg']

// Only store a canonical audio URL. Codec parameters vary between browsers.
export function validVoice(url){
 if(typeof url!=='string'||url.length>maxBytes*4/3+23)return false
 const header=/^data:audio\/(webm|mp4|ogg);base64,/.exec(url)
 if(!header)return false
 const text=url.slice(header[0].length)
 return text.length<=maxBytes*4/3&&text.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(text)
}
function encode(chunks,type){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader()
  reader.onload=()=>resolve(reader.result)
  reader.onerror=reader.onabort=reject
  reader.readAsDataURL(new Blob(chunks,{type}))
 })
}
function release(stream){
 for(const track of stream?.getTracks()||[])track.stop()
}
function problem(error){
 switch(error?.name){
  case 'NotAllowedError':
  case 'SecurityError':return '没有获得麦克风权限。可以在浏览器设置中允许录音，或直接收好物件。'
  case 'NotFoundError':return '没有找到麦克风，连接后可以再试。'
  case 'NotReadableError':return '暂时无法使用麦克风，请检查它是否正被别的应用占用。'
  default:return '这次没有录好，可以再试一次。'
 }
}

export function voiceNote(node,initialVoice,onBusy=()=>{}){
 const Recorder=globalThis.MediaRecorder,devices=globalThis.navigator?.mediaDevices
 const mimeType=Recorder?.isTypeSupported?formats.find(t=>Recorder.isTypeSupported(t)):undefined
 const supported=!!(Recorder&&devices?.getUserMedia&&(!Recorder.isTypeSupported||mimeType))
 const unsupported='当前浏览器无法录音，仍可直接收好物件。'
 let value=validVoice(initialVoice)?initialVoice:'',session=null,disposed=false
 const make=(tag,cls='')=>{
  const el=document.createElement(tag)
  el.className=cls
  return el
 }
 const tools=make('div','voiceTools'),audio=make('audio')
 const status=make('div','voiceStatus'),help=make('div','voiceHelp')
 status.setAttribute('role','status')
 help.textContent='最多录 45 秒。录音保存在小屋和备份里，不随信寄出。'
 audio.controls=true;audio.preload='none';audio.hidden=true
 audio.setAttribute('aria-label','试听这段录音')
 const button=(text,run)=>{
  const el=make('button')
  el.type='button';el.textContent=text;el.onclick=run
  tools.append(el)
  return el
 }
 const record=button('',()=>{
  if(!session)begin()
  else if(session.recorder)stop(session)
  else finish(session,'已取消录音。')
 })
 const listen=button('试听',async()=>{
  audio.hidden=false;listen.hidden=true
  try{await audio.play()}catch{
   if(!disposed&&!session&&!audio.hidden)status.textContent='请用播放器试听这段录音。'
  }
 })
 const remove=button('移除录音',()=>{
  value='';update('保存后将移除这段录音。')
 })
 node.replaceChildren(tools,audio,status,help)
 function update(message){
  audio.pause();audio.hidden=true
  if(value)audio.src=value
  else audio.removeAttribute('src')
  record.disabled=!supported
  record.textContent=value?'重新录':'录一段声音'
  listen.hidden=remove.hidden=!value
  status.textContent=message||(supported?'':unsupported)
 }
 function free(s){
  clearTimeout(s.limit);clearInterval(s.clock)
  release(s.stream);s.stream=null
 }
 // A permission prompt, recorder event or FileReader may complete after the
 // editor is closed or a new take has begun. Only the current take may commit.
 function finish(s,message){
  if(session!==s)return
  session=null
  clearTimeout(s.guard)
  const r=s.recorder
  if(r){
   r.onstop=r.onerror=r.ondataavailable=null
   if(r.state!=='inactive')try{r.stop()}catch{}
  }
  free(s)
  if(!disposed)update(message)
  recording(false)
  onBusy(false)
 }
 function stop(s){
  if(s!==session||s.stopping)return
  s.stopping=true
  record.disabled=true;record.textContent='正在收好声音…'
  status.textContent=''
  s.guard=setTimeout(()=>finish(s,problem()),5000)
  try{s.recorder.stop()}catch(e){finish(s,problem(e))}
  free(s)
 }
 async function begin(){
  if(disposed||session||!supported)return
  const s=session={chunks:[],size:0}
  audio.pause();audio.hidden=listen.hidden=remove.hidden=true
  record.textContent='取消录音';status.textContent='请允许这间小屋使用麦克风。'
  recording(true)
  onBusy(true)
  try{
   const stream=await devices.getUserMedia({audio:true})
   if(session!==s){release(stream);return}
   s.stream=stream
   const options={audioBitsPerSecond:48000}
   if(mimeType)options.mimeType=mimeType
   const r=s.recorder=new Recorder(stream,options)
   r.onerror=e=>finish(s,problem(e.error))
   r.ondataavailable=({data})=>{
    if(session!==s||!data.size)return
    s.size+=data.size
    if(s.size>maxBytes){finish(s,'录音超过了 1.5 MB，请录短一些。');return}
    s.chunks.push(data)
   }
   r.onstop=async()=>{
    if(session!==s)return
    free(s)
    if(!s.size){finish(s,'没有录到声音，可以再试一次。');return}
    const type=(s.chunks[0].type||r.mimeType||mimeType||'').split(';')[0].trim().toLowerCase()
    try{
     const url=await encode(s.chunks,type)
     if(session!==s)return
     if(!validVoice(url)){finish(s,'当前录音格式无法保存，请换个浏览器再试。');return}
     value=url;finish(s,'录好了，可以先听一听。')
    }catch{finish(s,problem())}
   }
   r.start(1000)
   const start=performance.now()
   const tick=()=>{
    const elapsed=Math.min(seconds,Math.floor((performance.now()-start)/1000))
    record.textContent='停止录音 · 00:'+String(elapsed).padStart(2,'0')
   }
   status.textContent='正在录音，45 秒后自动停止。'
   tick();s.clock=setInterval(tick,500);s.limit=setTimeout(()=>stop(s),seconds*1000)
  }catch(e){finish(s,problem(e))}
 }
 function pause(){
  audio.pause()
  if(!session)return
  if(session.recorder)stop(session)
  else finish(session,'已取消录音。')
 }
 const hide=()=>{if(document.hidden)pause()}
 document.addEventListener('visibilitychange',hide)
 globalThis.addEventListener?.('pagehide',pause)
 update()
 return {
  get value(){return value},
  dispose(){
   if(disposed)return
   disposed=true
   document.removeEventListener('visibilitychange',hide)
   globalThis.removeEventListener?.('pagehide',pause)
   if(session)finish(session)
   audio.pause();audio.removeAttribute('src');audio.load()
   record.onclick=listen.onclick=remove.onclick=null
   node.replaceChildren()
  }
 }
}
