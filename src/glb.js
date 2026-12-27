import {T,V} from './base.js'
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js'

// Only the self-contained, static triangle models requested from Tripo.
// All size checks run before the loader can allocate geometry or decode images.
const MiB=1024*1024
const invalid='无法读取这件信物的 3D 模型'
const complex='这件信物的模型过于复杂，无法在小屋中显示'
const badImage='无法读取这件信物的贴图'
class GLBError extends Error {}
const integer=n=>Number.isSafeInteger(n)&&n>=0
function check(ok,message=invalid){if(!ok)throw new GLBError(message)}
function ref(array,index){
 check(integer(index)&&index<array?.length)
 return array[index]
}
function binaryStart(bytes){
 check(bytes instanceof ArrayBuffer&&bytes.byteLength>=32)
 check(bytes.byteLength<=32*MiB,'3D 模型超过 32 MB')
 const view=new DataView(bytes),u32=i=>view.getUint32(i,true)
 check(u32(0)===0x46546c67&&u32(4)===2&&u32(8)===bytes.byteLength)
 const text=u32(12),start=28+text
 check(text<=MiB&&text%4===0&&u32(16)===0x4e4f534a&&start<bytes.byteLength)
 check(u32(start-4)===0x004e4942&&start+u32(start-8)===bytes.byteLength&&bytes.byteLength%4===0)
 return start
}

// Inspect the raster header as well as the stated MIME type. In particular
// neither SVG nor an externally hosted image is passed to a browser decoder.
function dimensions(type,d){
 const u8=i=>d.getUint8(i),u16=i=>d.getUint16(i),u32=i=>d.getUint32(i)
 if(type==='image/png'&&u32(0)===0x89504e47&&u32(4)===0x0d0a1a0a&&u32(12)===0x49484452)
  return [u32(16),u32(20)]
 if(type==='image/jpeg'&&u16(0)===0xffd8){
  let i=2
  while(i+9<d.byteLength&&u8(i++)===255){
   while(u8(i)===255)i++
   const tag=u8(i++),size=u16(i)
   if(size<2||tag===0xda||i+size>d.byteLength)break
   if([0xc0,0xc1,0xc2].includes(tag))return [u16(i+5),u16(i+3)]
   i+=size
  }
 }
 if(type==='image/webp'&&u32(0)===0x52494646&&u32(8)===0x57454250){
  const kind=u32(12),little=i=>d.getUint16(i,true)
  if(kind===0x56503858&&!(u8(20)&2))return [1+little(24)+65536*u8(26),1+little(27)+65536*u8(29)]
  if(kind===0x5650384c&&u8(20)===0x2f)return [1+(little(21)&16383),1+(little(22)>>6|((u8(24)&15)<<10))]
  if(kind===0x56503820)return [little(26)&16383,little(28)&16383]
 }
 throw new GLBError(badImage)
}

const supported=new Set(['EXT_texture_webp','KHR_texture_transform','KHR_mesh_quantization',
 'KHR_materials_unlit','KHR_materials_specular','KHR_materials_ior','KHR_materials_emissive_strength',
 'KHR_materials_transmission','KHR_materials_volume','KHR_materials_clearcoat','KHR_materials_sheen'])
