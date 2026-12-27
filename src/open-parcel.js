import {icons} from './cine-icons.js'
import {sound} from './sound.js'
import {giftIcon,wrapping} from './gift-wrap.js'
import {tripoSample} from './tripo-client.js'
import {call,today,uid} from './store.js'
import {escapeHTML as esc,connected} from './service.js'
import {parcelPreview} from './studio.js'

export function giftGate({panel,show,btn}){
 const actions=connected?
  '<div>'+btn('login:gift','登录后定制','primary')+btn('join:gift','创建小屋')+'</div>'+btn('unwrap','体验拆包裹'+icons.ChevronRight,'tryParcel'):
  '<p>请先双击「打开爱里.command」，再登录小屋。</p><a class="dreamLink" target="_blank" rel="noopener noreferrer" href="http://127.0.0.1:4397/#gift">进入本机版 ↗</a>'
 show('定制礼物','<div class="giftLobby"><div class="wrapArtwork" data-wrap="rose">'+wrapping+'</div>'+
  '<div><h2>寄到朋友的门前</h2><p>用文字或图片做一件立体礼物，系上绸带，写张小卡片。朋友回到小屋，就能亲手拆开它。</p>'+
  (connected?'<small>双方需在同一个小屋服务上拥有账号。</small>':'')+actions+'</div></div>')
 panel.classList.add('atlas','giftEntrance')
}

const sample={id:0,from:'爱里',style:'rose',title:'抱心小木猫',note:'把一个拥抱装进盒子里。愿你每次回家，都有人在等你。'}
const button=(cmd,text,cls='')=>'<button type="button" data-parcel="'+cmd+'" class="'+cls+'">'+text+'</button>'

