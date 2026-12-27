import {side} from './film-pairs.js'
import {screenCenter} from './projector.js'
import {T,scene,V,group,box,plane,surface,pi} from './base.js'
import {drawCurtains} from './space.js'
import {projector} from './objects.js'
import props from './props.json'
import early from './web/early.webp'
import late from './web/late.webp'
import extras from './web/extras.webp'
import signature from './ink.webp'

// Sample illustrations belong only to the built-in rows. A new keepsake
// always shows its own model, uploaded photograph, or written page.
const samples={
 m6:[early,0],m4:[early,1],m7:[early,2],m5:[early,3],m8:[early,4],m1:[early,5],
 m9:[late,0],m2:[late,1],m0:[late,2],m3:[late,3],mug:[extras,0],globe:[extras,1],
 house:[extras,2],n0:[extras,3],n1:[extras,4],n2:[extras,5]
}
const stills=new Map()
function image(src){
 if(!stills.has(src)){
  const im=new Image()
  im.src=src
  stills.set(src,im.decode().then(()=>im).catch(()=>null))
 }
 return stills.get(src)
}
export function still(m){
 if(m.kind==='photo')return m.image
 if(m.kind==='item'&&m.preview)return m.preview
 if(m.sample&&Object.hasOwn(samples,m.id)){
  const [src,i]=samples[m.id]
  // Share the compressed atlas in memory, without copying it into the save.
  if(!stills.has(m.id))stills.set(m.id,image(src).then(im=>{
   if(!im)return ''
   const c=document.createElement('canvas'),w=im.width/3,h=im.height/2
   c.width=w-8;c.height=h-8
   c.getContext('2d').drawImage(im,w*(i%3)+4,h*Math.floor(i/3)+4,w-8,h-8,0,0,c.width,c.height)
   return c.toDataURL('image/jpeg',.94)
  }))
  return stills.get(m.id)
 }
 return m.kind==='item'?props[m.key]:''
}
function type(c,size,bold=false){
 c.font=(bold?'600 ':'')+size+'px "Songti SC","STSong","Noto Serif CJK SC",serif'
}
function lines(c,text,x,y,w,leading,count){
 let line='',row=1
 const chars=Array.from((text||'').slice(0,850).replace(/\s+/g,' ').trim())
 for(let i=0;i<chars.length;i++){
  if(c.measureText(line+chars[i]).width>w&&!/[，。、；！？」：”’）]/.test(chars[i])){
   if(row===count){line=line.slice(0,-1)+'…';break}
   c.fillText(line,x,y,w);line='';y+=leading;row++
  }
  line+=chars[i]
 }
 if(line)c.fillText(line,x,y,w)
}
const cut=(s,n)=>Array.from(s||'').length>n?Array.from(s).slice(0,n-1).join('')+'…':s
function photo(c,im,m,x,y,w,h){
 c.save()
 c.fillStyle='#2c1d16';c.fillRect(x,y,w,h)
 if(im){
  const contain=m.kind==='photo'||!m.sample
  const s=(contain?Math.min:Math.max)(w/im.width,h/im.height)*(!m.sample&&m.kind==='item'?.82:1)
  c.beginPath();c.rect(x,y,w,h);c.clip()
  if(m.kind==='item'&&!m.sample){c.fillStyle='#dbb582';c.fillRect(x,y,w,h)}
  c.drawImage(im,x+(w-im.width*s)/2,y+(h-im.height*s)/2,im.width*s,im.height*s)
 }else{
  c.fillStyle='#74412a';c.fillRect(x,y,w,h)
  c.strokeStyle='#bea270';c.lineWidth=3;c.strokeRect(x+21,y+21,w-42,h-42)
  c.textAlign='center';c.fillStyle='#f8e3b8'
  type(c,37);c.fillText(m.type==='letters'?'手 写 信':'日 记',x+w/2,y+h*.27)
  type(c,62,true);c.fillText(cut(m.title,10),x+w/2,y+h*.58,w-86)
 }
 c.restore()
}
function picture(canvas,tall,m,index,total,im,ink){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 c.save()
 c.scale(w/(tall?960:1728),h/(tall?1360:960))
 const W=tall?960:1728,H=tall?1360:960
 const glow=c.createRadialGradient(W*.51,H*.49,110,W*.5,H*.48,W*.74)
 glow.addColorStop(0,'#fff0d0');glow.addColorStop(.58,'#f5debb');glow.addColorStop(1,'#c6a074')
 c.fillStyle=glow;c.fillRect(0,0,W,H)
 const title=(x,y,w)=>{
  if(ink)c.drawImage(ink,x,y,w,w/3)
  else{type(c,70,true);c.fillStyle='#481b0c';c.fillText('我爱你',x,y+82)}
 }
 c.fillStyle='#3c251a'
 if(m?.kind==='opening'){
  const mid=W*.5,span=W*.82
  c.textAlign='center'
  c.fillStyle='#834a2d';type(c,34)
  c.fillText('私 人 放 映',mid,H*.2)
  c.fillStyle='#422215';type(c,tall?68:82,true)
  const size=c.measureText(m.title).width
  if(size>span){
   type(c,tall?43:62,true)
   lines(c,m.title,mid,H*.37,span,tall?64:80,2)
  }else c.fillText(m.title,mid,H*.41,span)
  c.fillStyle='#ad6842'
  c.fillRect(mid-68,H*.53,136,3)
  type(c,tall?45:49)
  c.fillStyle='#4f2b1a'
  lines(c,m.story||'我身上有你爱过的痕迹',mid,H*.65,span,tall?69:80,tall?5:3)
 }else if(m?.dedication){
  const mid=W*.5,span=W*.81
  c.textAlign='center';type(c,52,true);c.fillText('致 '+m.who,mid,H*.19,span)
  c.textAlign='left';type(c,tall?49:54,true)
  const len=c.measureText(m.story).width
  const rows=Math.max(1,Math.ceil(len/span))
  lines(c,m.story,(W-Math.min(span,len))*.5,H*.48-(rows-1)*40,span,tall?80:89,tall?5:3)
  title(mid-216,H*.70,432)
 }else if(!m||m.kind==='ending'){
  const mid=W*.5
  c.textAlign='center'
  type(c,tall?43:46);c.fillText((m?.who?cut(m.who,10)+'，':'')+'你做过的小事，我都记得。',mid,H*.25,W*.88)
  title(mid-316,H*.35,632)
  type(c,48);c.fillText('我身上有你爱过的痕迹',mid,H*.78)
 }else{
  const ly=tall?91:134,lx=tall?70:73,lw=tall?820:764,lh=tall?469:617
  c.save()
  c.translate(lx+lw*.5,ly+lh*.5)
  c.rotate(tall?-.012:-.032)
  c.translate(-lw*.5,-lh*.5)
  c.shadowColor='#54290755';c.shadowOffsetY=8;c.shadowBlur=21
  c.fillStyle='#fff9e9';c.fillRect(-17,-18,lw+34,lh+(tall?97:115))
  c.shadowColor='transparent'
  photo(c,im,m,0,0,lw,lh)
  c.fillStyle='#69402b'
  c.font='italic 40px Georgia';c.fillText(m.when.replace('-','  /  '),16,lh+(tall?56:66))
  c.textAlign='right';type(c,tall?35:36)
  c.fillText(cut(m.title,12),lw-15,lh+(tall?56:66),lw-276)
  c.restore()
  const x=tall?64:933,y=tall?718:129,bw=tall?832:714
  c.fillStyle='#6d4027';type(c,41,true)
  const pair=m[side]
  const address=pair?pair.label+' · '+cut(pair.author,7):m.who?(m.who==='自己'?'致那时的自己':'致 '+cut(m.who,10)):'致记忆里的你'
  c.fillText(address,x,y+59,bw)
  c.strokeStyle='#9c684c92';c.lineWidth=2
  c.beginPath();c.moveTo(x,y+104);c.lineTo(x+bw,y+104);c.stroke()
  c.fillStyle='#301c13';type(c,45,true)
  lines(c,m.story||(!m.now?'我还留着「'+m.title+'」。':''),x,y+184,bw,tall?64:68,m.now?(tall?3:4):(tall?6:7))
  if(m.now){
   c.fillStyle='#8a3921'
   type(c,42,true)
   lines(c,m.now,x,y+(tall?410:500),bw,tall?60:66,3)
  }
  c.font='28px Georgia';c.fillStyle='#784d32'
  c.textAlign='right'
  c.fillText(String(index+1).padStart(2,'0')+'   /   '+String(total).padStart(2,'0'),W-62,H-35)
 }
 c.restore()
}

