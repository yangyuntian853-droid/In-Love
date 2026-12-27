import {T,V} from './base.js'
import {prop,releaseDesign} from './objects.js'
import {releaseGLB} from './glb.js'
import {startAction,advanceAction,cancelGesture} from './gestures.js'

// One reusable turntable. The cabinet thumbnails and the interactive close-up
// use the same geometry, lights and framing as each other.
export function turntable(width=780,capture=false){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1.3,1.3,1,-1,.1,400)
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:capture})
 renderer.setSize(width,Math.round(width/1.3),false)
 const canvas=renderer.domElement,pivot=new T.Group()
 const key=new T.DirectionalLight(0xffedd9,2.37),rim=new T.DirectionalLight(0xfff7e3,2.35)
 key.position.set(-30,42,25);rim.position.set(5,22,-33)
 scene.add(new T.HemisphereLight(0xfffdf8,0xffd8b5,1.87),key,rim,pivot)
 cam.position.set(32,25,79);cam.lookAt(0,0,0);cam.updateMatrixWorld()
 const render=()=>renderer.render(scene,cam)
 let body,item,frame,drag
 function clear(){
  cancelAnimationFrame(frame);cancelGesture();pivot.clear()
  if(item?.key==='custom'&&body)releaseDesign(body)
  if(item?.key==='tripo')releaseGLB(body)
  drag=body=item=null
 }
 function show(key,design){
  clear()
  item={key,kind:'item',slot:0}
  body=prop(key,design)
  if(key!=='tripo')body.traverse(n=>{if(n.material?.isMeshBasicMaterial&&n.material.transparent)n.visible=false})
  pivot.rotation.y=0;pivot.add(body);pivot.updateMatrixWorld(true)
  const center=new T.Box3().setFromObject(body,true).getCenter(V())
  body.position.sub(center);pivot.updateMatrixWorld(true)
  // Fit the visible contours, including handles and transparent glass.
  let extent=0,radius=0,top=0
  const p=V(),matrix=new T.Matrix4()
  body.traverseVisible(mesh=>{
   if(!mesh.isMesh)return
   const pos=mesh.geometry.attributes.position
   matrix.multiplyMatrices(cam.matrixWorldInverse,mesh.matrixWorld)
   for(let i=0;i<pos.count;i++){
    p.fromBufferAttribute(pos,i).applyMatrix4(matrix)
    extent=Math.max(extent,Math.abs(p.x)/1.3,Math.abs(p.y))
    if(!capture){
     p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld)
     radius=Math.max(radius,p.x*p.x+p.z*p.z)
     top=Math.max(top,Math.abs(p.y))
    }
   }
  })
  const r=Math.sqrt(radius)
  const fit=capture?extent:Math.max(extent,r/1.3,top*.96+r*.282)
  cam.zoom=(capture?.938:.91)/Math.max(1,fit)
  cam.updateProjectionMatrix();render()
 }
 function spin(angle){pivot.rotation.y+=angle;render()}
 function play(){
  cancelAnimationFrame(frame)
  if(!startAction(body,item,performance.now()))return
  const draw=t=>{
   const more=advanceAction(t)
   render()
   if(more)frame=requestAnimationFrame(draw)
  }
  draw(performance.now())
 }
 canvas.onpointerdown=e=>{
  if(e.button||drag)return
  canvas.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX}
 }
 canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  spin((e.clientX-drag.x)*6/canvas.clientWidth);drag.x=e.clientX
 }
 canvas.onlostpointercapture=()=>{drag=null}
 canvas.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();spin(e.key==='ArrowLeft'?-.29:.29)
  }
 }
 // Copy in the render tick, before a non-preserved WebGL buffer is cleared.
 function snapshot(){
  if(!body||body.userData.missingAsset||renderer.getContext().isContextLost())throw Error('请重新打开信物预览')
  const thumb=document.createElement('canvas')
  thumb.width=360;thumb.height=277
  render()
  thumb.getContext('2d').drawImage(canvas,0,0,thumb.width,thumb.height)
  const data=thumb.toDataURL('image/webp',.87)
  if(data.length>300000||data==='data:,')throw Error('预览暂时无法保存')
  return data
 }
 return {canvas,show,clear,play,spin,snapshot}
}
