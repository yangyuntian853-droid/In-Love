// Schematic plan looking from the door towards the desk. The labels are
// HTML buttons so they remain legible and focusable as the drawing scales.
const stops=[
 ['shelf','书架',18,18],['desk','书桌',47,23],['clock','摆钟',83,20],
 ['window','窗边看湖',17,35],['table','茶几与沙发',33,62],
 ['chest','收藏箱',68,44],['wall','照片墙',82,65],
 ['music','唱片柜',16,82],['projector','放映机旁',45,79],['front','门口',74,88]
]
const repeat=(n,part)=>Array.from({length:n},(_,i)=>part(i)).join('')
const shelf=(x,n)=>`<g transform="translate(${x} 23)">
 <rect width="${n*10+12}" height="50" rx="3" fill="#74422c"/>
 <rect x="4" y="4" width="${n*10+4}" height="39" fill="#48261a"/>
 ${repeat(n,i=>`<g transform="translate(${6+i*10} ${6+(i*7)%9})">
   <rect width="9" height="${34-i*7%9}" rx="1" fill="${['#a0462f','#d79952','#415e55','#f2d6a4','#768784','#925030','#57606c'][i%7]}"/>
   <path d="M1 4h7M1 7h7" stroke="#ffe8ac" stroke-width="1.4"/>
 </g>`)}
 <path d="M3 46h${n*10+6}" stroke="#ca8c56" stroke-width="3"/>
</g>`
const plant=(x,y,size)=>`<use href="#rmPlant" transform="translate(${x} ${y}) scale(${size})"/>`
const photo=(x,y,angle)=>`<use href="#rmPhoto" transform="translate(${x} ${y}) rotate(${angle})"/>`

