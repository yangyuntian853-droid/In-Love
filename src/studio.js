import {catalog,categories} from './data.js'
import {cabinet,moments,wishes,staging} from './keepsake-data.js'
import {woodtex} from './materials.js'
import {dreamPanel} from './dream.js'
import {turntable} from './model-preview.js'
import {slots,gestureLabel} from './objects.js'
import {state,uid,today,free,occupant} from './store.js'
import {icons} from './cine-icons.js'
import {giftIcon} from './gift-wrap.js'
import {voiceNote} from './voice.js'
import props from './props.json'

let stage,wood
const option=(id,title,extra='')=>'<button type="button" data-pick="'+id+'" '+extra+'>'+title+'</button>'
const wrap=(i,n)=>(i+n)%n

export function parcelPreview(asset){
 stage??=turntable()
 try{
  stage.show('tripo',asset)
  return stage.snapshot()
 }finally{stage.clear()}
}

export function keepsakeStudio({panel,show,btn,esc,tools,accept,give,resume,leaveGift,gifting=false,incoming,returnToParcel},initial){
 let chosen=Object.hasOwn(catalog,initial)?initial:'snowglobe'
 let trial,fit,draft,slot,done=false,stopDream,custom
 show('挑一件信物','<div class="cabinet"></div>')
 const root=panel.querySelector('.cabinet'),get=q=>root.querySelector(q)
 const header=panel.querySelector('header')
 header.querySelector('h1').insertAdjacentHTML('afterbegin',icons.Heart)
 header.querySelector('.close').insertAdjacentHTML('beforebegin','<div class="addOther">'+btn('upload','照片')+btn('new:diary',icons.BookOpen+'写日记')+btn('new:letters',icons.Mail+'写信')+'</div>')
 if(!wood)wood=woodtex.image.toDataURL('image/jpeg',.64)
 root.style.setProperty('--grain','url('+wood+')')
 const shelf=keys=>'<div class="ledge">'+keys.map(key=>option('model:'+key,'<img draggable="false" alt="" src="'+props[key]+'"><span>'+catalog[key][0]+'</span>','aria-pressed="'+(chosen===key)+'"')).join('')+'</div>'
 function select(k,rebuild=false){
  const [name,group]=catalog[k]
  if(rebuild||catalog[chosen][1]!==group){
   const keys=cabinet(group)
   chosen=k
   get('.boards').innerHTML=shelf(keys.slice(0,4))+shelf(keys.slice(4))
   for(const node of root.querySelectorAll('.cabTabs button'))node.setAttribute('aria-pressed',String(node.dataset.pick==='tab:'+group))
  }else{
   get('[data-pick="model:'+chosen+'"]').setAttribute('aria-pressed','false')
   chosen=k
   get('[data-pick="model:'+k+'"]').setAttribute('aria-pressed','true')
  }
  get('.propName').textContent=name
  get('.propLine').textContent=moments[k]
  const action=gestureLabel({kind:'item',slot:0,key:k})
  const scene=get('.turntable'),hint=get('.spinHint'),trigger=get('[data-pick="play"]')
  try{
   stage??=turntable()
   stage.show(k)
   stage.canvas.tabIndex=0
   stage.canvas.setAttribute('aria-label',name+'，拖动或用左右键旋转')
   scene.replaceChildren(stage.canvas)
   hint.hidden=false;trigger.hidden=false
   trigger.innerHTML=action?icons.Play+action:icons.RotateCcw+'转一转'
  }catch{
   scene.innerHTML='<img src="'+props[k]+'" alt="'+name+'">'
   hint.hidden=true;trigger.hidden=true
  }
 }
 function leaveDream(){
  stopDream?.();stopDream=null
 }
 function create(initial){
  if(fit){fit.end();fit=null}
  try{stage??=turntable()}catch{}
  stopDream=dreamPanel({panel,root,stage,initial,gifting,onModelReady:tools?.onModelReady,
   back(){if(gifting)return leaveGift();leaveDream();gallery();get('[data-pick="dream"]').focus()},
   keep(next,box){
    if(done)return
    let preview
    try{preview=stage.snapshot()}catch{
     get('.dreamTalk [role="status"]').textContent='预览暂时无法保存。请重新打开信物柜再试。'
     return
    }
    if(box==='gift')return give({...next,preview})
    custom=next
    draft={...next,id:uid(),kind:'item',key:'tripo',color:0,when:today(),preview}
    leaveDream()
    if(box){done=true;accept(staging(state.rows,draft,null))}
    else enter(draft)
   }})
 }
 function gallery(){
  custom=draft=null
  if(fit){fit.end();fit=null}
  panel.className='studio'
  panel.setAttribute('aria-label','挑一件信物')
  root.innerHTML='<div class="displayCase">'+
   '<div class="showpiece"><div class="turntable"></div><small class="spinHint">'+icons.RotateCcw+'拖动旋转</small>'+
   '<div aria-live="polite"><h2 class="propName"></h2><p class="propLine"></p></div>'+option('play','','class="tryAction"')+'</div>'+
   '<div class="dresser"><div class="cabTabs" role="group" aria-label="物件分类">'+categories.slice(1).map((name,i)=>option('tab:'+(i+1),name)).join('')+'</div><div class="boards"></div><div class="makerChoices">'+option('dream',icons.PenLine+'制作立体信物','class="dreamEntry"')+btn('gift',giftIcon+'定制礼物','dreamEntry sendEntry')+'</div></div>'+
   '<div class="cabActions">'+option('box','收进收藏箱')+option('room','带进房间'+icons.ChevronRight,'class="primary"')+'</div></div>'
  select(chosen,true)
 }
 function make(){
  return {id:uid(),kind:'item',key:chosen,title:catalog[chosen][0],color:catalog[chosen][2],when:today()}
 }
 function enter(next=make()){
  stage?.clear()
  draft=next
  fit=tools.fitting()
  panel.className='studio fitting'
  panel.setAttribute('aria-label','试摆'+draft.title)
  const places=slots.map((entry,i)=>{
   const here=occupant('item',i)
   const label=esc(entry[7]+' · '+(here?.title||'空位'))
   return option('spot:'+i,'<span></span>','title="'+label+'" aria-label="'+label+'" class="'+(here?'used':'free')+'"')
  }).join('')
  root.innerHTML='<div class="fitBar">'+option('again',icons.ChevronLeft+(incoming?'回到包裹':custom?'再改改':'重新挑选'))+'<span>试摆　·　'+esc(draft.title)+'</span>'+btn('close',icons.X,'fitExit')+'</div>'+
   '<div class="fitStrip"><div class="fitTurn">'+option('prev',icons.ChevronLeft,'aria-label="上一个位置"')+'<div aria-live="polite"><strong></strong><small></small></div>'+option('next',icons.ChevronRight,'aria-label="下一个位置"')+'</div>'+
   '<div class="spots" aria-label="摆放位置">'+places+'</div>'+
   '<div class="cabActions">'+option('box',incoming?'收进收藏箱':'仅收藏新物件')+option('keep','放在这里','class="primary"')+'</div></div>'
  get('.fitExit').setAttribute('aria-label','取消试摆')
  preview(free('item')??0)
  get('[data-pick="next"]').focus({preventScroll:true})
 }
 function preview(i){
  slot=wrap(i,slots.length)
  trial=staging(state.rows,draft,slot)
  fit.preview(trial)
  const old=trial.occupant
  get('.fitTurn strong').textContent=slots[slot][7]
  get('.fitTurn small').textContent=old?'「'+old.title+'」将收进收藏箱':'这里还有一个空位'
  get('[data-pick="keep"]').textContent=old?'换到这里':'放在这里'
  for(const [index,b] of root.querySelectorAll('.spots button').entries())b.setAttribute('aria-pressed',String(index===slot))
 }
 root.onclick=e=>{
  const command=e.target.closest('[data-pick]')?.dataset.pick
  if(!command||done)return
  const [cmd,arg]=command.split(':')
  if(cmd==='tab'&&+arg!==catalog[chosen][1])select(cabinet(+arg)[0])
  if(cmd==='model')select(arg)
  if(cmd==='play'){
   if(gestureLabel({kind:'item',slot:0,key:chosen}))stage.play()
   else stage.spin(Math.PI/2)
  }
  if(cmd==='dream')create(null)
  if(cmd==='room')enter()
  if(cmd==='again'&&incoming)return returnToParcel()
  if(cmd==='again'&&custom)return create(custom)
  if(cmd==='again'){gallery();get('[data-pick="room"]').focus()}
  if(cmd==='next')preview(slot+1)
  if(cmd==='prev')preview(slot-1)
  if(cmd==='spot')preview(+arg)
  if(cmd==='keep'||cmd==='box'){
   done=true
   const result=cmd==='box'?staging(state.rows,draft||make(),null):trial
   if(incoming)accept(result).catch(()=>{done=false})
   else accept(result)
  }
 }
 root.onkeydown=e=>{
  if(!fit||!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault();preview(slot+(e.key==='ArrowLeft'?-1:1))
 }
 if(incoming)enter(incoming)
 else if(initial==='dream')create(resume||null)
 else gallery()
 return ()=>{
  leaveDream()
  stage?.clear();fit?.end()
  root.onclick=root.onkeydown=null
 }
}

// Reuse the cabinet's turntable and WebGL context. The saved still remains
// usable while a model is loading or when its original file is unavailable.
export function inspectModel(hero,m,prepare){
 const hint=hero.querySelector('small'),retry=hero.querySelector('button')
 hero.style.gridTemplateColumns='minmax(0,1fr)'
 let active=true,usingStage=false
 async function display(){
  retry.hidden=true
  hint.textContent='正在读取立体模型…'
  try{
   await prepare(m.asset)
   if(!active)return
   stage??=turntable()
   usingStage=true
   stage.show('tripo',m.asset)
   stage.canvas.tabIndex=0
   stage.canvas.setAttribute('aria-label',m.title+'，拖动或用左右键旋转')
   const holder=document.createElement('div')
   holder.className='turntable'
   holder.append(stage.canvas)
   hero.querySelector('img').replaceWith(holder)
   hint.textContent='拖动或用左右键旋转'
  }catch{
   if(!active)return
   if(usingStage){stage.clear();usingStage=false}
   hint.textContent='暂时无法读取模型，已显示保存的预览图。'
   retry.hidden=false
  }
 }
 retry.onclick=display
 display()
 return ()=>{active=false;retry.onclick=null;if(usingStage)stage.clear()}
}

export function memoryNote({panel,show,esc,notice,btn,tools,finish},m,fresh){
 const lines=['还记得那天吗？',wishes[m.key]||'它还和从前一样。','一看到它，就想起了你。']
 const who=[...new Set([m.who,...state.rows.slice().reverse().map(r=>r.who),'自己'].filter(Boolean))]
 let person=m.who||''
 const title=fresh?(m.slot==null?'已收进收藏箱':'已摆在'+slots[m.slot][7]):'给信物留句话'
 show(title,notice()+'<div class="afterword">'+
  '<div class="noteHead"><img src="'+esc(m.preview??props[m.key])+'" alt=""><div><strong>'+esc(m.title)+'</strong><p>'+(moments[m.key]||'你第一次见到它，是在哪里？')+'</p></div></div>'+
  '<div class="withWho" role="group" aria-label="想起了谁">'+who.map((name,i)=>option('who:'+i,esc(name),'aria-pressed="'+(person===name)+'"')).join('')+option('other','＋ 其他人','aria-pressed="false"')+'</div>'+
  '<input hidden aria-label="名字或称呼" placeholder="名字或称呼" maxlength="64">'+
  '<div class="taglines">'+lines.map((line,i)=>option('line:'+i,line)).join('')+'</div>'+
  '<div class="byHand">'+option('write',icons.PenLine+'自己写一句')+'<textarea hidden aria-label="想说的话" maxlength="12000" rows="3" placeholder="有些话，一直想告诉你……"></textarea></div>'+
  '<div class="talk"></div>'+
  '<div class="noteEnd">'+(fresh?btn('close','以后再说'):btn('back','取消'))+option('save',icons.Heart+'记住这一刻','class="primary"')+'</div></div>')
 panel.classList.add('keptNote')
 const fit=fresh&&m.slot!=null?tools.fitting():null
 if(fit){
  panel.classList.add('inPlace')
  fit.preview({placed:m,rows:state.rows},true)
 }
 const root=panel.querySelector('.afterword'),get=q=>root.querySelector(q)
 const end=get('[data-pick="save"]'),name=get('input'),story=get('textarea'),write=get('[data-pick="write"]')
 const voice=voiceNote(get('.talk'),m.voice,busy=>{end.disabled=busy})
 const reveal=()=>{story.hidden=false;write.hidden=true}
 story.value=m.story||''
 if(story.value)reveal()
 function reflect(){
  const list=get('.taglines')
  list.hidden=!!story.value&&!lines.includes(story.value)
  for(const b of list.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.textContent===story.value))
 }
 story.oninput=reflect
 reflect()
 root.onclick=e=>{
  const target=e.target.closest('[data-pick]')
  if(!target)return
  const [cmd,arg]=target.dataset.pick.split(':')
  if(cmd==='who'||cmd==='other'){
   const was=target.getAttribute('aria-pressed')==='true'
   for(const b of root.querySelectorAll('.withWho button'))b.setAttribute('aria-pressed',String(b===target&&!was))
   name.hidden=cmd!=='other'||was
   if(!name.hidden)name.focus()
   person=was||cmd==='other'?'':who[+arg]
  }
  if(cmd==='write'){reveal();story.focus()}
  if(cmd==='line'){
   story.value=story.value===lines[+arg]?'':lines[+arg]
   reflect()
  }
  if(cmd==='save'&&!end.disabled){
   end.disabled=true
   const next={who:name.hidden?person:name.value.trim(),story:story.value}
   if(next.who!==(m.who||'')||next.story!==(m.story||'')||voice.value!==(m.voice||'')){
    Object.assign(m,next,{sample:false})
    if(voice.value)m.voice=voice.value
    else delete m.voice
   }
   finish()
  }
 }
 return ()=>{voice.dispose();fit?.end();root.onclick=null}
}
