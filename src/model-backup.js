import {modelBytes,verifyModel,importModel,toBase64,fromBase64} from './asset-io.js'

const maxEncoded=4*Math.ceil(32*1024*1024/3)
export class ModelBackupError extends Error {}

// Only the model IDs referenced by the room are eligible for export/import.
// In particular, never restore arbitrary extra entries in a backup's models.
function references(rows){
 const ids=new Set()
 for(const row of rows){
  if(row.kind!=='item'||row.key!=='tripo')continue
  if(typeof row.asset!=='string'||!/^[a-f0-9]{64}$/.test(row.asset))throw new ModelBackupError('信物的 3D 模型编号无效。')
  ids.add(row.asset)
 }
 return [...ids]
}

export async function backupModels(rows,owner,progress){
 const ids=references(rows)
 if(!ids.length)return
 const models=Object.create(null)
 for(const [i,asset] of ids.entries()){
  progress?.('正在备份 3D 模型 '+(i+1)+' / '+ids.length)
  try{
   const bytes=await modelBytes(asset,owner)
   await verifyModel(asset,bytes)
   models[asset]=toBase64(bytes)
  }catch{
   throw new ModelBackupError('无法读取或校验第 '+(i+1)+' 个 3D 模型。请检查本机服务和当前小屋后重试。')
  }
 }
 return models
}

// This pass is local and read-only. The caller presents the verified model
// count and only passes the returned buffers to importModels after approval.
export async function readModels(rows,models,progress){
 const ids=references(rows),verified=new Map()
 for(const [i,asset] of ids.entries()){
  progress?.('正在检查 3D 模型 '+(i+1)+' / '+ids.length)
  if(!models||typeof models!=='object'||Array.isArray(models)||!Object.hasOwn(models,asset)){
   throw new ModelBackupError('备份缺少信物的 3D 模型，请从原房间重新导出。')
  }
  try{
   const value=models[asset]
   if(typeof value!=='string'||!value.length||value.length>maxEncoded||value.length%4)throw Error()
   const bytes=fromBase64(value)
   await verifyModel(asset,bytes)
   verified.set(asset,bytes)
  }catch{
   throw new ModelBackupError('第 '+(i+1)+' 个 3D 模型已损坏或与信物不匹配，请从原房间重新导出。')
  }
 }
 return verified
}

export async function importModels(verified,owner,progress){
 let i=0
 for(const [asset,bytes] of verified){
  progress?.('正在恢复 3D 模型 '+(++i)+' / '+verified.size)
  try{await importModel(asset,bytes,owner)}
  catch(e){
   const reason=e?.name==='QuotaExceededError'?'浏览器空间不足，请腾出空间后重试。':e?.message||'请检查本机存储后重试。'
   throw new ModelBackupError('第 '+i+' 个 3D 模型未能恢复。'+reason)
  }
 }
}
