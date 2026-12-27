import {state,call} from './store.js'
import {icons} from './cine-icons.js'

export const giftIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11v9q0 1 1 1h14q1 0 1-1v-9M12 7v14M3 7h18v4H3zM12 7C10 1 5 1 5 4c0 2 2 3 7 3Zm0 0c2-6 7-6 7-3 0 2-2 3-7 3Z"/></svg>'

const ribbons={rose:'酒红',honey:'金黄',sage:'松绿'}
export const wrapping=`
<svg class="wrappedBox" viewBox="0 0 300 248" aria-hidden="true">
 <defs>
  <linearGradient id="wrapSatin" x2=".8" y2=".6">
   <stop stop-color="var(--fold)"/><stop offset=".35" stop-color="var(--ribbon)"/>
   <stop offset=".57" stop-color="var(--shine)"/><stop offset=".76" stop-color="var(--ribbon)"/>
   <stop offset="1" stop-color="var(--fold)"/>
  </linearGradient>
  <linearGradient id="wrapPaper" x2=".3" y2="1">
   <stop stop-color="var(--shade)"/><stop offset=".46" stop-color="var(--paper)"/>
  </linearGradient>
  <pattern id="wrapGrain" width="14" height="12" patternUnits="userSpaceOnUse">
   <path d="m3 2 3 1m2 6 2 .8" stroke="#95561f" opacity=".16" stroke-width=".7"/>
   <path d="m10 2 2 1M0 7l3 1" stroke="#fff9df" opacity=".65" stroke-width=".7"/>
  </pattern>
 </defs>
 <ellipse cx="150" cy="201" rx="125" ry="23" fill="#956337" opacity=".08"/>
 <path d="m36 187 100-35 118 31-94 49z" fill="#955e2e" opacity=".14"/>
 <g stroke="#855026" stroke-width="1.25" stroke-opacity=".69">
  <path d="M44 105v75q0 3 3 4l113 42v-80z" fill="url(#wrapPaper)"/>
  <path d="M160 146v80l93-42q3-1 3-5v-76z" fill="var(--shade)"/>
  <path d="m44 115 116 39 96-39v62L160 222 44 180z" fill="url(#wrapGrain)" stroke="none"/>
  <path d="m44 116 116 42 96-42v7l-96 42-116-43z" fill="#673910" stroke="none" opacity=".18"/>
  <path d="M90 130v70l24 9v-70z" fill="var(--ribbon)"/>
  <path d="M196 135v75l22-10v-74z" fill="var(--fold)"/>
  <path d="M39 91v24l121 44 101-44V91L141 55Z" fill="var(--paper)"/>
  <path d="m160 135 101-44v24l-101 44z" fill="var(--shade)"/>
  <path d="M39 91l121 44 101-44L141 55Z" fill="var(--lid)"/>
  <path d="m80 76 22-7 119 39v24l-24 11v-25z" fill="var(--ribbon)"/>
  <path d="m188 69 24 7-100 41v25l-24-9v-24z" fill="var(--ribbon)"/>
 </g>
 <g stroke="#fff1c4" stroke-width="1.1" opacity=".72">
  <path d="m43 94 42 16m30 10 42 16m6 0 30-14m31-13 33-15M163 162v59"/>
  <path d="m91 131 19 7m-18 2v57m19-50v58m88-64 19-9m-19 79v-64"/>
  <path d="m89 111 20 7m-16-9 100-39M84 76l115 41 21-9"/>
 </g>
 <path d="M155 95q21 8 35 29t-1 28" stroke="#744729" stroke-width="1.35"/>
 <g transform="rotate(12 188 149)">
  <path d="m186 141 16 10v33l-32 1v-34z" fill="#784d30" opacity=".22"/>
  <path d="m184 140 15 10v32h-30v-32z" fill="#fff5dc" stroke="#ab7c4b"/>
  <circle cx="184" cy="147" r="2" fill="#986333"/>
  <path d="M184 173c-2-3-10-8-9-13 1-4 6-5 9 0 2-5 8-4 9 0 1 5-6 10-9 13" fill="var(--ribbon)"/>
 </g>
 <path d="M147 91C114 69 86 86 75 94q19-2 26 5l-2-9c21-7 35 4 53 8M150 94q29-11 59-3l-9 3 12 12q-41-9-62-4" fill="var(--fold)" opacity=".8"/>
 <g stroke="var(--fold)" stroke-width="1.2">
  <path d="M152 90C108 76 87 64 73 102l19-6 9 8c5-14 11-21 49-8M152 90q43-28 72 8l-19-3-3 12q-17-17-50-8" fill="var(--ribbon)"/>
  <path d="M148 88C131 42 86 22 79 60c-6 29 46 37 69 32Z" fill="url(#wrapSatin)"/>
  <path d="M145 89c-26-13-46-34-58-23-10 13 36 29 58 23" fill="var(--fold)"/>
  <path d="M151 86c6-38 54-75 67-39 11 32-45 44-67 43Z" fill="url(#wrapSatin)"/>
  <path d="M156 87c21-16 46-41 54-31 10 10-21 28-54 31" fill="var(--fold)"/>
  <path d="M139 80q12-5 21 0 5 8-1 18-12 5-22-3-2-7 2-15" fill="url(#wrapSatin)"/>
 </g>
 <g stroke="#ffe4bb" stroke-width="1.45" opacity=".8">
  <path d="M83 62c3-24 34-18 57 18M158 77c17-33 44-56 56-30M140 83l3-1m5-1q5-1 9 1"/>
  <path d="M104 87q10-7 30-2m33 1q23-10 39 1"/>
 </g>
 <g fill="#d49a49">
  <path d="M44 39q1 15 12 16-11 2-12 16-1-14-12-16 11-1 12-16m213 1q1 11 9 12-8 1-9 12-1-11-9-12 8-1 9-12m17 94q1 10 8 11-7 1-8 12-1-11-8-12 7-1 8-11"/>
  <circle cx="61" cy="34" r="2.5"/><circle cx="27" cy="137" r="2"/><circle cx="271" cy="71" r="2"/>
 </g>
</svg>`

