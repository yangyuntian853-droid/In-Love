import assert from 'node:assert/strict'
import {test} from 'node:test'
import {catalog,categories} from './data.js'
import {cabinet,moments,wishes,staging} from './keepsake-data.js'
import cards from './props.json' with {type:'json'}

test('each object has a prompt and its own rendered shelf picture',()=>{
 const groups=categories.slice(1).map((_,i)=>cabinet(i+1))
 assert.deepEqual(groups.map(x=>x.length),[8,8,8,8])
 assert.deepEqual(groups.flat().sort(),Object.keys(catalog).sort())
 assert.deepEqual(Object.keys(cards).sort(),Object.keys(catalog).sort())
 assert.equal(new Set(Object.values(cards)).size,32)
 for(const key of Object.keys(catalog)){
  assert.match(moments[key],/？$/)
  assert.ok(wishes[key]?.length)
  assert.match(cards[key],/^data:image\/webp;base64,UklGR/)
 }
})

test('trying another position and cancelling never touch the saved scene',()=>{
 const old={id:'a',kind:'item',slot:0,key:'camera',who:'妈妈',voice:'data:audio/mp4;base64,AQ==',story:'我爱你。'}
 const photo={id:'p',kind:'photo',slot:0}
 const stored={id:'b',kind:'item',slot:null,key:'house'}
 const rows=[old,photo,stored],item={id:'c',kind:'item',key:'snowglobe'}
 const initial=structuredClone(rows)
 const full=staging(rows,item,0)
 assert.equal(full.occupant,old)
 assert.deepEqual(full.rows,[{...old,slot:null},photo,stored,{...item,slot:0}])
 for(const slot of [1,null]){
  const t=staging(rows,item,slot)
  assert(!t.occupant)
  assert.deepEqual(t.rows,[...initial,{...item,slot}])
 }
 assert.deepEqual(rows,initial)
 assert.equal(item.slot,undefined)
})

test('a full room always keeps one item per spot and returns the original intact',()=>{
 const all=Array.from({length:12},(_,slot)=>({kind:'item',id:'i'+slot,slot,story:'回忆'+slot}))
 for(let i=0;i<all.length;i++){
  const {rows}=staging(all,{kind:'item',id:'new'},i)
  assert.deepEqual(rows.filter(m=>m.slot==null),[{...all[i],slot:null}])
  assert.equal(new Set(rows.map(m=>m.slot)).size,13)
  assert.equal(rows.at(-1).slot,i)
 }
})