const drawing=`<svg class="roomDrawing" viewBox="0 0 560 580" aria-hidden="true" focusable="false">
 <defs>
  <linearGradient id="rmOak" x2=".2" y2="1"><stop stop-color="#e3a770"/><stop offset="1" stop-color="#a35731"/></linearGradient>
  <linearGradient id="rmSeat" x2=".2" y2="1"><stop stop-color="#f4a863"/><stop offset="1" stop-color="#b94725"/></linearGradient>
  <linearGradient id="rmSun"><stop stop-color="#ffffde" stop-opacity=".72"/><stop offset="1" stop-color="#fff5af" stop-opacity="0"/></linearGradient>
  <radialGradient id="rmGlow"><stop stop-color="#fff6c8"/><stop offset="1" stop-color="#ffcb55" stop-opacity="0"/></radialGradient>
  <pattern id="rmParquet" patternUnits="userSpaceOnUse" width="137" height="54">
   <rect width="137" height="54" fill="#eac08c"/>
   <path d="M0 0h137v17H0z" fill="#e6b17c"/><path d="M44 18h93v17H44z" fill="#daa270" opacity=".5"/>
   <path d="M0 0h137M0 18h137M0 36h137M8 0v18m36 0v18m66 0v18" stroke="#b07950" opacity=".53"/>
   <path d="M9 4q44 4 109-1M78 13h47M0 30h36m21-5h63M7 45q27-4 55 1t46 0" fill="none" stroke="#ffe4b6" opacity=".45"/>
  </pattern>
  <pattern id="rmWeave" width="28" height="28" patternUnits="userSpaceOnUse">
   <path fill="#54756a" d="M0 0h28v28H0z"/><path fill="#e4bb7d" d="M14 6l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/>
   <path d="M14 1l13 13-13 13L1 14Z" fill="none" stroke="#34594e" stroke-width="2"/>
  </pattern>
  <g id="rmPhoto">
   <rect x="-21" y="-17" width="42" height="34" rx="2" fill="#fff5d9" stroke="#76432b" stroke-width="4"/>
   <rect x="-16" y="-12" width="32" height="24" fill="#a7c3bd"/>
   <circle cx="7" cy="-6" r="4" fill="#fff3c0"/>
   <path d="M-16 5l10-12 14 19h-24Z" fill="#526b63"/><path d="M-10 12L8-1l8 6v7Z" fill="#98a16a"/>
  </g>
  <g id="rmPlant">
   <circle r="22" fill="#a2603e"/><circle r="17" fill="#63452c"/>
   ${repeat(9,i=>`<g transform="rotate(${i*40}) scale(${1-(i%3)*.16})">
    <path d="M0 1Q-23-19 0-42Q21-25 0 1" fill="${['#6d8550','#4b6a43','#8d9e54'][i%3]}"/>
    <path d="M0 0v-33" stroke="#c2c47b" stroke-width="2"/>
   </g>`)}
   <circle r="6" fill="#3c603d"/>
  </g>
 </defs>
 <!-- The window and its four bands of sunlight face the photo wall. -->
 <rect x="18" y="11" width="524" height="555" fill="#794329" rx="9"/>
 <rect x="25" y="18" width="510" height="540" fill="url(#rmParquet)" rx="3" stroke="#b97c48" stroke-width="5"/>
 <path d="M29 543V21h502" fill="none" stroke="#6d3c23" stroke-width="12" opacity=".18"/>
 <rect x="9" y="142" width="22" height="292" rx="4" fill="#a6cddb" stroke="#faf0da" stroke-width="5"/>
 <path d="M10 215h20M10 288h20M10 361h20" stroke="#fff6e0" stroke-width="6"/>
 <g class="mapShadow">
  ${shelf(35,14)}${shelf(345,7)}
  <rect x="437" y="23" width="86" height="47" fill="url(#rmOak)" stroke="#7c4226" stroke-width="4" rx="4"/>
  ${plant(510,50,.55)}
  <path d="M442 30h36v58h-36z" fill="#6e3925" stroke="#542b20" stroke-width="3"/>
  <path d="M460 49v23" stroke="#efb963" stroke-width="3"/><circle cx="460" cy="73" r="6" fill="#dfa952"/>
  <circle cx="460" cy="43" r="23" fill="#fff3cb" stroke="#6c3923" stroke-width="6"/>
  <path d="M460 29v3m0 22v3m-14-14h3m22 0h3m-22-7 8 7 7-5" fill="none" stroke="#633e2b" stroke-width="2.5"/>
  <!-- Writing desk, envelope, red letter box and brass lamp. -->
  <rect x="190" y="24" width="148" height="70" rx="4" fill="url(#rmOak)" stroke="#7f4024" stroke-width="4"/>
  <rect x="199" y="32" width="29" height="23" fill="#294e43" rx="2" transform="rotate(-4 214 44)"/>
  <rect x="201" y="58" width="24" height="29" fill="#853924" rx="2" transform="rotate(4 213 72)"/>
  <path d="M204 37h20v13h-20zM205 63h16v19h-16z" stroke="#eeb86d" fill="none"/>
  <rect x="250" y="30" width="19" height="23" rx="3" fill="#b72f1f"/><path d="M253 38h13" stroke="#f8bf66" stroke-width="3"/>
  <g transform="translate(297 74) rotate(-9)">
   <rect x="-14" y="-8" width="28" height="16" fill="#fff0ce"/>
   <path d="M-14-8L0 2l14-10" fill="none" stroke="#c89964"/><circle r="2.6" fill="#ba3521"/>
  </g>
  <circle cx="318" cy="44" r="9" fill="#714522"/><path d="M318 44L305 32l-13 15" stroke="#d59a47" stroke-width="5" fill="none"/>
  <circle cx="291" cy="48" r="35" fill="url(#rmGlow)"/><circle cx="291" cy="48" r="11" fill="#ffdf86" stroke="#9e5b28" stroke-width="3"/>
  <g transform="rotate(-8 264 110)">
   <rect x="242" y="98" width="44" height="40" rx="6" stroke="#79412c" stroke-width="4" fill="#4d725f"/>
   <rect x="239" y="132" width="50" height="8" rx="4" fill="#7a442d"/>
  </g>
 </g>
 <!-- The green rug has the room's three woven diamond medallions. -->
 <path d="M61 140h206M61 450h206" stroke="#fff3d3" stroke-dasharray="2 2" stroke-width="13"/>
 <rect x="60" y="144" width="208" height="302" fill="url(#rmWeave)" stroke="#304f45" stroke-width="5"/>
 <rect x="69" y="153" width="190" height="284" fill="none" stroke="#dfb776" stroke-width="4"/>
 ${[213,295,377].map(y=>`<g transform="translate(164 ${y})"><path d="M-54 0L0-38 54 0 0 38Z" stroke="#d7ad70" stroke-width="5" fill="#344f48"/><path d="M-40 0L0-28 40 0 0 28Z" stroke="#f6d998" stroke-width="3" fill="#6b866d"/><path d="M-25 0l18-6 7-15 7 15 18 6-18 6-7 15-7-15Z" fill="#f0d997"/></g>`).join('')}
 ${repeat(4,i=>`<path d="M31 ${145+i*73}l421 -87v63L31 ${209+i*73}Z" fill="url(#rmSun)" opacity=".63"/>`)}
 <g class="mapShadow">
  <ellipse cx="86" cy="130" rx="58" ry="55" fill="url(#rmGlow)"/>
  <circle cx="86" cy="130" r="24" fill="#e2aa50" stroke="#976436" stroke-width="3"/>
  <circle cx="86" cy="130" r="17" fill="#fff0ab" stroke="#fff7d1" stroke-width="4" stroke-dasharray="2 3"/>
  <rect x="42" y="191" width="88" height="210" rx="14" fill="#9e4225"/>
  ${repeat(3,i=>`<g transform="translate(45 ${209+i*58})">
   <rect x="10" width="74" height="58" rx="10" fill="url(#rmSeat)" stroke="#aa532e" stroke-width="2"/>
   <rect width="24" height="58" rx="10" fill="url(#rmSeat)"/>
   <path d="M17 7v44" stroke="#ea9b66" stroke-width="2" stroke-dasharray="4 3"/>
  </g>`)}
  ${[190,380].map(y=>`<rect x="42" y="${y}" width="90" height="21" rx="8" fill="url(#rmSeat)"/>`).join('')}
  <rect x="65" y="212" width="43" height="43" fill="#ffebc4" rx="8" transform="rotate(17 86 233)"/>
  <rect x="86" y="231" width="35" height="35" fill="#587567" rx="6" transform="rotate(-9 104 248)"/>
  <rect x="63" y="331" width="42" height="42" fill="#f5bd53" rx="9" transform="rotate(-15 84 352)"/>
  <rect x="84" y="313" width="33" height="33" fill="#ffefcc" rx="7" transform="rotate(13 100 329)"/>
  <ellipse cx="204" cy="303" rx="38" ry="72" fill="url(#rmOak)" stroke="#804530" stroke-width="4"/>
  <ellipse cx="204" cy="301" rx="33" ry="65" fill="none" stroke="#f9c27e" stroke-width="2"/>
  ${plant(198,263,.46)}
  <path d="M215 289q13 0 7 8h-8" fill="none" stroke="#fff3df" stroke-width="3"/>
  <circle cx="209" cy="293" r="10" fill="#794325" stroke="#fff3df" stroke-width="4"/>
  ${photo(203,330,13)}
  <!-- Chest under the frames. Wall fixtures are rotated into plan view. -->
  <rect x="451" y="190" width="64" height="109" rx="7" fill="url(#rmOak)" stroke="#68351e" stroke-width="5"/>
  <path d="M456 213h55m-55 63h55" stroke="#713725" stroke-width="10"/>
  <path d="M456 213h55m-55 63h55" stroke="#edc179" stroke-width="2"/>
  <rect x="445" y="238" width="14" height="16" rx="2" fill="#e9ad4c"/>
  ${photo(505,145,2)}${photo(469,326,-7)}${photo(504,360,6)}
  ${plant(481,441,1)}${plant(83,454,.8)}
  <rect x="57" y="494" width="196" height="52" rx="4" fill="#945332" stroke="#65351e" stroke-width="4"/>
  <rect x="101" y="499" width="61" height="42" rx="3" fill="#5a3628"/>
  <circle cx="125" cy="520" r="18" fill="#332c29" stroke="#836d55" stroke-width="2"/>
  <circle cx="125" cy="520" r="6" fill="#c3502c"/>
  <path d="M152 507l-13 24" stroke="#f5d796" stroke-width="3"/>
  ${[65,218].map(x=>`<rect x="${x}" y="502" width="26" height="34" rx="2" fill="#472f22"/><circle cx="${x+13}" cy="519" r="8" fill="#28211e" stroke="#eaab5b" stroke-width="2"/>`).join('')}
  <rect x="179" y="492" width="23" height="45" rx="3" fill="#394c44"/><path d="M190 487V467" stroke="#554233" stroke-width="12"/>
  ${[498,521].map(y=>`<circle cx="195" cy="${y}" r="11" fill="#34332b" stroke="#c49057" stroke-width="2"/><circle cx="195" cy="${y}" r="4" fill="#ebe0c1"/>`).join('')}
 </g>
 <path d="M303 562h113" stroke="#fff4df" stroke-width="14"/>
 <path d="M307 550V450M307 450a100 100 0 0 1 100 100" stroke="#9b6740" stroke-width="2" stroke-dasharray="6 5" fill="none"/>
 <path d="M307 554V450" stroke="#88502e" stroke-width="8"/>
 <circle cx="314" cy="464" r="5" fill="#e7ae50"/>
</svg>`

export function roomMap({btn,packages=0}){
 return '<div class="roomChart" role="group" aria-label="选择想走到的地方">'+drawing+
  stops.map(([id,label,x,y])=>'<span class="mapStop" style="left:'+x+'%;top:'+y+'%">'+(id==='front'&&packages?btn('door','门口 · 包裹','walkHere atDoor'):btn('visit:'+id,label,'walkHere'))+'</span>').join('')+
  '</div><p class="mapHint">点一下地名，走到那里。</p>'
}
