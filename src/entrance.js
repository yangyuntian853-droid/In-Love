import {heartPath,doorPath,lettering} from './brand.js'

// Logo coordinates. The threshold follows the lower edge of the open door.
// The cream paper has a real hole here, looking onto the WebGL room below it.
const arch='M199 410V350A54 54 0 0 1 307 350V425Z'
const rim='M199 410V350A54 54 0 0 1 307 350V425'
const duration=3900
const clamp=n=>Math.max(0,Math.min(1,n))
function ease(a,b,t){
 const u=clamp((t-a)/(b-a))
 return u*u*(3-2*u)
}

export function entranceFrame(t,w,h,unit,mid){
 // The initial lockup is centred at (530,346). Pan to (253,358) in the
 // arch, then dolly through it. Scale logarithmically across screen sizes.
 const pan=ease(.015,.43,t),focus=ease(0,.48,t)
 const heart=Math.min(w*.73/351,h*.65/304)
 // A 74 x 84 rectangle centred inside the arch clears its curved corners and rim.
 const end=Math.max(w/74,h/84)
 const z=clamp((t-.37)/.475)
 const scale=unit*(heart/unit)**focus*(end/heart)**(z*z*(2-z))
 const x=w/2-277*unit*(1-pan),y=h/2+(mid+12*unit-h/2)*(1-pan)
 return {scale,x,y,words:1-ease(.035,.205,t),tag:1-ease(.01,.16,t),
  light:ease(.18,.42,t),hinge:ease(.18,.35,t),reveal:ease(.32,.58,t),swing:ease(.345,.705,t),
  walk:ease(.57,1,t)}
}

const artwork=`<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
 <defs>
  <radialGradient id="entryPaper" cx=".5" cy=".46" r=".8">
   <stop stop-color="#fffdf6"/><stop offset=".5" stop-color="#fff8ec"/><stop offset="1" stop-color="#fdf4e4"/>
  </radialGradient>
  <radialGradient id="entryRed" cx=".53" cy=".6" r=".56">
   <stop stop-color="#ffad62"/><stop offset=".38" stop-color="#e7512e"/><stop offset=".74" stop-color="#c42f24"/><stop offset="1" stop-color="#ad261d"/>
  </radialGradient>
  <linearGradient id="jamb" x2="1" y2="0">
   <stop stop-color="#f9a764"/><stop offset=".38" stop-color="#ffdc9e"/><stop offset="1" stop-color="#812014"/>
  </linearGradient>
  <linearGradient id="leafRed" x2="1" y2=".4">
   <stop stop-color="#e35230"/><stop offset=".3" stop-color="#b92c1e"/><stop offset="1" stop-color="#70170e"/>
  </linearGradient>
  <linearGradient id="sunpath" gradientUnits="userSpaceOnUse" x1="235" y1="412" x2="192" y2="475">
   <stop stop-color="#fffef1"/><stop offset=".45" stop-color="#ffde96"/><stop offset="1" stop-color="#ffce76" stop-opacity="0"/>
  </linearGradient>
  <radialGradient id="entryBrass" cx=".3" cy=".25" r=".8">
   <stop stop-color="#fffbd7"/><stop offset=".45" stop-color="#efb965"/><stop offset="1" stop-color="#9e5117"/>
  </radialGradient>
  <clipPath id="entryOpening"><path d="${arch}"/></clipPath>
 </defs>
 <g id="entryMark">
  <path id="entryMat" fill="url(#entryPaper)" fill-rule="evenodd"/>
  <path d="${heartPath}" fill="#c42f24"/>
  <g id="entryLight">
   <path d="${heartPath}" fill="url(#entryRed)"/>
   <path d="M199 410 307 425 138 484 62 470Z" fill="url(#sunpath)"/>
  </g>
  <g id="entryWords">${lettering}</g>
  <g clip-path="url(#entryOpening)">
   <path id="entryVeil" fill="#fffaf0" d="${arch}"/>
   <g id="entryLeaf">
    <path d="${doorPath}" fill="#c42f24"/>
    <g id="entryDetails">
     <path d="${doorPath}" fill="url(#leafRed)"/>
     <path d="M246 399V353Q246 344 254 339L281 323" fill="none" stroke="#ffb969" stroke-width="1.3"/>
    </g>
   </g>
   <g id="entryHandle">
    <ellipse cx="1" cy="1.5" rx="3" ry="3.3" fill="#721a10"/>
    <circle r="2.85" fill="url(#entryBrass)"/>
   </g>
   <g id="entryRim">
    <path d="${rim}" stroke="url(#jamb)" stroke-width="6"/>
    <path d="${rim}" stroke="#fff0c2" stroke-width="1.1"/>
   </g>
  </g>
 </g>
</svg>`

