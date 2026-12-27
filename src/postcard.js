// Track a prefix only. A fresh first volume always starts a new reading.
export function readingOrder(){
 let next=0
 return index=>{
  next=index===next?next+1:index===0?1:0
  if(next!==3)return false
  next=0
  return true
 }
}

// A miniature river print. Keep the poem as live text above the illustration.
const river=`<svg class="riverPrint" aria-hidden="true" viewBox="0 0 600 256" xmlns="http://www.w3.org/2000/svg">
 <defs>
  <linearGradient id="poemDusk" x2="0" y2="1">
   <stop stop-color="#849fa7" stop-opacity="0"/><stop offset=".55" stop-color="#98afb2" stop-opacity=".62"/>
   <stop offset="1" stop-color="#f5dbad" stop-opacity=".8"/>
  </linearGradient>
  <linearGradient id="poemWater" x2="0" y2="1">
   <stop stop-color="#e1d9bd"/><stop offset=".42" stop-color="#adc0bb"/><stop offset="1" stop-color="#719295"/>
  </linearGradient>
  <radialGradient id="poemHalo">
   <stop stop-color="#ffdb86" stop-opacity=".88"/><stop offset="1" stop-color="#ffeabf" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="poemLantern" x2="0" y2="1">
   <stop stop-color="#cf8953"/><stop offset="1" stop-color="#ffe1a0"/>
  </linearGradient>
  <path id="poemArch" d="M-1 157C62 151 77 108 150 108S260 175 339 176L343 184H229C218 107 88 107 76 184H-1Z"/>
  <path id="poemTwig" d="M0 0q8 32-3 69Q5 26 0 0M2 8q-10 8-10 20Q-1 22 2 8M3 15q8 5 8 20Q5 28 3 15M3 27q-10 12-10 24Q0 43 3 27M2 36q7 6 5 22Q1 48 2 36M0 51q-9 7-9 18Q-1 64 0 51M-2 62q5 11-4 23q0-14 4-23"/>
  <filter id="poemWash" x="-5%" y="-15%" width="110%" height="130%">
   <feTurbulence baseFrequency=".08" numOctaves="3" result="ink"/>
   <feDisplacementMap in="SourceGraphic" in2="ink" scale="6"/>
  </filter>
 </defs>

 <path fill="url(#poemDusk)" d="M0 0h600v179H0z"/>
 <g class="paperMoon">
  <circle cx="349" cy="84" r="88" fill="url(#poemHalo)"/>
  <circle cx="349" cy="84" r="34" fill="#fff9d7"/>
 </g>
 <path fill="#fef3d8" opacity=".75" d="M223 84l61-4 15 2 34 2-48 2zM314 101l76-4 33 2 19 3-87 1zM54 120l132-6 44 3-53 2z"/>
 <g filter="url(#poemWash)">
  <path fill="#9eaeab" opacity=".56" d="M0 55l61 16 46 31 21 1 49 25 46 5 13 7 17-4 18 6 79-20 39-6 33-15 35-7 48-20 44 8 51-20v112H0z"/>
  <path fill="#769299" opacity=".58" d="M0 106l42-11 48 20 66 7 45 15 25 3 54 16 57 7 42-16 32-3 85-25 54-25 50-3v84H0z"/>
  <path fill="#53767b" opacity=".73" d="M0 115l57 21 56 8 40 8 24 9 34 2 29 12H0zm600 3-62 12-36 15-21-4-48 13-26-1-44 13-40 7h277z"/>
 </g>
 <g fill="#486365">
  <path d="M204 72q9-3 16 2 3-9 15-10-11 4-14 14-8-6-17-6m36-13q6 0 10 3 3-6 10-7-7 3-9 10z"/>
  <path opacity=".53" d="M243 167h20l2-10-5-1q8 0 15-6 6 5 16 5l-6 2v11h15v-5l14-5 13 4 2 6h7l14 4-107 2z"/>
 </g>
 <path fill="url(#poemWater)" d="M0 173h600v83H0z"/>
 <path fill="#fff3c7" d="M320 174l67 1-22 2 6 2-48 1 19-3zm-9 10 59-2-6 2 22 2-59 2zm24 8 45 1-62 3zm-26 9 68-1-40 3zm33 7 33 1-56 3zm-9 10 25-2 12 2zm-28 9 59-2-23 3z"/>
 <use href="#poemArch" fill="#426368" transform="translate(0 284) scale(1 -.55)" opacity=".46"/>
 <path fill="#345661" opacity=".52" d="M435 181h165v75h-107l46-14-66-2 18-6-59-10 23-4-39-4 13-8-27-5 31-5-38-4z"/>

 <use href="#poemArch" fill="#395761"/>
 <path d="M68 182C86 96 219 102 236 182M0 153C64 148 82 105 150 105S257 171 335 173" stroke="#b6bda8" stroke-width="2"/>
 <path d="M0 143C55 140 85 95 150 95S277 169 334 165M10 155v-17m36 6v-19m31 4v-19m32 7V97m31 12V90m31 21V92m31 29v-19m32 36v-19m31 37v-19m32 34v-18m31 24v-16" stroke="#314c55" stroke-width="3"/>
 <path d="M0 148C55 145 85 100 150 100S277 174 334 170" stroke="#455e60" stroke-width="1.5"/>

 <!-- The figure on the bridge, and a second silhouette upstairs. -->
 <g fill="#263e47">
  <path d="M151 74q-4-10 5-10 6 1 5 9l-3 3 4 6 1 11-4 4 2 11h-4l-3-12-3 12h-4l2-14-4-1 4-15 4-2Z"/>
  <path fill="#b3432e" d="M160 75l-1 4-8-1q-11 10-25 6 11 0 17-6l8-3Z"/>
  <path d="M443 101h157v83H443z"/>
  <path fill="#c5b69a" d="M451 108h149v60H451z"/>
  <path fill="url(#poemLantern)" d="M456 51h144v53H456zm4 87h68v24h-68z"/>
  <path d="M475 104l1-10-11 1v-3l10-2 6-9-4-3 1-3q-1-10 7-10 8 0 6 11l-3 4q8 6 8 24Z"/>
  <circle cx="491" cy="68" r="4"/>
  <path d="M430 103h170v8H430zm18-51h8v117h-8zm55 2h6v51h-6zm42 0h6v51h-6zm32 0h6v51h-6z"/>
  <path d="M456 59h144m-140 1v43m6-43v43m47-43v43m6-43v43m14-43v43m6-43v43m20-43v43m9-43v43m-106 31v27m11-27v27m11-27v27m12-27v27m11-27v27m11-27v27m12-27v27m-69-16h69" stroke="#3f4541" stroke-width="2.8"/>
  <path d="M412 34q26 17 105-11l24-13q34 21 59 21v28H448q-24-4-36-25M418 111q32 9 67 1l19-6h96v31H455q-23-4-37-26"/>
  <path d="M411 32q26 17 106-12l24-13 20 10 39 12m-182 79q36 10 81-4" stroke="#5e7776" stroke-width="3"/>
  <path d="M437 105V94h163m-146 0v11m15-11v11m60-11v11m27-11v11m34-11v11" stroke="#34484a" stroke-width="2.4"/>
  <path d="M383 187l28-5 10-8 17-2 5-7 32-4 53 3 24-6 48 9v26zM0 169l35-3 22 12 18 6 10 6-85 5z"/>
 </g>

 <g fill="#3f5e5e">
  <path d="M0 14l20 18Q66 56 114 14L83 40 59 48 38 47l-18-4L0 39z"/>
  <use href="#poemTwig" x="11" y="35"/><use href="#poemTwig" transform="translate(21 38) scale(1 1.35)"/>
  <use href="#poemTwig" transform="translate(36 46) scale(.85 1.13)"/><use href="#poemTwig" transform="translate(54 46) scale(.9 .76)"/>
  <use href="#poemTwig" transform="translate(71 43) scale(.94 1.08)"/><use href="#poemTwig" transform="translate(85 36) scale(.67)"/>
  <use href="#poemTwig" transform="translate(100 26) scale(.45)"/>
 </g>
 <path fill="#efd097" opacity=".7" d="M437 195h61l-34 3zm15 7 39-1-20 3zm6 8 23-2-5 3zm20 5 28-1-15 2z"/>
 <path fill="#f8f1d5" opacity=".67" d="M109 182l92-2-44 4zm20 12 99-2-66 4zm-75 6 93 2-40 2zm153 12 95-3-48 4zm183-11 65 2-44 1zm59 19 90 3-63-1zm-399 3 130-6-52 5zm64 13 89-2-68 4zm257 2 133-5-53 4zm-113 5 88-3-45 4z"/>
 <path fill="#36575e" opacity=".55" d="M0 209l110 1-54 4zm158-3 68-3-38 4zm113 12 46-2-21 3zm-86 25 92-5-57 5zm186-28 31-2 54 2zm124-13 105-5v5zM0 242l137 2-91 3z"/>
</svg>`

export function postcard(){
 return `<div class="poemByline">卞之琳</div>
  <div class="poemVerse">
   <p>你站在桥上看风景，<br>看风景人在楼上看你。</p>
   <p>明月装饰了你的窗子，<br>你装饰了别人的梦。</p>
  </div>`+river
}
