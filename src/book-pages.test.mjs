import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bookList,bookForm} from './book-pages.js'

function page(){
 const api={
  panel:{classList:{add(){}}},wall:8,moods:['温暖','想念'],
  btn:(cmd,label)=>'<button data-go="'+cmd+'">'+label+'</button>',
  art:()=>'<img>',notice:()=>'',
  esc:value=>String(value??'').replaceAll('<','&lt;').replaceAll('"','&quot;'),
  show(title,html){api.title=title;api.html=html}
 }
 return api
}

test('diary list indexes the date and person without revealing either private text field',()=>{
 const ui=page()
 bookList('diary',[{id:'d',title:'<雨天>',who:'妈妈',when:'2025-09',story:'长正文',now:'后记'}],ui)
 assert.match(ui.html,/2025 年 9 月/)
 assert.match(ui.html,/妈妈/)
 assert.match(ui.html,/&lt;雨天/)
 assert.doesNotMatch(ui.html,/长正文|后记|<雨天>/)
 assert.match(ui.html,/data-go="read:d"/)
 assert.match(ui.html,/data-go="new:diary"/)
})

test('album list counts the first frame and retains insertion and wall access when empty',()=>{
 const ui=page()
 bookList('album',[{id:'first',slot:0},{id:'stored',slot:null}],ui)
 assert.match(ui.html,/2 张照片，已上墙 1 \/ 8/)
 assert.match(ui.html,/data-go="read:stored"/)
 bookList('album',[],ui)
 assert.match(ui.html,/data-go="upload"/)
 assert.match(ui.html,/data-go="visit:wall"/)
})

test('editing a photo or diary keeps the first mood, date, story and optional later note',()=>{
 const ui=page()
 for(const kind of ['text','photo']){
  bookForm({id:'a',kind,when:'2026-03',mood:0,title:'"春天"',story:'花开了',now:'我也种了花'},ui)
  assert.equal(ui.title,kind==='photo'?'编辑照片故事':'编辑日记')
  assert.match(ui.html,/value="&quot;春天&quot;"/)
  assert.match(ui.html,/value="2026-03"/)
  assert.match(ui.html,/value="0" selected/)
  assert.match(ui.html,/name="story"[^>]*>花开了/)
  assert.match(ui.html,/<details open>.*name="now"[^>]*>我也种了花/)
 }
 bookForm({kind:'text'},ui)
 assert.equal(ui.title,'写日记')
 assert.doesNotMatch(ui.html,/<details open>/)
})
