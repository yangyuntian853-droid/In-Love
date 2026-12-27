// node src/object-view.test.mjs — exercise the close-up without WebGL or storage.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'

const stubs={
 'objects.js':`
  export const hits=[],played=[],turned=[]
  export const gestureLabel=()=> 'touch',cancelGesture=()=>{}
  export const playGesture=row=>played.push(row)
  export const turnObject=(row,angle)=>turned.push(angle)`,
 'glb.js':'export const loaded=new Set(),hasGLB=id=>loaded.has(id)',
 'store.js':'export const state={},save=()=>{throw Error("Unexpected save")}'
}
registerHooks({load(url,context,next){
 const source=stubs[url.split('/').at(-1)]
 return source?{format:'module',source,shortCircuit:true}:next(url,context)
}})
const noop=()=>{}
globalThis.location={protocol:'file:'}
globalThis.window=new EventTarget()
globalThis.innerWidth=640
globalThis.matchMedia=()=>({matches:true})
globalThis.ResizeObserver=class{observe(){} disconnect(){}}

// Only the story, menu and text field need persistent state.
const node=()=>({style:{},focus(){document.activeElement=this},closest:()=>null,setAttribute:noop})
const story={...node(),contains:()=>false,innerHTML:''}
const menu={hidden:true,querySelector:()=>null}
const field={...node(),blur:noop,setSelectionRange:noop}
const root={...node(),classList:{contains:()=>false,remove:noop,add:noop},
 replaceChildren(){story.innerHTML=''},
 querySelector(q){
  if(q==='.singleStory')return story
  if(q==='#singleMenu')return menu
  if(q==='textarea')return story.innerHTML.includes('<textarea')?field:null
  if(q==='.singleRetry')return story.innerHTML.includes('singleRetry')?node():null
  return q==='audio'?null:node()
 }}
globalThis.document={body:{dataset:{}},querySelector:()=>root}
const {objectView}=await import('./object-view.js')
const {hits,played,turned}=await import('./objects.js')
const {loaded}=await import('./glb.js')
const pose={seated:true,pins:true},restored=[],routes=[],boxed=[]
const view=objectView({
 renderer:{refresh:noop,illuminate:noop},wake:noop,glide:noop,daylight:noop,approach:noop,
 open:cmd=>routes.push(cmd),begin:()=>pose,restore:p=>restored.push(p),links:()=>'',
 stow:row=>boxed.push(row)
})
const press=(code,extra={})=>view.key({key:code,code,target:document.activeElement,preventDefault:noop,...extra})
const click=single=>root.onclick({target:{closest:()=>({dataset:{single}})}})
const flower={id:'a',title:'花',kind:'item',slot:0,key:'flower',who:'妈妈',when:'2024-05',story:'before',now:'after'}
hits.push({record:flower})
view.start(flower)
assert(view.active()&&!root.hidden)
assert.deepEqual(played,[])
assert.match(story.innerHTML,/before/)
assert.doesNotMatch(story.innerHTML,/after/)
await click('more')
view.pick(hits[0]) // dismiss the menu, without triggering the object
assert(menu.hidden&&view.active()&&!played.length)
view.pick(hits[0])
view.pick(hits[0])
assert.deepEqual(played,[flower])
assert.doesNotMatch(story.innerHTML,/after/)
view.settled()
assert.match(story.innerHTML,/after/)
view.pick(null)
assert(!view.active()&&root.hidden)
assert.deepEqual(restored,[pose])
assert.equal(document.body.dataset.trail,undefined)

// A returning editor or an asynchronous rebuild can replace the hit and record.
view.start(flower)
press('Space')
view.suspend()
view.settled()
assert.match(story.innerHTML,/before/)
hits[0]={record:{...flower,now:'revised'}}
view.resume()
assert.match(story.innerHTML,/revised/)
press('Escape')
assert(!view.active())

const model={...flower,id:'b',key:'tripo',asset:'model'}
hits[0]={record:model}
view.start(model)
assert(root.querySelector('.singleRetry'))
view.drag(50)
assert.equal(turned.length,0)
loaded.add(model.asset)
hits[0]={record:{...model}}
view.refit()
assert(!root.querySelector('.singleRetry'))
press('ArrowRight')
assert(turned[0]>0)
view.drag(-50)
assert(turned[1]<turned[0])
await click('more')
await click('later')
press('KeyP')
press('ArrowLeft')
press('Escape',{isComposing:true})
assert.deepEqual(routes,[])
assert.equal(turned.length,2)
assert.equal(root.querySelector('textarea'),field)
press('Escape')
press('KeyP')
assert.deepEqual(routes,['cinema:b'])
hits.length=0
view.refit()
assert(!view.active())
assert.equal(turned.at(-1),0)
assert.deepEqual(restored,[pose,pose,pose])

// Without a second paragraph the story stays visible. Composing a letter
// remains optional, and putting this object away does not open another page.
const cup={...flower,id:'c',key:'mug',now:'',story:'<tea>'}
hits.push({record:cup})
view.start(cup)
view.pick(hits[0])
view.settled()
assert.match(story.innerHTML,/&lt;tea&gt;/)
assert.match(story.innerHTML,/data-single="later"/)
await click('more')
assert.match(menu.innerHTML,/data-go="write:c"/)
await click('stow')
assert(!view.active())
assert.deepEqual(boxed,[cup])
assert.deepEqual(routes,['cinema:b'])
console.log('Close-up, gesture timing, keyboard, model reload and restoration passed')
