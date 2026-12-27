import assert from 'node:assert/strict'
import {test} from 'node:test'
import {registerHooks} from 'node:module'
import {catalog} from './data.js'

// Storage only needs the two room capacities. Do not allocate a scene here.
registerHooks({load(url,context,next){
 if(url===new URL('./objects.js',import.meta.url).href){
  return {format:'module',source:'export const slots=Array(12),wall=8',shortCircuit:true}
 }
 return next(url,context)
}})
globalThis.location={protocol:'file:'}
globalThis.window={addEventListener(){}}
const {restore}=await import('./store.js')
const backup=rows=>JSON.parse(JSON.stringify({version:1,rows}))
const items=Object.entries(catalog).map(([key,[title,,color]],i)=>({
 id:'saved'+i,kind:'item',key,title,color,when:'2026-12',slot:i<12?i:null
}))
test('both old and new objects can be stored with no typed fields and optional voice',()=>{
 assert.deepEqual(restore(backup(items)),items)
 const withNote=structuredClone(items)
 Object.assign(withNote[0],{who:'妈妈',voice:'data:audio/webm;base64,YWJj'})
 assert.deepEqual(restore(backup(withNote)),withNote)
})
test('backups reject audio from outside the room and invalid object data',()=>{
 for(const voice of ['https://example.invalid/audio','data:text/html;base64,YWJj',{},'data:audio/mp4;base64,not-a-clip']){
  assert.throws(()=>restore(backup([{...items[0],voice}])))
 }
 assert.throws(()=>restore(backup([{...items[0],kind:'text',type:'diary',slot:null,voice:'data:audio/webm;base64,YWJj'}])))
 assert.throws(()=>restore(backup([{...items[0],key:'unknown'}])))
 assert.throws(()=>restore(backup([items[0],{...items[1],slot:items[0].slot}])))
})
