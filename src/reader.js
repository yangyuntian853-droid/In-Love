import {unfold,turnSheet} from './turn.js'
import {sound} from './sound.js'
import {photoTag} from './photo-preview.js'
import samples from './web/photos.webp'
import {icons} from './cine-icons.js'

// The proof sheets use the wall's existing prints, not saved memories.
// The first open spread leaves one pocket free for the visitor's own photo.
const proofs=[[1,'海边的电车'],null,[5,'风里的白花'],[4,'晚归的船'],[0,'银杏小路'],[3,'雪山倒影'],null,[7,'雾里的清晨']]
const pad=n=>String(n).padStart(2,'0')
const month=when=>String(when||'').replace(/^(\d{4})-(\d{2})$/,(_,y,m)=>y+' 年 '+Number(m)+' 月')
const svg=path=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+path+'</svg>'
const plus=svg('<path d="M12 5v14M5 12h14"/>')
const listIcon=svg('<path d="M8 5h13M8 12h13M8 19h13M3 5h.2M3 12h.2M3 19h.2"/>')
const photoIcon=svg('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.6"/><path d="M4 18l4-4 2 2 6-6 5 5"/>')
// Small pressed sprig on the flyleaf. Kept inline so it turns with the page.
const sprig=`<svg class="sprig" aria-hidden="true" viewBox="0 0 112 60">
 <path d="M15 53Q49 46 80 15M43 42Q44 33 39 22M55 36Q68 38 77 34M63 30Q65 21 61 12" />
 <g fill="currentColor" stroke="none">
 <path d="M41 44Q29 30 18 34Q27 46 41 44M48 41Q55 55 73 50Q63 39 48 41M44 36Q44 20 32 15Q32 28 44 36M44 35Q44 26 53 21Q53 29 44 35M64 22Q56 17 58 6Q66 12 64 22M71 36Q78 28 94 31Q82 39 71 36M71 24Q81 18 88 23Q79 28 71 24M73 21Q69 10 76 4Q79 13 73 21M77 18Q84 7 94 8Q88 17 77 18"/>
 <circle cx="29" cy="49" r="1.6"/><circle cx="95" cy="19" r="2"/><circle cx="86" cy="43" r="1.8"/></g></svg>`