function sanitize(value,depth=0){
 check(depth<32,complex)
 if(typeof value==='number')check(Number.isFinite(value))
 if(!value||typeof value!=='object')return
 for(const key of Object.keys(value)){
  check(key!=='uri','3D 模型必须内嵌所有素材')
  if(['extras','__proto__','prototype','constructor'].includes(key)){delete value[key];continue}
  if(key==='extensions'){
   for(const name of Object.keys(value[key]))if(!supported.has(name))delete value[key][name]
  }
  sanitize(value[key],depth+1)
 }
}
function inspect(json,bytes,start){
 sanitize(json)
 check(json.asset.version==='2.0')
 for(const key of ['extensionsUsed','extensionsRequired','nodes','meshes','scenes','accessors',
                    'buffers','bufferViews','materials','textures','images','samplers']){
  if(json[key]!==undefined)check(Array.isArray(json[key])&&json[key].length<=1024,complex)
 }
 check((json.extensionsRequired||[]).every(name=>supported.has(name)),'暂不支持这种 3D 模型扩展')
 json.extensionsUsed=(json.extensionsUsed||[]).filter(name=>supported.has(name))
 // Keep only the default scene. Animation and camera definitions are never played.
 const scene=ref(json.scenes,json.scene??0)
 json.scenes=[scene];json.scene=0
 delete json.animations;delete json.cameras
 check(!json.skins?.length)
 const size=json.buffers?.[0]?.byteLength,remaining=bytes.byteLength-start
 check(json.buffers?.length===1&&integer(size)&&size<=remaining&&size>=remaining-3)
 let copied=0
 for(const view of json.bufferViews){
  const offset=view.byteOffset??0
  check(view.buffer===0&&integer(offset)&&integer(view.byteLength)&&offset+view.byteLength<=size)
  if(view.byteStride!==undefined)check(integer(view.byteStride)&&view.byteStride>=4&&view.byteStride<=252&&view.byteStride%4===0)
  copied+=view.byteLength
 }
 check(copied<=40*MiB,complex)
 for(const a of json.accessors){
  const view=ref(json.bufferViews,a.bufferView),offset=a.byteOffset??0
  check(!a.sparse&&integer(offset)&&integer(a.count)&&a.count>0&&a.count<=900000,complex)
  const width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type]*({5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}[a.componentType])
  const step=view.byteStride??width
  check(width>0&&step>=width&&offset+(a.count-1)*step+width<=view.byteLength)
 }
 let pixels=0
 for(const image of json.images||[]){
  const view=ref(json.bufferViews,image.bufferView)
  const data=new DataView(bytes,start+(view.byteOffset??0),view.byteLength)
  const [w,h]=dimensions(image.mimeType,data)
  pixels+=w*h
  check(w>0&&h>0&&w<=4096&&h<=4096&&pixels<=20*MiB,'3D 模型的贴图过大，无法在小屋中显示')
 }
 // Count every rendered instance. A tiny mesh referenced thousands of times
 // must not evade the same budget as a single large mesh.
 let vertices=0,indices=0,draws=0
 const visited=new Set()
 function visit(index,depth){
  check(!visited.has(index)&&depth<32&&visited.size<256,complex)
  visited.add(index)
  const node=ref(json.nodes,index)
  delete node.camera
  check(node.skin===undefined)
  if(node.mesh!==undefined){
   const {primitives}=ref(json.meshes,node.mesh)
   check(Array.isArray(primitives)&&primitives.length)
   for(const p of primitives){
    check((p.mode??4)===4&&!p.targets)
    const pos=ref(json.accessors,p.attributes.POSITION)
    check(pos.type==='VEC3')
    for(const [name,idx] of Object.entries(p.attributes)){
     check(/^(POSITION|NORMAL|TANGENT|TEXCOORD_[0-3]|COLOR_0)$/.test(name))
     check(ref(json.accessors,idx).count===pos.count)
    }
    const ix=p.indices===undefined?null:ref(json.accessors,p.indices)
    if(ix)check(ix.type==='SCALAR'&&[5121,5123,5125].includes(ix.componentType)&&!ix.normalized&&!json.bufferViews[ix.bufferView].byteStride)
    const count=ix?.count??pos.count
    check(count%3===0)
    vertices+=pos.count;indices+=count;draws++
    check(vertices<=900000&&indices<=900000&&draws<=128,complex)
   }
  }
  if(node.children!==undefined)check(Array.isArray(node.children))
  for(const child of node.children||[])visit(child,depth+1)
 }
 check(Array.isArray(scene.nodes))
 for(const node of scene.nodes)visit(node,0)
 check(draws>0)
}

