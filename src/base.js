import * as T from './vendor/three.module.js'
export {T}
export const scene=new T.Scene(), V=(...a)=>new T.Vector3(...a), pi=Math.PI, tau=2*pi
let seed=55127
export const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
export function surface(w,h,fn,linear=false){
 let el=document.createElement('canvas');el.width=w;el.height=h
 fn(el.getContext('2d',{willReadFrequently:true}),w,h)
 let t=new T.CanvasTexture(el);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8
 if(!linear)t.colorSpace=T.SRGBColorSpace
 return t
}
// The bright panes opposite the gallery are reflected in polished hardware.
// Static environment: no extra camera pass when moving or opening an album.
let reflection
function windowLight(){
 if(reflection)return reflection
 reflection=surface(512,256,(c,w,h)=>{
 let bg=c.createLinearGradient(0,0,0,h)
 for(let [k,tint] of [[0,'#e9c18a'],[.32,'#ae8762'],[.43,'#604532'],[.59,'#342112'],[.78,'#8f5431'],[1,'#9c7542']])bg.addColorStop(k,tint)
 c.fillStyle=bg;c.fillRect(0,0,w,h)
 c.fillStyle='#fffdf2'
 for(let i=0;i<4;i++)for(let j=0;j<3;j++)c.fillRect(198+i*30,87+j*25,28,23)
 c.fillStyle='#efb059';c.fillRect(99,80,7,48);c.fillRect(400,29,17,9)
 })
 reflection.mapping=T.EquirectangularReflectionMapping
 return reflection
}
// Compute the slope of each source texture once in texel space. Sampling
// a mip-filtered normal avoids unstable screen derivatives at grazing angles.
const normalCache=new WeakMap()
function normalFor(map){
 if(normalCache.has(map))return normalCache.get(map)
 const el=map.image,w=el.width,h=el.height
 const data=el.getContext('2d').getImageData(0,0,w,h).data
 const out=new Uint8Array(w*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const k=4*(x+w*y)
 const dx=(data[x?k-4:k]-data[x<w-1?k+4:k])/150
 const dy=(data[y<h-1?k+4*w:k]-data[y?k-4*w:k])/150
 const inv=127/Math.sqrt(dx*dx+dy*dy+1)
 out[k]=Math.round(128+inv*dx);out[k+1]=Math.round(128+inv*dy);out[k+2]=Math.round(128+inv);out[k+3]=255
 }
 const tex=new T.DataTexture(out,w,h)
 tex.flipY=true;tex.generateMipmaps=true;tex.magFilter=T.LinearFilter
 tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=4
 tex.wrapS=map.wrapS;tex.wrapT=map.wrapT;tex.repeat.copy(map.repeat)
 tex.needsUpdate=true
 normalCache.set(map,tex)
 return tex
}
export const mat=(color,roughness=.6,metalness=0,opts={})=>{
 const m=new T.MeshStandardMaterial({color,roughness,metalness,...opts})
 if(m.bumpMap?.image?.getContext){
 m.normalMap=normalFor(m.bumpMap);m.normalScale.setScalar(1.9*m.bumpScale);m.bumpMap=null
 }
 if(metalness>.26||roughness<.35){
 m.envMap=windowLight();m.envMapIntensity=opts.envMapIntensity??(metalness>.26?.73:.39)
 }
 return m
}
export function put(p,o,x,y,z){p.add(o);o.position.set(x,y,z);return o}
export function group(p,x=0,y=0,z=0,ry=0){let g=put(p,new T.Group(),x,y,z);g.rotation.y=ry;return g}
export function mesh(p,g,m,x=0,y=0,z=0){let o=put(p,new T.Mesh(g,m),x,y,z);o.castShadow=o.receiveShadow=true;return o}
export function box(p,x,y,z,w,h,d,m,r=0){
 r=Math.max(0,Math.min(r,.499*w,.499*h,.499*d))
 let n=r?5:1,g=new T.BoxGeometry(w,h,d,n,n,n)
 if(r){
 let pos=g.attributes.position,nor=g.attributes.normal,a=V(),b=V(),lim=V(w/2-r,h/2-r,d/2-r)
 for(let i=0;i<pos.count;i++){
 a.fromBufferAttribute(pos,i)
 for(let j=0;j<3;j++){
 let q=a.getComponent(j),l=lim.getComponent(j),s=Math.sign(q),f=Math.round((1-Math.abs(q)/(l+r))*2.5)
 b.setComponent(j,s*l);a.setComponent(j,s*(l+r*(1-f/2)))
 }
 a.sub(b).normalize();nor.setXYZ(i,a.x,a.y,a.z);a.multiplyScalar(r).add(b);pos.setXYZ(i,a.x,a.y,a.z)
 let face=Math.floor(i/36),u=[a.x/w,a.y/h,a.z/d]
 let st=[[-u[2],u[1]],[u[2],u[1]],[u[0],-u[2]],[u[0],u[2]],[u[0],u[1]],[-u[0],u[1]]][face]
 g.attributes.uv.setXY(i,st[0]+.5,st[1]+.5)
 }}
 // Use real dimensions for all six faces. Deterministic board offsets
 // preserve grain scale across long planks, stiles and little drawer edges.
 const style=m.userData.finish
 if(style){
 const {uv}=g.attributes,axes=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]]
 const phase=Math.sin(x*12.72+y*1.32+z*7.74+w*1.48+d*2.1)
 const offset=Math.cos(z*5.57-x*8.32+y*4.92+h)
 for(let i=0;i<uv.count;i++){
 const face=Math.floor(i/((n+1)**2))
 const [a,b]=axes[face]
 const vertical=style.wood&&(face!==2&&face!==3?style.vertical||b>a*1.7:b>a)
 let u=uv.getX(i)*a,v=uv.getY(i)*b
 if(vertical)[u,v]=[v,-u]
 uv.setXY(i,phase*.47+u/style.length,offset*.44+v/style.width)
 }
 }
 return mesh(p,g,m,x,y,z)
}
export function cyl(p,x,y,z,r,h,m,axis='y',rb=r,n=36){
 let o=mesh(p,new T.CylinderGeometry(r,rb,h,n),m,x,y,z)
 if(axis==='z')o.rotation.x=pi/2;if(axis==='x')o.rotation.z=-pi/2;return o
}
export function ring(p,x,y,z,r,t,m,axis='z'){
 let o=mesh(p,new T.TorusGeometry(r,t,7,64),m,x,y,z)
 if(axis==='y')o.rotation.x=-pi/2;if(axis==='x')o.rotation.y=pi/2;return o
}
export function ball(p,x,y,z,w,h,d,m,n=20){
 let o=mesh(p,new T.SphereGeometry(1,n,Math.max(6,n/2|0)),m,x,y,z);o.scale.set(w,h,d);return o
}
export function lathe(p,x,y,z,points,m,n=144){
 return mesh(p,new T.LatheGeometry(points.map(a=>new T.Vector2(...a)),n),m,x,y,z)
}
export function tube(p,points,r,m,n=48,k=10){
 let path=new T.CatmullRomCurve3(points.map(a=>V(...a)))
 return mesh(p,new T.TubeGeometry(path,n,r,k),m)
}
export function plane(p,x,y,z,w,h,m,rx=0){
 let o=mesh(p,new T.PlaneGeometry(w,h),m,x,y,z);o.rotation.x=rx;o.castShadow=false;return o
}
export function label(p,x,y,z,w,h,draw,rx=0,c='#fff',metal=0){
 let map=surface(1024,Math.max(64,Math.round(1024*h/w)),draw)
 let m=mat(c,.46,metal,{map,transparent:true,depthWrite:false})
 return plane(p,x,y,z,w,h,m,rx)
}
export function texture(w,h,fn){
 return surface(w,h,(c,w,h)=>{
 let a=c.createImageData(w,h),d=a.data,k=0
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
 const f=fn(i/w,j/h,i,j);d[k++]=f;d[k++]=f;d[k++]=f;d[k++]=255
 }c.putImageData(a,0,0)
 },true)
}
let rand=Float32Array.from({length:65536},()=>rnd()-.5)
export function noise(x,y){
 let ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy
 u=u*u*(3-2*u);v=v*v*(3-2*v)
 let i=ix&255,j=(ix+1)&255,k=(iy&255)<<8,l=((iy+1)&255)<<8
 return (rand[k+i]*(1-u)+rand[k+j]*u)*(1-v)+(rand[l+i]*(1-u)+rand[l+j]*u)*v
}
const shadowTex=new Map()
export function ao(p,x,y,z,w,h,opacity,shape=2){
 const map=shadowTex.get(shape)||surface(256,256,(c,w,h)=>{
 let a=c.createImageData(w,h)
 for(let i=0;i<w*h;i++){
 let x=(i%256-128)/128,y=(Math.floor(i/256)-128)/128
 const r=Math.pow(Math.abs(x)**shape+Math.abs(y)**shape,1/shape)
 a.data[4*i+3]=255*Math.max(0,1-r*r)**2
 }c.putImageData(a,0,0)
 })
 shadowTex.set(shape,map);let o=plane(p,x,y,z,w,h,new T.MeshBasicMaterial({color:0x130906,map,transparent:true,opacity,depthWrite:false}),-pi/2)
 o.receiveShadow=false;return o
}