function stage(wait){
 const img=wait.querySelector('img'),tag=wait.querySelector('span')
 wait.insertAdjacentHTML('afterbegin',artwork)
 wait.classList.add('entering')
 const part=id=>wait.querySelector('#entry'+id)
 const mark=part('Mark'),mat=part('Mat'),words=part('Words'),light=part('Light')
 const veil=part('Veil'),leaf=part('Leaf'),details=part('Details'),edge=part('Rim'),handle=part('Handle')
 let w,h,unit,mid
 return t=>{
  if(w!==innerWidth||h!==innerHeight){
   w=innerWidth;h=innerHeight
   const rect=img.getBoundingClientRect()
   unit=rect.width/1000;mid=rect.top+rect.height/2
  }
  const f=entranceFrame(t,w,h,unit,mid)
  const {scale:s,x,y,swing,hinge}=f
  mark.setAttribute('transform',`translate(${x} ${y}) scale(${s}) translate(-253 -358)`)
  // Keep the outer path viewport-sized, even when the logo fills the screen.
  mat.setAttribute('d',`M${253-(x+2)/s} ${358-(y+2)/s}h${(w+4)/s}v${(h+4)/s}h${-(w+4)/s}Z${arch}`)
  words.style.opacity=f.words
  if(f.words){
   const fit=clamp((w*.97-x-227*s)/(505*s))
   words.setAttribute('transform',`translate(480 346) scale(${fit}) translate(-480 -346)`)
  }
  tag.style.opacity=f.tag
  light.style.opacity=f.light
  veil.style.opacity=1-f.reveal
  edge.style.opacity=details.style.opacity=handle.style.opacity=f.light
  // Close the logo's decorative gap at the jamb before the room appears.
  // The far edge foreshortens as the leaf pivots on its right hinge.
  const a=.74+(Math.PI/2-.74)*swing
  const width=(1+18/44*hinge)*Math.cos(a)/Math.cos(.74)*(1+.32*Math.sin(.74))/(1+.32*Math.sin(a))
  const right=289+18*hinge,height=1+.145*hinge
  leaf.setAttribute('transform',`translate(${right} 370) scale(${width} ${height}) translate(-289 -370)`)
  handle.setAttribute('transform',`translate(${right-36*width} ${370+9.5*height}) scale(${1-.16*swing})`)
  return f.walk
 }
}

export function entrance(wait,reduce,wake,hash=location.hash){
 // The tour starts outside the door, just like a first visit. Links to
 // specific objects and mail still take the visitor directly there.
 let skip=reduce.matches||Boolean(hash&&hash!=='#tour')
 let progress=0,done=false,frame,finish
 function bypass(){
  skip=true
  if(!finish)wait.querySelector('button')?.remove()
  finish?.()
 }
 function key(e){
  if(e.metaKey||e.ctrlKey||e.altKey||e.code==='Tab')return
  e.stopImmediatePropagation()
  if(['Escape','Space','Enter'].includes(e.code)){
   e.preventDefault();bypass()
  }
 }
 addEventListener('keydown',key,true)
 function release(){
  done=true
  cancelAnimationFrame(frame)
  finish=null
  removeEventListener('keydown',key,true)
  wait.removeEventListener('click',bypass)
 }
 if(!skip){
  wait.insertAdjacentHTML('beforeend','<button type="button" aria-label="跳过开场，进入小屋">跳过</button>')
  wait.addEventListener('click',bypass)
 }
 return {
  // Offset only the rendered camera. The walker stays at the safe front
  // bookmark, so skipping and resizing never leave a half-entered pose.
  pose(cam){
   if(done||skip)return false
   const left=1-progress
   cam.position.x+=2*left
   cam.position.z+=12*left
   cam.position.y+=Math.sin(progress*Math.PI)*1.4-2*left
   cam.rotation.y-=.024*left
   cam.fov+=6*left
   return progress>0
  },
  async play(){
   if(!skip&&!reduce.matches){
    const paint=stage(wait)
    await new Promise(resolve=>{
     finish=resolve
     // Let the first WebGL frame finish compiling without charging it to
     // the animation. A slow frame must not skip the whole door opening.
     let last,elapsed=0
     function step(now){
      elapsed+=Math.min(125,now-(last??now))
      last=now
      const t=elapsed/duration
      if(t>=1||reduce.matches)return resolve()
      progress=paint(t)
      if(progress>0)wake()
      frame=requestAnimationFrame(step)
     }
     paint(0)
     frame=requestAnimationFrame(step)
    })
   }
   release()
   wait.remove()
   wait.replaceChildren()
   wake()
   if(!skip&&!reduce.matches){
    for(const el of document.querySelectorAll('#brand,nav,#bar,#pad,#hint')){
     el.animate([{opacity:0},{opacity:1}],{duration:460,easing:'ease-out'})
    }
   }
  },
  fail(){
   release()
   wait.classList.remove('entering')
   wait.textContent='请使用支持 WebGL 2 的浏览器打开房间'
  }
 }
}
