import test from 'node:test'
import assert from 'node:assert/strict'
import {collectPair,validPairs} from './echo-data.js'
import {validateRoom} from './validation.js'
import {privateFrame} from './reels.js'
const now=Date.now()
const image='data:image/jpeg;base64,/9j/2Q=='
const letter={id:22,parentId:11,signature:'小满',firstBy:'小禾',kind:'later',sourceId:'o',item:'orange',first:'先帮你尝一瓣。',body:'我学会了。',created:now}
const reply={...letter,kind:'photo',sourceId:'p',id:23,parentId:12,item:null}
const gift=()=>({id:'o',key:'orange',kind:'item',color:2,when:'2020-01',title:'橘子',story:'原来的故事',now:'只给自己看的后来',slot:0})
test('the same reply stays attached to the original once, without overwriting private fields',()=>{
 const rows=[gift()]
 const saved=collectPair(rows,letter,true,null,'unused')
 assert.equal(saved.story,gift().story)
 assert.equal(saved.now,gift().now)
 assert.equal(saved.slot,0)
 assert.equal(collectPair(rows,letter,true,null,'again'),saved)
 assert.equal(saved.pairs.length,1)
 const before=saved.pairs
 collectPair(rows,{...letter,id:24,signature:'小雨'},true,null,'unused')
 assert.equal(rows.length,1)
 assert.equal(before.length,1)
 assert.equal(saved.pairs.length,2)
 assert.deepEqual(validateRoom(JSON.parse(JSON.stringify({version:1,rows}))),rows)
})
test('the recipient only attaches to the gift from that letter',()=>{
 const rows=[gift(),{...gift(),id:'mine',sourceMailId:11,slot:null}]
 assert.equal(collectPair(rows,letter,false,null,'unused'),rows[1])
 assert.equal(rows[0].pairs,undefined)
 assert.equal(collectPair(rows,{...letter,id:33,parentId:13},false,null,'new').sourceMailId,13)
 assert.ok(privateFrame(rows[2]))
})
test('removed or replaced sources get their own private copy, never overwrite another photo or a similarly named object',()=>{
 const rows=[{id:'p',image:image+'AA',kind:'photo'}]
 const copy=collectPair(rows,reply,true,image,'other')
 assert.equal(copy.id,'other')
 assert.equal(copy.slot,null)
 assert.ok(privateFrame(copy))
 assert.equal(rows[0].pairs,undefined)
 assert.equal(copy.image,image)
 assert.equal(collectPair(rows,letter,true,null,'new').id,'new')
 assert.equal(rows.length,3)
})
test('invalid or repeated pair metadata cannot enter backups',()=>{
 const row=collectPair([],reply,false,image,'photo')
 const p=row.pairs[0]
 for(const invalid of [{id:-1},{when:'2026-13'},{kind:'later'},{firstBy:3},{second:''},{first:'a'.repeat(25001)}]){
  assert.equal(validPairs({...row,pairs:[{...p,...invalid}]}),false)
 }
 assert.equal(validPairs({...row,pairs:[p,p]}),false)
 assert.equal(validPairs({...row,kind:'text'}),false)
})
