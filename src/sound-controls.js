// Volume follows the browser, independently of room data and voice notes.
const key='sunroom-sound-1'
const defaults={muted:false,music:40,effects:65}
let levels=defaults

function savedLevels(){
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  const valid=n=>Number.isInteger(n)&&n>=0&&n<=100
  if(typeof saved?.muted==='boolean'&&valid(saved.music)&&valid(saved.effects)){
   const {muted,music,effects}=saved
   return {muted:muted||music+effects===0,music,effects}
  }
 }catch{}
 return defaults
}

const icon=()=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4 5.5 9H2.8v6h2.7l5.5 5z"/>'+
 (levels.muted?'<path d="m16 9 6 6m0-6-6 6"/>':'<path d="M15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14"/>')+'</svg>'
const title=()=>levels.muted?'开启小屋声音 (M)':'小屋静音 (M)'
const status=()=>levels.muted?'已静音':'已开启'
export function soundToggle(showText=false){
 return '<button type="button" data-sound-toggle aria-label="小屋声音" aria-keyshortcuts="M" aria-pressed="'+!levels.muted+
  '" title="'+title()+'">'+icon()+(showText?'<span>'+status()+'</span>':'')+'</button>'
}

export function soundSettings(){
 const slider=(name,label)=>'<label>'+label+'<input type="range" min="0" max="100" data-sound-level="'+name+
  '" aria-label="'+label+'" value="'+levels[name]+'"><span aria-hidden="true">'+levels[name]+'%</span></label>'
 return '<div class="safeBlock soundSettings"><div class="safeTitle"><strong>小屋声音</strong>'+soundToggle(true)+'</div>'+
  slider('music','背景音乐')+slider('effects','互动音效')+'</div>'
}

export function initSoundControls(onChange){
 levels=savedLevels()
 document.querySelector('#moreTools').insertAdjacentHTML('beforebegin',soundToggle())
 onChange({...levels})

 function updateButtons(){
  for(const b of document.querySelectorAll('[data-sound-toggle]')){
   b.setAttribute('aria-pressed',String(!levels.muted))
   b.title=title()
   b.querySelector('svg').outerHTML=icon()
   const label=b.querySelector('span')
   if(label)label.textContent=status()
  }
 }
 function update(next){
  const changed=levels.muted!==next.muted
  levels=next
  if(changed)updateButtons()
  for(const input of document.querySelectorAll('[data-sound-level]')){
   input.value=levels[input.dataset.soundLevel]
   input.nextElementSibling.textContent=input.value+'%'
  }
  try{localStorage.setItem(key,JSON.stringify(levels))}catch{}
  onChange({...levels})
 }
 function toggle(){
  update(levels.music+levels.effects===0?defaults:{...levels,muted:!levels.muted})
 }
 document.addEventListener('click',e=>{
  if(e.target.closest('[data-sound-toggle]'))toggle()
 })
 document.addEventListener('input',e=>{
  const name=e.target.dataset?.soundLevel
  if(name!=='music'&&name!=='effects')return
  const next={...levels,[name]:e.target.valueAsNumber}
  next.muted=next.music+next.effects===0
  update(next)
 })
 document.addEventListener('keydown',e=>{
  if(e.code!=='KeyM'||e.defaultPrevented||e.repeat||e.isComposing||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return
  if(e.target.isContentEditable||e.target.closest?.('input:not([type=range]),textarea,select,audio,[role=textbox]'))return
  e.preventDefault()
  toggle()
 })
}
