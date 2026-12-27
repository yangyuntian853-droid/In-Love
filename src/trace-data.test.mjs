import test from 'node:test'
import assert from 'node:assert/strict'
import {trailFor,dailyKeepsake,anchorFor} from './trace-data.js'
const row=(id,when,who='妈妈',kind='item',type)=>({id,kind,who,when,type})
const rows=[row('cup','2019-10'),row('flower','2024-05'),row('camera','2025-09','阿禾'),row('photo','2011-12','妈妈','photo'),row('card','2026-04','妈妈','text','letters'),row('book','2001-10','妈妈','text','diary'),row('jar','2001-06')]
const hits=['read:cup','read:flower','box','diary','letters','read:camera'].map(doit=>({doit}))
test('a trail groups by the exact person without changing the library or the picking bounds',()=>{
 const before=structuredClone({rows,hits})
 const {anchors,stops}=trailFor('妈妈',rows,hits)
 assert.deepEqual(stops.map(s=>s.row.id),['card','flower','cup','photo','book','jar'])
 assert.equal(anchors.size,5)
 assert.deepEqual(anchors.get(hits[2]).map(m=>m.id),['photo','jar'])
 assert.equal(anchorFor(rows[4],hits),hits[4])
 assert.equal(anchorFor(rows[4],[...hits,{doit:'read:card'}]).doit,'read:card')
 assert.equal(trailFor('妈',rows,hits).stops.length,0)
 assert.deepEqual({rows,hits},before)
})
test('the light chooses another keepsake if possible, with safe empty and single-item states',()=>{
 const [a,b]=rows
 assert.equal(dailyKeepsake([],''),undefined)
 assert.equal(dailyKeepsake([a],a.id),a)
 assert.equal(dailyKeepsake([a,b],a.id),b)
 assert.equal(dailyKeepsake([a,b],'',()=>0),a)
})
