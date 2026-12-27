// node src/voice.test.mjs — no browser, microphone or actual recording.
import assert from 'node:assert/strict'
import {voiceNote,validVoice} from './voice.js'

const old='data:audio/mp4;base64,AQ=='
for(const type of ['webm','mp4','ogg'])assert(validVoice('data:audio/'+type+';base64,QQ=='))
for(const invalid of [null,'',{},'blob:abc','https://example.com/memo','data:text/html;base64,AAAA',
 'data:audio/webm;codecs=opus;base64,AAAA','data:audio/mpeg;base64,AAAA',
 old+'\n',old+'=',old+'" onload="',old.replace('AQ==',''),old.replace('AQ==','A===')])assert(!validVoice(invalid))
const full='data:audio/webm;base64,'+'A'.repeat(2000000)
assert(validVoice(full))
assert(!validVoice(full+'AAAA'))

class Element{
 children=[]
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes}
 setAttribute(k,v){this[k]=v}
 removeAttribute(k){delete this[k]}
 play(){this.playing=true}
 pause(){this.playing=false}
 load(){}
 click(){assert(!this.disabled&&!this.hidden);this.onclick()}
}
globalThis.document=Object.assign(new EventTarget(),{createElement:()=>new Element()})
globalThis.FileReader=class{
 async readAsDataURL(blob){
  this.result='data:'+blob.type+';base64,'+Buffer.from(await blob.arrayBuffer()).toString('base64')
  this.onload()
 }
}
const flush=()=>new Promise(resolve=>setImmediate(resolve))
const timers=new Map()
globalThis.setTimeout=globalThis.setInterval=(fn,ms)=>{timers.set(fn,ms);return fn}
globalThis.clearTimeout=globalThis.clearInterval=key=>timers.delete(key)
const tick=ms=>{
 const entry=Array.from(timers).find(([,delay])=>delay===ms)
 assert(entry);entry[0]()
}
const track=()=>({stops:0,stop(){this.stops++}})
let next=track(),recorder,permission,requests=0,format='audio/webm;codecs=opus'
const devices={async getUserMedia(config){
 assert.deepEqual(config,{audio:true})
 requests++
 const stream={getTracks:()=>tracks},tracks=[next]
 await permission
 return stream
}}
Object.defineProperty(globalThis,'navigator',{value:{mediaDevices:devices},configurable:true})
globalThis.MediaRecorder=class{
 static isTypeSupported(type){return type===format}
 constructor(stream,opts){recorder=this;this.mimeType=opts.mimeType}
 start(){this.state='recording'}
 emit(data){this.ondataavailable?.({data:new Blob([data],{type:this.mimeType})})}
 stop(){
  this.state='inactive'
  queueMicrotask(()=>{this.emit('b');this.onstop?.()})
 }
}
function mount(value){
 const node=new Element(),busy=[]
 const voice=voiceNote(node,value,b=>busy.push(b))
 const [tools,audio,status,help]=node.children,[record,listen,remove]=tools.children
 assert.match(help.textContent,/小屋和备份.*不随信寄出/)
 return {voice,audio,busy,status,record,listen,remove}
}

const first=mount()
assert.equal(requests,0)
assert.equal(first.voice.value,'')
first.record.click();await flush()
assert.match(first.record.textContent,/停止录音/)
recorder.emit('a')
tick(45000)
assert.equal(next.stops,1)
await flush()
assert.equal(first.voice.value,'data:audio/webm;base64,YWI=')
assert.deepEqual(first.busy,[true,false])
assert.equal(timers.size,0)
first.listen.click();assert(first.audio.playing)
first.remove.click();assert(!first.audio.playing)
assert.equal(first.voice.value,'')
first.voice.dispose()

// Retry leaves the original intact on denied permission, overflow and errors.
const again=mount(old)
permission=Promise.reject({name:'NotAllowedError'})
again.record.click();await flush()
assert.match(again.status.textContent,/权限/)
assert.equal(again.voice.value,old)
permission=null;next=track()
again.record.click();await flush()
recorder.emit(new Uint8Array(1500001));await flush()
assert.match(again.status.textContent,/1.5 MB/)
assert.equal(again.voice.value,old)
assert.equal(next.stops,1)
next=track()
again.record.click();await flush()
recorder.onerror({error:Error()});await flush()
assert.equal(next.stops,1)
assert.equal(again.voice.value,old)
assert.deepEqual(again.busy,[true,false,true,false,true,false])
again.voice.dispose()

// A late permission response must not steal a newer take or keep tracks live.
format='audio/mp4'
const delayed=mount()
let resolve
const stale=next=track()
permission=new Promise(done=>{resolve=done})
delayed.record.click();delayed.record.click()
next=track();permission=null
delayed.record.click();await flush()
resolve();await flush()
assert.equal(stale.stops,1);assert.equal(next.stops,0)
document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));await flush()
document.hidden=false
assert.equal(next.stops,1)
assert.equal(delayed.voice.value,'data:audio/mp4;base64,Yg==')
assert.deepEqual(delayed.busy,[true,false,true,false])
delayed.voice.dispose()

for(const pending of [true,false]){
 const edit=mount(old)
 next=track()
 edit.record.click()
 if(!pending)await flush()
 edit.voice.dispose();edit.voice.dispose()
 await flush()
 assert.equal(next.stops,1)
 assert.equal(edit.voice.value,old)
 assert.deepEqual(edit.busy,[true,false])
}
assert.equal(timers.size,0)
globalThis.MediaRecorder=undefined
const readOnly=mount(old)
assert(readOnly.record.disabled)
readOnly.listen.click();assert(readOnly.audio.playing)
readOnly.voice.dispose();assert(!readOnly.audio.playing)
console.log('Voice notes passed · formats, size, duration, retry, permissions, cleanup and playback')
