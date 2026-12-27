import {T,V,scene,pi,tau,rnd,mat,surface,texture,noise,group,mesh,box,plane,cyl,lathe,ring,ball,tube,label,ao} from './base.js'
export function grain(x,y){
 // Quarter-sawn timber with slower growth bands, narrow latewood,
 // occasional eyes and fine pores running along the fibres.
 let s=x*8,t=y*7
 t+=noise(s*.67,t*.48)*.32+.09*Math.sin(s*1.8+t*.9)
 t+=.065*noise(s*2,t*2)+.012*noise(s*6,t*12)
 const dx=(x-.36)*6.4,dy=(y-.63)*16,eye=dx*dx+dy*dy
 t+=dy*.43/(.46+eye)+.035*Math.sin(1.38*s+3.2*t)
 const curl=3.2*noise(s*.5,t*4.1)
 const band=.5+.5*Math.sin(43*t+curl+noise(s*2,t*18)*.6)
 const pores=Math.max(0,noise(s*24,t*140)-.195)
 const fibre=noise(s*4.4,t*85)*32+noise(s*11,t*167)*25
 return 136+48*noise(s*.47,t*1.65)+44*noise(s*.38,t*6)+21*noise(s*.9,t*23)+fibre-205*pores+25*(rnd()-.5)-18*band**7-63*Math.exp(-14*eye)

}
export function mug(){
 const p=group(scene,7.22,0,-1.24,.18)
 ao(p,0,.01,0,13,11,.52);ao(p,0,.023,0,7.7,7.7,.97)
 const map=surface(1536,1024,(c,w,h)=>{
 c.fillStyle='#dac7a0';c.fillRect(0,0,w,h)
 for(let i=0;i<16800;i++){
 let r=.23+Math.pow(rnd(),7)*3.2
 c.fillStyle=['#794732','#904e1c','#583f2a'][i%3];c.globalAlpha=.1+.75*rnd()
 c.beginPath();c.ellipse(rnd()*w,rnd()*h,r,r*.83,rnd()*tau,0,tau);c.fill()
 }
 })
 const bump=texture(512,256,(x,y)=>123+noise(64*x,37*y)*39+noise(x*16,y*47)*32+Math.sin(y*445)*6+12*rnd())
 const glaze=mat('#ebf2f3',.149,0,{map,bumpMap:bump,bumpScale:.041})
 glaze.onBeforeCompile=s=>{
 s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>', `
 vec3 ref=normalize(inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix));
 vec3 N=inverseTransformDirection(normal,viewMatrix);
 float u=ref.x, v=ref.y+.378;
 float stripe=(1.-smoothstep(.06,.133,abs(u+.691)))*(1.-smoothstep(.13,.23,abs(v-.028)));
 float bar=(1.-smoothstep(.014,.062,abs(u+.44)))*(1.-smoothstep(.08,.21,abs(v+.01)));
 float line=(1.-smoothstep(.009,.026,abs(u+.585)))*(1.-smoothstep(0.,.32,abs(v)));
 outgoingLight+=vec3(.84,.95,1.0)*smoothstep(0.,.35,ref.z)*(.475*stripe+.26*bar+.30*line)*smoothstep(.014,.056,abs(v-.076));
 outgoingLight+=vec3(1.0,.83,.62)*.145*(1.-smoothstep(.03,.083,abs(u-.912)))*(1.-smoothstep(.01,.18,abs(v+.082)));
 #include <opaque_fragment>`)
 }
 const rim=mat('#875127',.37),foot=mat('#a67248',.76)
 const profile=[[0,.18],[2.24,.18],[2.45,.025],[2.67,.025],[2.8,.18],[2.81,.43],[3,.55],[3.27,.81],[3.45,1.16],[3.63,1.9],[3.75,3.3],[3.87,6.4],[3.95,7.57],[3.97,7.72],[3.93,7.84],[3.81,7.91],[3.69,7.88],[3.61,7.79],[3.60,7.65],[3.55,7.18],[3.35,3.2],[3,1],[0,1]]
 let mug=lathe(p,0,0,0,profile,glaze,160)
 let pos=mug.geometry.attributes.position,uv=mug.geometry.attributes.uv
 for(let i=0;i<pos.count;i++){
 let a=uv.getX(i)*tau,y=pos.getY(i)
 pos.setY(i,y+(.026*Math.sin(a*4)+.034*Math.sin(a*2.0))*y/8)
 uv.setY(i,y*.122)
 }
 mug.geometry.computeVertexNormals()
 lathe(p,0,0,0,[[2.4,.02],[2.72,.02],[2.835,.17],[2.844,.433],[2.83,.45]],foot)
 ring(p,0,7.87,0,3.808,.073,rim,'y')
 tube(p,[[3.63,6.52,0],[4.65,6.86,0],[5.73,6.92,0],[6.44,6.37,0],[6.61,5.35,0],[6.28,4.07,0],[5.35,2.85,0],[4.43,2.27,0],[3.44,2.05,0]],.51,glaze,72,32)
 for(let y of [6.48,2.18])ball(p,y>3?3.85:3.58,y,0,.66,.65,.58,glaze,32)
 const coffee=mat('#301006',.145,.03,{envMapIntensity:.88}),edge=mat('#834018',.25)
 coffee.onBeforeCompile=s=>{
 s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
 vec2 u=vLuma;
 float win=(1.-smoothstep(.075,.105,abs(u.x-.205)))*(1.-smoothstep(.09,.117,abs(u.y-.32)));
 outgoingLight+=vec3(.34,.40,.45)*win*smoothstep(.003,.018,abs(u.x-.228))*smoothstep(.004,.032,abs(u.y-.339));
 #include <opaque_fragment>`)
 s.vertexShader='varying vec2 vLuma;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vLuma=uv-.5;')
 s.fragmentShader='varying vec2 vLuma;\n'+s.fragmentShader
 }
 cyl(p,0,6.92,0,3.56,.1,coffee)
 ring(p,0,6.99,0,3.528,.085,edge,'y')
 const foam=mat('#bc803d',.31)
 for(let i=0;i<50;i++){
 let a=rnd()*tau,r=3.43-rnd()**3*(.18+.22*Math.cos(a*3)),s=.011+rnd()**4*.072
 ball(p,r*Math.sin(a),6.984,r*Math.cos(a),s,s*.7,s,i%4?foam:edge,8)
 }
}
export function books(){
 const paper=texture(1024,256,(x,y)=>174+noise(x*3,y*207)*98+noise(x*9,y*274)*52+rnd()*17)
 const cloth=texture(1024,768,(x,y,i,j)=>170+(i%4<2?15:-15)+(j%4<2?14:-14)+rnd()*48+noise(x*50,y*45)*36)
 const leaf=mat('#e4c597',.83,0,{map:paper,bumpMap:paper,bumpScale:.018}),foil=mat('#d7a65d',.35,.73)
 function book(x,y,z,w,h,d,a,col,title){
 let p=group(scene,x,y,z,a),linen=mat(col,.82,0,{map:cloth,bumpMap:cloth,bumpScale:.017})
 ao(p,0,.026,0,w+5,d+4,.74,6)
 box(p,.06,h/2,0,w-.59,h-.31,d-.49,leaf,.081)
 for(let py of [.104,h-.104])box(p,0,py,0,w,.208,d,linen,.073)
 box(p,0,h/2,d/2-.19,w,h-.04,.69,linen,.324)
 for(let i of [-1,1]){
 for(let j of [1.13,1.34])box(p,i*(w/2-j),h/2,d/2+.159,.054,h-.74,.011,foil)
 }
 label(p,0,h*.50,d/2+.16,w*.76,1.33,(c,w,h)=>{
 c.fillStyle='#fff';c.textAlign='center';c.font='56px Georgia';c.fillText(title,w/2,h*.74)
 },0,'#f7c579',.48)
 return p
 }
 book(-10.42,0,-9.62,18.2,2.68,10.8,.045,'#70402a','T H E   L O N G   S U M M E R')
 book(-10.84,2.68,-10.18,17.8,2.38,10.89,-.107,'#264644','L I G H T   &   S H A D O W')
}
