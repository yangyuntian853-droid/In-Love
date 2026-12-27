import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {serve} from '../server.mjs'
import {catalog} from '../src/data.js'

const out=join(mkdtempSync(join(tmpdir(),'keepsakes-')),'props.json')
const server=serve(':memory:')
const [api]=server.listeners('request')
server.removeListener('request',api)
server.on('request',async(req,res)=>{
 const origin='http://127.0.0.1:'+server.address().port
 if('http://'+req.headers.host!==origin)return res.writeHead(403).end()
 if(req.url==='/gallery'&&req.method==='GET'){
  res.setHeader('Content-Type','text/html; charset=utf-8')
  return res.end(`<!doctype html><title>小屋 · 模型检查</title>
  <style>body{background:#f1e3ce;text-align:center;color:#45281d}main{display:grid;grid-template-columns:repeat(8,1fr)}img{width:100%}button{padding:10px;margin:8px}</style>
  <button disabled>生成物件缩略图</button><main></main>
  <script src="/models.js"></script>
  <script>
   const names=${JSON.stringify(catalog)},btn=document.querySelector('button')
   for(const [k,uri] of Object.entries(window.models)){
    const div=document.createElement('div'),img=new Image()
    img.src=uri;div.append(img,names[k][0]);document.querySelector('main').append(div)
   }
   btn.disabled=false;btn.onclick=async()=>{
    btn.disabled=true
    const r=await fetch('/capture',{method:'POST',body:JSON.stringify(window.models),headers:{'Content-Type':'application/json'}})
    btn.textContent=r.ok?'已生成':'生成失败'
   }
  </script>`)
 }
 if(req.url==='/models.js'&&req.method==='GET'){
  res.setHeader('Content-Type','application/javascript')
  return res.end(execFileSync(process.env.ESBUILD||'esbuild',['src/thumbnails.js','--loader:.jpg=dataurl','--loader:.webp=dataurl','--bundle','--minify','--target=es2020','--legal-comments=none'],{maxBuffer:8e6}))
 }
 if(req.url==='/capture'&&req.method==='POST'&&req.headers.origin===origin&&req.headers['content-type']==='application/json'){
  try{
   let buf=''
   req.setEncoding('utf8')
   for await(const part of req){buf+=part;if(buf.length>3e6)throw Error()}
   const result=JSON.parse(buf)
   if(Object.keys(result).join(',')!==Object.keys(catalog).join(','))throw Error()
   for(const uri of Object.values(result)){
    if(typeof uri!=='string'||!/^data:image\/webp;base64,UklGR[a-zA-Z0-9+/=]+$/.test(uri)||uri.length<1000)throw Error()
   }
   writeFileSync(out,JSON.stringify(result)+'\n')
   console.log('Rendered',Object.keys(result).length,'models to',out)
   return res.writeHead(204).end()
  }catch{return res.writeHead(400).end()}
 }
 api(req,res)
})
server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/gallery',out))
