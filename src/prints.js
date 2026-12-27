import {T,V,scene,rnd,noise,tau,pi,mat,surface,texture,mesh,group,plane,box,ao} from './base.js'
// Gelatin print paper, emulsion, and two little seascapes
export function landscape(idx){
 return surface(896,1024,(c,w,h)=>{
 c.fillStyle='#ece6d9';c.fillRect(0,0,w,h)
 c.save();c.translate(46,41);c.beginPath();c.rect(0,0,804,789);c.clip()
 let sky=c.createLinearGradient(0,0,0,480)
 sky.addColorStop(0,idx?'#496177':'#45687b');sky.addColorStop(.42,idx?'#91a4a5':'#81a5a6');sky.addColorStop(.91,idx?'#ebb186':'#f4d39b');sky.addColorStop(1,'#f7ddb2')
 c.fillStyle=sky;c.fillRect(0,0,804,480)
 for(let i=0;i<1800;i++){
 let x=rnd()*804,y=60+rnd()*335
 c.fillStyle='rgba(255,235,217,.08)'
 if(noise(x*.006,y*.019)+noise(x*.016,y*.05)*.39<.13)continue
 c.beginPath();c.ellipse(x,y,12+rnd()*58,1+rnd()*7,0,0,tau);c.fill()
 }
 const sun=c.createRadialGradient(503,355,28,503,355,153);sun.addColorStop(0,'#fff7cd');sun.addColorStop(.05,'#ffcd8088');sun.addColorStop(1,'#ffd37500');c.fillStyle=sun;c.fillRect(0,0,804,480)
 let water=c.createLinearGradient(0,470,0,800);water.addColorStop(0,'#9aada6');water.addColorStop(.39,'#527e87');water.addColorStop(1,'#193b48')
 c.fillStyle=water;c.fillRect(0,470,804,330)
 for(let i=0;i<8000;i++){
 let x=rnd()*804,y=rnd()*326
 c.globalAlpha=rnd()*.53;c.fillStyle=Math.abs(x-503)<rnd()**2*(54+y*.47)?'#ffdfa9':(i%2?'#d7dad1':'#203f4d')
 c.fillRect(x,470+y,rnd()*(12+y/12),.37+rnd()*(1.4+y/155))
 }
 c.globalAlpha=1
 for(let i=0;i<4;i++){
 c.fillStyle=['#948778','#617176','#304d54','#142d34'][i]
 for(let x=0;x<804;x++){
 let a=i%2?804-x:x,l=[770,581,414,257][i],y=470+i**2*8,b=(1-a/l)*(116+noise(a/88,i+5)*128+noise(a/30,i*9)*48+noise(a/7,i*8)*22+14*rnd()+24*i)
 if(b>0)c.fillRect(x,y-b,1.2,b+3*rnd())
 }}
 c.fillStyle='#313634'
 for(let i=0;i<6;i++){
 let x=rnd()*230+235,y=146+rnd()*130,s=8+rnd()*13
 c.beginPath();c.moveTo(x-s,y-s*.35);c.quadraticCurveTo(x-s*.35,y-s*.34,x,y);c.quadraticCurveTo(x+s*.35,y-s*.44,x+s,y-s*.53);c.lineTo(x,y+4);c.fill()
 }
 if(!idx){
 c.fillStyle='#1f3939'
 for(let i=0;i<41;i++){
 let x=rnd()*513,y=723+rnd()*93,h=80+rnd()*152+(514-x)*.52
 c.fillRect(x,y-h,5,h)
 for(let j=0;j<85;j++){
 let f=rnd(),l=(.06+rnd()*.16)*f*h+4
 c.beginPath();c.moveTo(x,y-h+f*h);c.lineTo(x-l,y-h+f*h+.27*l);c.lineTo(x+rnd()*l,y-h+f*h+.39*l);c.fill()
 }}
 }
 c.restore()
 let image=c.getImageData(0,0,w,h)
 for(let j=0;j<image.data.length;j+=4){let grain=(rnd()+rnd()-1)*33;for(let i=0;i<3;i++)image.data[j+i]+=grain}
 c.putImageData(image,0,0)
 c.font='62px "Bradley Hand", "Snell Roundhand", cursive';c.fillStyle='#363638';c.translate(64,954);c.rotate(-.026);c.fillText(idx?'June, 1998':'August  17,  1997',0,0)
 })
}
export function prints(parent=scene){
 for(let i=0;i<2;i++){
 let p=group(parent,i?13.23:7.23,.051+i*.116,i?9.24:10.01,i?.24:-.32)
 let base=mat('#a4957b',.75)
 ao(p,0,-.042,.035,10.6,12.2,.77,8)
 box(p,0,0,0,8.96,.096,10.24,base,.037)
 plane(p,0,.074,0,8.96,10.24,mat('#ffffff',.41,0,{map:landscape(i),polygonOffset:true,polygonOffsetUnits:-2,polygonOffsetFactor:-.25}),-pi/2)
 }}
