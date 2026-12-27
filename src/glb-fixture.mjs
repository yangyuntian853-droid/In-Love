// Offline test model: a cut blue-green stone on a gold foot. Its white
// 1×1 PNG exercises the embedded texture path without network requests.
import {Box3,CylinderGeometry,IcosahedronGeometry} from './vendor/three.module.js'
export function glbFixture(textured=true,mutate=()=>{}){
 const views=[],accessors=[],bin=[]
 function pack(array){
  const byteOffset=bin.length
  bin.push(...new Uint8Array(array.buffer,array.byteOffset,array.byteLength))
  while(bin.length%4)bin.push(0)
  return views.push({buffer:0,byteOffset,byteLength:array.byteLength})-1
 }
 function attribute(attr,shape){
  const a={bufferView:pack(attr.array),count:attr.count,componentType:attr.array instanceof Float32Array?5126:5123,type:shape}
  if(shape==='VEC3'){
   const box=new Box3().setFromBufferAttribute(attr)
   a.min=box.min.toArray();a.max=box.max.toArray()
  }
  return accessors.push(a)-1
 }
 const stone=new IcosahedronGeometry(1,0).scale(.83,1.24,1).translate(0,1.19,0)
 const foot=new CylinderGeometry(.49,.76,.27,24).translate(0,.135,0)
 const primitives=[stone,foot].map((g,material)=>({
  attributes:{POSITION:attribute(g.attributes.position,'VEC3'),TEXCOORD_0:attribute(g.attributes.uv,'VEC2')},
  indices:g.index?attribute(g.index,'SCALAR'):undefined,material
 }))
 const materials=[[.017,.49,.52,1],[.98,.57,.14,1]].map((baseColorFactor,i)=>({
  pbrMetallicRoughness:{baseColorFactor,metallicFactor:i?.63:.12,roughnessFactor:.28}
 }))
 const json={asset:{version:'2.0'},scenes:[{nodes:[0]}],scene:0,nodes:[{mesh:0}],meshes:[{primitives}],materials,accessors,bufferViews:views}
 if(textured){
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4//8/AAX+Av4N70a4AAAAAElFTkSuQmCC','base64')
  json.images=[{mimeType:'image/png',bufferView:pack(png)}]
  json.textures=[{source:0}]
  materials[0].pbrMetallicRoughness.baseColorTexture={index:0}
 }
 json.buffers=[{byteLength:bin.length}]
 mutate(json,bin)
 const text=new TextEncoder().encode(JSON.stringify(json))
 const size=(text.length+3)&~3
 const bytes=new Uint8Array(28+size+bin.length)
 new Uint32Array(bytes.buffer,0,5).set([0x46546c67,2,bytes.length,size,0x4e4f534a])
 bytes.fill(32,20,20+size);bytes.set(text,20)
 new Uint32Array(bytes.buffer,20+size,2).set([bin.length,0x004e4942])
 bytes.set(bin,28+size)
 return bytes
}
