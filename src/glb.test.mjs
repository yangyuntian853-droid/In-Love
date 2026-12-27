import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {registerHooks} from 'node:module'
import {T,V,scene} from './base.js'
import {glbFixture} from './glb-fixture.mjs'
import {prepareGLB,cloneGLB,hasGLB,forgetGLB,releaseGLB} from './glb.js'

const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const bounds=o=>new T.Box3().setFromObject(o,true)
const meshes=root=>{
 const list=[]
 root.traverse(o=>{if(o.isMesh)list.push(o)})
 return list
}
test('Tripo models face +Z, sit on the shelf and contain only static meshes',async()=>{
 const bytes=glbFixture(false,json=>{
  json.nodes[0].translation=[10,-3,7]
  json.nodes[0].camera=0
  json.nodes[0].extras={contact:true,movable:false}
  json.cameras=[{type:'perspective',perspective:{yfov:1,znear:.01}}]
  json.extensionsUsed=['KHR_lights_punctual']
  json.extensions={KHR_lights_punctual:{lights:[{type:'point'}]}}
  json.nodes[0].extensions={KHR_lights_punctual:{light:0}}
 })
 const id=hash(bytes)
 await prepareGLB(id,bytes.buffer)
 const model=cloneGLB(id)
 const box=bounds(model),center=box.getCenter(V())
 assert(Math.abs(center.x)+Math.abs(center.z)+Math.abs(box.min.y)<1e-6)
 assert(Math.abs(box.max.y-20)<1e-6)
 assert(V(1,0,0).transformDirection(meshes(model)[0].matrixWorld).distanceTo(V(0,0,1))<1e-6)
 model.traverse(o=>assert(!o.isLight&&!o.isCamera&&!o.userData.contact))
 assert.equal(meshes(model).length,2)
 assert(meshes(model).every(o=>o.castShadow&&o.receiveShadow))
 releaseGLB(model)
 forgetGLB(id)
})

test('concurrent previews reuse GLB PBR maps, disposed once after all copies leave',async t=>{
 // Real GLTFLoader, Fetch and blob: URLs. Node substitutes only the browser's bitmap decoder.
 let decoded=0,closed=0,disposed=0
 t.after(()=>{delete globalThis.self;delete globalThis.createImageBitmap})
 globalThis.self=globalThis
 globalThis.createImageBitmap=async blob=>{
  assert.equal(blob.type,'image/png')
  assert.equal(blob.size,69)
  decoded++
  return {width:1,height:1,close(){closed++}}
 }
 const bytes=glbFixture(true,json=>{
  json.images.push({...json.images[0],bufferView:json.bufferViews.push({...json.bufferViews.at(-1)})-1})
  json.textures.push({source:1})
  json.materials[0].pbrMetallicRoughness.metallicRoughnessTexture={index:1}
  json.materials[0].normalTexture={index:1}
 })
 const id=hash(bytes)
 await Promise.all([prepareGLB(id,bytes.buffer),prepareGLB(id,bytes.buffer)])
 assert(hasGLB(id))
 const a=cloneGLB(id),b=cloneGLB(id),stone=meshes(a)[0]
 assert.notEqual(a,b)
 assert.equal(stone.geometry,meshes(b)[0].geometry)
 assert.equal(stone.material,meshes(b)[0].material)
 const m=stone.material
 assert.equal(decoded,2)
 assert.equal(m.map.colorSpace,T.SRGBColorSpace)
 assert.equal(m.map.flipY,false)
 assert(m.normalMap&&m.metalnessMap&&m.roughnessMap)
 assert.equal(m.normalMap.colorSpace,T.NoColorSpace)
 for(const obj of [stone.geometry,m,m.map,m.normalMap])obj.addEventListener('dispose',()=>disposed++)
 a.rotation.y=1;assert.equal(b.rotation.y,0)
 forgetGLB(id)
 assert(!hasGLB(id))
 assert.equal(cloneGLB(id),null)
 releaseGLB(a);releaseGLB(a)
 assert.equal(disposed,0)
 assert.equal(closed,0)
 releaseGLB(b)
 assert.equal(disposed,4)
 assert.equal(closed,2)
})

