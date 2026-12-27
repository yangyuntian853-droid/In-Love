import {T,V} from './base.js'
import {slots,hits,previewFrame} from './objects.js'
import {at,offsets,relocate} from './position.js'
import {ghost,follow} from './arrange.js'
import {state,save} from './store.js'

// Drag in the actual room. Project onto the picture plane for fine movement
// and onto the model centres for snapping to another support.
export function roomDrag(camera,{art,openPage,refresh,wake}){
 let live,bar,undoTimer
 function clearBar(){clearTimeout(undoTimer);bar?.remove()}
 async function store(){
 const writing=save()
 refresh()
 await writing
 if(!state.saved&&bar?.isConnected)bar.firstChild.textContent='未保存，请导出备份'
 }
 function finish(){
 if(!live)return
 if(live.photo){previewFrame(live.m.slot,live.m);wake()}
 live.layer.remove();live=null
 }
 function project(x,y,z){
 const p=V(x,y,z).project(camera)
 if(Math.abs(p.z)>=1||Math.abs(p.x)>1.05||Math.abs(p.y)>1.05)return
 return {x:(1+p.x)*innerWidth/2,y:(1-p.y)*innerHeight/2}
 }
 function planePoint(e){
 const ray=new T.Raycaster()
 ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},camera)
 return ray.ray.intersectPlane(new T.Plane(V(-1,0,0),250),V())
 }
 function begin(m,start){
 clearBar()
 const layer=document.createElement('div')
 layer.className='dragLayer'
 layer.innerHTML='<div class="dragDock"><span>查看全部位置</span><span>收进收藏箱</span></div>'
 document.body.append(layer)
 const icon=ghost(layer,art(m)),photo=m.kind==='photo'
 const targets=[]
 for(let i=0;i<(photo?8:slots.length);i++){
 let pt
 if(photo){
 const [x,y]=at(i,state.rows.find(n=>n.kind==='photo'&&n.slot===i))
 pt=project(250,y,x-4.5)
 }else{
 const [x,y,z,,,,h]=slots[i]
 const b=hits.find(v=>v.record?.kind==='item'&&v.record.slot===i)
 pt=b?project(...b.box.getCenter(V()).toArray()):project(x,y+h*.38,z)
 }
 if(!pt)continue
 const tag=document.createElement('div')
 tag.className='snapPoint'+(i===m.slot?' located':'')
 tag.style.left=pt.x+'px';tag.style.top=pt.y+'px'
 tag.textContent=i===m.slot?'•':state.rows.some(n=>n.kind===m.kind&&n.slot===i)?'⇄':'＋'
 layer.append(tag)
 targets.push({...pt,i,tag})
 }
 live={layer,icon,photo,m,targets,from:photo?planePoint(start):null}
 }
 function update(e,hit){
 if(!live)return
 const {layer,icon,targets,m,photo,from}=live
 if(photo){
 previewFrame(m.slot,m);wake()
 icon.hidden=false
 }
 follow(icon,e)
 live.dest=undefined;live.shift=null
 layer.querySelectorAll('.aim').forEach(el=>el.classList.remove('aim'))
 const dock=[...layer.querySelectorAll('.dragDock span')]
 for(const [index,node] of dock.entries()){
 const b=node.getBoundingClientRect()
 if(e.clientX>b.left&&e.clientX<b.right&&e.clientY>b.top-12&&e.clientY<b.bottom+14){
 node.classList.add('aim');live.dest=index?'store':'all';return
 }}
 const exact=photo?hit?.frame:hit?.record?.kind==='item'?hit.record.slot:null
 let best=exact==null?undefined:targets.find(t=>t.i===exact)
 if(!best){
 let dist=40
 for(const t of targets){
 const d=Math.hypot(e.clientX-t.x,e.clientY-t.y)
 if(d<dist){dist=d;best=t}
 }
 }
 if(photo&&from&&(!best||best.i===m.slot)){
 const p=planePoint(e)
 if(p&&Math.abs(p.z-from.z)<53&&Math.abs(p.y-from.y)<43){
 best=targets.find(t=>t.i===m.slot)
 live.shift=offsets(m.slot,(m.dx||0)+p.z-from.z,(m.dy||0)+p.y-from.y)
 previewFrame(m.slot,live.shift)
 icon.hidden=true
 live.dest=m.slot
 return
 }
 }
 if(best){best.tag.classList.add('aim');live.dest=best.i}
 }
 function drop(){
 if(!live)return
 const {m,dest,shift}=live
 finish()
 if(dest===undefined)return
 if(dest==='all')return openPage('place:'+m.id)
 move(m,dest,shift)
 }
 function move(m,dest,shift){
 const revert=relocate(state.rows,m,dest==='store'?null:dest,shift)
 if(!revert)return
 clearBar()
 bar=document.createElement('div')
 bar.className='dragUndo'
 bar.innerHTML='<span role="status">'+(dest==='store'?'已收进收藏箱':'已移动')+'</span><button>撤销</button>'
 document.body.append(bar)
 bar.querySelector('button').onclick=()=>{revert();clearBar();store()}
 undoTimer=setTimeout(clearBar,5000)
 store()
 }
 return {begin,update,drop,finish,clearBar,stow:m=>move(m,'store')}
}
