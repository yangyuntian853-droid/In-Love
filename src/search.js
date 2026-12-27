import {moods} from './data.js'
import {privateFrame} from './reels.js'

// Both the clock and the index use the same fields. Build the searchable
// text only on the first actual query, without image or audio payloads.
const fold=value=>value.normalize('NFKC').toLowerCase()
function terms(query){
 const normalized=fold(query).trim().replace(/(\d{4})\s*[-./年]\s*(0?[1-9]|1[012])(?:\s*月)?(?!\d)/g,
  (_,year,month)=>year+'-'+month.padStart(2,'0')).replace(/(\d{4})年/g,'$1')
 return normalized?normalized.split(/\s+/):[]
}
export function searchIndex(rows,kind){
 const text=new Map()
 function describe(row){
  if(!text.has(row))text.set(row,fold([row.title,row.who,row.when,kind(row),row.story,row.now,
   moods[row.mood],row.kind==='item'?'信物 物件':''].filter(Boolean).join(' ')))
  return text.get(row)
 }
 return ({query='',person,mood,month}={})=>{
  const words=terms(query)
  return rows.filter(m=>{
   if(person!==undefined&&(m.who||'')!==person)return false
   if(mood!==undefined&&(m.mood??null)!==mood)return false
   if(!words.length)return !month||m.when===month
   const content=describe(m)
   return words.every(word=>content.includes(word))
  })
 }
}

export function watchQuery(input,run,pending){
 let composing=false,timer
 const cancel=()=>clearTimeout(timer)
 const flush=()=>{
  cancel()
  if(input.isConnected&&input.closest('dialog')?.open)run()
 }
 function changed(e){
  cancel();pending?.()
  if(composing||e?.isComposing)return
  if(!input.value)flush()
  else timer=setTimeout(flush,120)
 }
 input.addEventListener('compositionstart',()=>{composing=true;cancel();pending?.()})
 input.addEventListener('compositionend',()=>{composing=false;changed()})
 input.addEventListener('input',changed)
 input.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.isComposing&&!composing){e.preventDefault();flush()}
 })
 return cancel
}

// Retain cards that still match, especially their images. Cache only nodes
// currently shown, and never allocate the entire archive on first open.
export function resultList(deck,card,groupYears=false){
 const batch=32,template=document.createElement('template'),nodes=new Map()
 const more=document.createElement('button'),empty=document.createElement('p')
 more.type='button';more.className='moreMemories';empty.className='noDate'
 function render(matches,message,limit=batch){
  const order=[]
  let year=''
  function append(id,html){
   let node=nodes.get(id)
   if(!node){
    template.innerHTML=html()
    node=template.content.firstElementChild
    nodes.set(id,node)
   }
   order.push(node)
  }
  for(const m of matches.slice(0,limit)){
   if(groupYears&&year!==m.when.slice(0,4)){
    year=m.when.slice(0,4)
    append('year:'+year,()=>'<h3>'+year+'</h3>')
   }
   append(m.id,()=>card(m))
  }
  const visible=new Set(order)
  for(const [id,node] of nodes)if(!visible.has(node)){node.remove();nodes.delete(id)}
  if(!matches.length){empty.textContent=message;order.push(empty)}
  else empty.remove()
  if(matches.length>limit){
   const n=Math.min(batch,matches.length-limit)
   more.textContent='再看 '+n+' 段'
   more.onclick=()=>{
    render(matches,message,limit+batch)
    nodes.get(matches[limit].id)?.focus()
   }
   order.push(more)
  }else{more.onclick=null;more.remove()}
  let cursor=deck.firstElementChild
  for(const node of order){
   if(node===cursor)cursor=cursor.nextElementSibling
   else deck.insertBefore(node,cursor)
  }
 }
 return (matches,message,resume)=>{
  const at=resume?.id?matches.findIndex(row=>row.id===resume.id):-1
  render(matches,message,at<batch?batch:batch*(Math.floor(at/batch)+1))
  deck.scrollTop=at<0?0:resume.offset
  if(at>=0)nodes.get(resume.id)?.focus({preventScroll:true})
 }
}

export function searchPage({rows,show,btn,esc,card,kind,notice,memory}){
 const initial=memory.filters||{}
 const people=[...new Set(rows.map(m=>m.who).filter(Boolean))]
 const names=[undefined,'',...people],feelings=[undefined,null,...moods.keys()]
 const options=labels=>labels.map((name,i)=>'<option value="'+i+'">'+esc(name)+'</option>').join('')
 const glass='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>'
 const controls='<div class="searchFields" role="search">'+
  '<div class="wordField">'+glass+'<input type="search" id="search" aria-label="搜索回忆" placeholder="搜索人物、物件、年月或故事" maxlength="160"></div>'+
  '<select aria-label="按人物筛选">'+options(['所有人物','未关联人物',...people])+'</select>'+
  '<select aria-label="按心情筛选">'+options(['所有心情','未标记心情',...moods])+'</select></div>'
 show('搜索回忆',notice()+controls+
  '<div class="matchLine"><span role="status"></span><button type="button" hidden>清空筛选</button></div>'+
  '<div id="records"></div><div class="searchActions"><button type="button">随机读一段</button>'+
  btn('add','＋ 添加回忆','primary')+'</div>',true)
 const panel=document.querySelector('#panel')
 panel.classList.add('memorySearch')
 const get=s=>panel.querySelector(s),input=get('#search'),status=get('.matchLine span')
 const [person,mood]=panel.querySelectorAll('.searchFields select')
 const clear=get('.matchLine button'),random=get('.searchActions button')
 const deck=get('#records'),find=searchIndex(rows,kind),render=resultList(deck,card,true)
 deck.onclick=e=>{
  const cmd=e.target.closest('[data-go]')?.dataset.go
  if(cmd?.startsWith('read:'))memory.filters.resume={id:cmd.slice(5),offset:deck.scrollTop}
 }
 input.value=initial.query||''
 person.selectedIndex=Math.max(0,names.indexOf(initial.person))
 mood.selectedIndex=Math.max(0,feelings.indexOf(initial.mood))
 const cancel=watchQuery(input,results,()=>{random.disabled=true})
 function results(resume){
  cancel()
  const filters=memory.filters={query:input.value,person:names[person.selectedIndex],mood:feelings[mood.selectedIndex]}
  const filtered=!!(input.value.trim()||person.selectedIndex||mood.selectedIndex)
  const matches=find(filters),ordinary=matches.filter(m=>!privateFrame(m))
  clear.hidden=!filtered
  random.disabled=!ordinary.length
  delete random.dataset.go
  random.onclick=()=>{
   if(ordinary.length)random.dataset.go='read:'+ordinary[Math.floor(Math.random()*ordinary.length)].id
  }
  status.textContent=(filtered?'找到 ':'共 ')+matches.length+' 段回忆'+(matches.length&&!ordinary.length?' · 私藏请点开阅读':'')
  render(matches,rows.length?'没有找到这段回忆，试试换个词或清空筛选。':'这里还没有回忆。',resume)
 }
 clear.onclick=()=>{
  input.value='';person.selectedIndex=mood.selectedIndex=0
  results();input.focus()
 }
 person.onchange=mood.onchange=()=>results()
 results(initial.resume)
}
