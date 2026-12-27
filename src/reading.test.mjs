import {test} from 'node:test'
import assert from 'node:assert/strict'
import {initReading,readingButton,readingControls} from './reading.js'

test('reading size follows the browser setting and preserves the reader’s place',()=>{
 let click,saved='large'
 const root={dataset:{}}
 const sheet={clientHeight:100,scrollTop:200,get scrollHeight(){return root.dataset.reading==='largest'?900:500}}
 globalThis.document={
  documentElement:root,
  querySelectorAll:s=>s.includes('dialog')?[sheet]:[],
  addEventListener(event,listener){if(event==='click')click=listener}
 }
 globalThis.localStorage={getItem:()=>saved,setItem:(key,size)=>{saved=size}}
 const choose=readingSize=>click({target:{closest:()=>({dataset:{readingSize}})}})
 initReading()
 assert.equal(root.dataset.reading,'large')
 assert.match(readingButton(),/当前大字/)
 choose()
 assert.equal(saved,'largest')
 assert.equal(sheet.scrollTop,400)
 assert.match(readingControls(),/data-reading-size="largest" aria-pressed="true"/)
 choose('normal')
 assert.equal(saved,'normal')
 assert.equal(sheet.scrollTop,200)
 localStorage.getItem=localStorage.setItem=()=>{throw Error('storage unavailable')}
 initReading()
 choose()
 assert.equal(root.dataset.reading,'large')
})
