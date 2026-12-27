import {state} from './store.js'
import {api} from './service.js'
import {modelIdentity,modelBytes,evictPreviews} from './asset-io.js'
import {hasGLB,prepareGLB} from './glb.js'

const call=(action,data={})=>api(action,{...modelIdentity(state.user?.id),...data})
export async function tripoStatus(){
 const status=await call('tripostatus')
 if(!state.user&&Array.isArray(status.evicted)){
  // A cache failure can be retried on the next visit without blocking creation.
  await evictPreviews(status.evicted,state.rows).catch(()=>{})
 }
 return status
}
export const tripoStart=({text,imageUrl})=>call('tripostart',{text,imageUrl,confirmed:true})
export const tripoSample=()=>call('triposample')
export const tripoPoll=id=>call('tripopoll',{id})

const loading=new Map()
export async function prepareTripo(asset){
 if(hasGLB(asset))return
 if(!loading.has(asset)){
  const job=modelBytes(asset,state.user?.id).then(bytes=>prepareGLB(asset,bytes))
  loading.set(asset,job.finally(()=>loading.delete(asset)))
 }
 return loading.get(asset)
}
export async function downloadTripo(asset){
 const bytes=await modelBytes(asset,state.user?.id)
 const url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}))
 const a=document.createElement('a')
 a.href=url;a.download='我的信物-'+asset.slice(0,10)+'.glb'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
