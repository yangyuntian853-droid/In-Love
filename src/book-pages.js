import {icons} from './cine-icons.js'

const stamp=when=>String(when||'').replace(/^(\d{4})-(\d\d)$/,(_,y,m)=>y+' 年 '+Number(m)+' 月')

export function bookList(type,rows,{panel,show,btn,notice,esc,wall,art}){
 const album=type==='album'
 const tools=album?btn('visit:wall','照片墙')+btn('upload','＋ 插照片','primary'):
  btn('texts','全部文字')+btn('new:diary',icons.PenLine+'写日记','primary')
 const size=album?rows.length+' 张照片，已上墙 '+rows.filter(m=>m.slot!=null).length+' / '+wall:rows.length+' 篇日记'
 const top='<div class="indexTools"><span>'+size+'</span>'+tools+'</div>'
 function print(m){
  return btn('read:'+m.id,'<span class="printFrame">'+art(m)+'</span><strong>'+esc(m.title)+'</strong><time>'+esc(stamp(m.when))+'</time>','printCard')
 }
 function entry(m){
  // The list indexes private entries by date, title and person only.
  return btn('read:'+m.id,'<time>'+esc(stamp(m.when))+'</time>'+
   '<span><strong>'+esc(m.title)+'</strong><small>'+esc([m.who,m.sample?'示例':''].filter(Boolean).join(' · '))+'</small></span>'+icons.ChevronRight,'entryCard')
 }
 const content=rows.length?'<div class="bookIndex">'+rows.map(album?print:entry).join('')+'</div>':
  '<p class="blankBook">'+(album?'还没有自己的照片。选几张喜欢的，放进相册吧。':'第一篇日记，从今天的一件小事写起。')+'</p>'
 show(album?'照片列表':'日记列表',notice()+top+content)
 panel.classList.add('bindery',album?'prints':'entries')
}

export function bookForm(m,{panel,show,esc,art,moods}){
 const photo=m.kind==='photo'
 const letter=m.type==='letters'
 const title=photo?'编辑照片故事':letter?'编辑信件':m.id?'编辑日记':'写日记'
 const months='<label>时间<input name="when" type="month" value="'+esc(m.when)+'" required min="0001-01" max="9999-12"></label>'
 const person='<label>人物<input name="who" value="'+esc(m.who)+'" maxlength="64" placeholder="想起了谁"></label>'
 const mood='<label>心情<select name="mood"><option value="">不标记</option>'+moods.map((text,i)=>'<option value="'+i+'"'+(m.mood===i?' selected':'')+'>'+esc(text)+'</option>').join('')+'</select></label>'
 const heading='<div class="noteHeading">'+(photo?art(m):'')+'<input name="title" aria-label="标题" value="'+esc(m.title)+'" placeholder="标题" maxlength="64"></div>'
 const area=(key,label,placeholder,rows)=>'<textarea name="'+key+'" aria-label="'+label+'" placeholder="'+placeholder+'" rows="'+rows+'" maxlength="12000">'+esc(m[key])+'</textarea>'
 const note=area('story',photo?'故事':'正文',photo?'那天，镜头外还有什么故事？':letter?'写下想对你说的话……':'写下那天发生的小事……',6)
 const after='<details'+(m.now?' open':'')+'><summary>后来，我也……<small>选填</small></summary>'+area('now','后来，我也……','那件小事，后来成了我的习惯。',2)+'</details>'
 show(title,'<form class="bookForm">'+heading+'<div class="noteFields">'+months+person+mood+'</div>'+note+after+'<button class="primary submit" type="submit">'+icons.Check+'保存</button></form>')
 panel.classList.add('bindery','notePage',photo?'prints':'entries')
}
