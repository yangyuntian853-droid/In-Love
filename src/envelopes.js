import {icons} from './cine-icons.js'
import {sound} from './sound.js'
import ink from './ink.webp'
import {fiber} from './materials.js'

const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const date=m=>m.when.slice(0,4)+' 年 '+Number(m.when.slice(-2))+' 月'
const sorted=rows=>rows.filter(r=>r.kind==='text'&&r.type==='letters').reverse().sort((a,b)=>b.when.localeCompare(a.when))
let texture

// The flap rotates around the long edge. The folded paper is behind the
// pocket until it has cleared it, then the two thirds open from their creases.
export function letterReader({show,btn,esc,canReply,origin,records,notice,reflect}){
 const panel=document.querySelector('#panel')
 const el=q=>panel.querySelector(q)
 let selected='',opened=false,running=false,sequence=0
 const active=()=>panel.open&&panel.classList.contains('correspondence')
 function arrange(id,read=false,step=0){
  const start=active()?null:origin('letters')
  const letters=sorted(records())
  const index=Math.max(0,letters.findIndex(m=>m.id===(id||selected)))
  const m=letters[index]
  selected=m?.id||'';running=false;opened=read
  const key=++sequence
  if(!m){
   show('书桌上的信','<p>这里还没有信。你可以写下想说的话，也可以把收到的信放到书桌上。</p><div class="actions">'+btn('new:letters','写一封信','primary')+btn('inbox','打开红邮箱')+'</div>')
   return
  }
  const who=m.who?.trim()
  const salutation=(m.mailId!=null?'来自 ':m.far&&!m.unsent?'写给远方的 ':'致 ')+(who||'你')
  const main=m.story?.trim()||''
  const signed=/(?:^|\n)我爱你[。！!]?$/u.test(main)&&!m.now
  const body=signed?main.replace(/我爱你[。！!]?$/u,'').trimEnd():main
  const paper='<div class="letterSheet" tabindex="0" role="region" aria-label="信纸">'+
   '<div class="letterDate"><span>'+esc(salutation)+'</span><time>'+date(m)+'</time></div>'+
   (m.title&&m.title.replace(/\s/g,'')!==salutation.replace(/\s/g,'')?'<h2>'+esc(m.title)+'</h2>':'')+
   '<article>'+esc(body||(!signed?'这封信还没有写下正文。':''))+'</article>'+
   (m.now?'<h4>它留给我的</h4><article>'+esc(m.now)+'</article>':'')+
   (signed?'<img class="inkLove" alt="我爱你" src="'+ink+'">':'')+
   '<div class="letterEnd">'+icons.Heart+'我身上有你爱过的痕迹</div></div>'
  const packet='<button type="button" class="packet" data-go="unseal" aria-label="拆开信封，'+esc(m.title)+'">'+
   '<span class="lining"></span><span class="insert"></span><span class="sideFold"></span>'+
   '<span class="bottomFold"></span><span class="lid"><span></span></span>'+
   '<span class="wax">'+icons.Heart+'</span><span class="address">'+esc(salutation)+'</span>'+
   '<time>'+date(m)+'</time></button>'
  const gift=records().find(r=>r.kind==='item'&&r.sourceLetterId===m.id)
  const action=canReply(m)?btn('reply:'+m.mailId,'回信','sendLetter'):btn('write:'+m.id,'预览与寄出','sendLetter')
  const controls='<div class="letterMenu">'+btn('new:letters',icons.PenLine+'写信')+btn('inbox','红邮箱')+btn('list:letters','全部信件')+'</div>'
  const nav=letters.length>1?'<div class="letterNav">'+btn('moveLetter:-1',icons.ChevronLeft+'上一封')+'<span aria-live="polite">'+(index+1)+' / '+letters.length+'</span>'+btn('moveLetter:1','下一封'+icons.ChevronRight)+'</div>':''
  show('书桌上的信',notice()+'<div class="mailStage">'+packet+
   '<div class="foldingPaper" aria-hidden="true"><div></div><div></div><div></div></div>'+paper+
   '<div class="sealHint"><strong>'+esc(m.title||'一封信')+'</strong><small>'+(m.sample?'示例信　·　':'')+'轻触火漆，拆开信封</small></div></div>'+
   '<div class="sheetActions">'+btn('refold',icons.Mail+'收回信封')+btn('details:'+m.id,'详情')+(gift?btn('read:'+gift.id,'随信礼物'):btn('edit:'+m.id,'编辑'))+action+'</div>'+nav,false,'letters')
  panel.className='correspondence'
  el('header .close').insertAdjacentHTML('beforebegin',controls)
  if(!texture)texture='url('+fiber.image.toDataURL('image/jpeg',.62)+')'
  el('.mailStage').style.setProperty('--fiber',texture)
  if(letters.length>1){
   el('[data-go="moveLetter:-1"]').disabled=index===0
   el('[data-go="moveLetter:1"]').disabled=index===letters.length-1
  }
  present(read)
  const packetEl=el('.packet')
  if(!reduced.matches&&!read){
   const r=packetEl.getBoundingClientRect()
   let from='translateY(38px) rotate(-5deg) scale(.82)'
   if(start){
    const dx=start.x-r.x-r.width/2,dy=start.y-r.y-r.height/2
    from='translate('+dx+'px,'+dy+'px) rotate('+start.angle+'rad) scale('+start.w/r.width+','+start.h/r.height+')'
   }else if(step)from='translateX('+step*48+'px) rotate('+step*6+'deg)'
   packetEl.animate([{transform:from,opacity:start?1:.3},{transform:'rotate(-2deg)',opacity:1}],{duration:start?580:330,easing:'cubic-bezier(.22,.65,.25,1)'})
  }
  let touch
  const stage=el('.mailStage')
  stage.ontouchstart=e=>{touch=e.touches.length===1?e.touches[0]:null}
  stage.ontouchend=e=>{
   if(!touch||key!==sequence)return
   const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY
   if(Math.abs(dx)>64&&Math.abs(dx)>2*Math.abs(dy)){e.preventDefault();move(dx<0?1:-1)}
  }
 }
 function present(read){
  opened=read
  reflect((read?'read:':'letters:')+selected)
  panel.classList.toggle('unsealed',read)
  for(const sel of ['.packet','.sealHint','.letterSheet','.sheetActions']){
   const node=el(sel),hidden=sel==='.packet'||sel==='.sealHint'?read:!read
   node.inert=hidden
   node.setAttribute('aria-hidden',String(hidden))
  }
  if(read)el('.letterSheet').scrollTop=0
  el(read?'.letterSheet':'.packet').focus({preventScroll:true})
 }
 async function unfold(reverse){
  if(running||opened!==reverse)return
  sound(reverse?'fold':'unseal')
  const key=sequence
  if(reduced.matches){present(!reverse);return}
  running=true
  const stage=el('.mailStage'),packet=el('.packet'),sheet=el('.letterSheet')
  const travel=Math.min(stage.clientHeight*.28,packet.offsetHeight*.62)
  const y=n=>'translateY('+Math.round(n*travel)+'px)'
  const opts={duration:reverse?850:1370,fill:'both',direction:reverse?'reverse':'normal'}
  const effects=[]
  function play(target,frames){
   effects.push(el(target).animate(frames,opts))
  }
  const tilt=' rotate(-2deg)'
  play('.packet',[
   {transform:tilt.trim(),opacity:1,offset:0},
   {transform:y(.24),opacity:1,offset:.29},
   {transform:y(.85),opacity:1,offset:.5},
   {transform:y(1.25)+' scale(.91)',opacity:0,offset:.7},
   {opacity:0,transform:y(1.25)+' scale(.91)'}])
  play('.wax',[{opacity:1},{opacity:1,transform:'translate(-50%,-50%) rotate(-10deg) scale(1.1)',offset:.07},{opacity:0,transform:'translate(-50%,-60%) rotate(-19deg) scale(.88)',offset:.16},{opacity:0}])
  play('.packet time',[{opacity:1},{opacity:0,offset:.14},{opacity:0}])
  play('.lid',[{zIndex:3},{zIndex:3,offset:.22},{zIndex:0,offset:.225},{zIndex:0}])
  play('.lid',[{transform:'rotateX(0)'},{transform:'rotateX(0)',offset:.105},{transform:'rotateX(176deg)',offset:.335},{transform:'rotateX(176deg)'}])
  play('.insert',[{transform:'translateY(0)'},{transform:'translateY(0)',offset:.335},{transform:'translateY(-98%)',offset:.5,opacity:1},{opacity:0,transform:'translateY(-98%)',offset:.54},{opacity:0}])
  // The middle panel of the sheet is the exposed third as the paper comes out.
  const foldHeight=sheet.clientHeight/3
  const scale=(packet.offsetWidth*.92)/sheet.offsetWidth
  const pickup=packet.offsetHeight*(-.45-.48*.78)+travel*.85
  const pickupPose='translateY('+pickup+'px) scale('+scale+','+(packet.offsetHeight*.78/foldHeight)+')'
  play('.foldingPaper',[{opacity:0,transform:pickupPose},{opacity:0,transform:pickupPose,offset:.485},{opacity:1,transform:pickupPose,offset:.52},{transform:'none',opacity:1,offset:.83},{opacity:1,offset:.91},{opacity:0}])
  for(const [i,dir] of [[1,-1],[3,1]]){
   const delay=i===1?.58:.64
   play('.foldingPaper div:nth-child('+i+')',[{transform:'rotateX('+dir*179+'deg)'},{transform:'rotateX('+dir*179+'deg)',filter:'brightness(.77)',offset:delay},{transform:'rotateX(0)',filter:'brightness(1)',offset:delay+.29},{transform:'rotateX(0)'}])
  }
  play('.letterSheet',[{opacity:0},{opacity:0,offset:.88},{opacity:1}])
  play('.sealHint',[{opacity:1},{opacity:0,offset:.12},{opacity:0}])
  play('.sheetActions',[{opacity:0},{opacity:0,offset:.93},{opacity:1}])
  panel.classList.add('mailBusy')
  await Promise.allSettled(effects.map(a=>a.finished))
  effects.forEach(a=>a.cancel())
  if(key!==sequence||!active())return
  panel.classList.remove('mailBusy')
  running=false;present(!reverse)
 }
 function move(step){
  if(running)return
  const rows=sorted(records()),m=rows[rows.findIndex(r=>r.id===selected)+step]
  if(m)arrange(m.id,false,step)
 }
 document.addEventListener('keydown',e=>{
  if(!active()||e.ctrlKey||e.altKey||e.metaKey)return
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}
 })
 return {show:arrange,handle(k,id){
  if(!active())return false
  if(k==='unseal'||k==='refold'){unfold(k==='refold');return true}
  if(k==='moveLetter'){move(+id);return true}
  return false
 }}
}
