import {icons} from './cine-icons.js'
import {slogan} from './brand.js'
import {postboxArt} from './post.js'
import lake from './web/lake.webp'

const line=path=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>'
const mapIcon=line('<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15"/>')
const settings=line('<path d="M2 7h4m4 0h12M2 17h12m4 0h4"/><circle cx="8" cy="7" r="2.3"/><circle cx="16" cy="17" r="2.3"/>')
const plus=line('<path d="M5 12h14M12 5v14"/>')
const links=[
 ['list:timeline','搜索回忆',line('<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>')],
 ['timeline','按月查找',line('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M7 14h2m3 0h2m-7 3h2"/>')],
 ['far','未寄出的信',icons.Mail],['texts','书架文字',icons.BookOpen],
 ['cinema','放映机',icons.Projector],['cut','自选胶卷',icons.Film],
 ['box','收藏箱',line('<path d="M3 12h18v8H3zM3 12V9q0-4 4-4h10q4 0 4 4v3M7 5v15M17 5v15"/><rect x="10.5" y="10.5" width="3" height="4" rx=".8" fill="#fffaf0"/>')],
 ['trash','最近删除',icons.RotateCcw]
]

// The three objects on the writing desk also act as the guide's bookmarks.
function binding(album){
 const id=album?'jade':'russet'
 const [shine,cloth,edge]=album?['#759589','#3b665d','#1d3d36']:['#c97853','#9e4733','#65291f']
 const jacket=album?`
 <g transform="translate(83 31)">
  <path d="M0 0h58v41H0z" fill="#fff7db"/><path d="M3 3h52v35H3z" fill="#b7d0c4"/>
  <circle cx="40" cy="14" r="6" fill="#fff1bc"/>
  <path d="M3 30 20 19 32 27 41 23 55 30V38H3" fill="#638478"/>
  <path d="M3 33Q20 23 35 31T55 28V38H3" fill="#34594e"/>
  <path d="M-2-2h14L-2 11ZM60-2H46L60 11ZM-2 43h14L-2 29ZM60 43H46L60 29Z" fill="#d4a86a"/>
  <path d="M12 50H46" stroke="#eacf8a" stroke-width="2"/>
 </g>`:`
 <rect x="81" y="25" width="61" height="62" rx="2" fill="none" stroke="#f7cb83" stroke-width="1.4"/>
 <path d="M90 34h7m29 0h7M90 78h7m29 0h7" stroke="#f7cb83" stroke-width="1.5"/>
 <path fill="#ffda91" d="M111 68S90 56 99 47Q105 42 111 50Q117 42 123 47Q132 56 111 68"/>
 <g transform="translate(161 30) rotate(12)">
  <rect x="-4" y="0" width="8" height="58" rx="3" fill="#543731"/>
  <path d="M-4 57h8L0 71zM-4 17h8v3h-8z" fill="#deb46e"/>
  <path d="M-2 3v11m8-12v15" stroke="#fbd797" stroke-width="1.6"/>
 </g>`
 return `<svg class="guideBook" viewBox="0 0 204 124" aria-hidden="true">
  <defs><linearGradient id="${id}" x2=".7" y2="1"><stop stop-color="${shine}"/><stop offset=".4" stop-color="${cloth}"/><stop offset="1" stop-color="${edge}"/></linearGradient></defs>
  <ellipse cx="101" cy="109" rx="71" ry="7" fill="#d9aa6e" opacity=".26"/>
  <g transform="translate(${album?0:-6} 0) rotate(${album?-8:7} 102 60) skewX(-4)">
   <rect x="61" y="18" width="94" height="90" rx="6" fill="${edge}"/>
   <rect x="63" y="23" width="89" height="81" rx="5" fill="#edca97"/>
   <path d="M67 101h84M68 97h83" stroke="#ffefd2" stroke-width="1.4"/>
   <path d="M127 97h9v18l-4-4-5 4z" fill="${album?'#cf9438':'#af2921'}"/>
   <rect x="59" y="13" width="95" height="84" rx="5" fill="url(#${id})"/>
   <path d="M72 15v79" stroke="${edge}" stroke-width="2.4"/><path d="M75 15v79M63 16v79" stroke="#fff8cc" opacity=".35" stroke-width="1.4"/>
   <path d="M60 25h10m-10 4h10M60 81h10m-10 4h10" stroke="#e4bb75" stroke-width="2"/>
   ${jacket}
  </g>
  <path d="M35 37q1 9 8 9-7 1-8 9-1-8-8-9 7 0 8-9M171 14q1 6 6 7-5 0-6 6-1-6-6-6 5-1 6-7" fill="#d4a465"/>
 </svg>`
}

export function showGuide({panel,show,notice,btn,esc,state}){
 const post=document.querySelector('#post')
 const count=kind=>state.rows.filter(m=>kind==='album'?m.kind==='photo':m.type==='diary').length
 const book=(cmd,label,image,info)=>btn(cmd,image+'<strong>'+label+'</strong><small>'+info+'</small>','guideVolume')
 const places=btn('tour',icons.Play+'新手导览','openMap replayTour')+btn('roomMap',mapIcon+'房间地图','openMap')
 const lakeView=btn('people','<span><strong>爱的来处'+icons.ChevronRight+'</strong><small>'+slogan+'</small></span>','guideLake')
 const shelf='<div class="guideShelf">'+book('inbox','红邮箱','','')+
  book('album','相册',binding(true),count('album')+' 张照片')+
  book('diary','日记',binding(false),count('diary')+' 篇日记')+'</div>'
 const index='<div class="guideIndex">'+links.map(([cmd,name,icon])=>btn(cmd,icon+name+icons.ChevronRight)).join('')+'</div>'
 const foot='<div class="guideFoot">'+btn('account',icons.House+'<span>'+esc(state.user?.nick||'我的小屋')+'</span>')+
  btn('settings',settings+'设置与备份')+btn('add',plus+'添加回忆','primary')+'</div>'
 show('房间导览',notice()+lakeView+shelf+index+foot)
 panel.classList.add('atlas','guideHome')
 panel.querySelector('header .close').insertAdjacentHTML('beforebegin',places)
 panel.querySelector('.replayTour').title='从心门开场重新走一遍小屋'
 panel.querySelector('.guideLake').style.setProperty('--lake','url('+lake+')')
 const mail=panel.querySelector('.guideShelf [data-go="inbox"]')
 function updateMail(){
  const n=Number(post.dataset.unread)
  mail.classList.toggle('newLetter',n>0)
  mail.querySelector('small').textContent=n?(state.user?n+' 封未读':'示例来信'):'查看信件'
  mail.querySelector('svg')?.remove()
  mail.insertAdjacentHTML('afterbegin',postboxArt(n>0))
 }
 updateMail()
 const observer=new MutationObserver(updateMail)
 observer.observe(post,{attributes:true,attributeFilter:['data-unread']})
 return ()=>observer.disconnect()
}
