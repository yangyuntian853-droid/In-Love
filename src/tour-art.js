// Small vignettes for the places on the walk. Use the same pigments
// for enamel, linen and brass, with the light coming from the upper left.
const heart='<path d="M0 9C-4 6-12 1-10-5Q-7-12 0-6Q7-12 10-5C12 1 4 6 0 9Z"/>'
const shine=(x,y,k=1)=>`<path fill="#d29a42" transform="translate(${x} ${y}) scale(${k})" d="M0-8Q1-1 6 0Q1 1 0 8Q-1 1-6 0Q-1-1 0-8"/>`
function ring(n,mark){
 return Array.from({length:n},(_,i)=>`<g transform="rotate(${360*i/n})">${mark}</g>`).join('')
}
const reel=`
 <circle cx="1.4" cy="1.5" r="17.4" fill="#68412a"/>
 <circle r="17" fill="url(#brass)" stroke="#7a5134" stroke-width="1.1"/>
 <circle r="15.2" fill="url(#ivory)" stroke="#fff3d4"/>
 ${ring(6,'<circle cy="-10" r="3.75" fill="#6d4936"/><path d="M-3-8q3 4 6 0" stroke="#c7985b" stroke-width="1.4"/>')}
 <circle r="4.4" fill="#244c48"/><circle r="2.35" fill="url(#brass)"/>`

