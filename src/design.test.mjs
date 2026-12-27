import {test} from 'node:test'
import assert from 'node:assert/strict'
import {designValid,defaultDesign} from './design.js'
import {validateRoom} from './validation.js'

test('legacy designs admit only supported shapes, fields and ranges',()=>{
 for(const k of ['mug','vase','frame','box','lamp','book','bottle']){
  const s=defaultDesign(k)
  assert(designValid(s))
  assert(designValid({...s,height:.65,width:1.35,wear:1,body:'#aB0F22'}))
  assert(designValid({...s,height:1.45,width:.7,wear:0}))
  for(const change of [
   {body:0},{trim:'#fff'},{accent:'#ffffff;'},{body:'transparent'},
   {shape:'constructor'},{motif:'url'},{material:'glass'},{extra:1},
   {height:1.46},{height:NaN},{width:Infinity},{width:'1'},{wear:-.1},{wear:1.01},
   {parts:[{}]},{parts:{}},{parts:null}
  ])assert(!designValid({...s,...change}))
  delete s.height
  assert(!designValid(s))
 }
 for(const invalid of [null,undefined,{},1,'mug',[],Object.create(defaultDesign('mug'))])assert(!designValid(invalid))
 assert.equal(defaultDesign('__proto__'),null)
 assert(!designValid(defaultDesign('parts')))
})

test('composed keepsakes limit part counts, coordinates and fields',()=>{
 const spec=defaultDesign('parts')
 const part={type:'sphere',size:[.03,10,1],at:[-6,6,0],rotation:[360,-360,90],color:'#ecdad1'}
 const valid=parts=>designValid({...spec,parts})
 for(const type of ['sphere','box','cylinder','cone','torus'])assert(valid([{...part,type}]))
 assert(valid(Array(24).fill(part)))
 for(const invalid of [[],Array(25).fill(part),Array(2),[null]])assert(!valid(invalid))
 for(const patch of [
  {type:'mesh'},{size:[1,.02,2]},{size:[1,2,10.01]},{at:[1,-7,0]},{rotation:[361,1,2]},
  {at:[1,,0]},{at:[1,2]},{at:[1,2,3,4]},{rotation:[0,0,'0']},{size:[NaN,0,1]},
  {color:'#abc'},{url:'x'}
 ])assert(!valid([{...part,...patch}]))
})

test('room imports preserve legacy custom items and reject malformed designs',()=>{
 const item={
  id:'mug1',kind:'item',key:'custom',title:'搪瓷杯',who:'奶奶',story:'我爱你。',
  when:'2026-12',slot:0,color:1,preview:'data:image/png;base64,YWJj',
  design:{
   shape:'mug',body:'#fff9ed',trim:'#3472ae',accent:'#cb3b36',material:'ceramic',
   motif:'flower',height:1,width:1,wear:0,parts:[]
  }
 }
 const restore=design=>validateRoom({version:1,rows:[{...item,design}]})
 assert.deepEqual(restore(structuredClone(item.design)),[item])
 for(const design of [undefined,{...item.design,body:'#fff'},{...item.design,shape:'parts'}]){
  assert.throws(()=>restore(design))
 }
})
