import assert from 'node:assert/strict'
import {test,beforeEach,afterEach} from 'node:test'
import {preparePhotos,primePhoto,photoTag} from './photo-preview.js'

const url=n=>'data:image/jpeg;base64,'+Buffer.from(String(n)).toString('base64')
const photo=(n,id='a')=>({id,kind:'photo',image:url(n)})
const flush=()=>new Promise(r=>setImmediate(r))
let tiles,draws,decoding,observer,removals
function add(tag){
 const key=/data-photo-preview="(\d+)"/.exec(tag)[1]
 const tile={nodeType:1,isConnected:true,dataset:{photoPreview:key},removeAttribute(name){
  if(name==='data-photo-preview')delete this.dataset.photoPreview
 }}
 tiles.push(tile)
 return tile
}
beforeEach(()=>{
 tiles=[];draws=[];decoding=[]
 globalThis.document={
  body:{},querySelectorAll:()=>tiles.filter(t=>t.isConnected&&t.dataset.photoPreview),
  createElement:()=>({
   getContext(){return {drawImage:()=>{}}},
   toDataURL(type,quality){
    draws.push([this.width,this.height,type,quality])
    return url('preview'+draws.length)
   }
  })
 }
 globalThis.Image=class {
  naturalWidth=900
  naturalHeight=1800
  removeAttribute(name){delete this[name]}
  decode(){return new Promise((resolve,reject)=>decoding.push({resolve,reject,src:this.src}))}
 }
 globalThis.IntersectionObserver=class {
  constructor(fn){this.fn=fn;this.items=new Set();observer=this}
  observe(img){this.items.add(img)}
  unobserve(img){this.items.delete(img)}
  show(...imgs){this.fn(imgs.map(target=>({target,isIntersecting:true})))}
  disconnect(){this.items.clear()}
 }
 globalThis.MutationObserver=class {
  constructor(fn){this.fn=fn;removals=this}
  observe(){}
  disconnect(){}
 }
 preparePhotos(null)
})
afterEach(()=>{
 for(const k of ['Image','document','IntersectionObserver','MutationObserver'])delete globalThis[k]
})

test('upload reuses the canvas and matching restored photos, preserving the original row',async()=>{
 const row=photo('one'),original=JSON.stringify(row)
 const tag=photoTag(row,'"><script>')
 assert(!tag.includes('<script>')&&!tag.includes(row.image))
 const a=add(tag),b=add(photoTag({...row,id:'b'}))
 const small=primePhoto(row.image,{width:1700,height:850})
 assert.deepEqual(draws,[[320,160,'image/jpeg',.72]])
 await flush()
 observer.show(a,b)
 assert.equal(a.src,small)
 assert.equal(b.src,small)
 assert.equal(JSON.stringify(row),original)
 assert.equal(decoding.length,0)
})

test('legacy pictures wait for visibility, coalesce page copies and cap parallel decodes',async()=>{
 const tag=photoTag(photo(1)),a=add(tag),clone=add(tag)
 const b=add(photoTag(photo(2))),c=add(photoTag(photo(3))),removed=add(photoTag(photo(4)))
 await flush()
 assert.equal(decoding.length,0)
 removed.isConnected=false;removals.fn([{removedNodes:[removed]}])
 assert(!observer.items.has(removed))
 observer.show(a,clone,b,c,removed)
 assert.deepEqual(decoding.map(d=>d.src),[url(1),url(2)])
 decoding[0].resolve();await flush()
 assert.deepEqual(draws,[[160,320,'image/jpeg',.72]])
 assert.ok(a.src&&a.src===clone.src)
 assert.equal(decoding.length,3)
 assert.equal(decoding[2].src,url(3))
 b.isConnected=false
 decoding[1].resolve();decoding[2].reject(new Error('no decoder'));await flush()
 assert.equal(b.src,undefined)
 assert.equal(c.src,url(3))
})

test('reusing a photo ID after restore never reuses its previous pixels',async()=>{
 const old=photo(1),fresh=photo(2)
 primePhoto(old.image,{width:100,height:100})
 const b=add(photoTag(fresh))
 await flush();observer.show(b)
 assert.equal(decoding[0].src,fresh.image)
 fresh.image=url(3)
 decoding[0].resolve();await flush()
 assert.equal(b.src,undefined)
 assert.equal(decoding[1].src,fresh.image)
 decoding[1].resolve();await flush()
 assert.equal(b.src,url('preview2'))
})

test('guest and account changes discard cache and ignore late completions',async()=>{
 const row=photo('same')
 primePhoto(row.image,{width:30,height:50})
 preparePhotos({id:1})
 const a=add(photoTag(row))
 await flush();observer.show(a)
 assert.equal(decoding.length,1)
 preparePhotos({id:2})
 decoding[0].resolve();await flush()
 assert.equal(a.src,undefined)
 const b=add(photoTag(row))
 await flush();observer.show(b)
 assert.equal(decoding.length,2)
 decoding[1].resolve();await flush()
 assert.equal(b.src,url('preview2'))
})

test('eviction and unavailable canvas or observers leave the original usable',async()=>{
 for(let n=0;n<=160;n++)primePhoto(url(n),{width:600,height:300})
 const a=add(photoTag(photo(0))),b=add(photoTag(photo(160)))
 await flush();observer.show(a,b)
 assert.equal(decoding.length,1)
 assert.equal(b.src,url('preview161'))
 document.createElement=()=>({getContext:()=>null})
 decoding[0].resolve();await flush()
 assert.equal(a.src,url(0))
 delete globalThis.IntersectionObserver
 preparePhotos(null)
 const other=add(photoTag(photo('last')))
 await flush()
 decoding[1].resolve();await flush()
 assert.equal(other.src,url('last'))
})
