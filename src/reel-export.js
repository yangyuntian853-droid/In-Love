import {openingFrame,endingFrame,selectedFrames,caption} from './reels.js'
import {projectName,iconLink} from './brand.js'

const escape=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])

// Standalone offline player. Only include the explicitly picked frames, in
// their chosen order. No navigation to the original room or its mailbox.
export async function filmDocument(reel,rows,printFrame){
 const chosen=selectedFrames(rows,reel)
 if(!chosen.length||chosen.length!==reel.ids.length)throw Error('有回忆已移除，请重新选片')
 const frames=[openingFrame(reel),...chosen,endingFrame(reel)]
 const panels=[]
 for(const [index,m] of frames.entries()){
  const jpg=await printFrame(m,index-1,chosen.length)
  if(!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(jpg))throw Error('画面未能生成，请重试')
  panels.push('<figure'+(index?' hidden':'')+'><img src="'+jpg+'" alt="第 '+(index+1)+' 帧"><figcaption>'+escape(caption(m))+'</figcaption></figure>')
 }
 return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
<title>${escape(reel.title)} · ${projectName}</title>${iconLink}<style>
body{margin:0;background:radial-gradient(ellipse at 50% 30%,#59341c,#180f0a 84%) fixed;color:#f9e7c5;font:16px system-ui}
main{max-width:min(94vw,1180px);margin:auto;text-align:center;padding:4vh 0}
h1{font:600 23px 'Songti SC',serif;letter-spacing:.09em;margin:0 0 3vh;overflow-wrap:anywhere}
figure{margin:auto}img{display:block;margin:auto;max-width:100%;max-height:65vh;box-shadow:0 1rem 4rem #08050488}
figcaption{max-width:44em;margin:2vh auto 0;font:16px/1.8 'Songti SC',serif;max-height:12vh;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere}
footer{display:flex;gap:10px;align-items:center;justify-content:center;margin:3vh auto}
button{font:inherit;color:inherit;padding:9px 15px;border:1px solid #fff6;border-radius:40px;background:#160d06;cursor:pointer}
#play{color:#4d2312;background:#f9e7c5}button:disabled{opacity:.4}
@media(max-width:520px){main{padding-top:12vh}figcaption{max-height:27vh}button{padding:10px;font-size:14px}}
</style><main><h1>${escape(reel.title)}</h1>${panels.join('')}
<footer><button id="prev">上一帧</button><button id="play">放映</button><button id="next">下一帧</button><span id="position" aria-live="polite"></span></footer></main>
<script>
const all=document.querySelectorAll('figure'),prev=document.getElementById('prev'),play=document.getElementById('play'),next=document.getElementById('next'),counter=document.getElementById('position')
let i=0,timer
function move(at,auto=false){
 clearTimeout(timer)
 all[i].hidden=true
 i=Math.min(all.length-1,Math.max(at,0))
 all[i].hidden=false
 prev.disabled=i===0
 next.disabled=i===all.length-1
 counter.textContent=(i+1)+' / '+all.length
 timer=auto&&!next.disabled?setTimeout(()=>move(i+1,true),Math.min(16000,5500+all[i].textContent.length*78)):null
 play.textContent=timer?'暂停':next.disabled?'重播':'放映'
}
prev.onclick=()=>move(i-1)
next.onclick=()=>move(i+1)
play.onclick=()=>move(next.disabled?0:i,!timer)
document.onkeydown=e=>{if(e.key==='ArrowLeft')move(i-1);if(e.key==='ArrowRight')move(i+1)}
document.onvisibilitychange=()=>{if(document.hidden)move(i)}
move(0)
</script></html>`
}