test('rejects corrupt, external and excessive GLB data before rendering',async()=>{
 const bytes=glbFixture(false)
 await assert.rejects(prepareGLB('0'.repeat(64),bytes.buffer),/不匹配/)
 await assert.rejects(prepareGLB(hash(bytes),bytes.slice(1).buffer))
 await assert.rejects(prepareGLB(hash(bytes),new ArrayBuffer(32*1024**2+1)),/32 MB/)
 for(const mutate of [
  j=>{j.buffers[0].uri='https://example.invalid/model.bin'},
  j=>{j.images[0].uri='data:image/png;base64,iVBORw0KGgo='},
  j=>{j.images[0].mimeType='image/svg+xml'},
  (j,b)=>{b[j.bufferViews.at(-1).byteOffset+16]=1}, // PNG width
  j=>{j.nodes[0].children=[0]},
  j=>{j.accessors[0].count=900001},
  j=>{j.extensionsRequired=['KHR_draco_mesh_compression']},
  (j,b)=>{b.splice(0,4,255,255,255,127)}, // non-finite position
  (j,b)=>{b.splice(j.bufferViews[j.accessors[j.meshes[0].primitives[1].indices].bufferView].byteOffset,2,255,255)},
  j=>{j.meshes[0].primitives=Array(129).fill(j.meshes[0].primitives[0])}
 ]){
  const bad=glbFixture(true,(j,b)=>{
   mutate(j,b)
   // The last two mesh content checks need no image decoder.
   delete j.materials[0].pbrMetallicRoughness.baseColorTexture
  })
  const id=hash(bad)
  await assert.rejects(prepareGLB(id,bad.buffer),undefined,String(mutate))
  assert(!hasGLB(id))
 }
})

test('populate replaces the parcel in place, fits glass to all 12 slots and releases shared resources',async()=>{
 registerHooks({load(url,context,next){
  if(/\.(jpg|webp|png)$/.test(url))return {format:'module',source:'export default ""',shortCircuit:true}
  return next(url,context)
 }})
 const data=(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)})
 const paint=new Proxy({
  createImageData:data,getImageData:(x,y,w,h)=>data(w,h),
  createLinearGradient:()=>paint,createRadialGradient:()=>paint
 },{get:(o,k)=>o[k]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>paint})}
 globalThis.Image=class {}
 T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
 const {populate,hits,slots,prop}=await import('./objects.js')
 const bytes=glbFixture(false,json=>{for(const m of json.materials)m.alphaMode='BLEND'})
 const id=hash(bytes),wake=()=>{}
 const item={id:'test',kind:'item',key:'tripo',asset:id,title:'宝石',when:'2026-12',slot:0}
 assert(populate([item],wake))
 assert(prop('tripo',id).userData.missingAsset)
 assert(!populate([item],wake))
 await prepareGLB(id,bytes.buffer)
 const preview=prop('tripo',id)
 const {material}=meshes(preview)[0]
 assert(material.transparent&&material.envMap)
 let disposed=0
 material.addEventListener('dispose',()=>disposed++)
 for(const [slot,[x,y,z,,w,d,h]] of slots.entries()){
  item.slot=slot
  assert(populate([item],wake))
  const hit=hits.find(o=>o.record===item)
  const box=hit.box.clone().expandByScalar(-1),size=box.getSize(V()),center=box.getCenter(V())
  assert(Math.abs(center.x-x)+Math.abs(center.z-z)+Math.abs(box.min.y-y)<1e-5)
  assert(size.x>0&&size.x<=w+.00001&&size.y>0&&size.y<=h+.00001&&size.z>0&&size.z<=d+.00001)
  const stone=meshes(scene).find(o=>o.material===material)
  assert(stone&&hit.box.containsBox(bounds(stone)))
 }
 releaseGLB(preview)
 forgetGLB(id)
 assert.equal(disposed,0)
 assert(populate([item],wake))
 assert.equal(disposed,1)
 populate([],wake)
})
