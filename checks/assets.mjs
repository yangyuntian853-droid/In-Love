// Developer-only lossless-dimension WebP packaging. It reads only the
// built-in JPEG assets. The preview room uses an in-memory database.
import {serve} from '../server.mjs'
import {mkdtempSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const files=readdirSync('src').filter(f=>/^[a-z]+\.jpg$/.test(f))
const output=mkdtempSync(join(tmpdir(),'room-webp-'))
const server=serve(':memory:')
const [app]=server.listeners('request')
server.removeListener('request',app)
server.on('request',async(req,res)=>{
 const host='127.0.0.1:'+server.address().port
 if(req.headers.host!==host)return res.writeHead(403).end()
 if(req.url==='/assets'&&req.method==='GET'){
  res.setHeader('content-type','text/html;charset=utf-8')
  return res.end(`<!doctype html><meta charset="utf-8"><title>内置图压缩校验</title>
  <style>body{background:#f7efe1;color:#52321c;font:16px system-ui;margin:30px}button{padding:10px}main{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}img{max-height:190px;max-width:49%}p{margin:8px 0}</style>
  <button disabled>导出内置素材</button> <a href="/">预览小屋</a><main></main>
  <script>
  const files=${JSON.stringify(files)},btn=document.querySelector('button'),encoded={}
  async function convert(){
   for(const name of files){
    const im=new Image()
    const f=await (await fetch('/master/'+name)).blob()
    im.src=URL.createObjectURL(f);await im.decode()
    const c=document.createElement('canvas'),w=c.width=im.width,h=c.height=im.height
    const ctx=c.getContext('2d',{willReadFrequently:true})
    ctx.drawImage(im,0,0)
    const a=ctx.getImageData(0,0,w,h).data,b=new Image()
    const quality=name==='lake.jpg'?.83:name==='photos.jpg'?.81:name.endsWith('plate.jpg')?.76:.78
    b.src=c.toDataURL('image/webp',quality)
    await b.decode()
    if(b.width!==w||b.height!==h||!b.src.startsWith('data:image/webp;'))throw Error(name)
    ctx.drawImage(b,0,0)
    const d=ctx.getImageData(0,0,w,h).data
    let sq=0
    for(let j=0;j<d.length;j+=4){
      const y=.299*(a[j]-d[j])+.587*(a[j+1]-d[j+1])+.114*(a[j+2]-d[j+2])
      sq+=y*y
    }
    const box=document.createElement('div'),line=document.createElement('p')
    line.textContent=name+' '+w+'×'+h+' '+Math.round(f.size/1024)+' → '+Math.round(b.src.length*.75/1024)+' KiB · '+(10*Math.log10(w*h*255*255/sq)).toFixed(1)+' dB'
    box.append(line,im,b);document.querySelector('main').append(box);encoded[name]=b.src
   }
   btn.disabled=false
  }
  btn.onclick=async()=>{
   btn.disabled=true
   const r=await fetch('/renderassets',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(encoded)})
   btn.textContent=r.ok?'内置素材已导出':'导出失败'
  }
  convert().catch(e=>btn.textContent=e.message)
  </script>`)
 }
 const name=req.url.slice(8)
 if(req.url.startsWith('/master/')&&req.method==='GET'&&files.includes(name)){
  res.setHeader('Content-Type','image/jpeg');return res.end(readFileSync('src/'+name))
 }
 if(req.url==='/renderassets'&&req.method==='POST'&&req.headers.origin==='http://'+host&&req.headers['content-type']==='application/json'){
  try{
   req.setEncoding('utf8')
   let buf=''
   for await(const part of req){buf+=part;if(buf.length>6e6)throw Error()}
   const data=JSON.parse(buf)
   for(const name of files){
    const uri=data[name]
    if(typeof uri!=='string'||!/^data:image\/webp;base64,UklGR[a-zA-Z0-9+/=]+$/.test(uri))throw Error()
    writeFileSync(join(output,name.replace('.jpg','.webp')),Buffer.from(uri.split(',')[1],'base64'))
   }
   return res.writeHead(204).end()
  }catch{return res.writeHead(400).end()}
 }
 app(req,res)
})
server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/assets',output))
