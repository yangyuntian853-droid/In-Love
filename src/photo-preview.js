// Previews are a per-room, per-page cache. No guest or account thumbnails go
// into the saved rows, backups or browser storage. An exact source key also
// handles re-importing a different image under an existing record ID.
const side=320,limit=160,sourceLimit=48*1024*1024,previewLimit=3*1024*1024
let room,sequence=0
export function preparePhotos(user){
 if(room){
  room.observer?.disconnect()
  room.removals?.disconnect()
  room.cache.clear();room.waiting.clear();room.batch.clear()
  room.jobs.clear();room.queue.length=0
 }
 const scope=room={owner:user?.id??null,cache:new Map(),sourceBytes:0,previewBytes:0,
  waiting:new Map(),jobs:new Map(),queue:[],active:0,batch:new Map()}
 if(!globalThis.IntersectionObserver||!globalThis.MutationObserver)return
 const unwatch=img=>{
  scope.observer.unobserve(img);scope.waiting.delete(img)
  if(!scope.waiting.size)scope.removals.disconnect()
 }
 scope.observer=new IntersectionObserver(changes=>{
  for(const {target,isIntersecting} of changes){
   if(!isIntersecting)continue
   const row=scope.waiting.get(target)
   if(!row)continue
   unwatch(target)
   if(target.isConnected)load(scope,target,row)
  }
 },{rootMargin:'180px'})
 // A hidden or off-screen card may be removed by search before first paint.
 scope.removals=new MutationObserver(changes=>{
  // The projector updates counters during playback. Ignore text-only changes.
  if(!changes.some(c=>Array.prototype.some.call(c.removedNodes,node=>node.nodeType===1)))return
  for(const img of scope.waiting.keys())if(!img.isConnected)unwatch(img)
 })
}

function cached(scope,src){
 const small=scope.cache.get(src)
 if(small){scope.cache.delete(src);scope.cache.set(src,small)}
 return small
}
// Use the existing upload canvas before it is discarded. Older photos take
// exactly the same path, after an on-demand decode.
export function primePhoto(src,source){
 if(!room||!src)return
 const found=cached(room,src)
 if(found)return found
 let canvas
 try{
  const width=source.naturalWidth||source.width,height=source.naturalHeight||source.height
  if(!width||!height)return
  const scale=Math.min(1,side/Math.max(width,height))
  canvas=document.createElement('canvas')
  canvas.width=Math.max(1,Math.round(width*scale))
  canvas.height=Math.max(1,Math.round(height*scale))
  const ctx=canvas.getContext('2d',{alpha:false})
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(source,0,0,canvas.width,canvas.height)
  const small=canvas.toDataURL('image/jpeg',.72)
  if(!small.startsWith('data:image/jpeg;base64,'))return
  const {cache}=room
  cache.set(src,small);room.sourceBytes+=src.length;room.previewBytes+=small.length
  // The cache keys are references to existing data URLs. Count them too, so
  // deleting or restoring large photos cannot retain an unlimited old room.
  while(cache.size>limit||room.sourceBytes>sourceLimit||room.previewBytes>previewLimit){
   const oldest=cache.keys().next().value
   room.sourceBytes-=oldest.length;room.previewBytes-=cache.get(oldest).length
   cache.delete(oldest)
  }
  return small
 }catch{return undefined}
 finally{if(canvas)canvas.width=canvas.height=0}
}

function display(scope,img,row,src,small){
 if(scope!==room||!img.isConnected)return
 if(row.image!==src)return load(scope,img,row)
 img.removeAttribute('width');img.removeAttribute('height')
 img.src=small||src
}
function load(scope,img,row){
 const src=row.image
 if(scope!==room||!src?.startsWith('data:image/jpeg;base64,'))return
 const found=cached(scope,src)
 if(found)return display(scope,img,row,src,found)
 let job=scope.jobs.get(src)
 if(!job){
  job={src,targets:[]};scope.jobs.set(src,job);scope.queue.push(job)
 }
 job.targets.push({row,img})
 pump(scope)
}
function pump(scope){
 while(scope===room&&scope.active<2&&scope.queue.length){
  const job=scope.queue.shift()
  if(!job.targets.some(t=>t.img.isConnected)){scope.jobs.delete(job.src);continue}
  scope.active++
  decode(scope,job)
 }
}
async function decode(scope,{src,targets}){
 let small,image
 try{
  image=new Image();image.src=src
  await image.decode()
  if(scope===room&&targets.some(t=>t.img.isConnected&&t.row.image===src))small=primePhoto(src,image)
 }catch{/* Let the browser try the original if canvas or decoding failed. */}
 finally{image?.removeAttribute('src')}
 scope.jobs.delete(src);scope.active--
 for(const {row,img} of targets)display(scope,img,row,src,small)
 pump(scope)
}

// The existing renderers compose HTML synchronously. Bind their placeholders
// once per batch, including the extra copies created for a page-turn effect.
function bind(scope){
 if(scope!==room)return
 for(const img of document.querySelectorAll('img[data-photo-preview]')){
  const row=scope.batch.get(img.dataset.photoPreview)
  if(!row)continue
  img.removeAttribute('data-photo-preview')
  if(!scope.observer){load(scope,img,row);continue}
  if(!scope.waiting.size)scope.removals.observe(document.body,{subtree:true,childList:true})
  scope.waiting.set(img,row);scope.observer.observe(img)
 }
 scope.batch.clear()
}
export function photoTag(row,alt=''){
 if(!room)preparePhotos(null)
 const scope=room,key=String(++sequence)
 if(!scope.batch.size)queueMicrotask(()=>bind(scope))
 scope.batch.set(key,row)
 const safe=String(alt).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 return '<img alt="'+safe+'" width="1" height="1" decoding="async" draggable="false" data-photo-preview="'+key+'">'
}
