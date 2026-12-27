// The left cover does not exist as a stationary board until it has landed.
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const pages=root=>[...root.querySelectorAll(':scope > .leaf:not(.under)')]
function element(cls,parent){
 const el=document.createElement('div');el.className=cls
 el.inert=true;el.setAttribute('aria-hidden','true');parent.append(el)
 return el
}
function copy(page,parent,cls=''){
 const clone=page.cloneNode(true)
 clone.inert=true;clone.style.visibility=''
 clone.setAttribute('aria-hidden','true')
 if(cls)clone.classList.add(...cls.split(' '))
 clone.querySelectorAll('[data-go]').forEach(el=>el.removeAttribute('data-go'))
 clone.querySelectorAll('.dogear').forEach(el=>el.remove())
 parent.append(clone)
 const top=page.querySelector('.ink')?.scrollTop
 if(top)clone.querySelector('.ink').scrollTop=top
 return clone
}
function finishOn(anim,finish){anim.finished.then(finish,finish)}
export function unfold(spread,kind,title,origin){
 if(motion.matches)return
 const deck=pages(spread),two=deck.length===2
 const rect=spread.getBoundingClientRect(),w=rect.width/(two?2:1),h=rect.height
 const top=element('coverHinge',spread)
 const face=element('hardcover',top)
 face.innerHTML='<div><i>✧</i><strong>'+title+'</strong><small>'+({album:'PHOTOGRAPHS',diary:'MY DIARY'})[kind]+'</small></div>'
 const inside=element('insideCover',top)
 if(two)copy(deck[0],inside)
 const base=element('baseBoard',spread)
 const shadow=element('coverShade',spread)
 spread.classList.add('opening')
 // Both covers have the same footprint during pickup. The front cover
 // carries the left endpaper, the right board stays below the page block.
 const center=two?-w/2:0
 const dx=origin?origin.x-(rect.right-w/2):center,dy=origin?origin.y-rect.top-h/2:35
 const rx=origin?origin.w/w:.75,ry=origin?origin.h/h:.75
 spread.style.transformOrigin=(two?'75%':'50%')+' 50%'
 const tr=(x,y,sx,sy,ang)=>'translate('+x+'px,'+y+'px) rotate('+ang+'rad) scale('+sx+','+sy+')'
 const travel=spread.animate([
 {transform:tr(dx,dy,rx,ry,origin?.angle||0),offset:0},
 {transform:tr(center,-6,.88,.88,0),offset:.34},
 {transform:tr(center,0,.86,.86,0),offset:.41},
 {transform:tr(0,0,1,1,0),offset:.88},
 {transform:tr(0,0,1,1,0)}],{duration:1360,fill:'both',easing:'linear'})
 const opts={duration:830,delay:530,fill:'both',easing:'cubic-bezier(.39,.04,.21,.99)'}
 const swing=top.animate([{transform:'rotateY(0deg)'},{transform:'rotateY(-180deg)'}],opts)
 shadow.animate([{opacity:.66,transform:'scaleX(1)'},{opacity:.4,transform:'scaleX(.28)',offset:.4},{opacity:0,transform:'scaleX(.04)'}],opts)
 face.animate([{filter:'brightness(1)'},{filter:'brightness(.68)'}],opts)
 inside.animate([{filter:'brightness(.54)'},{filter:'brightness(1)'}],opts)
 finishOn(swing,()=>{
 travel.cancel();spread.style.transformOrigin=''
 top.remove();base.remove();shadow.remove()
 spread.classList.remove('opening')
 })
}

// Inextensible sheet, integrated from the spine. Each narrow section is
// tangent to a changing arc. Matching front and back strips carry the ink,
// photos and corners through the bend without stretching the page.
function bend(spread,front,back,forward){
 const two=pages(spread).length===2,dir=forward?1:-1
 const holder=element('sheetArc '+(forward?'forward':'backward'),spread)
 const bounds=pages(spread)[0].getBoundingClientRect()
 const w=bounds.width,h=bounds.height,N=two?24:18,step=w/N
 const shade=element('movingShade '+(forward?'forward':'backward'),spread)
 const groups=[]
 for(let i=0;i<N;i++){
 const band=element('paperBand',holder)
 band.style.width=(step+.98)+'px'
 for(const reverse of [false,true]){
 const part=element('portion '+(reverse?'reverse':''),band)
 const page=reverse?back:front
 if(!page)continue
 const mask=element('paperSize',part)
 mask.style.width=w+'px';mask.style.height=h+'px'
 mask.style.left=-step*((forward!==reverse)?i:N-i-1)+'px'
 copy(page,mask,(forward!==reverse)?'fromRight':'fromLeft')
 }
 groups.push({band,keys:[],tint:[],light:element('paperLight',band)})
 }
 const steps=50,soft=spread.closest('.album')?.78:1
 for(let k=0;k<=steps;k++){
 const t=k/steps,wave=Math.sin(t*Math.PI),theta=t*Math.PI
 let x=0,z=0
 for(let i=0;i<N;i++){
 const u=(i+.5)/N
 const angle=theta+soft*wave*(-.92*Math.cos(Math.PI*u)+.14*Math.sin(2*Math.PI*u))
 const x2=x+dir*step*Math.cos(angle),z2=z+step*Math.sin(angle)
 const {keys,tint}=groups[i]
 keys.push({transform:'translate3d('+(forward?x:x2)+'px,0,'+(forward?z:z2)+'px) rotateY('+(-dir*angle)+'rad)'})
 const light=wave*(.16+.13*Math.cos(angle*.8+u*3.1))+.15*Math.sin(angle)**4
 tint.push({opacity:Math.max(0,light)})
 x=x2;z=z2
 }
 }
 const duration=spread.closest('.album')?940:860
 const opts={duration,fill:'both',easing:'cubic-bezier(.35,.045,.23,1)'}
 let last
 for(const {band,keys,tint,light} of groups){
 last=band.animate(keys,opts)
 light.animate(tint,opts)
 }
 shade.animate([{opacity:0,transform:'scaleX(1)'},{opacity:.72,transform:'scaleX(.95)',offset:.24},{opacity:.3,transform:'scaleX(.26)',offset:.48},{opacity:.62,transform:'scaleX(-.83)',offset:.78},{opacity:0,transform:'scaleX(-1)'}],opts)
 return last
}
export function turnSheet(old,spread,forward){
 if(!old||motion.matches)return
 const before=pages(old),after=pages(spread)
 if(before.length!==after.length)return
 const two=after.length===2
 let under
 if(two)under=copy(before[forward?0:1],spread,'under '+(forward?'left':'right'))
 const front=before[two&&forward?1:0],back=two?after[forward?0:1]:null
 spread.classList.add('bending')
 const last=bend(spread,front,back,forward)
 finishOn(last,()=>{
 spread.querySelector('.sheetArc')?.remove();spread.querySelector('.movingShade')?.remove()
 under?.remove();spread.classList.remove('bending')
 })
}
