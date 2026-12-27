import {slots,wall as frameCount} from './objects.js'
import {anchor,at,offsets,relocate} from './position.js'
import shelf from './web/shelfplate.webp'
import desk from './web/deskplate.webp'
import music from './web/musicplate.webp'
import table from './web/tableplate.webp'
import wall from './web/bareplate.webp'
import sample from './web/photos.webp'

// Plates rendered in this room with the changeable items removed. The bottom
// of each cutout aligns to its projected support surface.
const places=[
 ['shelf',shelf,[[4,16.7,52,17,26],[6,16.7,85,17,26],[5,68,52,18,26],[8,85,85,14,28]]],
 ['music',music,[[1,50,64,41,37]]],
 ['table',table,[[3,40,52,19,32],[0,46,70,18,18],[2,65,68,15,20],[10,66,96,21,15]]],
 ['desk',desk,[[7,31,33,20,28],[9,60,31,18,24],[11,92,80,15,22]]]
]
const distance=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
export function ghost(root,html){
 const icon=document.createElement('div')
 icon.className='carry';icon.innerHTML=html
 root.append(icon)
 return icon
}
export function follow(node,e){
 node.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0) translate(-50%,-60%) rotate(-5deg)'
}
export function arrangeBoard({selected,rows,show,art,esc,btn,changed,notice,showSamples}){
 const photo=selected.kind==='photo',kind=selected.kind
 const pool=rows.filter(m=>m.kind===kind)
 const undos=[]
 const panel=document.querySelector('#panel')
 const who=i=>pool.find(m=>m.slot===i)
 const msg=photo?'拖动照片换框，小幅拖动可微调。':'拖动摆件到另一处，放在已有摆件上会互换。'
 show(photo?'布置照片墙':'摆放物件',notice()+'<div class="moveHelp"><span>'+msg+'</span><button id="undoMove">↶ 撤销</button></div><div id="layout"></div><div class="rack"></div><div class="moveFoot"><span id="moveStatus" aria-live="polite"></span>'+ (photo?btn('album','翻相册')+btn('upload','＋ 加照片'):btn('box','收藏箱'))+btn('close','完成','primary')+'</div>')
 panel.className='arranger '+(photo?'walls':'furniture')
 const board=panel.querySelector('#layout'),rack=panel.querySelector('.rack'),status=panel.querySelector('#moveStatus'),undo=panel.querySelector('#undoMove')
 const button=(m,slot,style,cls,title,html)=>'<button type="button" class="'+cls+(m===selected?' picked':'')+'" style="'+style+'" '+(m?'data-object="'+esc(m.id)+'" ':'')+(slot!=null?'data-slot="'+slot+'" ':'')+'aria-label="'+esc(title)+'" title="'+esc(title)+'">'+html+'</button>'
 function draw(line){
 if(photo){
 board.innerHTML='<div class="vista wallView"><img src="'+wall+'" alt="">'+Array.from({length:frameCount},(_,i)=>{
 const m=who(i),[x,y]=at(i,m)
 const label=m?.title||(showSamples?'示例相框 ':'空相框 ')+(i+1)
 const print=m?art(m):showSamples?'<i style="background-image:url('+sample+');background-position:'+(i%4*100/3)+'% '+(i<4?6:94)+'%"></i>':''
 return button(m,i,'left:'+(50+(x-4.5)*.21669)+'%;top:'+(50-(y-165)*.4063)+'%','wallSpot'+(m?'':' empty'),label,print)
 }).join('')+'</div>'
 }else board.innerHTML=places.map(([name,src,spots])=>'<div class="vista '+name+'View"><img src="'+src+'" alt="">'+
 (name==='table'&&!showSamples?'<i class="tableAlbum" aria-hidden="true"></i>':'')+spots.map(([i,x,y,w,h])=>{
 const m=who(i)
 return button(m,i,'left:'+x+'%;bottom:'+(100-y)+'%;width:'+w+'%;height:'+h+'%','standSpot'+(m?'':' empty'),slots[i][7]+(m?' · '+m.title:' · 空位'),m?art(m):'<b>＋</b>')
 }).join('')+'</div>').join('')
 const stored=pool.filter(m=>m.slot==null)
 rack.innerHTML='<strong>收藏箱</strong><div class="stored">'+stored.map(m=>button(m,null,'','mini',m.title,art(m))).join('')+'</div><button class="stow" data-slot="-1">↓ 收进箱子</button>'
 const picked=rack.querySelector('.picked');if(picked)picked.parentElement.scrollLeft=picked.offsetLeft-picked.parentElement.offsetLeft
 status.textContent=line||'已选中「'+selected.title+'」'
 undo.disabled=!undos.length
 }
 function move(m,i,shift){
 const prev=who(i),revert=relocate(rows,m,i<0?null:i,shift)
 if(!revert)return
 undos.push(revert);selected=m
 const text=i<0?'已收进收藏箱':prev===m?'已调整相框':prev?'已交换位置':'已摆好'
 draw(text+' · '+m.title);changed()
 }
 undo.onclick=()=>{const revert=undos.pop();if(revert){revert();draw('已撤销上一步');changed()}}
 let drag=null,ignore=false
 const src=b=>pool.find(m=>m.id===b?.dataset.object)
 function hover(e){
 const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-slot]')
 if(b&&panel.contains(b))return b
 return null
 }
 function nudge(e,b){
 const {m,start}=drag
 if(!photo||m.slot==null||(b&&+b.dataset.slot!==m.slot))return
 const r=board.querySelector('.vista').getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return
 const [x,y]=at(m.slot,m),a=anchor(m.slot)
 const dx=(e.clientX-start.clientX)/r.width/.0021669,dy=-(e.clientY-start.clientY)/r.height/.004063
 if(!b&&(Math.abs(dx)>53||Math.abs(dy)>43))return
 return offsets(m.slot,x-a[0]+dx,y-a[1]+dy)
 }
 function clear(){
 if(drag?.b)drag.b.style.translate=''
 drag?.el?.remove()
 panel.querySelectorAll('.lifting,.landing').forEach(b=>b.classList.remove('lifting','landing'))
 drag=null
 }
 panel.onpointerdown=e=>{
 const b=e.target.closest('button[data-object]')
 if(!b||e.button!==0||drag)return
 drag={start:e,b,m:src(b)}
 }
 panel.onpointermove=e=>{
 if(!drag||drag.start.pointerId!==e.pointerId)return
 if(!drag.el){
 if(distance(drag.start,e)<5)return
 panel.setPointerCapture(e.pointerId)
 drag.el=ghost(panel,art(drag.m));drag.b.classList.add('lifting')
 }
 follow(drag.el,e)
 const b=hover(e)
 panel.querySelector('.landing')?.classList.remove('landing')
 const shift=nudge(e,b)
 drag.b.style.translate=''
 drag.el.hidden=!!shift
 drag.b.classList.toggle('lifting',!shift)
 if(shift){
 const {m}=drag,[x,y]=at(m.slot,m),[nx,ny]=at(m.slot,shift)
 const r=board.querySelector('.vista').getBoundingClientRect()
 drag.b.style.translate=(nx-x)*r.width*.0021669+'px '+(y-ny)*r.height*.004063+'px'
 status.textContent='微调相框位置'
 return
 }
 if(b)b.classList.add('landing')
 status.textContent=tip(b,drag.m)
 if(e.clientY<66)panel.querySelector('section').scrollTop-=14
 else if(e.clientY>innerHeight-66)panel.querySelector('section').scrollTop+=14
 }
 function tip(b,m){
 if(!b)return '松开取消'
 const i=+b.dataset.slot
 if(i<0)return '收进收藏箱'
 if(i===m.slot)return photo?'微调相框位置':'原位置'
 const other=who(i)
 if(other)return m.slot==null?'把「'+other.title+'」收进箱子':'与「'+other.title+'」互换'
 return photo?'挂在这里':slots[i][7]
 }
 panel.onpointercancel=clear
 panel.onlostpointercapture=e=>{if(e.target===panel&&drag?.el&&e.pointerId===drag.start.pointerId)clear()}
 panel.onpointerup=e=>{
 if(!drag||drag.start.pointerId!==e.pointerId)return
 if(!drag.el){clear();return}
 const {m}=drag,b=hover(e),shift=nudge(e,b)
 const i=shift?m.slot:b?+b.dataset.slot:null
 clear();ignore=true;setTimeout(()=>ignore=false,0)
 if(i!=null)move(m,i,shift)
 else status.textContent='已取消移动'
 }
 panel.onclick=e=>{
 if(ignore){e.preventDefault();e.stopPropagation();return}
 const b=e.target.closest('[data-slot],[data-object]')
 if(!b)return
 const m=src(b)
 if(m){selected=m;draw();return}
 if(b.dataset.slot!=null)move(selected,+b.dataset.slot)
 }
 draw()
 return ()=>{clear();panel.onpointerdown=panel.onpointermove=panel.onpointerup=panel.onpointercancel=panel.onlostpointercapture=panel.onclick=null}
}
