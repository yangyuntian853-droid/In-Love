import {escapeHTML as esc} from './service.js'
import {projectName,slogan,iconLink} from './brand.js'
import ink from './ink.webp'
import props from './props.json'
import {catalog} from './data.js'

export function paper(m){
 const gift=m.item&&Object.hasOwn(catalog,m.item)?'<figure><img src="'+props[m.item]+'" alt="'+esc(catalog[m.item][0])+'"></figure>':''
 return '<div class="stationery">'+gift+'<h2>致 '+esc(m.person)+'</h2><article>'+esc(m.body)+'</article><div class="signed">'+esc(m.signature)+'</div><small>'+slogan+'</small></div>'
}

// The exported envelope contains only the previewed letter and inline artwork.
// Native details lets the recipient open it without JavaScript or network access.
export function envelope(m){
 return '<details><summary class="sealLetter"><small>一封来自 '+esc(m.signature)+' 的信</small><img alt="我爱你" src="'+ink+'"><p>有一件和你有关的小事，我一直记得。</p><span>拆开这封信</span></summary>'+paper(m)+'</details>'
}
export function download(m){
 const css=[...document.styleSheets[0].cssRules].filter(r=>/\.recipient|\.sealLetter|\.stationery|@keyframes openLetter/.test(r.cssText)).map(r=>r.cssText).join('\n')
 const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+projectName+' · '+slogan+'</title>'+iconLink+'<style>*{margin:0;box-sizing:border-box}body{font:14px system-ui}'+css+'</style><body class="recipient"><main>'+envelope(m)+'</main></body></html>'
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}))
 a.download=projectName+'·给你的一封信.html'
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
