import assert from 'node:assert/strict'
import {test} from 'node:test'
import {localFrames,side,firstIndex,pastRows} from './film-pairs.js'
import {visibleFrames,selectedFrames} from './reels.js'
import {filmDocument} from './reel-export.js'

const pair={kind:'later',id:9,first:'先尝一瓣',firstBy:'妈妈',second:'今天也先尝了一瓣',secondBy:'小满',when:'2026-07'}
const gift={kind:'item',key:'orange',id:'fruit',title:'橘子',who:'妈妈',when:'2015-08',story:pair.first,now:pair.second,
 voice:'recording',sourceLetterId:'letter',sourceMailId:8,pairs:[pair]}
const view={...pair,kind:'photo',first:'天黑前到了海边',second:'你把我也拉进合照',id:11}
const photo={id:'snap',title:'海边',who:'小满',kind:'photo',when:'2019-06',story:view.second,pairs:[view]}
const letter={kind:'text',type:'letters',id:'letter',who:gift.who,when:gift.when,story:gift.story,now:gift.now}
const other={kind:'item',id:'other',title:'花',when:'2025-10',who:'妈妈'}
const rows=[gift,photo,letter,other]
const stories=frames=>frames.map(m=>m.story)
test('respect visibility and person filters; preserve the room and keep photo dates',()=>{
 const saved=structuredClone(rows)
 const projected=localFrames(visibleFrames(rows))
 assert.deepEqual(projected.map(m=>m.id),['snap','snap','other'])
 assert.deepEqual(localFrames(visibleFrames(rows,'妈妈')),[other])
 const [a,b]=projected
 assert.deepEqual(stories([a,b]),[view.first,view.second])
 assert.equal(a[side].label,'正面')
 assert.equal(b[side].label,'背面')
 assert.equal(b[side].author,view.secondBy)
 assert.equal(b.when,a.when)
 assert.equal(b.when,photo.when)
 assert.deepEqual(rows,saved)
})
test('an explicitly included private gift plays the original and reply exactly once',()=>{
 const frames=localFrames(visibleFrames(rows,'妈妈','letter'))
 assert.equal(firstIndex(frames,'letter'),0)
 assert.deepEqual(stories(frames),[pair.first,pair.second,undefined])
 const [first,reply]=frames
 assert.equal(first.when,gift.when)
 assert.equal(reply.when,pair.when)
 assert.equal(first.now,'')
 assert.equal(reply.voice,undefined)
 assert.equal(first.voice,gift.voice)
 assert.deepEqual(pastRows(rows,first),[first])
 assert.deepEqual(pastRows(rows,reply),[reply,photo,other])
 assert.equal(gift.story,pair.first)
 assert.equal(gift.now,pair.second)
})
test('edited sources retain their own frame, and each pair can be located in a custom order',()=>{
 const more={...pair,first:'我带了一篮橘子',second:'我现在也会带',id:12}
 const edited={...gift,story:'后来补记的文字',now:'另记',pairs:[pair,more]}
 const list=selectedFrames([edited,photo,other],{ids:['other','fruit','snap']})
 assert.deepEqual(list,[other,edited,photo])
 const frames=localFrames(list)
 assert.deepEqual(stories(frames),[undefined,edited.story,pair.first,pair.second,more.first,more.second,view.first,view.second])
 assert.equal(firstIndex(frames,'fruit'),1)
 assert.equal(firstIndex(frames,'fruit',12),4)
 assert.equal(firstIndex(frames,'fruit',99),1)
 assert.equal(firstIndex(frames,'snap',11),6)
 assert.equal(firstIndex(frames,'letter'),1)
 assert.equal(firstIndex(frames),0)
})
test('offline films never pick up additional pair text or signatures',async()=>{
 const drawn=[]
 const html=await filmDocument({ids:['snap'],title:'海边',person:'你',opening:'',ending:''},rows,async m=>{
  drawn.push(m.kind)
  return 'data:image/jpeg;base64,/9j/'
 })
 assert.deepEqual(drawn,['opening','photo','ending'])
 assert.ok(html.includes(view.second))
 assert.ok(!html.includes(view.first))
 assert.ok(!html.includes(view.firstBy))
})
