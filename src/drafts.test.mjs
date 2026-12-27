import assert from 'node:assert/strict'
import {draftShelf} from './drafts.js'

const data=new Map()
const storage={
 get length(){return data.size},
 key(i){return [...data.keys()][i]},
 setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k),removeItem:k=>data.delete(k)
}
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage})
const guest=draftShelf(null),owner={id:7,account:'home'}
const first={id:'one',person:'妈妈',body:'我也记得先温杯子。',gift:true,item:'mug',memoryId:'mug'}
const second={id:'two',person:'妈妈',body:'花盆也转了半圈。'}
assert.ok(guest.put(first))
assert.ok(guest.put(second))
assert.equal(draftShelf(owner).all().length,0)
assert.equal(draftShelf(null,'notes').all().length,0)
assert.ok(draftShelf(owner).put({...first,body:'账号里的信'}))
assert.equal(draftShelf({...owner,account:'another'}).all().length,0)
assert.ok(draftShelf(owner,'notes').put({...first,body:'片尾短笺'}))
assert.equal(draftShelf(owner).get('one').body,'账号里的信')
assert.equal(draftShelf(owner,'notes').get('one').body,'片尾短笺')

const reopened=draftShelf(null)
assert.equal(reopened.all().length,2)
assert.equal(reopened.get('one').item,'mug')
assert.ok(reopened.remove('one'))
assert.equal(draftShelf(null).all().length,1)
assert.equal(draftShelf(null).get('two').body,second.body)
assert.equal(draftShelf(owner).get('one').person,'妈妈')
assert.equal(reopened.put({...first,id:'<invalid>'}),false)
assert.equal(reopened.put({...first,body:2}),false)
data.set('sunroom.drafts.v1.guest.letters.broken','{')
assert.equal(draftShelf(null).all().length,1)
const custom=draftShelf(owner,'reels',r=>Array.isArray(r.ids))
assert.ok(custom.put({id:'reel',ids:['mug']}))
assert.equal(custom.put(first),false)

delete globalThis.localStorage
const memory=draftShelf(null)
assert.equal(memory.put(first),false)
assert.equal(memory.temporary('one'),true)
assert.equal(memory.get('one').body,first.body)
assert.ok(memory.remove('one'))
assert.equal(memory.all().length,0)
console.log('Draft storage, account and film isolation, reload and fallback passed')
