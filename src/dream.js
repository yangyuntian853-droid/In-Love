import {icons} from './cine-icons.js'
import {tripoPanel} from './tripo-panel.js'
import {giftIcon} from './gift-wrap.js'
import {state} from './store.js'

export function dreamPanel({panel,root,stage,back,keep,initial,onModelReady,gifting}){
 const heading=gifting?'定制礼物':'找回记忆里的它'
 const online=location.protocol==='http:'
 const header=panel.querySelector('header')
 panel.className='studio dreaming'
 panel.setAttribute('aria-label',heading)
 header.insertAdjacentHTML('afterbegin','<button class="dreamBack" type="button" aria-label="返回信物柜">'+icons.ChevronLeft+'信物柜</button><h1 class="dreamHeading">'+heading+'</h1>')
 const returnButton=header.querySelector('.dreamBack'),title=header.querySelector('.dreamHeading')
 returnButton.onclick=back
 // All user and model strings below go through textContent or value.
 root.innerHTML=`
  <div class="dreamDesk">
   <div class="dreamDisplay">
    <div class="dreamModel">
     <div class="turntable"></div>
     <button class="dreamSpin" type="button" aria-label="旋转信物">${icons.RotateCcw}转一转</button>
    </div>
   </div>
   <div class="dreamTalk">
    <p role="status"></p>
   </div>
   <div class="dreamFinish" hidden>
    <button type="button" class="dreamNew">再做一件</button>
    ${gifting?'':`<button type="button" class="dreamBox">收进收藏箱</button>
    <button type="button" class="primary dreamPlace">带进房间${icons.ChevronRight}</button>`}
    ${state.user?`<button type="button" class="dreamGift ${gifting?'primary':''}">${giftIcon}${gifting?'挑选包装':'送给朋友'}</button>`:''}
   </div>
  </div>`
 const get=q=>root.querySelector(q)
 const status=get('[role="status"]'),spin=get('.dreamSpin')
 function message(text,warning=false){
  status.textContent=text
  status.classList.toggle('warn',warning)
 }
 function preview({asset}){
  try{
   stage.show('tripo',asset)
   onModelReady?.(asset)
   stage.canvas.tabIndex=0
   stage.canvas.setAttribute('aria-label','拖动或用左右键旋转信物')
   get('.turntable').replaceChildren(stage.canvas)
   spin.hidden=false
   return true
  }catch{
   get('.turntable').textContent='暂时无法显示立体预览'
   spin.hidden=true
   return false
  }
 }
 spin.onclick=()=>stage?.spin(Math.PI/3)
 returnButton.focus({preventScroll:true})
 const maker=tripoPanel({root,stage,initial,keep,gifting,online,message,preview})
 get('.dreamNew').onclick=maker.next
 get('.dreamBox')?.addEventListener('click',()=>maker.finish(true))
 get('.dreamPlace')?.addEventListener('click',()=>maker.finish(false))
 get('.dreamGift')?.addEventListener('click',()=>maker.finish('gift'))
 return ()=>{
  maker.leave()
  stage?.clear()
  returnButton.remove();title.remove()
 }
}
