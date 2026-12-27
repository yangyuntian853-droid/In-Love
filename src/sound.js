// One clock for the music and the room effects. Voice notes use their own
// native players, so muting this mix never silences someone's recording.
let room
export function sound(name,delay=0){
 return room?.play(name,delay)
}
export function recording(active){
 room?.recording(active)
}

export function initSound(clips){
 let context,music,effects,levels,playing=false,started=false
 let listening=false,microphone=false,away=false,current
 const cache=new Map()
 async function decode(name){
  // decodeAudioData takes ownership of the input. Keep the bundled bytes.
  if(!cache.has(name))cache.set(name,context.decodeAudioData(clips[name].slice().buffer))
  return cache.get(name)
 }
 function source(buffer,output){
  const node=context.createBufferSource()
  node.buffer=buffer
  node.connect(output)
  return node
 }
 function volume(){
  const time=context.currentTime
  const duck=current?.name==='carousel'
  music.gain.setTargetAtTime(levels.music/100*(duck?.12:1),time,duck?.045:.11)
  effects.gain.setTargetAtTime(levels.effects/100,time,.018)
 }
 function sync(gesture=false){
  const on=!levels.muted&&!document.hidden&&!away&&!microphone&&!listening
  if(!on){
   current?.cancel()
   if(playing){
    playing=false
    context.suspend().catch(()=>{})
   }
   return
  }
  if(!context){
   if(!gesture)return
   try{
    context=new (window.AudioContext||window.webkitAudioContext)()
    music=context.createGain();effects=context.createGain()
    music.gain.value=0;effects.gain.value=levels.effects/100
    music.connect(context.destination);effects.connect(context.destination)
   }catch{context=null;return}
  }
  // An interrupted mobile context may need another user gesture to resume.
  if(!playing||context.state!=='running')context.resume().catch(()=>{})
  playing=true
  if(!levels.effects)current?.cancel()
  volume()
  if(!started&&levels.music){
   started=true
   decode('music').then(buffer=>{
    const node=source(buffer,music)
    node.loop=true
    node.start()
   }).catch(()=>{}) // A failed clip must not block any other interaction.
  }
 }
 function play(name,delay){
  if(!playing||!levels.effects||!Object.hasOwn(clips,name))return
  // Only the latest action can make a sound, even if decoding finishes
  // after a second page turn, an exit from a close-up, or a mute.
  current?.cancel()
  const when=context.currentTime+delay
  let node
  function finish(){
   if(current?.cancel!==cancel)return
   current=null
   if(name==='carousel')volume()
  }
  function cancel(){
   if(current?.cancel!==cancel)return
   node?.stop()
   finish()
  }
  current={name,cancel}
  if(name==='carousel')volume()
  decode(name).then(buffer=>{
   if(current?.cancel!==cancel)return
   node=source(buffer,effects)
   node.onended=finish
   node.start(when)
  }).catch(finish)
  return cancel
 }
 room={play,recording(active){microphone=active;sync()}}

 function unlock(e){
  if(playing&&context.state==='running'||!e.isTrusted)return
  if(e.metaKey||e.altKey||e.ctrlKey||e.repeat||e.isComposing||e.code==='KeyM')return
  if(e.target.closest?.('[data-sound-toggle],[data-sound-level],audio'))return
  sync(true)
 }
 for(const event of ['pointerdown','pointerup','click','keydown'])window.addEventListener(event,unlock,true)
 document.addEventListener('change',e=>{
  if(e.target.dataset?.soundLevel==='effects')sound('page')
 })
 document.addEventListener('visibilitychange',()=>sync())
 window.addEventListener('pagehide',()=>{away=true;sync()})
 window.addEventListener('pageshow',()=>{away=false;sync()})

 // A dialog can replace the player before its pause event reaches document.
 // Watch removals only while a voice note is actually playing.
 const changes=new MutationObserver(voices)
 function voices(){
  const active=[...document.querySelectorAll('audio')].some(a=>!a.paused&&!a.ended&&!a.error)
  if(active===listening)return
  listening=active
  if(active)changes.observe(document.body,{childList:true,subtree:true})
  else changes.disconnect()
  sync()
 }
 for(const event of ['play','pause','ended','emptied','error'])document.addEventListener(event,voices,true)
 return next=>{
  const userChange=!!levels
  levels=next
  sync(userChange)
 }
}
