import {privateFrame} from './reels.js'
import {sound} from './sound.js'
import {resultList,searchIndex,watchQuery} from './search.js'
// Twelve marks correspond to calendar months, with December at twelve.
const padded=n=>String(n).padStart(2,'0')
const polar=(m,r)=>[180+Math.sin(m*Math.PI/6)*r,180-Math.cos(m*Math.PI/6)*r]
function dial(){
 let ticks='',numbers=''
 for(let i=0;i<60;i++){
 const [x,y]=polar(i/5,148),[a,b]=polar(i/5,i%5?143:137)
 ticks+='<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke-width="'+(i%5?1.05:2.8)+'"/>'
 }
 for(let i=1;i<=12;i++){
 const [x,y]=polar(i,118),[a,b]=polar(i,91)
 numbers+='<g data-month="'+i+'"><circle class="halo" cx="'+x+'" cy="'+y+'" r="18"/><text x="'+x+'" y="'+(y+8)+'">'+i+'</text><circle class="jewel" cx="'+a+'" cy="'+b+'" r="4"/></g>'
 }
 return '<svg viewBox="0 0 360 360" aria-hidden="true"><defs>'+
 '<radialGradient id="enamel" cx=".43" cy=".36" r=".64"><stop stop-color="#fff9d9"/><stop offset=".76" stop-color="#f3dfb9"/><stop offset=".93" stop-color="#dab783"/><stop offset="1" stop-color="#705135"/></radialGradient>'+
 '<linearGradient id="bronze" x1="0%" x2="80%" y1="20%" y2="90%"><stop stop-color="#70401f"/><stop offset=".18" stop-color="#fbd48d"/><stop offset=".42" stop-color="#805023"/><stop offset=".76" stop-color="#f8cf73"/><stop offset="1" stop-color="#8c4c1e"/></linearGradient></defs>'+
 '<circle cx="180" cy="180" r="179" fill="#301600"/><circle cx="180" cy="180" r="171" fill="#624022" stroke="url(#bronze)" stroke-width="12"/><circle cx="180" cy="180" r="161" fill="url(#enamel)" stroke="#f3c171" stroke-width="2"/>'+
 '<g fill="none" stroke="#987240"><circle cx="180" cy="180" r="150"/><circle cx="180" cy="180" r="97"/><circle cx="180" cy="180" r="84" stroke-dasharray="1 3"/></g>'+
 '<g stroke="#624736">'+ticks+'</g>'+numbers+
 '<text x="180" y="135" style="font:13px serif;fill:#996b38">拾　光</text><path d="M145 143h70" stroke="#aa814e" stroke-width=".7"/>'+
 '<text id="dialYear" x="180" y="232" style="font:italic 21px Georgia;letter-spacing:2px;fill:#815531"></text>'+
 '<g class="pointer"><path fill="#43281b" stroke="#ba8946" stroke-width="1" d="M180 82L188 107 183 102 183 193Q194 205 180 216Q166 205 177 193V102L172 107Z"/><circle cx="180" cy="205" r="4" fill="#efdbad"/></g>'+
 '<circle fill="url(#bronze)" stroke="#643714" stroke-width="1.5" cx="180" cy="180" r="10"/><circle fill="#552619" cx="180" cy="180" r="3"/></svg>'
}
export function timepiece({rows,show,esc,btn,art,kind,notice,memory,syncHands}){
 const panel=document.querySelector('#panel')
 const dates=[...new Set(rows.map(m=>m.when))].sort()
 const years=[...new Set(dates.map(m=>m.slice(0,4)))]
 if(!years.length)years.push(String(new Date().getFullYear()))
 let selected=memory.date&&years.includes(memory.date.slice(0,4))?memory.date:dates.at(-1)||years[0]+'-01'
 let year=selected.slice(0,4),month=+selected.slice(5),angle=0,drag=null
 const body='<div class="clockwork"><div class="timecase"><div class="dial" id="dial" role="slider" aria-label="拨动指针选择月份" aria-valuemin="1" aria-valuemax="12" tabindex="0">'+dial()+'</div></div>'+
 '<button class="pendulum" title="摇动钟摆，随机回到一段往事" aria-label="摇动钟摆，随机回忆"><span></span></button>'+
 '<div class="yearRail"><button aria-label="上一年">‹</button><select aria-label="选择有回忆的年份">'+years.map(y=>'<option value="'+y+'">'+y+' 年</option>').join('')+'</select><button aria-label="下一年">›</button></div>'+
 '<p class="howto">拖动指针选月份 · 轻触钟摆随机回望</p></div>'+
 '<div class="archive">'+notice()+'<div class="timeQuery"><input id="search" type="search" placeholder="搜索全部回忆" aria-label="搜索全部回忆" maxlength="160">'+btn('list:timeline','全部回忆')+'</div>'+
 '<div class="dateLine"><button aria-label="上一段回忆">‹</button><div id="stamp" aria-live="polite"></div><button aria-label="下一段回忆">›</button></div>'+
 '<div id="records"></div><div class="dateTools"><button id="lucky">随机一月</button><button id="playDate" class="primary">从本月放映</button></div></div>'
 show('摆钟 · 按月查找',body)
 panel.className='chronicle'
 const el=s=>panel.querySelector(s),wheel=el('#dial'),hand=el('.pointer'),select=el('select'),input=el('#search'),swing=el('.pendulum span')
 const prior=el('.dateLine button'),next=el('.dateLine button:last-child'),lastYear=el('.yearRail button'),nextYear=el('.yearRail button:last-child')
 const date=()=>year+'-'+padded(month)
 const yearIndex=()=>years.indexOf(year)
 const find=searchIndex(rows,kind),deck=el('#records'),play=el('#playDate')
 const browse=el('.timeQuery button')
 const render=resultList(deck,m=>{
  const note=privateFrame(m)?'私藏 · 点开阅读':(m.story||m.now||'打开看看').slice(0,200)
  return btn('read:'+m.id,'<span class="stampPic">'+art(m)+'</span><span class="memoryText"><small>'+
   esc([m.when,m.who,kind(m)].filter(Boolean).join(' · '))+'</small><strong>'+esc(m.title)+'</strong><span>'+esc(note)+'</span></span>','memoryCard')
 })
 const cancel=watchQuery(input,results,()=>{play.disabled=true})
 browse.onclick=()=>{cancel();memory.search=input.value;memory.filters={query:input.value}}
 function results(){
 cancel()
 memory.search=input.value
 const q=input.value.trim()
 const matching=find({query:q,month:date()})
 browse.textContent=q?'筛选结果':'全部回忆'
 el('#stamp').innerHTML=q?'搜索结果 <small>'+matching.length+' 条</small>':year+' 年 <b>'+padded(month)+'</b> 月'
 play.disabled=!matching.length
 const start=matching.find(m=>!privateFrame(m))
 play.textContent=matching.length&&!start?'仅私藏 · 自选胶片':q?'从匹配项放映':'从本月放映'
 if(matching.length)play.dataset.go=start?'cinema:'+start.id:'choosePrivate'
 else delete play.dataset.go
 el('#lucky').disabled=!dates.length
 render(matching,q?'没找到相关回忆。':dates.length?'这个月还没有记录。拨到红点标记的月份，或用左右箭头跳到有回忆的月份。':'还没有记录。添加一段回忆，点亮第一个月份。')
 prior.disabled=!dates.some(d=>d<date());next.disabled=!dates.some(d=>d>date())
 if(!q&&!matchMedia('(prefers-reduced-motion: reduce)').matches)deck.animate([{opacity:.45,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:230})
 }
 function paint(m,delta,query=''){
 if(month!==m)sound('tick')
 month=m
 select.value=year;el('#dialYear').textContent=year
 lastYear.disabled=yearIndex()===0;nextYear.disabled=yearIndex()===years.length-1
 wheel.setAttribute('aria-valuenow',month)
 wheel.setAttribute('aria-valuetext',year+' 年 '+month+' 月')
 angle+=delta??(((month*30-angle)%360+540)%360-180)
 hand.style.transform='rotate('+angle+'deg)'
 for(const mark of wheel.querySelectorAll('[data-month]')){
 const n=+mark.dataset.month
 mark.classList.toggle('lit',dates.includes(year+'-'+padded(n)))
 mark.classList.toggle('chosen',n===month)
 }
 memory.date=date();syncHands(month);input.value=query;results()
 }
 function choose(d){if(!d)return;year=d.slice(0,4);paint(+d.slice(5))}
 function changeYear(i){
 if(!years[i])return
 const inYear=dates.filter(d=>d.startsWith(years[i]))
 choose(inYear.find(d=>+d.slice(5)===month)||inYear[0])
 }
 function skip(sign){choose(sign>0?dates.find(d=>d>date()):dates.slice().reverse().find(d=>d<date()))}
 function shuffle(){
 if(!dates.length)return
 const options=dates.filter(d=>d!==date())
 const target=options[Math.floor(Math.random()*options.length)]||date()
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
 swing.animate([0,26,-21,14,-10,6,-3,0].map(n=>({transform:'rotate('+n+'deg)'})),{duration:1250,easing:'ease-out'})
 angle+=360
 }
 choose(target)
 }
 prior.onclick=()=>skip(-1);next.onclick=()=>skip(1)
 lastYear.onclick=()=>changeYear(yearIndex()-1);nextYear.onclick=()=>changeYear(yearIndex()+1)
 select.onchange=()=>changeYear(select.selectedIndex)
 el('#lucky').onclick=el('.pendulum').onclick=shuffle
 function point(e){
 const b=wheel.getBoundingClientRect(),dx=e.clientX-b.x-b.width/2,dy=e.clientY-b.y-b.height/2
 if(Math.hypot(dx,dy)<b.width*.08)return
 const n=(Math.round(Math.atan2(dx,-dy)*6/Math.PI)+12)%12||12
 if(n===month&&drag.last!=null)return
 const diff=((n-month+18)%12)-6
 if(drag.last!=null&&month+diff!==n){
 const y=years[yearIndex()+Math.sign(diff)]
 if(y)year=y
 }
 drag.last=n;paint(n,diff*30)
 }
 wheel.onpointerdown=e=>{
 if(e.button||drag)return
 wheel.focus({preventScroll:true});wheel.setPointerCapture(e.pointerId)
 drag={id:e.pointerId,last:null};wheel.classList.add('drag');point(e)
 }
 wheel.onpointermove=e=>{if(drag?.id===e.pointerId)point(e)}
 wheel.onlostpointercapture=wheel.onpointerup=wheel.onpointercancel=e=>{if(drag?.id===e.pointerId){drag=null;wheel.classList.remove('drag')}}
 wheel.onkeydown=e=>{
 if(!['ArrowRight','ArrowUp','ArrowLeft','ArrowDown'].includes(e.key))return
 e.preventDefault()
 const inc=['ArrowRight','ArrowUp'].includes(e.key)?1:-1
 const n=month+inc
 if(n===13||n===0)year=years[yearIndex()+inc]||year
 paint((month+inc+11)%12+1,inc*30)
 }
 let last=0
 wheel.onwheel=e=>{e.preventDefault();if(performance.now()-last>180){last=performance.now();skip(e.deltaY>0?1:-1)}}
 paint(month,undefined,memory.search||'')
}
