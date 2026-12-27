// Server only. https://help.aliyun.com/zh/model-studio/tripo-3d-generation-api-reference
export const model='Tripo/Tripo-H3.1'
export const maxGLB=32*1024**2
const taskIdValid=id=>typeof id==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/.test(id)
const workspaceValid=id=>typeof id==='string'&&/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(id)
export const validConfig=settings=>workspaceValid(settings?.workspace)&&typeof settings.key==='string'&&/^[A-Za-z0-9_.-]+$/.test(settings.key)
export function glbHeader(bytes){
 const jsonLength=bytes.length>=20?bytes.readUInt32LE(12):0
 return bytes.length<=maxGLB&&bytes.length%4===0&&jsonLength>0&&jsonLength%4===0&&jsonLength<=bytes.length-20&&
  bytes.toString('latin1',0,4)==='glTF'&&bytes.readUInt32LE(4)===2&&
  bytes.readUInt32LE(8)===bytes.length&&bytes.toString('latin1',16,20)==='JSON'
}

class TripoError extends Error {}
function fail(message,status=502,terminal=false){
 throw Object.assign(new TripoError(message),{status,terminal})
}
function httpsURL(value){
 if(typeof value!=='string'||value.length>8192||!/^https:\/\//i.test(value)||/[\s\\#]/.test(value))return null
 const url=URL.parse(value)
 return url&&!url.username&&!url.password&&!url.port?url:null
}
function modelURL(value){
 const url=httpsURL(value)
 if(url?.hostname!=='openapi.cdn.tripo3d.com'||!url.pathname.toLowerCase().endsWith('.glb')){
  fail('未收到可信的 GLB 模型链接。',502,true)
 }
 return url.href
}
function makeInput({text='',imageUrl}){
 text??=''
 if(typeof text!=='string'||(imageUrl!=null&&typeof imageUrl!=='string'))fail('请检查描述或图片链接。',400)
 const description=text.trim(),image=imageUrl?.trim()
 if(!!description===!!image)fail('请选择文字描述或一张图片，二者只能选一种。',400)
 if(/sk-[a-z0-9_.-]{16,}/i.test(description||image))fail('请勿在描述或链接里输入密钥。',400)
 if(image){
  // Only Bailian receives this URL. The local server never fetches it.
  const url=httpsURL(image)
  if(!url||!/^([a-z0-9-]+\.)+[a-z][a-z0-9-]*$/i.test(url.hostname)||/\.(local|localhost|internal)$/.test(url.hostname)){
   fail('请使用公网可访问的 HTTPS 图片链接（JPEG 或 PNG）。',400)
  }
  return {image:url.href}
 }
 const prompt='请把以下物件做成一件桌面微缩模型，保留原物的比例、颜色、材质和细节。只做物件本身，四面完整，不加底座、桌面或背景。'+description
 if([...prompt].length>1024)fail('描述太长，请精简后再试。',400)
 return {prompt}
}

// Bound both the advertised and actual size, including chunked responses.
async function readBody(response,max){
 const tooLarge=()=>fail(max===maxGLB?'模型超过 32 MiB，无法保存。':'制作服务返回的数据过大。',502,true)
 if(Number(response.headers.get('content-length'))>max){
  await response.body?.cancel()
  tooLarge()
 }
 const chunks=[]
 let size=0
 for await(const chunk of response.body){
  size+=chunk.byteLength
  if(size>max)tooLarge()
  chunks.push(chunk)
 }
 return Buffer.concat(chunks,size)
}
const activationHint='3D 制作服务尚未开通，请先完成授权。'
const accountHint='制作服务已暂停，请检查服务账号状态。'
// Older jobs stored provider-specific hints. Keep the stored record intact.
export function failureText(message){
 if(!message)return '这次制作没能完成。'
 if(message.startsWith('Tripo 尚未开通'))return activationHint
 if(/费用|欠费|余额|账单|计费|扣费/.test(message))return accountHint
 if(message.includes('付费生成'))return '请先确认这次制作。'
 return message.replace(/ ?Tripo ?|百炼|阿里云/g,'')
}
// Bailian also uses InvalidParameter for unrelated input errors. Match the
// documented activation message specifically and never forward its raw text.
function providerHint(data){
 switch(data?.code){
  case 'InvalidParameter':
  case 'invalid_parameter_error':
   if(typeof data.message==='string'&&/^\s*The product is not activated\b/i.test(data.message)){
    return activationHint
   }
   break
  case 'Arrearage':return accountHint
  case 'InvalidApiKey':return '制作服务密钥无效，请检查密钥和所属地域。'
  case 'DataInspectionFailed':return '本次内容未通过审核，请调整描述或更换图片。'
 }
}
function checkStatus(output){
 switch(output?.task_status){
  case 'PENDING':return 'pending'
  case 'RUNNING':return 'running'
  case 'SUCCEEDED':return 'done'
  case 'FAILED':fail(providerHint(output)||'制作失败，请检查物件描述或参考图片。',502,true)
  case 'CANCELED':fail('这次制作已取消。',502,true)
  case 'UNKNOWN':fail('任务不存在或已超过 24 小时查询期限。',502,true)
  default:fail('未收到有效的任务状态。')
 }
}

export function tripoClient({config,request=fetch}){
 async function api(path,payload){
  let settings
  try{settings=config()}catch{fail('无法读取本机的制作服务配置。',503)}
  if(!validConfig(settings))fail('请先配置制作服务的业务空间 ID 和密钥。',503)
  const {workspace,key}=settings
  const url='https://'+workspace+'.cn-beijing.maas.aliyuncs.com/api/v1/'+path
  const headers={Authorization:'Bearer '+key}
  if(payload)Object.assign(headers,{'Content-Type':'application/json','X-DashScope-Async':'enable'})
  const signal=AbortSignal.timeout(20000)
  try{
   const response=await request(url,{
    method:payload?'POST':'GET',headers,body:JSON.stringify(payload),signal,redirect:'error'
   })
   let data
   try{data=JSON.parse((await readBody(response,256*1024)).toString('utf8'))}
   catch(error){if(response.ok)throw error}
   const output=data?.output
   if(!response.ok){
    const hint=providerHint(output)||providerHint(data)
    if(hint)fail(hint)
    if([401,403].includes(response.status))fail('请检查制作服务的密钥、业务空间和授权。')
    if(response.status===429)fail('请求过于频繁，请稍后再试。',429)
    if(response.status===400)fail('未能处理请求，请检查物件描述或图片链接。')
    fail('制作服务暂时无法处理这次请求。')
   }
   if(data?.code||!output)fail(providerHint(output)||providerHint(data)||'未收到有效的任务信息。',502,output?.task_status==='FAILED')
   // Never forward an echoed credential as a task ID or a signed CDN URL.
   const result=output.results?.[0]
   const echoed=value=>typeof value==='string'&&(value===key||(key.length>=16&&value.includes(key)))
   if([output.task_id,result?.model_url,result?.pbr_model_url].some(echoed))fail('收到的任务信息异常。',502,true)
   return output
  }catch(error){
   if(error instanceof TripoError)throw error
   // A lost response doesn't mean the paid POST failed. Never resubmit it.
   fail(payload?'无法确认任务是否已提交，请先查看任务记录，避免重复提交。':'暂时无法查询制作进度，请稍后再查。',signal.aborted?504:502)
  }
 }
 async function start(data){
  const input=makeInput(data||{})
  // Default export faces +X. Tripo does not accept +Z as an export axis.
  const parameters={geometry_quality:'standard',texture_quality:'standard',texture:true,pbr:true,face_limit:36000}
  const output=await api('services/aigc/video-generation/3d-generation',{model,input,parameters})
  checkStatus(output)
  if(!taskIdValid(output.task_id))fail('未收到有效任务编号，请先查看任务记录，避免重复提交。')
  return output.task_id
 }
 async function poll(taskId){
  if(!taskIdValid(taskId))fail('无效的任务编号。',400)
  const output=await api('tasks/'+taskId)
  if(output.task_id!=null&&output.task_id!==taskId)fail('收到的任务编号不匹配。')
  const state=checkStatus(output)
  if(state!=='done')return {state}
  const result=output.results?.[0]
  return {state,url:modelURL(result?.pbr_model_url||result?.model_url)}
 }
 async function download(value){
  const url=modelURL(value),signal=AbortSignal.timeout(60000)
  try{
   // The signed CDN link is sufficient. Never send the Bailian key to it.
   const response=await request(url,{method:'GET',credentials:'omit',redirect:'error',signal})
   if(!response.ok){
    await response.body?.cancel()
    fail('暂时无法下载模型，请重新查询这次任务。')
   }
   const bytes=await readBody(response,maxGLB)
   if(!glbHeader(bytes))fail('收到的 GLB 模型不完整。',502,true)
   return bytes
  }catch(error){
   if(error instanceof TripoError)throw error
   fail('模型下载中断，请重新查询这次任务。',signal.aborted?504:502)
  }
 }
 return {start,poll,download}
}