// The dialog captures input, while the room's own camera renders the box,
// its lid, and the original model. Leaving early never claims a delivery.
export function openParcel({panel,show,door,prepareModel,keep,fit,back,practice},id,demo){
 const items=demo?[{...sample}]:door.list()
 if(!items.length){
  show('门前的包裹','<p>门前暂时没有包裹。</p>')
  return
 }
 let index=Math.max(0,items.findIndex(row=>row.id===id)),version=0,opened=false,drag
 show('门前的包裹','<div class="doorStage"></div>')
 panel.classList.add('unboxing')
 const root=panel.querySelector('.doorStage'),get=q=>root.querySelector(q)
 function change(step=0){
  const ticket=++version
  opened=false;drag=null
  index=(index+step+items.length)%items.length
  const item=items[index]
  door.select(item)
  root.classList.remove('revealed','lifting')
  root.innerHTML='<div class="deliveryTop">'+
   (items.length>1?'<button type="button" data-parcel="prev" aria-label="上一个包裹">'+icons.ChevronLeft+'</button>':'')+
   '<div><small>'+(demo?'拆包裹体验':items.length>1?'门前的包裹　'+(index+1)+' / '+items.length:'门前的包裹')+'</small>'+
   '<h2>来自 '+esc(item.from)+'</h2></div>'+
   (items.length>1?'<button type="button" data-parcel="next" aria-label="下一个包裹">'+icons.ChevronRight+'</button>':'')+
   '</div><div class="parcelTarget" aria-hidden="true"></div>'+
   '<div class="doorFoot"><p role="status"></p>'+button('open',giftIcon+(item.opened?'再看看礼物':'拆开包裹'),'untie')+'</div>'
  const open=get('.untie'),target=get('.parcelTarget'),foot=get('.doorFoot')
  open.focus({preventScroll:true})
  async function unwrap(){
   if(open.disabled||ticket!==version)return
   open.disabled=true
   open.textContent='正在打开…'
   const status=foot.querySelector('[role=status]')
   status.textContent=''
   try{
    // The tour borrows the cabinet bear so even an offline first visit can
    // open a box without creating a model grant or touching the inbox.
    const gift=practice?{...sample,title:'一只等你回家的小熊'}:
     demo?{...sample,...await tripoSample()}:await call('parcelopen',{id:item.id})
    if(ticket!==version)return
    if(!practice)await prepareModel(gift.asset)
    if(ticket!==version)return
    const immediate=item.opened
    item.opened=true
    door.reveal(gift.asset,immediate,()=>{
     if(ticket!==version)return
     opened=true
     root.classList.remove('lifting')
     root.classList.add('revealed')
     target.ariaHidden='false'
     target.setAttribute('role','button')
     target.setAttribute('aria-label','旋转礼物，拖动或按左右方向键')
     target.tabIndex=0
     target.innerHTML='<span>'+icons.RotateCcw+'拖动旋转</span>'
     foot.innerHTML='<div class="parcelCard"><div class="parcelBy">'+giftIcon+(demo?'示例礼物':'送给你的礼物')+'</div>'+
      '<h2>'+esc(gift.title)+'</h2>'+
      (gift.note?'<p class="parcelNote" tabindex="0">'+esc(gift.note)+'</p>':'')+
      '<div class="parcelSign">—— '+esc(gift.from)+'</div>'+
      '<p role="alert"></p><div class="parcelChoices">'+(demo?button('done',practice?'回到导览':'我也想送一份','primary'):
      button('box','收进收藏箱')+button('place','摆进房间'+icons.ChevronRight,'primary'))+'</div></div>'
     get('.primary').focus({preventScroll:true})
     async function accept(place){
      const error=get('[role=alert]')
      try{
       const preview=parcelPreview(gift.asset)
       const row={id:uid(),kind:'item',key:'tripo',color:0,asset:gift.asset,title:gift.title,story:gift.note,
        who:gift.from,sourceParcelId:gift.id,privateGift:true,preview,when:today(),slot:null}
       if(place)return fit(row)
       await keep(row)
      }catch(e){if(ticket===version)error.textContent=e.message||'暂时无法收下，请稍后再试。'}
     }
     if(demo)get('[data-parcel=done]').onclick=back
     else{
      get('[data-parcel=place]').onclick=()=>accept(true)
      get('[data-parcel=box]').onclick=()=>accept(false)
     }
    })
    if(!immediate)sound('gift')
    root.classList.add('lifting')
   }catch(error){
    if(ticket!==version)return
    open.disabled=false;open.textContent='重新打开'
    status.textContent=error.message||'暂时无法拆开，请稍后重试。'
    if(!demo)door.sync()
   }
  }
  open.onclick=unwrap
  target.onpointerdown=e=>{
   if(e.button!==0)return
   drag={id:e.pointerId,x:e.clientX,moved:false}
   target.setPointerCapture(e.pointerId)
  }
  target.onpointermove=e=>{
   if(!opened||e.pointerId!==drag?.id)return
   const delta=e.clientX-drag.x
   if(!drag.moved&&Math.abs(delta)<4)return
   drag.moved=true;drag.x=e.clientX
   door.rotate(delta*6/Math.min(innerWidth,650))
  }
  target.onpointerup=e=>{
   if(e.pointerId!==drag?.id)return
   if(!drag.moved)opened?door.rotate(Math.PI/4):unwrap()
   drag=null
  }
  target.onpointercancel=()=>{drag=null}
  target.onkeydown=e=>{
   if(['Enter',' '].includes(e.key)&&opened){e.preventDefault();door.rotate(Math.PI/4)}
  }
  // The guide's "试拆包裹" marker already expresses the open action.
  if(practice||item.opened)unwrap()
 }
 root.onclick=e=>{
  const cmd=e.target.closest('[data-parcel]')?.dataset.parcel
  if(cmd==='prev'||cmd==='next')change(cmd==='prev'?-1:1)
 }
 root.onkeydown=e=>{
  if(opened&&['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();door.rotate(e.key==='ArrowLeft'?-.28:.28)
  }
 }
 change()
 return ()=>{version++;door.leave()}
}
