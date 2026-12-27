import {test} from 'node:test'
import assert from 'node:assert/strict'
import {searchIndex,watchQuery,resultList} from './search.js'

const rows=[
 {id:'box',kind:'item',title:'送你的礼物',name:'八音盒',who:'阿禾',mood:0,when:'2025-09',story:'窗外的雪',now:'现在也爱听这段旋律'},
 {id:'letter',kind:'text',name:'信件',title:'明天见',who:'阿禾',mood:1,when:'2025-08',story:'半夜的信'},
 {id:'photo',kind:'photo',name:'照片',title:'Lake view',who:'小阿禾',when:'2024-11',image:'never-search-media'},
 {id:'jar',kind:'item',name:'星星罐',title:'藏起来',when:'2024-11',voice:'private-recording'},
 {id:'diary',kind:'text',name:'日记',title:'雨天',who:'',when:'2023-12',story:'大雨',mood:null}
]
const key=m=>m.name
const ids=items=>items.map(m=>m.id)
const find=searchIndex(rows,key)

test('search titles, object names, stories and later notes across fields and years',()=>{
 for(const query of ['送你的礼物','八音盒','窗外','旋律','阿禾 旋律','温暖 雪','２０２５年９月','2025 年 9 月','2025/9','2025.09','2025-09']){
  assert.deepEqual(ids(find({query})),['box'],query)
 }
 assert.deepEqual(ids(find({query:'ＬＡＫＥ'})),['photo'])
 assert.deepEqual(ids(find({query:'2025年'})),['box','letter'])
 assert.deepEqual(ids(find({query:'never-search-media'})),[])
 assert.deepEqual(ids(find({query:'private-recording'})),[])
})

test('person and mood are exact, composable filters, including unset fields and zero',()=>{
 assert.deepEqual(ids(find({person:'阿禾'})),['box','letter'])
 assert.deepEqual(ids(find({query:'阿禾'})),['box','letter','photo'])
 assert.deepEqual(ids(find({person:'阿禾',mood:0})),['box'])
 assert.deepEqual(ids(find({query:'雪',person:'阿禾',mood:1})),[])
 assert.deepEqual(ids(find({person:'',mood:null})),['jar','diary'])
 assert.deepEqual(ids(find({mood:null})),['photo','jar','diary'])
 assert.deepEqual(find({}),rows)
 assert.deepEqual(searchIndex([],key)({query:'雪'}),[])
})

test('a clock query searches all dates, clearing it restores the chosen month',()=>{
 assert.deepEqual(ids(find({month:'2023-12',query:'   '})),['diary'])
 assert.deepEqual(ids(find({month:'2023-12',query:'2024年11月'})),['photo','jar'])
 assert.deepEqual(ids(find({month:'2023-12'})),['diary'])
})

test('queries avoid intermediate IME input, run once on Enter and ignore detached pages',()=>{
 const listeners={},input={value:'a',isConnected:true,closest:()=>({open:true}),
  addEventListener:(name,fn)=>{listeners[name]=fn}}
 let times=0
 watchQuery(input,()=>times++,()=>{})
 const enter={key:'Enter',preventDefault(){}}
 listeners.compositionstart()
 listeners.input({isComposing:true})
 listeners.keydown(enter)
 assert.equal(times,0)
 input.value='阿禾'
 listeners.compositionend()
 listeners.input({})
 listeners.keydown(enter)
 assert.equal(times,1)
 input.value=''
 listeners.input({})
 assert.equal(times,2)
 input.isConnected=false
 listeners.input({})
 assert.equal(times,2)
})

test('shared results reuse cards, group years, and load large matches in batches',()=>{
 const deck={children:[],get firstElementChild(){return this.children[0]},
  insertBefore(node,before){
   const at=this.children.indexOf(before)
   this.children.splice(at===-1?this.children.length:at,0,node)
  }}
 const node=()=>({
  get nextElementSibling(){return deck.children[deck.children.indexOf(this)+1]},
  remove(){const i=deck.children.indexOf(this);if(i!==-1)deck.children.splice(i,1)},
  focus(){}
 })
 globalThis.document={createElement:tag=>tag==='template'?{
  set innerHTML(html){this.content={firstElementChild:Object.assign(node(),{html})}}
 }:node()}
 try{
  let builds=0
  const render=resultList(deck,m=>{builds++;return m.id},true)
  const many=Array.from({length:56},(_,i)=>({id:'i'+i,when:i<40?'2025-12':'2023-10'}))
  render(many,'')
  assert.equal(builds,32)
  assert.equal(deck.children.length,34)
  const first=deck.children[1]
  deck.children.at(-1).onclick()
  assert.equal(builds,56)
  assert.equal(deck.children.length,58)
  render(many.slice(0,3),'')
  assert.equal(builds,56)
  assert.equal(deck.children[1],first)
  render([],'无匹配')
  assert.equal(deck.children.length,1)
  assert.equal(deck.children[0].textContent,'无匹配')
  render(many,'',{id:'i39',offset:980})
  assert.equal(deck.children.length,58)
  assert.equal(deck.scrollTop,980)
  render(many,'',{id:'deleted',offset:980})
  assert.equal(deck.children.length,34)
  assert.equal(deck.scrollTop,0)
 }finally{delete globalThis.document}
})
