import {test} from 'node:test'
import assert from 'node:assert/strict'
import {initSound,sound,recording} from './sound.js'

const defaults={muted:false,music:40,effects:65}
const flush=()=>new Promise(resolve=>setImmediate(resolve))

function setup(){
 const events={},starts=[],gains=[],players=[]
 let context
 const listen=(event,fn)=>{events[event]=fn}
 globalThis.window={addEventListener:listen,AudioContext:class{
  constructor(){context=this}
  currentTime=10
  state='running'
  async resume(){this.state='running'}
  async suspend(){this.state='suspended'}
  async decodeAudioData(bytes){return new Uint8Array(bytes)[0]}
  createGain(){
   const gain={setTargetAtTime(v){this.value=v}}
   gains.push(gain)
   return {gain,connect(){}}
  }
  createBufferSource(){
   return {connect(){},start(at){this.at=at;starts.push(this)},stop(){this.stopped=true}}
  }
 }}
 globalThis.document={addEventListener:listen,querySelectorAll:()=>players}
 globalThis.MutationObserver=class{
  constructor(fn){events.removed=fn}
  observe(){}
  disconnect(){}
 }
 const clips={music:Uint8Array.of(1),page:Uint8Array.of(2),carousel:Uint8Array.of(3)}
 const levels=initSound(clips)
 levels(defaults)
 const unlock=()=>events.pointerdown({isTrusted:true,target:{}})
 return {events,starts,gains,players,levels,unlock,get context(){return context}}
}

test('wait for a gesture, loop once, and respect separate music and effects levels',async()=>{
 const app=setup()
 app.events.pageshow()
 sound('page')
 assert.equal(app.context,undefined)
 app.unlock();app.unlock()
 await flush()
 assert.equal(app.starts.length,1)
 assert(app.starts[0].loop)
 assert.deepEqual(app.gains.map(g=>g.value),[.4,.65])
 app.levels({...defaults,effects:0})
 sound('page')
 await flush()
 assert.equal(app.starts.length,1)
 app.levels({...defaults,music:0})
 sound('page',.6)
 await flush()
 assert.equal(app.gains[0].value,0)
 assert.equal(app.starts[1].at,10.6)
})

test('a stale effect cannot play or cancel a new one and music recovers after the carousel',async()=>{
 const app=setup()
 app.unlock()
 const exit=sound('page')
 sound('carousel')
 exit()
 await flush()
 assert.deepEqual(app.starts.map(s=>s.buffer),[1,3])
 assert(app.gains[0].value<.1)
 app.starts[1].onended()
 assert.equal(app.gains[0].value,.4)
 sound('page')
 app.levels({...defaults,muted:true})
 await flush()
 assert.equal(app.starts.length,2)
})

test('microphone, voice playback, page visibility and mute can overlap without restarting music',async()=>{
 const app=setup()
 app.unlock()
 sound('page')
 await flush()
 recording(true)
 assert(app.starts[1].stopped)
 assert.equal(app.context.state,'suspended')
 app.players.push({paused:false})
 app.events.play()
 recording(false)
 assert.equal(app.context.state,'suspended')
 app.players.length=0
 app.events.removed()
 assert.equal(app.context.state,'running')
 document.hidden=true;app.events.visibilitychange()
 assert.equal(app.context.state,'suspended')
 app.events.pagehide()
 document.hidden=false;app.events.visibilitychange()
 assert.equal(app.context.state,'suspended')
 app.levels({...defaults,muted:true})
 app.events.pageshow();app.unlock()
 assert.equal(app.context.state,'suspended')
 app.levels(defaults)
 await flush()
 assert.equal(app.context.state,'running')
 assert.equal(app.starts.length,2)
})

test('unsupported audio leaves the room usable',()=>{
 const app=setup()
 delete window.AudioContext
 app.unlock()
 app.levels(defaults)
 assert.equal(sound('page'),undefined)
})
