import {T,V,scene,pi,tau,rnd,mat,surface,texture,noise,group,mesh,box,plane,cyl,lathe,ring,ball,tube,label,ao} from './base.js'
import {joint} from './gestures.js'
export function camera(){
 const p=group(scene,-5,0,1.72,.495)
 const grain=texture(768,512,(x,y)=>147+rnd()*66+noise(x*64,y*340)*50)
 const steel=mat('#d9d5cc',.34,.87,{bumpMap:grain,bumpScale:.001,roughnessMap:grain})
 steel.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 vPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vPoint=(modelMatrix*vec4(position,1.)).xyz;')
 s.fragmentShader='varying vec3 vPoint;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 n=inverseTransformDirection(normal,viewMatrix);
 float u=vPoint.z+49.;
 float gradient=.046+.329*exp(-pow(abs((u+8.23)*.43),2.))+.146*exp(-pow(abs((u+.9)*.68),2.));
 float gleam=.054*exp(-pow(abs((u+3.68)*1.68),2.));
 outgoingLight+=vec3(.843,.933,.97)*(gradient+gleam)*max(0.,n.z);
 #include <opaque_fragment>`)
 }
 const bright=mat('#f6f4f2',.162,.97),satin=mat('#bcb8b1',.38,.89),dark=mat('#292729',.32,.72),frame=mat('#19181a',.36,.42),black=mat('#0a0909',.52,.12),gold=mat('#d6ab69',.27,.9),red=mat('#b42d12',.28,.22)
 const leatherMap=texture(1024,512,(x,y)=>{
 let u=x*98,v=y*39,m=2,b=2
 for(let j=Math.floor(v)-1;j<=Math.floor(v)+1;j++)for(let i=Math.floor(u)-1;i<=Math.floor(u)+1;i++){
 let d=(i+.5+noise(i,j)*.94-u)**2+(j+.5+noise(j,i)*.94-v)**2
 if(d<m){b=m;m=d}else if(d<b)b=d}
 return 64+Math.min(1,(b-m)*3.4)*125+noise(u*3,v*3)*43+37*rnd()
 })
 const leather=mat('#444243',.665,.09,{map:leatherMap,bumpMap:leatherMap,bumpScale:.042,roughnessMap:leatherMap})
 const glass=mat('#1a2935',.096,.36,{envMapIntensity:1.28})
 ao(p,0,.009,.18,21,9,.52,3);ao(p,0,.015,0,16,5.7,.96,6);ao(p,.45,.01,3,8,7,.55)
 // Curved ends on the pressed metal case
 function casePart(y,h,w,d,m,b=.04){
 const r=d*.43,a=w/2,c=d/2,s=new T.Shape()
 s.moveTo(-a+r,-c);s.lineTo(a-r,-c);s.quadraticCurveTo(a,-c,a,-c+r);s.lineTo(a,c-r);s.quadraticCurveTo(a,c,a-r,c);s.lineTo(-a+r,c);s.quadraticCurveTo(-a,c,-a,c-r);s.lineTo(-a,-c+r);s.quadraticCurveTo(-a,-c,-a+r,-c)
 let g=new T.ExtrudeGeometry(s,{depth:h-2*b,bevelSize:b,bevelThickness:b,bevelSegments:4,curveSegments:18})
 let uv=g.attributes.uv,pos=g.attributes.position
 for(let i=0;i<uv.count;i++)uv.setXY(i,(pos.getX(i)*(1+0.128*(pos.getY(i)+1.93))+7)/14,pos.getZ(i)/5.1)
 mesh(p,g,m,0,y+b,0).rotation.x=-pi/2
 }
 casePart(.01,.54,13.51,3.81,steel,.075)
 casePart(.54,5.42,13.39,3.72,frame)
 casePart(.64,5.20,13.52,3.87,leather)
 casePart(5.84,.15,13.5,3.86,bright,.024)
 casePart(5.99,1.94,13.52,3.83,steel,.067)
 casePart(7.93,.06,13.48,3.8,satin,.023)
 function milled(q,x,y,z,r,h,m,k=64){
 cyl(q,x,y,z,r,h,m)
 for(let i=0;i<k;i++){let a=i*tau/k
 cyl(q,x+r*Math.sin(a),y,z+r*Math.cos(a),Math.min(.045,r*2.65/k),h*.90,m,'y',Math.min(.045,r*2.65/k),7)}
 }
 function screw(q,x,y,z,r,rx=0){
 let t=group(q,x,y,z);t.rotation.x=rx;t.rotation.z=rnd()*pi
 cyl(t,0,0,0,r,.033,satin,'z',r,24);box(t,0,0,.018,r*1.6,r*.24,.009,black)
 }
 for(let i of [-1,1]){
 screw(p,i*5.06,6.24,1.99,.089);screw(p,i*3.41,7.99,-.95,.106,-pi/2)
 cyl(p,i*6.75,5.5,0,.32,.32,bright,'x')
 ring(p,i*7.02,5.5,0,.22,.07,satin)
 }
 for(let [x,r,h] of [[-4.98,1.26,.61],[4.93,1.37,.7],[1.81,.89,.52]]){
 cyl(p,x,8.08,0,r+.054,.16,frame)
 milled(p,x,8.14+h*.5,0,r,h,steel,Math.floor(54*r))
 let u=8.14+h
 cyl(p,x,u,0,r,.075,satin,'y',r+.025)
 ring(p,x,u+.04,0,r-.099,.019,bright,'y')
 if(x<0){
 cyl(p,x,u+.052,0,.92,.065,frame)
 box(p,x,u+.138,0,2.03,.135,.44,steel,.056);screw(p,x-.74,u+.22,0,.122,-pi/2)
 }else{
 cyl(p,x,u+.042,0,r*.81,.033,dark)
 label(p,x,u+.065,0,2*r,2*r,(c,w,h)=>{
 c.translate(512,512);c.fillStyle='white';c.textAlign='center';c.font='bold 74px Arial'
 for(let t of ['B','1','2','4','8','15','30','60','125','250','500','1000']){
 c.fillStyle=t==='60'?'#ff7850':'#eee';c.fillText(t,0,-284);c.fillRect(-4,-400,8,26);c.rotate(pi/6)}
 },-pi/2)
 const button=group(p,x,u,0)
 cyl(button,0,.08,0,r*.35,.126,bright);cyl(button,0,.18,0,r*.30,.094,steel)
 if(x<2){cyl(button,0,.225,0,.13,.01,black);joint(button,'shutter')}
 }}
 // Shoe, film advance lever, rangefinder windows
 box(p,-.7,8.055,.05,2.21,.17,2.1,dark,.04)
 for(let i of [-1,1])box(p,-.7+i*.92,8.18,.05,.39,.21,2.18,bright,.03)
 box(p,-.7,8.15,0,1.34,.08,1.92,steel)
 let lever=group(p,4.9,8.09,0,2.48);box(lever,1.57,.04,0,3.54,.18,.49,steel,.07);box(lever,3.14,.07,0,1.36,.33,.71,frame,.14)
 joint(lever,'wind')
 for(let [x,w,h] of [[-4.01,1.88,1.39],[-1.92,1.75,1.22],[1.28,1.12,.93]]){
 box(p,x,6.99,1.97,w,.001+h,.19,satin,.085);box(p,x,6.99,2.062,w-.089,h-.09,.092,frame,.044)
 box(p,x,6.99,2.11,w-.22,h-.25,.051,x===-1.92?steel:glass,.024)
 if(x===-1.92)for(let i=0;i<25;i++)box(p,x-.738+i*.0615,6.99,2.145,.026,.94,.027,bright)
 else{
 box(p,x-.07,7,2.14,w*.5,h*.51,.025,glass)
 box(p,x-.19,7.22,2.158,w*.22,.057,.012,mat('#697577',.19,.35))
 }}
 label(p,3.68,6.99,1.986,2.82,1.54,(c,w,h)=>{
 c.textAlign='center';c.font='italic bold 330px Georgia,serif';c.fillText('Luma',w/2,306)
 c.font='bold 82px Arial';c.fillText('M   •   3 5',w/2,454)
 })
 label(p,-2.69,8.001,.35,1.52,.55,(c,w,h)=>{c.textAlign='center';c.font='130px monospace';c.fillText('No. 723108',w/2,240)},-pi/2)
 cyl(p,4.02,4.91,2,.41,.19,satin,'z');cyl(p,4.02,4.91,2.12,.323,.14,red,'z')
 cyl(p,-3.85,3.22,2,.27,.22,bright,'z')
 box(p,-4.01,2.62,2.15,.33,1.56,.26,steel,.1).rotation.z=-.28
 // Lens mount, focus collar and aperture rings, front facing +Z
 const l=group(p,.24,3.65,1.93)
 function barrel(z,r,h,m){cyl(l,0,0,z,r,h,m,'z',r,144)}
 let n=group(l);n.rotation.x=pi/2
 barrel(.12,3.28,.39,satin);barrel(.33,3.21,.12,bright)
 for(let i=0;i<6;i++)screw(l,3.04*Math.cos(i*pi/3),3.04*Math.sin(i*pi/3),.397,.096)
 barrel(.52,2.93,.42,black);barrel(.71,2.96,.22,steel);barrel(.97,2.79,.33,dark)
 barrel(1.28,2.78,.42,frame);ring(l,0,0,1.092,2.775,.037,bright)
 function scale(z,r,h,letters){
 let map=surface(2048,80,(c,w,h)=>{
 c.fillStyle='#171617';c.fillRect(0,0,w,h);c.font='bold 38px Arial';c.textAlign='center'
 for(let i=0;i<letters.length;i++){
 c.fillStyle=i%5==0?'#faba41':'#f6f0dd';let x=(i+.5)*w/letters.length
 c.fillText(letters[i],x,46);c.fillRect(x-1,54,3,23)
 }})
 const dial=mesh(n,new T.CylinderGeometry(r,r,h,144,1,true),mat('#ffffff',.42,.23,{map}),0,z,0)
 dial.rotation.y=-pi/2
 if(z<2)joint(dial,'focusRing')
 }
 scale(1.27,2.798,.49,'1 1.2 1.5 2 2.5 3 5 10 ∞ 22 16 8 4 • 4 8 16 22 0.7 0.8'.split(' '))
 barrel(1.98,2.87,.99,black)
 for(let i=0;i<88;i++){
 let a=i*tau/88
 box(l,2.881*Math.sin(a),2.881*Math.cos(a),1.98,.108,.145,.897,frame,.033).rotation.z=-a
 }
 barrel(2.54,2.86,.19,dark);ring(l,0,0,2.62,2.841,.027,bright);barrel(2.92,2.74,.62,frame)
 scale(2.947,2.76,.56,'2 2.8 4 5.6 8 11 16 22 • 2 2.8 4 5.6 8 11 16 22 •'.split(' '))
 milled(n,0,3.38,0,2.77,.36,dark,152)
 barrel(3.59,2.825,.14,frame);ring(l,0,0,3.657,2.79,.037,steel)
 barrel(3.684,2.716,.073,black)
 for(let i=0;i<4;i++)ring(l,0,0,3.726,2.68-i*.051,.019,dark)
 label(l,0,0,3.735,5.1,5.1,(c,w,h)=>{
 c.translate(512,512);c.textAlign='center';c.fillStyle='#efe7d9';c.font='bold 52px Arial'
 function arc(s,start,step,y){c.save();c.rotate(start-step*(s.length-1)/2);for(let a of s){c.fillText(a,0,y);c.rotate(step)}c.restore()}
 arc('L U M A   •   O P T I C A L',0,.065,-403);arc('1 : 2   f = 5 0 m m',0,-.078,439);arc('392746',-pi/2,.08,-410);arc('Ø 46',pi/2,.08,-410)
 })
 for(let i=0;i<6;i++)ring(l,0,0,3.736+i*.004,1.904-i*.064,.036,i%2?black:frame)
 const map=surface(768,768,(c,w,h)=>{
 c.translate(384,384)
 let g=c.createRadialGradient(0,0,36,0,0,389)
 ;['#03040a','#1e162c','#173838','#0a121e','#241431','#111119','#192429','#050509'].forEach((v,i)=>g.addColorStop(i/7,v))
 c.fillStyle=g;c.fillRect(-384,-384,w,h)
 for(let i=0;i<30;i++){c.strokeStyle='rgba(160,175,204,.12)';c.lineWidth=rnd()*4;c.beginPath();c.arc(0,0,155+222*rnd(),0,tau);c.stroke()}
 c.save();c.rotate(-.37)
 for(let [x,y,r,f] of [[-144,-172,1,'#bbf7ed'],[-58,-77,.35,'#e499ff'],[135,168,-.51,'#c58d5a'],[194,192,-.79,'#724b94']]){
 c.save();c.translate(x,y);c.scale(r,r);c.fillStyle=f;c.globalAlpha=.82
 for(let i=-1;i<2;i++)for(let j=-1;j<1;j++){c.beginPath();c.roundRect(i*47,j*71,39,64,7);c.fill()}
 c.restore()}c.restore()
 let glow=c.createRadialGradient(-120,-156,19,-120,-156,221)
 glow.addColorStop(0,'#54c4bd64');glow.addColorStop(1,'#377b9200');c.fillStyle=glow;c.fillRect(-384,-384,w,h)
 c.lineWidth=8;c.strokeStyle='#776b9c8c';c.beginPath();c.arc(0,0,316,3.3,4.4);c.stroke()
 c.strokeStyle='#ff7a3e5c';c.beginPath();c.arc(0,0,279,.58,1.41);c.stroke()
 c.fillStyle='#ffffff';c.beginPath();c.arc(-106,-171,8,0,tau);c.fill()
 })
 const lens=mat('white',.087,.16,{map,envMapIntensity:.72})
 const geo=new T.SphereGeometry(2.22,112,48,0,tau,0,.827)
 geo.rotateX(pi/2);let pos=geo.attributes.position,uv=geo.attributes.uv
 for(let i=0;i<pos.count;i++)uv.setXY(i,.5+pos.getX(i)/3.26,.5+pos.getY(i)/3.26)
 mesh(l,geo,lens,0,0,3.364).scale.z=.251
 // Leather wrist strap
 const strap=mat('#4a2416',.62,.02,{bumpMap:leatherMap,bumpScale:.02})
 ring(p,-7.4,5.45,0,.4,.062,bright,'x').rotation.y=1.06
 const path=new T.CatmullRomCurve3([[-7.35,5.43,.24],[-7.86,5.08,.35],[-8.5,2.14,.96],[-9.43,.3,1.65],[-10.44,.127,3.19],[-10.36,.14,5.01],[-8.37,.147,6.38],[-4.41,.15,7.09],[-2,.134,8.7],[-4,.134,12.5],[-10,.14,17]].map(a=>V(...a)))
 let edges=[[],[]],verts=[],idx=[]
 for(let i=0;i<=140;i++){
 let t=i/140,a=path.getPoint(t),d=path.getTangent(t),b=V(0,1,0).cross(d).normalize(),up=d.clone().cross(b).normalize()
 for(let j=0;j<4;j++){
 let pt=a.clone().addScaledVector(b,(j===0||j===3?-.53:.53)).addScaledVector(up,j<2?.093:-.093)
 verts.push(...pt.toArray());if(j<2)edges[j].push(pt.clone().addScaledVector(b,j===0?.084:-.084).toArray())
 if(i<140){let k=i*4+j,q=i*4+(j+1)%4;idx.push(k,k+4,q,q,k+4,q+4)}
 }}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();strap.side=T.DoubleSide;mesh(p,g,strap)
 for(let edge of edges){for(let i=1;i<139;i+=2)tube(p,[edge[i],edge[i+1]],.018,matThread,2,5)}
}
const matThread=mat('#af8455')
