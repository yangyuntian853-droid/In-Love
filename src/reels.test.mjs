import assert from 'node:assert/strict'
import {test} from 'node:test'
import {draftShelf} from './drafts.js'
import {validReel,libraryFrames,visibleFrames,selectedFrames,moveFrame,privateFrame,openingFrame,endingFrame,caption} from './reels.js'
import {filmDocument} from './reel-export.js'

const rows=[
 {id:'flowers',kind:'item',who:'妈妈',when:'2024-05',title:'向日葵',story:'让花晒晒背',now:'我也记得转一下花盆。'},
 {id:'cocoa',kind:'item',who:'妈妈',when:'2019-10',title:'热可可',story:'杯子先温好',voice:'data:audio/ogg;base64,YWJj'},
 {id:'old',kind:'text',type:'diary',who:'妈妈',when:'2024-05',title:'私密日记'},
 {id:'far',kind:'text',type:'letters',who:'爸爸',when:'2020-01',far:true,title:'未寄出'},
 {id:'letter',kind:'text',type:'letters',who:'朋友',when:'2023-05',title:'信',story:'私密正文'},
 {id:'gift',kind:'item',who:'朋友',when:'2023-05',title:'旧相机',sourceLetterId:'letter',story:'私密正文'},
 {id:'train',kind:'item',who:'爸爸',when:'2009-04',title:'未选木头小火车'}
]
const reel={id:'spring',title:'小屋',person:'妈妈',ids:['flowers','cocoa'],opening:'很久以前',ending:'今天也想你。'}
const ids=list=>list.map(m=>m.id)

test('default projection hides private pages and dated memories are ordered',()=>{
 assert.deepEqual(ids(visibleFrames(rows)),['train','cocoa','flowers'])
 assert.deepEqual(ids(visibleFrames(rows,'妈妈')),['cocoa','flowers'])
 assert.deepEqual(ids(visibleFrames(rows,'妈妈','old')),['cocoa','flowers','old'])
 assert.deepEqual(ids(visibleFrames(rows,'朋友','letter')),['gift'])
 assert.deepEqual(ids(libraryFrames(rows,'朋友')),['gift'])
 assert.equal(privateFrame(rows[5]),true)
 assert.deepEqual(ids(libraryFrames(rows.map(m=>m.id==='gift'?{...m,story:'相机的新故事'}:m),'朋友')),['letter','gift'])
})
test('a saved reel preserves explicit order and skips deleted memories without replacements',()=>{
 assert.equal(validReel(reel),true)
 assert.equal(validReel({...reel,ids:['flowers','flowers']}),false)
 assert.equal(validReel({...reel,title:'  '}),false)
 assert.deepEqual(ids(selectedFrames(rows,reel)),reel.ids)
 assert.deepEqual(ids(selectedFrames(rows.slice(1),reel)),['cocoa'])
 const chosen=[...reel.ids]
 moveFrame(chosen,0,-1)
 assert.deepEqual(chosen,reel.ids)
 moveFrame(chosen,1,-1)
 assert.deepEqual(chosen,['cocoa','flowers'])
 assert.equal(openingFrame(reel).story,reel.opening)
 assert.match(caption(endingFrame(reel)),/妈妈.*今天也想你.*我爱你/)
})
test('local cuts are scoped separately from guest, notes, and other accounts',()=>{
 const map=new Map()
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  key:n=>Array.from(map.keys())[n],get length(){return map.size},getItem:k=>map.get(k),
  removeItem:k=>map.delete(k),setItem:(k,v)=>map.set(k,v)
 }})
 try{
  const user={id:12,account:'test'}
  const cuts=owner=>draftShelf(owner,'reels',validReel)
  assert.equal(cuts(user).put(reel),true)
  assert.deepEqual(cuts(user).get(reel.id).ids,reel.ids)
  assert.deepEqual(cuts().all(),[])
  assert.deepEqual(cuts({id:13,account:'other'}).all(),[])
  assert.deepEqual(draftShelf(user,'notes').all(),[])
  assert.equal(cuts(user).remove(reel.id),true)
  assert.deepEqual(cuts(user).all(),[])
 }finally{delete globalThis.localStorage}
})
test('offline film contains no unselected contents and escapes user text',async()=>{
 const drawn=[]
 const render=async m=>{drawn.push(m.id||m.kind);return 'data:image/jpeg;base64,/9j/'}
 const html=await filmDocument({...reel,title:'</title><b>',ending:'</script><x>'},rows,render)
 assert.match(html,/<title>&lt;\/title&gt;&lt;b&gt; · 爱里<\/title>/)
 assert.match(html,/<link\b[^>]*\bhref=["']data:image\//)
 assert.deepEqual(drawn,['opening','flowers','cocoa','ending'])
 assert.ok(html.indexOf('向日葵')<html.indexOf('热可可'))
 assert.match(html,/杯子先温好/)
 assert.match(html,/&lt;\/script&gt;&lt;x&gt;/)
 assert.doesNotMatch(html,/data:audio|YWJj|未寄出|私密日记|未选木头小火车|私密正文|旧相机|<\/title><b>|<\/script><x>/)
 assert.equal((html.match(/<figure/g)||[]).length,4)
 await assert.rejects(filmDocument(reel,rows.slice(1),render),/有回忆已移除/)
 await assert.rejects(filmDocument(reel,rows,async()=>'https://external.invalid'),/画面未能生成/)
})