const swatches=Object.entries(ribbons).map(([id,name])=>
 `<label data-wrap="${id}"><input type="radio" name="wrap" value="${id}" ${id==='rose'?'checked':''}><span>${name}</span></label>`).join('')

export function giftWrap({panel,show,esc,toast,done},item){
 const sender=state.user
 const picture=item.preview?'<img alt="" src="'+esc(item.preview)+'">':''
 const fields=`<form class="wrapForm" novalidate>
  <label>收件人的小屋账号<input name="recipient" required autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" maxlength="25" placeholder="输入对方的账号"></label>
  <div class="wrapTitle">${picture}<label>礼物名称<input name="giftTitle" required maxlength="32" autocomplete="off"></label></div>
  <label>随礼小卡片 <small>选填</small><textarea name="note" rows="3" maxlength="360" placeholder="有句话，想在你拆开时告诉你……"></textarea></label>
  <div class="wrapFoot"><small>署名 · ${esc(sender?.nick)}</small><button type="submit" class="primary">核对礼物${icons.ChevronRight}</button></div>
 </form>
 <div class="wrapCheck" hidden>
  <h2 tabindex="-1">寄到 <bdi></bdi> 的门前</h2>
  <div class="wrapTitle">${picture}<strong></strong></div>
  <p class="wrapCard" tabindex="0"></p>
  <p>对方会收到一份礼物副本，寄出后无法撤回。原来的回忆和录音留在你的小屋。</p>
  <div class="wrapFoot"><button type="button" class="wrapEdit">返回修改</button><button type="button" class="primary">${giftIcon}确认寄出</button></div>
 </div>`
 show('包装礼物',`<div class="wrapDesk" data-wrap="rose">
  <div class="wrapArt">${wrapping}
   <fieldset><legend>挑一条绸带</legend>${swatches}</fieldset><p hidden class="wrapChoice"></p>
  </div>
  <div class="wrapDetails">${fields}<p class="warn" role="alert"></p></div>
 </div>`)
 panel.classList.add('atlas','giftWrap')
 const root=panel.querySelector('.wrapDesk'),get=q=>root.querySelector(q)
 let active=true
 const cleanup=()=>{active=false}
 let sending=false,order
 const form=get('form'),review=get('.wrapCheck'),alert=get('[role=alert]')
 const {recipient,giftTitle,note}=form.elements
 const edit=get('.wrapEdit'),send=get('.wrapCheck .primary')
 const tokens=new Map()
 giftTitle.value=(item.title||'').slice(0,32)
 get('fieldset').onchange=e=>{root.dataset.wrap=e.target.value}
 form.oninput=()=>{alert.textContent=''}
 function message(field,text){
  alert.textContent=text
  field.focus()
 }
 function confirm(on){
  form.hidden=get('fieldset').hidden=on
  review.hidden=get('.wrapChoice').hidden=!on
  alert.textContent=''
  const focus=on?get('.wrapCheck h2'):recipient
  focus.focus({preventScroll:true})
  panel.querySelector('section').scrollTop=0
 }
 edit.onclick=()=>confirm(false)
 form.onsubmit=e=>{
  e.preventDefault()
  if(!active||sending||form.hidden)return
  const account=recipient.value.trim().replace(/^@/,'').toLowerCase()
  if(!/^[a-z0-9_]{3,24}$/.test(account))return message(recipient,'小屋账号由 3 至 24 位字母、数字或下划线组成。')
  if(account===sender.account)return message(recipient,'请填写朋友的小屋账号。')
  const title=giftTitle.value.trim(),style=root.dataset.wrap
  if(!title)return message(giftTitle,'请给礼物起个名字。')
  // Only explicitly written card text leaves this room. Do not spread item
  // into the request as it can contain a private memory, voice or preview.
  order={account,asset:item.asset,title,note:note.value.trim(),style}
  get('.wrapCheck bdi').textContent='@'+account
  get('.wrapCheck strong').textContent=title
  get('.wrapCard').textContent=[order.note,'—— '+sender.nick].filter(Boolean).join('\n')
  get('.wrapChoice').textContent=ribbons[style]+'绸带'
  confirm(true)
 }
 send.onclick=async e=>{
  if(!active||sending||!order||review.hidden||e.detail>1||!e.isTrusted)return
  // If the response was lost, retry the exact same parcel with its first
  // idempotency token, even if the sender went back to check the form.
  const key=JSON.stringify(order)
  if(!tokens.has(key))tokens.set(key,crypto.randomUUID())
  sending=edit.disabled=send.disabled=true
  send.textContent='正在寄出…'
  alert.textContent=''
  let receipt
  try{
   receipt=await call('parcelsend',{...order,token:tokens.get(key)})
  }catch(err){
   sending=edit.disabled=send.disabled=false
   send.innerHTML=giftIcon+'确认寄出'
   const text=err.status?err.message:'暂时无法确认寄送结果。请保持内容不变，重新确认寄出。'
   if(active)message(edit,text)
   else toast(text)
   return
  }
  if(active)done(receipt.account)
  else toast('礼物已寄到 @'+receipt.account+' 的小屋门前')
 }
 if(matchMedia('(pointer:fine)').matches)recipient.focus({preventScroll:true})
 return cleanup
}
