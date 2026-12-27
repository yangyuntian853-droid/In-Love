import {readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {serve} from '../server.mjs'
const folder=new URL('.',import.meta.url)
const server=serve(':memory:')
const [api]=server.listeners('request')
server.removeListener('request',api)
server.on('request',(req,res)=>{
 if(req.url==='/checks/compare.html'||req.url==='/checks/before.png'){
  res.setHeader('Content-Type',req.url.endsWith('png')?'image/png':'text/html')
  res.end(readFileSync(new URL(req.url.slice(8),folder)))
 }else if(req.url==='/Memories.html'&&req.method==='GET'){
  res.setHeader('Content-Type','text/html');res.end(readFileSync(new URL('../Memories.html',folder)))
 }else api(req,res)
})
server.listen(4398,'127.0.0.1',()=>console.log('http://127.0.0.1:4398/checks/compare.html'))
