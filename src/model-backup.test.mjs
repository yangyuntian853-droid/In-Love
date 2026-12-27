import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {glbFixture} from './glb-fixture.mjs'
import {validateRoom} from './validation.js'

globalThis.location={protocol:'http:'}
const {toBase64,fromBase64,verifyModel}=await import('./asset-io.js')
const {readModels,importModels,backupModels}=await import('./model-backup.js')
const bytes=Uint8Array.from(glbFixture()).buffer
const asset=createHash('sha256').update(new Uint8Array(bytes)).digest('hex')
const row={kind:'item',key:'tripo',id:'cat',title:'木雕小猫',color:0,when:'2026-12',asset,preview:'data:image/webp;base64,QUJD'}
const rows=[row,{...row,id:'cat2'}]

test('room rows contain portable references and cannot masquerade as other designs',()=>{
 assert.deepEqual(validateRoom({version:1,rows}),rows)
 for(const changes of [{asset:'wrong'},{asset:null},{design:{}},{key:'mug'},{kind:'text',type:'diary'},{preview:''}]){
  assert.throws(()=>validateRoom({version:1,rows:[{...row,...changes}]}))
 }
})
test('model backup verifies references before writing, skips extras and deduplicates models',async t=>{
 const calls=[]
 t.mock.method(globalThis,'fetch',async(url,request)=>{
  const data=JSON.parse(request.body)
  assert.equal(data.owner,17)
  assert.equal(data.asset,asset)
  calls.push(url)
  if(url==='/api/tripoasset')return new Response(bytes,{headers:{'content-type':'model/gltf-binary'}})
  assert.equal(url,'/api/tripoimport')
  assert.equal(data.base64,toBase64(bytes))
  return Response.json({asset})
 })
 const models=await backupModels(rows,17)
 assert.deepEqual(Object.keys(models),[asset])
 assert.deepEqual(fromBase64(models[asset]),bytes)
 const parsed=await readModels(rows,{...models,other:'not a model'})
 assert.equal(parsed.size,1)
 for(const data of [{},null,{[asset]:'ABCD'},{[asset]:toBase64(glbFixture(false).buffer)}]){
  await assert.rejects(readModels(rows,data))
 }
 assert.deepEqual(calls,['/api/tripoasset'])
 await importModels(parsed,17)
 assert.deepEqual(calls,['/api/tripoasset','/api/tripoimport'])
 await assert.rejects(verifyModel('0'.repeat(64),bytes))
 assert.equal(await backupModels([],17),undefined)
})
