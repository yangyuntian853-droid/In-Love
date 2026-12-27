import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {projectName,slogan,iconLink,iconSvg,logoSvg} from './src/brand.js'
const js=execFileSync(process.env.ESBUILD||'esbuild',['src/entry.js','--loader:.jpg=dataurl','--loader:.webp=dataurl','--loader:.mp3=binary','--bundle','--minify','--target=es2020','--legal-comments=none'],{encoding:'utf8',maxBuffer:8e6})
const read=x=>readFileSync(x,'utf8')
mkdirSync('brand',{recursive:true})
writeFileSync('brand/'+projectName+'.svg',logoSvg)
writeFileSync('brand/'+projectName+'-图标.svg',iconSvg)
const brand={name:projectName,slogan,icon:iconLink,logo:'data:image/svg+xml;base64,'+Buffer.from(logoSvg).toString('base64')}
const page=read('src/index.html').replace(/{{(\w+)}}/g,(_,key)=>brand[key])
const styles=[
 'skin','cinema','post','envelopes','traces','keeping','search','safety','reading',
 'dream','echoes','postcard','object-view','object-editor',
 'paper','guide','room-map','mailbox','books','book-pages','gift-wrap','parcels','tour'
].map(name=>read('src/'+name+'.css')).join('\n')
writeFileSync('Memories.html',page.replace('/*skin*/',()=>styles).replace('/*bundle*/',()=> '/*'+read('src/vendor/THREE-LICENSE.txt')+'\n'+read('src/vendor/LUCIDE-LICENSE.txt')+'*/\n'+js.replace(/<\/script/gi,'<\\/script')))
