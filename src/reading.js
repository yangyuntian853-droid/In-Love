// A browser preference, independent of the current room and its backups.
const storageKey='sunroom-reading-size-1'
const labels={normal:'标准',large:'大字',largest:'特大'}
const sizes=Object.keys(labels)
let current='normal'

export function readingControls(){
 const choices=sizes.map(size=>
  '<button type="button" data-reading-size="'+size+'" aria-pressed="'+(current===size)+'">'+labels[size]+'</button>'
 ).join('')
 return '<div class="readingSizes" role="group" aria-label="阅读字号"><strong>阅读字号</strong><div>'+choices+'</div></div>'
}

const next=()=>sizes[(sizes.indexOf(current)+1)%sizes.length]
const hint=()=>'阅读字号，当前'+labels[current]+'，切换为'+labels[next()]
export function readingButton(){
 return '<button type="button" class="readingStep" aria-label="'+hint()+'" title="'+hint()+'">字号</button>'
}

function apply(size){
 if(!sizes.includes(size))return
 // The pages may be long. Keep each visible sheet near its previous place.
 const scroll=[]
 for(const el of document.querySelectorAll('dialog[open] :is(.ink,.letterSheet,section)')){
  if(el.scrollTop>0&&el.scrollHeight>el.clientHeight)scroll.push([el,el.scrollTop/(el.scrollHeight-el.clientHeight)])
 }
 current=size
 document.documentElement.dataset.reading=size
 for(const b of document.querySelectorAll('.readingSizes [data-reading-size]')){
  b.setAttribute('aria-pressed',String(b.dataset.readingSize===size))
 }
 for(const b of document.querySelectorAll('.readingStep')){
  b.title=hint();b.setAttribute('aria-label',b.title)
 }
 for(const [el,ratio] of scroll)el.scrollTop=ratio*(el.scrollHeight-el.clientHeight)
}
function choose(e){
 const button=e.target.closest('.readingStep,.readingSizes [data-reading-size]')
 if(!button)return
 apply(button.dataset.readingSize||next())
 try{localStorage.setItem(storageKey,current)}catch{}
}
export function initReading(){
 let size
 try{size=localStorage.getItem(storageKey)}catch{}
 apply(sizes.includes(size)?size:'normal')
 document.addEventListener('click',choose)
}
