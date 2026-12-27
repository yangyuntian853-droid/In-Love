export const connected=location.protocol==='http:'||location.protocol==='https:'
export async function api(action,data={}){
 let res
 try{
  res=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout?.(action==='tripopoll'||action==='tripoimport'?90000:30000)})
  if(!res.headers.get('content-type')?.includes('application/json'))throw Error()
 }catch{throw Error('无法连接小屋服务，请检查本机服务是否已启动')}
 const json=await res.json()
 if(!res.ok)throw Object.assign(Error(json.error||'暂时无法操作'),{status:res.status})
 return json
}
export const escapeHTML=v=>String(v??'').replace(/[&<>"]/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[k]))