function normalize(scene){
 const seen=new Set(),checked=new Set()
 scene.traverse(o=>{
  check(!o.isCamera&&!o.isLight)
  o.userData={}
  if(!o.isMesh)return
  o.castShadow=o.receiveShadow=true
  o.userData.movable=true // Never batch a shared geometry into the room.
  if(o.material.map)o.material.map.anisotropy=4
  const g=o.geometry
  if(seen.has(g))return
  seen.add(g)
  const n=g.attributes.position.count
  if(g.index)check(g.index.array.every(i=>i<n))
  for(const a of Object.values(g.attributes)){
   if(a.array instanceof Float32Array&&!checked.has(a.array)){
    check(a.array.every(x=>Math.abs(x)<1e10))
    checked.add(a.array)
   }
  }
  // Recompute from actual vertices instead of trusting declared min/max.
  g.computeBoundingBox();g.computeBoundingSphere()
 })
 // Tripo exports +X facing forward. The cabinet and room slots face +Z.
 // Keep the outer group's transform available for preview and placement.
 const root=new T.Group()
 scene.rotation.y=-Math.PI/2
 root.add(scene)
 root.updateMatrixWorld(true)
 const box=new T.Box3().setFromObject(root,true)
 const center=box.getCenter(V()),span=Math.max(...box.getSize(V()).toArray())
 check(span>1e-9&&span<1e10&&center.toArray().every(Number.isFinite))
 const scale=20/span
 scene.scale.setScalar(scale)
 scene.position.set(-center.x,-box.min.y,-center.z).multiplyScalar(scale)
 root.updateMatrixWorld(true)
 return root
}

function dispose(root){
 const parts=new Set(),images=new Set()
 root.traverse(o=>{
  if(!o.isMesh)return
  parts.add(o.geometry);parts.add(o.material)
  for(const [key,value] of Object.entries(o.material)){
   // envMap is the room's shared window reflection, never a GLB texture.
   if(key==='envMap'||!value?.isTexture)continue
   parts.add(value);images.add(value.image)
  }
 })
 for(const part of parts)part.dispose()
 for(const image of images)image?.close?.()
}
async function load(bytes,start){
 const manager=new T.LoadingManager()
 let failed=false,scene
 manager.setURLModifier(url=>{check(url.startsWith('blob:'));return url})
 manager.onError=url=>{failed=true;URL.revokeObjectURL(url)}
 const loader=new GLTFLoader(manager)
 loader.register(parser=>{
  inspect(parser.json,bytes,start)
  return {name:'StaticKeepsake'}
 })
 try{
  scene=(await loader.parseAsync(bytes,'')).scene
  check(!failed,badImage)
  return normalize(scene)
 }catch(error){
  if(scene)dispose(scene)
  if(error instanceof GLBError)throw error
  throw Error(invalid)
 }
}

// Copies have independent transforms, with geometry and textures shared by
// every room slot and preview. Defer disposal until the last copy is released.
const cache=new Map(),copies=new WeakMap()
export function hasGLB(id){return !!cache.get(id)?.root}
export function glbVersion(id){return cache.get(id)?.root?.uuid}
export async function prepareGLB(id,bytes){
 check(typeof id==='string'&&/^[a-f0-9]{64}$/.test(id))
 const start=binaryStart(bytes)
 check(globalThis.crypto?.subtle,'请通过本机地址或 HTTPS 打开小屋')
 const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
 check(digest.every((b,i)=>b===parseInt(id.slice(i*2,i*2+2),16)),'模型文件与信物不匹配，请重新加载')
 if(cache.has(id))return cache.get(id).job
 const entry={count:0}
 cache.set(id,entry)
 entry.job=load(bytes,start).then(root=>{
  if(cache.get(id)!==entry){dispose(root);throw Error('已取消加载模型')}
  entry.root=root
 }).catch(error=>{
  if(cache.get(id)===entry)cache.delete(id)
  throw error
 })
 return entry.job
}
export function cloneGLB(id){
 const entry=cache.get(id)
 if(!entry?.root)return null
 const copy=entry.root.clone()
 copies.set(copy,entry);entry.count++
 return copy
}
export function releaseGLB(copy){
 const entry=copies.get(copy)
 if(!entry)return
 copies.delete(copy)
 if(!--entry.count&&entry.forgotten)dispose(entry.root)
}
export function forgetGLB(id){
 const entry=cache.get(id)
 if(!entry)return
 cache.delete(id)
 entry.forgotten=true
 if(!entry.count&&entry.root)dispose(entry.root)
}