// Rasterise the same cards the projector uses. A downloaded film gets only
// these individual JPEGs, never a source atlas, room save, or account data.
export async function printFrame(m,index,total){
 const [src,ink]=await Promise.all([still(m),image(signature)])
 let im
 if(src){
  im=new Image();im.src=src
  await im.decode()
 }
 const sheet=document.createElement('canvas')
 sheet.width=1728;sheet.height=960
 picture(sheet,false,m,index,total,im,ink)
 const jpeg=sheet.toDataURL('image/jpeg',.88)
 sheet.width=sheet.height=1
 if(!jpeg.startsWith('data:image/jpeg;base64,'))throw Error('无法制作胶片')
 return jpeg
}

// The projector's aperture and the four corners of the screen bound the
// scattering volume. A few fine, slowly drifting particles catch the light.
function optics(){
 const {lens}=projector,root=group(scene)
 const beam=new T.BufferGeometry(),verts=[],coords=[]
 const corners=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]
 for(let i=0;i<4;i++){
  verts.push(0,0,0,...corners[i],1,...corners[(i+1)%4],1)
  coords.push(.5,0,0,1,1,1)
 }
 beam.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 beam.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
 const u={aperture:{value:lens},end:{value:V(screenCenter.x,screenCenter.y,screenCenter.z)},extent:{value:new T.Vector2()},power:{value:0},time:{value:0}}
 const params={uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}
 const path='uniform vec3 aperture,end;uniform vec2 extent;uniform float time;'
 const cone=new T.Mesh(beam,new T.ShaderMaterial({...params,
  vertexShader:path+'varying vec2 v;void main(){v=uv;vec3 p=mix(aperture,end,position.z)+vec3(position.xy*extent,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
  fragmentShader:'uniform float power;varying vec2 v;void main(){float k=pow(1.-v.y,3.);gl_FragColor=vec4(1.,.81,.46,power*k*(.019+.067*pow(1.-v.y,9.)));}'
 }))
 const dust=new T.BufferGeometry(),pts=Float32Array.from({length:630},()=>Math.random()-.5)
 dust.setAttribute('position',new T.BufferAttribute(pts,3))
 const motes=new T.Points(dust,new T.ShaderMaterial({...params,
  vertexShader:path+'varying float a;void main(){float t=.5+position.z*.87;vec2 xy=position.xy*.89+.018*vec2(sin(time+position.y*80.),cos(time*.73+position.x*20.));vec3 p=mix(aperture,end,t)+vec3(xy*extent*t,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);gl_PointSize=1.7+1.3*sin(900.*position.x);a=(.57+.4*sin(time*1.4+t*63.))*(1.-t);}',
  fragmentShader:'uniform float power;varying float a;void main(){gl_FragColor=vec4(1.,.8,.51,power*a*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5))));}'
 }))
 cone.frustumCulled=motes.frustumCulled=false
 root.add(cone,motes)
 return (w,h,light,time)=>{
  root.visible=light>0;u.extent.value.set(w,h);u.power.value=light;u.time.value=time
 }
}
export function screen(wake){
 const gate=group(scene,screenCenter.x,screenCenter.y,screenCenter.z)
 const roll=group(gate)
 const dark=new T.MeshBasicMaterial({color:0x251b15})
 const tex=surface(1728,960,()=>{})
 tex.anisotropy=2;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping
 const paper=new T.MeshBasicMaterial({map:tex})
 plane(roll,0,0,0,1,1,paper)
 const frame=box(gate,0,0,-1,1,1,1.4,dark)
 const rod=box(gate,0,0,1,1,2.9,2.7,dark)
 const beam=optics()
 gate.visible=false
 let width=326,height=181,tall=false,serial=0,showing
 function expose(...args){
  showing=args
  const [m,index,total]=args,key=++serial
  Promise.all([m?still(m):'',image(signature)]).then(async ([src,ink])=>{
   if(key!==serial)return
   let im
   if(src){
    im=new Image();im.src=src
    try{await im.decode()}catch{im=null}
   }
   if(key!==serial)return
   picture(tex.image,tall,m,index,total,im,ink)
   tex.needsUpdate=true;wake()
  })
 }
 function fit(cam){
  const a=cam.aspect,portrait=a<1.03
  if(tall!==portrait){
   tall=portrait
   // Keep texture allocation constant and change only the drawing transform.
   if(showing)expose(...showing)
  }
  height=tall?191:181
  width=tall?135:326
  const depth=tall?320:459
  const span=Math.max(height/(tall?.55:.605),width/(a*(tall?.918:.83)))
  const y=screenCenter.y-span*(tall?.154:.16)
  const offset=tall?0:Math.min(13,Math.max(0,1.96-a)*28)
  cam.position.set(screenCenter.x-offset,y,depth+screenCenter.z)
  cam.rotation.set(0,-Math.atan(offset/depth),0,'YXZ')
  cam.fov=2*Math.atan(span/(2*depth))*180/pi
  // Actual rolled projection area in viewport coordinates.
  return [width/(span*a),height/span,tall?.346:.34]
 }
 function draw(t,angle,light,time){
  gate.visible=t>0
  drawCurtains(t)
  beam(width,height,light,time)
  projector.update(angle,light)
  if(!t)return
  const h=Math.max(.001,height*t),y=(height-h)/2
  frame.scale.set(width+7,h+5,1);frame.position.y=y
  roll.scale.set(width,h,1);roll.position.y=y
  tex.repeat.y=t;tex.offset.y=1-t
  rod.scale.x=width+11;rod.position.y=height/2-h-2
  paper.color.setScalar(.048+light*.70)
 }
 return {fit,expose,draw,clear(){showing=null;serial++;draw(0,0,0,0)}}
}