// Album pockets have their own order, independent of wall assignments.
// Older saves have no pocket numbers. Keep their original import order.
export function pockets(rows){
 const photos=rows.filter(m=>m.kind==='photo'),grid=[],loose=[]
 for(const m of photos){
 const n=m.pocket
 if(Number.isSafeInteger(n)&&n>=0&&n<4*photos.length+4&&!grid[n])grid[n]=m
 else loose.push(m)
 }
 let n=0
 for(const m of loose){while(grid[n])n++;grid[n]=m}
 return grid
}
export function reader({show,btn,esc,origin,records,insert,notice,showSamples}){
 const small=matchMedia('(max-width: 670px)')
 const low=matchMedia('(max-height: 490px)')
 const panel=document.querySelector('#panel')
 // Remember the actual entry or pocket. Changing from one page to two
 // and back must not lose the selected item on a right-hand page.
 const positions={diary:0,album:0}
 let active=''
 const visible=()=>panel.open&&panel.classList.contains('book')
 const label={diary:'日记',album:'相册'}
 function photo(m,i,sample,prompt){
  const cmd=m?'read:'+m.id:'insert:'+i
  const image=m?photoTag(m,m.title):sample?
   '<span class="samplePrint"><span style="background-position:'+(sample[0]%4*100/3)+'% '+(sample[0]<4?0:100)+'%"></span></span>':
   '<span class="plus">'+plus+(prompt?'<small>插入照片</small>':'')+'</span>'
  const caption=m?'<span>'+esc(m.title)+'</span><time>'+esc(String(m.when||'').replace('-','.'))+'</time>':sample?
   '<span>'+sample[1]+'</span><small>示例</small>':'<span class="blankCaption"></span>'
  return btn(cmd,'<span class="mount">'+image+'<i></i><i></i><i></i><i></i></span><span class="inscription">'+caption+'</span>','pocket '+(m?'filled':sample?'preview':'unused'))
 }
 function indexLeaf(rows){
  const list=rows.map((m,i)=>btn('leaf:'+(i+1),'<time>'+esc(String(m.when||'').replace('-','.'))+'</time><span>'+esc(m.title)+'</span><i></i><b>'+pad(i+2)+'</b>')).join('')
  return '<div class="contents">'+sprig+'<h2>日记目录</h2>'+(list?'<div class="chapters">'+list+'</div>':'<p>我身上有你爱过的痕迹</p>')+'</div>'
 }
 function journal(m){
  if(!m)return '<div class="unwritten">'+icons.PenLine+btn('new:diary','写下这一页')+'</div>'
  const byline='<div class="byline"><time>'+esc(month(m.when))+'</time>'+(m.who?'<span>'+esc(m.who)+'</span>':'')+(m.sample?'<small>示例</small>':'')+'</div>'
  const reflection=m.now?'\n\n<span class="afterthought">它留给我的</span>\n'+esc(m.now):''
  return '<div class="ink" tabindex="0" role="region" aria-label="日记正文">'+byline+'<h2>'+esc(m.title)+'</h2><article>'+esc(m.story||'还没有写下正文。')+reflection+'</article></div><div class="inkTools">'+btn('read:'+m.id,'查看详情')+btn('edit:'+m.id,icons.PenLine+'编辑')+'</div>'
 }
 function draw(kind,change=0,jump=null){
 const startRect=origin(kind)
 const previous=visible()&&active===kind?panel.querySelector('.spread'):null
 active=kind
 const album=kind==='album',all=records()
 const rows=album?pockets(all):all.filter(m=>m.kind==='text'&&m.type===kind).reverse().sort((a,b)=>b.when.localeCompare(a.when))
 // Let the first couple of prints fill a whole leaf. The pocket index
 // is still the saved index, so adding more photos never reorders them.
 const feature=album&&!small.matches&&rows.length>0&&rows.length<=2
 const count=small.matches?1:2,step=album&&!low.matches&&!feature?2:1,span=count*step
 const contents=!album&&!small.matches
 const max=album?Math.max(2,Math.floor(rows.length/span)+1):Math.max(1,Math.ceil((rows.length+Number(contents))/span))
 const bookmark=positions[kind]+Number(contents)
 const oldIndex=Math.floor(bookmark/span)
 const index=Math.min(max-1,Math.max(0,jump===null?oldIndex+change:Math.floor(jump/span)))
 const firstSlot=index*span
 const target=jump??(change?firstSlot:bookmark)
 positions[kind]=Math.max(0,Math.max(firstSlot,Math.min(firstSlot+span-1,target))-Number(contents))
 const title=label[kind]
 const total=album?rows.filter(Boolean).length:rows.length
 const preview=album&&!total&&showSamples
 let pages='',prompted=false
 for(let j=0;j<count;j++){
  const first=firstSlot+j*step
  let content=''
  if(album){
   for(let i=first;i<first+step;i++){
    const sample=preview&&proofs[i]
    content+=photo(rows[i],i,sample,!prompted)
    if(!rows[i]&&!sample)prompted=true
   }
  }else content=contents&&!first?indexLeaf(rows):journal(rows[first-Number(contents)])
  pages+='<div class="leaf">'+content+'<span class="folio">'+pad(first/step+1)+'</span></div>'
 }
 const add=album?btn('upload',plus+'插照片','primary'):btn('new:diary',icons.PenLine+'写日记','primary')
 const wall=album?btn(total?'place:'+rows.find(Boolean).id:'visit:wall',photoIcon+'照片墙'):''
 const controls='<div class="booktools">'+btn('list:'+kind,listIcon+'列表')+wall+add+'</div>'
 const quantity=total+' '+(album?'张':'篇')
 const note=album?(total?'轻点照片读故事，轻点空位插入照片':preview?'轻点示例或空位，放进自己的照片':'轻点空位，放进你的第一张照片'):''
 const prev=btn('turn:-1',icons.ChevronLeft+'上一页'),next=btn('turn:1','下一页'+icons.ChevronRight)
 const counter='<span class="pageCount" aria-live="polite">'+pad(index+1)+'<i>/</i>'+pad(max)+'</span>'
 const footer='<footer>'+prev+counter+next+'</footer>'
 show(title,notice()+'<div class="spread">'+pages+'</div>'+footer+(note?'<div class="booknote">'+note+'</div>':''),false,kind)
 panel.className='book '+kind
 panel.querySelector('header h1').insertAdjacentHTML('afterend','<span class="bookCount">'+quantity+'</span>')
 panel.querySelector('header .close').insertAdjacentHTML('beforebegin',controls)
 const arrows=panel.querySelectorAll('footer button')
 arrows[0].disabled=index===0;arrows[1].disabled=index===max-1
 const spread=panel.querySelector('.spread')
 if(feature)spread.classList.add('featurePrints')
 if(preview)spread.style.setProperty('--proofs','url('+samples+')')
 if(!previous){
  unfold(spread,kind,title,startRect)
  sound('cover')
 }else if(change||jump!==null&&oldIndex!==index){
  turnSheet(previous,spread,index>oldIndex)
  sound('page')
 }
 for(const [i,page] of [...spread.querySelectorAll(':scope > .leaf:not(.under)')].entries()){
 const corner=document.createElement('button')
 const next=count===1||i===1
 if(next?index===max-1:index===0)continue
 corner.className='dogear '+(next?'next':'prev');corner.dataset.go='turn:'+(next?1:-1)
 corner.ariaLabel=next?'翻到下一页':'翻回上一页'
 page.append(corner)
 }
 let start
 spread.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true})
 spread.addEventListener('touchend',e=>{
 if(!start)return
 const end=e.changedTouches[0],x=end.clientX-start.clientX,y=end.clientY-start.clientY
 if(Math.abs(x)>53&&Math.abs(x)>1.6*Math.abs(y)){
 e.preventDefault();turn(x>0?-1:1)
 }
 },{passive:false})
 for(const b of spread.querySelectorAll('[data-go^="insert:"]')){
 const i=Number(b.dataset.go.split(':')[1])
 b.ariaLabel=b.classList.contains('preview')?'替换示例照片，'+proofs[i][1]:'插入照片，第 '+(i+1)+' 个位置'
 b.ondragover=e=>{e.preventDefault();b.classList.add('dropping')}
 b.ondragleave=()=>b.classList.remove('dropping')
 b.ondrop=e=>{
 e.preventDefault();b.classList.remove('dropping')
 if(e.dataTransfer.files.length)insert([...e.dataTransfer.files],i)
 }
 }
 }
 function turn(delta){
 if(!visible()||panel.querySelector(".opening,.bending"))return
 const b=panel.querySelectorAll('footer button')[delta>0?1:0]
 if(!b||b.disabled)return
 const retainFocus=document.activeElement?.matches('footer button:focus-visible,.dogear:focus-visible')
 draw(active,delta)
 if(retainFocus){
  const arrows=panel.querySelectorAll('footer button')
  const next=arrows[delta>0?1:0]
  ;(next.disabled?arrows[delta>0?0:1]:next).focus({preventScroll:true})
 }
 }
 low.addEventListener('change',()=>{if(visible()&&active==='album')draw(active)})
 small.addEventListener('change',()=>{if(visible())draw(active)})
 document.addEventListener('keydown',e=>{
 if(!visible()||e.altKey||e.ctrlKey||e.metaKey)return
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();turn(e.key==='ArrowLeft'?-1:1)}
 })
 return {draw,turn,jump(i){
 draw(active,0,i)
 const page=panel.querySelectorAll('.spread > .leaf')[small.matches?0:i%2]?.querySelector('.ink')
 if(page&&!matchMedia('(prefers-reduced-motion: reduce)').matches)page.animate([{opacity:.48},{opacity:1}],{duration:280})
 },locate(i){positions.album=i},reset(){positions.diary=positions.album=0}}
}
