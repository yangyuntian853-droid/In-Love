import {api} from './service.js'
import {projectName} from './brand.js'
import {envelope} from './letter.js'
async function receive(link){
 document.body.className='recipient'
 document.body.innerHTML='<main><p>正在取信…</p></main>'
 const page=document.querySelector('main')
 try{
  const m=await api('letter',{link})
  page.innerHTML=envelope(m)+'<a href="/">走进「'+projectName+'」的回忆小屋</a>'
 }catch(e){page.textContent=e.message}
}
const letter=location.hash.match(/^#letter=([a-f0-9]{64})$/)
if(letter)receive(letter[1])
else import('./main.js')
addEventListener('hashchange',()=>location.reload())