const plates={
 front:`
  <path d="M20 84V33C20 1 77-2 77 33V84Z" fill="#623926"/>
  <path d="M23 83V34C23 2 74 3 74 34V83Z" fill="url(#oak)"/>
  <path d="M28 83V34C28 10 68 9 68 34V83Z" fill="#ffda82" stroke="#764325" stroke-width="2"/>
  <path d="M30 82V37Q36 28 48 20Q64 21 67 36V82Z" fill="#fff0ab"/>
  <path d="M41 81H68L90 92H37Z" fill="#fada8d" opacity=".73"/>
  <path d="M28 81V36C28 23 39 12 55 16V89Z" fill="#54251b"/>
  <path d="M28 80V35C28 21 42 14 53 16V88Z" fill="url(#red)"/>
  <path d="M32 53V34Q33 21 49 21V56ZM32 58L49 61V81L32 76Z" stroke="#f4b66c" stroke-width="1.2"/>
  <g transform="translate(41 38) scale(.67 .84)" fill="#ffe293">${heart}</g>
  <circle cx="49" cy="57" r="3.3" fill="#713721"/><circle cx="48.5" cy="56" r="2.5" fill="url(#brass)"/>
  <path d="M19 84Q14 65 28 51M20 75L12 64" stroke="#49715c" stroke-width="2"/>
  <path fill="url(#sage)" d="M19 71Q10 71 8 59Q19 59 19 71M20 70Q24 57 32 61Q31 70 20 70M20 63Q15 51 29 47Q29 57 20 63"/>
  <path fill="url(#oak)" d="M12 74H28L25 86Q20 89 15 86Z"/><rect x="10" y="71" width="20" height="5" rx="2" fill="#d98653"/>
  ${shine(84,24,.87)}${shine(11,40,.56)}`,
 album:`
  <g transform="rotate(-10 50 50)">
   <rect x="13" y="22" width="74" height="62" rx="5" fill="#244b41"/>
   <rect x="16" y="70" width="69" height="11" rx="4" fill="url(#ivory)"/>
   <path d="M20 78H83" stroke="#ba9462"/>
   <rect x="13" y="16" width="74" height="59" rx="5" fill="url(#sage)" stroke="#244b41"/>
   <path d="M23 18V74" stroke="#31584a" stroke-width="2"/>
   <path d="M25 18V74M31 23H80V68H31Z" stroke="#f8d387" fill="none"/>
   <text x="55" y="49" text-anchor="middle" font-family="serif" font-size="16" fill="#fff1c1">相 册</text>
   <path d="M46 56H64" stroke="#f8d387"/>
  </g>${shine(80,13,.92)}${shine(15,79,.7)}`,
 table:`
  <ellipse cx="48" cy="76" rx="38" ry="13" fill="#265147"/>
  <ellipse cx="48" cy="73" rx="38" ry="13" fill="url(#sage)" stroke="#ebc67c" stroke-width="1.6"/>
  <ellipse cx="48" cy="74" rx="26" ry="8" fill="#25423b" opacity=".65"/>
  <path d="M66 44C88 30 91 67 65 68" stroke="#9e663f" stroke-width="9"/>
  <path d="M66 43C88 29 90 65 65 67" stroke="#f2d6a0" stroke-width="6"/>
  <path d="M19 40C21 72 25 77 45 78C66 78 70 69 71 40Z" fill="url(#ivory)" stroke="#ac7651" stroke-width="1.4"/>
  <path d="M27 52Q29 65 34 68" stroke="#fff9de" stroke-width="4"/>
  <path d="M30 72Q44 79 60 72" stroke="#995836" stroke-width="1.6"/>
  <path d="M39 59h1m11-4h1m3 12h1m-13 2h.5m21-13h.5m-17 7h.5m-14-8h.3" stroke="#a87048" stroke-width="1.8"/>
  <ellipse cx="45" cy="40" rx="26" ry="9.4" fill="#fff0cd" stroke="#ac7651" stroke-width="1.5"/>
  <ellipse cx="45" cy="40.6" rx="22.6" ry="6.6" fill="#633324"/>
  <ellipse cx="45" cy="41.7" rx="21" ry="5.4" fill="#a65c39"/>
  <g fill="#fff1c9" transform="translate(44 42) scale(.95 .45)">${heart}</g>
  <path d="M34 27C35 21 26 21 31 13M46 30C54 21 37 21 46 8M58 28C64 20 53 21 59 13" stroke="#b58456" stroke-width="2.8" opacity=".72"/>
  ${shine(14,29,.72)}${shine(76,22,.94)}`,
 shelf:`
  <g transform="rotate(-11 50 50)">
   <rect x="22" y="14" width="57" height="73" rx="5" fill="#55241d"/>
   <path d="M29 70H76V84H29Q19 79 29 70" fill="url(#ivory)"/>
   <path d="M29 79H76M35 82H75" stroke="#bf8b54" stroke-width="1"/>
   <path d="M53 75V93L58 89L63 93V75Z" fill="#2f6457"/>
   <rect x="21" y="10" width="58" height="66" rx="4" fill="url(#red)" stroke="#802723" stroke-width="1.2"/>
   <path d="M30 12V75" stroke="#762821" stroke-width="2"/><path d="M32 12V74" stroke="#edb477"/>
   <path d="M23 21H29M23 25H29M23 61H29M23 65H29" stroke="#ebbd73" stroke-width="2"/>
   <path d="M36 20Q40 20 40 16H70Q70 20 74 20V66Q70 66 70 70H40Q40 66 36 66Z" stroke="#f4c27b" stroke-width="1.5"/>
   <g transform="translate(55 43)" fill="url(#brass)">
    ${ring(12,'<path d="M0-13V-16" stroke="#ffda8c" stroke-width="1.5"/>')}${heart}
   </g>
   <path d="M50 22H60M50 64H60" stroke="#ffc47e" stroke-width="1.5"/>
  </g>
  ${shine(83,21)}${shine(13,63,.75)}`,
 desk:`
  <path d="M16 22L27 15H66L75 21V80L66 86H16Z" fill="#7d221c"/>
  <path d="M16 24H63V83H16Z" fill="url(#red)"/>
  <path d="M19 27V77M66 28V74" stroke="#f08a53" stroke-width="1.7"/>
  <rect x="12" y="78" width="57" height="8" rx="3" fill="#822c1c"/>
  <path d="M12 19L25 12H67L78 18V23L67 26H12Z" fill="#87261d"/>
  <path d="M12 19L25 12H67L78 18L66 20Z" fill="#e46c43"/>
  <rect x="12" y="19" width="55" height="6" rx="2" fill="url(#red)"/>
  <rect x="21" y="32" width="37" height="7" rx="2" fill="#4a231f" stroke="#f5c57c" stroke-width="2"/>
  <rect x="22" y="46" width="35" height="27" rx="2.5" stroke="#742518" stroke-width="2"/>
  <path d="M31 55H48V64H31Z" fill="#ffe4ad"/>
  <path d="M31 55L39 61L48 55" stroke="#9b5535" stroke-width="1.4"/>
  <circle cx="39" cy="69" r="2.3" fill="url(#brass)"/>
  <g transform="rotate(13 72 72)">
   <rect x="50" y="57" width="42" height="30" fill="url(#ivory)" stroke="#a17348" stroke-width="1.5" rx="2"/>
   <path d="M51 85L70 69L91 85" stroke="#c89562"/>
   <path d="M51 58L71 75L91 58Z" fill="#fff2cc" stroke="#ca9864"/>
   <circle cx="71" cy="74" r="5.6" fill="url(#red)"/>
  </g>
  ${shine(86,38,.83)}`,
 clock:`
  <path d="M28 39H72V85L66 90H34L28 85Z" fill="url(#oak)" stroke="#6b402a" stroke-width="1.5"/>
  <path d="M34 47H66V77Q50 87 34 77Z" fill="#483328" stroke="#e5b56a" stroke-width="1.5"/>
  <path d="M50 46V69" stroke="#ebba6b" stroke-width="3"/>
  <circle cx="50" cy="71" r="8.2" fill="url(#brass)"/>
  <path d="M45 70Q46 66 50 66" stroke="#fff2bf" stroke-width="1.6"/>
  <rect x="24" y="83" width="52" height="7" rx="2.5" fill="url(#oak)"/>
  <path d="M25 85H75" stroke="#e4a563" stroke-width="1.6"/>
  <path d="M38 8H62L77 23V46L62 61H38L23 46V23Z" fill="url(#oak)" stroke="#6d3824" stroke-width="1.6"/>
  <circle cx="50" cy="34" r="22.5" fill="#fff2cb" stroke="url(#brass)" stroke-width="3.6"/>
  <g transform="translate(50 34)">
   ${ring(12,'<path d="M0-19V-16" stroke="#84472f" stroke-width="1.9"/>')}
   <path d="M-10-5L0 0L10-11" stroke="#473327" stroke-width="3"/><circle r="2.7" fill="#c3462c"/>
  </g>
  ${shine(11,34,.8)}${shine(84,67)}`,
 wall:`
  <g transform="rotate(-14 36 41)">
   <rect x="10" y="13" width="49" height="57" rx="2" fill="#fff1d8" stroke="#c99563" stroke-width="1.4"/>
   <path d="M15 18H54V56H15Z" fill="#e6b378"/>
   <circle cx="27" cy="30" r="6.6" fill="#fff6d4"/>
   <path d="M15 48L37 32L54 44V56H15Z" fill="#aa5937"/>
   <path d="M15 41L39 56H15Z" fill="#753e2b"/>
  </g>
  <g transform="rotate(12 65 40)">
   <rect x="40" y="10" width="47" height="55" rx="2" fill="#fffae9" stroke="#be8f61" stroke-width="1.4"/>
   <path d="M45 15H82V52H45Z" fill="#a9cec6"/>
   <circle cx="69" cy="27" r="6" fill="#fff1b8"/>
   <path d="M45 42L58 28L71 41L82 34V52H45Z" fill="#578475"/>
   <path d="M45 48L56 39L67 44L74 40L82 44V52H45Z" fill="#315b52"/>
  </g>
  <path d="M22 87V67Q22 55 33 55H71Q82 55 82 67V87Z" fill="url(#oak)" stroke="#6a3c23" stroke-width="1.6"/>
  <path d="M22 70H82M22 84H82M33 56V86M71 56V86" stroke="#613822" stroke-width="4"/>
  <path d="M35 57V85M73 57V85M23 68H81" stroke="#e4aa5b" stroke-width="1.3"/>
  <rect x="46" y="65" width="12" height="12" rx="2" fill="url(#brass)" stroke="#77432a"/>
  <circle cx="52" cy="70" r="1.8" fill="#6b4229"/>
  ${shine(11,72,.7)}`,
 parcel:`
  <path d="M15 43L61 51L85 40V77L61 89L15 81Z" fill="url(#ivory)" stroke="#9e663f" stroke-width="1.5"/>
  <path d="M61 51L85 40V77L61 89Z" fill="#bf8852" opacity=".55"/>
  <path d="M31 46L42 48V86L31 84ZM68 48L78 43V80L68 85Z" fill="url(#red)"/>
  <path d="M15 45L61 53L85 42V46L61 57L15 49Z" fill="#6b402a" opacity=".23"/>
  <path d="M11 36L37 24L89 32V42L61 55L11 46Z" fill="url(#ivory)" stroke="#9e663f" stroke-width="1.5"/>
  <path d="M11 36L37 24L89 32L61 45Z" fill="#fff7d8" stroke="#bf8b54"/>
  <path d="M30 39L57 27L68 29L41 41V51L30 49ZM19 32L30 27L79 36V47L69 51V41Z" fill="url(#red)"/>
  <path d="M11 36L61 45L89 32M61 45V54" stroke="#fff2cc" opacity=".75"/>
  <path d="M47 33Q36 29 20 40L28 40L28 44Q38 36 47 36Q58 36 66 44L67 40L75 39Q61 30 47 33" fill="#87261d"/>
  <path d="M48 32C41 10 22 6 23 22Q24 34 48 35Q73 33 74 20C74 7 55 11 48 32Z" fill="url(#red)" stroke="#802723" stroke-width="1.5"/>
  <path d="M44 32Q29 31 27 22Q31 17 44 32M53 32Q66 18 70 21Q68 30 53 32" fill="#7d221c"/>
  <path d="M27 18Q33 13 41 24M56 22Q63 13 69 17" stroke="#edb477" stroke-width="1.6"/>
  <path d="M48 34Q40 47 50 62" stroke="#9e663f" stroke-width="1.4"/>
  <rect x="42" y="27" width="12" height="11" rx="4" fill="url(#red)" stroke="#802723"/>
  <g transform="translate(51 67) rotate(-13) scale(.87)" fill="url(#red)" stroke="url(#brass)" stroke-width="2">${heart}</g>
  <circle cx="50" cy="62" r="1.6" fill="#fff1a6"/>
  ${shine(12,19,.91)}${shine(85,14,.73)}${shine(92,58,.57)}`,
 projector:`
  <path fill="#fbd276" opacity=".6" d="M83 58L99 44V74L83 68Z"/>
  <path d="M29 31L43 54M68 31L56 54M25 79V86M65 79V86" stroke="#2b4342" stroke-width="6"/>
  <g transform="translate(28 31) rotate(-14)">${reel}</g>
  <g transform="translate(67 31) rotate(17)">${reel}</g>
  <rect x="18" y="49" width="56" height="34" rx="5" fill="url(#sage)" stroke="#253f39" stroke-width="1.6"/>
  <path d="M18 71V56Q18 51 23 51H70Q74 51 74 56V71Z" fill="url(#ivory)"/>
  <path d="M19 71H73" stroke="#ebb465" stroke-width="2"/>
  <rect x="14" y="55" width="7" height="13" rx="2" fill="#385650"/>
  <path d="M72 56H85V69H72Z" fill="#273f3b"/>
  <path d="M77 57V68M80 57V68" stroke="#a4a995" stroke-width="1.4"/>
  <rect x="83" y="54" width="6" height="17" rx="2" fill="url(#brass)"/>
  <path d="M26 57V65M30 57V65M34 57V65M38 57V65" stroke="#5c6655" stroke-width="2.6"/>
  <circle cx="51" cy="61" r="7" fill="#31544e" stroke="#ca924a" stroke-width="1.7"/>
  <path d="M51 61L54 58" stroke="#ffe6a4" stroke-width="1.8"/>
  <circle cx="65" cy="59" r="3.1" fill="#3c514b"/><circle cx="65" cy="66" r="2.3" fill="#aa3a27"/>
  <circle cx="27" cy="77" r="2.8" fill="#e54523" stroke="#f6cf7e"/>
  <path d="M52 77H67" stroke="#203c36" stroke-width="3"/>
  ${shine(9,52,.7)}${shine(91,20,.78)}`
}

const palette={
 oak:['#d49756','#a8673c','#643721'],
 red:['#e7784f','#b53b2a','#77261e'],
 ivory:['#fff7d8','#f1d5a8','#bf8852'],
 brass:['#fff1a6','#f4c16c','#bb7539'],
 sage:['#86a596','#487769','#25473f']
}
export function tourArt(id){
 if(!Object.hasOwn(plates,id))return ''
 const scene=plates[id]
 const defs=Object.entries(palette).filter(([name])=>scene.includes('#'+name+')')).map(([name,[a,b,c]])=>
  `<linearGradient id="${name}" x2=".72" y2="1"><stop stop-color="${a}"/><stop offset=".52" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`
 ).join('')
 // A guide and its map can be on screen together. Scope the paint servers.
 const prefix='walk-'+id+'-'
 return `<svg class="tourArt" aria-hidden="true" viewBox="0 0 100 100" stroke-linejoin="round" stroke-linecap="round">
  <defs>${defs.replaceAll('id="','id="'+prefix)}</defs>
  <ellipse cx="49" cy="87" rx="38" ry="5" fill="#b8793b" opacity=".17"/>
  ${scene.replaceAll('url(#','url(#'+prefix)}
 </svg>`
}
