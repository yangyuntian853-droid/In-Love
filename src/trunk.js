import {T,pi,mat,group,mesh,box,cyl,ball,lathe,tube,ao,noise,texture,surface} from './base.js'
import {ebony,leather,gold,black,iron} from './materials.js'
import {stackBooks} from './bindings.js'

// The lid, its bindings and both inset end panels are cut from the same
// barrel profile. Coordinates are in centimetres, looking at the long face.
const radius=13,half=17.4,spring=54.3
function profile(p,x,w,m,outer=0,inner=null,bottom=50.35,bev=.13){
 const s=new T.Shape()
 function arc(r,back){
 const a=back?1:-1
 if(back)s.lineTo(a*(half+r),bottom)
 else s.moveTo(a*(half+r),bottom)
 s.lineTo(a*(half+r),spring)
 s.absarc(a*half,spring,r,back?0:pi,pi/2,!back)
 s.lineTo(-a*half,spring+r)
 s.absarc(-a*half,spring,r,pi/2,back?pi:0,!back)
 s.lineTo(-a*(half+r),bottom)
 }
 arc(radius+outer,false)
 if(inner!=null)arc(radius+inner,true)
 s.closePath()
 const geo=new T.ExtrudeGeometry(s,{depth:w,bevelThickness:bev,bevelSize:bev,bevelSegments:3,curveSegments:16})
 const a=geo.attributes.position,uv=geo.attributes.uv
 for(let i=0;i<a.count;i++){
 const u=a.getX(i),v=a.getY(i),z=a.getZ(i)
 const edge=Math.max(0,Math.abs(u)-half)
 const dist=Math.min(half,Math.abs(u))+radius*Math.atan2(edge,Math.max(0,v-spring))+Math.max(0,spring-v)
 const cap=Math.abs(geo.attributes.normal.getZ(i))>.65
 uv.setXY(i,(cap?u:z+x)/54,(cap?v:Math.sign(u)*dist)/54)
 }
 mesh(p,geo,m,x-w/2,0,0).rotation.y=pi/2
}
function bouquet(p){
 const ink=surface(768,384,(c,w,h)=>{
 c.fillStyle='#e2d5b9';c.fillRect(0,0,w,h)
 c.strokeStyle='#466778';c.fillStyle='#436576'
 for(const y of [25,34,317,323,345])c.fillRect(0,y,w,4)
 for(let k=0;k<6;k++){
 c.save();c.translate(128*k+54,264-32*(k%2));c.rotate(k%2?-.38:.38)
 c.beginPath();c.moveTo(0,46);c.quadraticCurveTo(-22,-48,9,-102);c.lineWidth=3;c.stroke()
 for(let j=0;j<6;j++){
 c.beginPath();c.ellipse((j%2?14:-21),-16*j,21,5,j%2?-.69:.66,0,2*pi);c.fill()
 }
 c.translate(8,-112)
 for(let i=0;i<6;i++){
 c.rotate(pi/3);c.beginPath();c.ellipse(15,0,10,6,0,0,pi*2);c.fill()
 }
 c.restore()
 }
 })
 const q=group(p,22.3,67.5,0,.12),glaze=mat('#fff9ef',.26,.02,{map:ink})
 lathe(q,0,0,0,[[0,0],[5.5,0],[5.9,.4],[5.9,1],[6.7,1.7],[8.2,4],[8.65,7],[8.46,10],[7.6,12],[5.4,14],[4,15.5],[3.7,17],[4,18],[4.55,18.6],[4.55,19],[3.85,19.1],[3.38,18.6],[3.4,16],[0,14]],glaze,48)
 ao(q,0,.075,0,19,18,.7)
 const stem=mat('#603a22'),leaf=mat('#66622c'),fruit=[mat('#b6481c',.4),mat('#d16625',.37),mat('#92351a',.46)]
 for(let j=0;j<5;j++){
 const x=[-16,-9,3,13,7][j],y=[33,41,36,31,44][j],z=[1,-4,4,3,-2][j]
 const path=[[j*.28,15,0],[x*.1,20,z*.25],[x*.48,y-9,z*.73],[x*.72,y-4.7,z+.6],[x,y,z]]
 tube(q,path,.24,stem,24,6)
 for(let k=0;k<3;k++){
 const [a,b,v]=path[k+2],c=v+(k%2?3:-1.9)
 const u=a+(j%2?1:-1)*(k===1?-3:2.8)
 tube(q,[[a,b,v],[u,b+1.5,c],[u+1,b+.5,c]],.14,stem,8,5)
 const r=1.45+.45*Math.sin(k*3.37+j)
 ball(q,u+1,b-.3,c,r,r*.92,r,fruit[(k+j)%3],14)
 ball(q,u+1,b+.48*r,c,.69,.3,.69,leaf,9)
 if(k===1||k===0&&j%2){
 const dir=Math.sign(u-a)
 const blade=ball(q,u+dir*2.2,b+2.56,c,3.12,.23,1.17,leaf,12)
 blade.rotation.set(.47,0,dir*.47)
 }
 }
 }
}
export function trunk(p){
 const hide=leather('#794d35'),band=leather('#54301f'),seam=leather('#a16a41'),lining=leather('#372319')
 const oxide=texture(256,256,(u,v)=>201+noise(u*6,v*6)*67+noise(u*51,v*67)*53+noise(u*149,v*117)*35)
 const brass=mat('#d5a05a',.46,.68,{map:oxide,roughnessMap:oxide,bumpMap:oxide,bumpScale:.045})
 const polish=mat('#ffd37b',.32,.66,{roughnessMap:oxide,bumpMap:oxide,bumpScale:.04,envMapIntensity:1.13})
 const shade=mat('#39231a',.53,.35),trim=mat('#a37547',.45,.52)
 function stud(parent,x,y,z,r=.37,m=brass){
 ball(parent,x,y,z,r,r,r*.57,m,10)
 }
 ao(p,0,.12,0,158,92,.85,5)
 for(const s of [-1,1])for(const t of [-1,1]){
 box(p,s*52,2.7,t*25,9,5.35,8,ebony,.65)
 ao(p,s*52,.16,t*25,20,18,.83,4)
 }
 box(p,0,26.8,0,115.6,44.4,60.8,hide,1.5)
 box(p,0,49.6,0,115.5,1.72,60.72,lining,.5)
 profile(p,0,115.35,hide,0,null,50.39,.19)
 // Rolled edge welts and narrow raised battens on each corner.
 for(const [y,h] of [[6.5,4.8],[47.1,4.25],[52.1,3.75]]){
 box(p,0,y,0,116.82,h,62.12,band,.54)
 for(const s of [-1,1])box(p,0,y+s*(h/2-.36),0,116.95,.16,62.25,seam,.074)
 }
 for(const side of [-1,1]){
 const end=group(p,side*57.8,0,0,side*pi/2)
 profile(p,side*55.96,4.46,band,.88,-.28,52.6)
 profile(p,side*58.12,.34,band,.26,-3.35,53.1)
 profile(p,side*58.36,.07,seam,.19,-.08,53.6,.033)
 for(const z of [-1,1]){
 box(p,side*55.86,26.9,z*28.51,5.15,38.8,5.18,band,.68)
 for(const y of [6.55,47.1,52.1]){
 box(p,side*54.41,y,z*27.41,8.68,3.98,8.31,trim,.46)
 for(const u of [52,56.69])stud(p,side*u,y,z*31.57,.46,gold)
 for(const u of [24.65,28.74])stud(end,z*u,y,.98,.43,gold)
 }
 for(const y of [12,23,34,42]){
 stud(p,side*56.32,y,z*31.10,.36)
 stud(end,z*28.5,y,.64,.36)
 }
 for(const deg of [10,40,70]){
 const a=deg*pi/180
 stud(end,z*(half+11.4*Math.cos(a)),spring+11.4*Math.sin(a),.56,.39)
 }
 for(const u of [9,17.5])stud(end,z*u,65.6,.56,.37)
 for(const y of [6.49,47.1,52.1])for(const u of [7.5,18])stud(end,z*u,y,.98,.36)
 }
 // Recessed end grips with metal loops, not fused to the side wall.
 for(const t of [-1,1]){
 box(end,t*13.6,33.6,.11,5.3,7.6,.66,brass,.3)
 for(const y of [31.1,36.1])stud(end,t*13.6,y,.48,.5,gold)
 cyl(end,t*13.6,33.6,.95,.78,4.4,gold,'y')
 tube(end,[[t*13.8,32,.99],[t*10,31,2],[t*10,36,2],[t*13.8,35.1,.99]],.39,gold,16,7)
 }
 tube(end,[[-10.4,33.5,2],[-7.5,32.6,3.8],[0,32,4.2],[7.5,32.6,3.8],[10.4,33.5,2]],1.1,band,24,9)
 // Two continuous straps, with raised edge stitching and a roller buckle.
 const x=side*32.5
 profile(p,x,4.65,band,.73,-.28,52.3)
 box(p,x,26.77,30.59,4.9,39.1,1.19,band,.38)
 for(const u of [-1,1]){
 profile(p,x+u*1.8,.075,seam,.909,.822,53.1,.015)
 box(p,x+u*1.8,26.75,31.204,.11,38.65,.08,seam)
 }
 for(let y=12;y<34;y+=9)stud(p,x,y,31.2,.4)
 box(p,x,47.7,31.44,4.65,13.6,.78,band,.34)
 box(p,x,39.77,31.48,4.12,9.45,.61,band,.28)
 for(const y of [37.8,40.25,42.7])stud(p,x,y,31.84,.31,shade)
 for(const u of [-1,1]){
 cyl(p,x+u*2.69,44.82,32.12,.36,7.02,brass)
 cyl(p,x,44.82+u*3.37,32.14,.47,5.68,gold,'x')
 }
 box(p,x,46.6,32.34,.64,4.1,.6,gold,.26)
 stud(p,x,50.68,31.87,.58,gold)
 box(p,x,38.67,32.04,5.4,1.71,.52,trim,.2)
 for(const y of [6.5,47.1,52.1])for(const u of [11.5,21.7,42.6])stud(p,side*u,y,31.14,.36)
 }
 // Mortise plate, barrel hinge, latch and tapered keyway.
 box(p,0,45.2,31.38,11.46,12.9,1.23,shade,.43)
 box(p,0,45.2,32,11.08,12.43,.62,brass,.27)
 box(p,0,45.2,32.31,10.26,11.71,.21,polish,.1)
 box(p,0,53.6,31.32,9,4.57,1.21,brass,.47)
 for(const s of [-1,1]){
 for(const y of [40.46,49.46])stud(p,s*4.21,y,32.43,.47)
 stud(p,s*3.37,54.3,31.97,.48,gold)
 }
 for(const side of [-1,1]){
 box(p,side*4.81,45.16,32.45,.1,10.8,.08,brass)
 box(p,0,45.16+side*5.4,32.45,9.64,.1,.08,brass)
 }
 box(p,0,49.6,32.81,4.3,7.37,.8,polish,.36)
 for(let i=-1;i<=1;i++)cyl(p,i*2.63,52.84,32.78,.89,2.54,i?gold:trim,'x')
 cyl(p,0,46.55,33.19,2.31,.41,brass,'z')
 cyl(p,0,46.55,33.59,1.49,.63,iron,'z')
 cyl(p,0,46.55,33.99,1.11,.44,polish,'z')
 cyl(p,0,42.8,32.49,.86,.23,black,'z')
 box(p,0,41.77,32.54,.87,1.96,.19,black,.09)
 ao(p,-12,67.56,0,37,28,.68,4)
 stackBooks(p,-11,67.53,-.6,2,1.06,[7,8])
 bouquet(p)
}
