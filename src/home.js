import {row,stackBooks,tuckedRow} from './bindings.js'
import {T,V,scene,pi,tau,rnd,mat,surface,texture,noise,group,mesh,box,plane,cyl,lathe,ring,ball,tube,label,ao} from './base.js'
import {woodtex,walnut,oak,light,ebony,cream,paper,gold,black,clay,ivory,jade,iron,fiber,choose,timber,fabric,rod,frame,poster,rug,mats,end} from './materials.js'
import {block} from './space.js'
import {prints} from './prints.js'
import {special,letterDrawer,letterLight} from './objects.js'
import {joint} from './gestures.js'
import {camera} from './camera.js'
import {books,mug} from './room.js'
const orange=fabric('#b3572c'),rust=fabric('#934321'),teal=fabric('#33544b'),honey=fabric('#da9539'),white=fabric('#f2deb3')
function pillow(p,x,y,z,color,a,s=1){
 let q=group(p,x,y,z,a);q.rotation.x=-.24;q.rotation.z=a/2+.05;q.scale.setScalar(s)
 const g=new T.BoxGeometry(2,2,2,22,22,6),pos=g.attributes.position
 function pt(u,v,t){
 const f=Math.max(0,(1-u*u)*(1-v*v)),k=1+.013*Math.sin(25*u+13*v)
 return [u*(19+2.5*v*v),v*(18+3*u*u),t*(1.15+Math.pow(f,.53)*9*k)+1.4*Math.sin(u*2.1+v)]
 }
 for(let i=0;i<pos.count;i++)pos.setXYZ(i,...pt(pos.getX(i),pos.getY(i),pos.getZ(i)))
 g.computeVertexNormals();mesh(q,g,color)
 let loop=[]
 for(let i=0;i<4;i++)for(let j=0;j<22;j++){
 let t=-1+j/11;loop.push(pt(...[[t,-1],[1,t],[-t,1],[-1,-t]][i],0))}
 loop.push(loop[0]);tube(q,loop,.46,color,90,6)
}
function stripe(){
 const map=surface(768,768,(c,w,h)=>{
 c.fillStyle='#365951';c.fillRect(0,0,w,h)
 for(let i=0;i<8;i++){
 let x=96*i
 for(let [dx,width,ink] of [[5,1.9,'#ac9772'],[17,18,'#b8aa8a'],[22,2,'#c9ab77'],[29,2,'#a9926a'],[42,3,'#d2b189'],[53,4,'#987348'],[64,2,'#c8b792']]){
 c.fillStyle=ink;c.fillRect(x+dx,0,width,h)
 }}
 c.globalCompositeOperation='multiply';c.drawImage(fiber.image,0,0,w,h)
 })
 return mat('#fff8eb',.97,0,{map,bumpMap:fiber,bumpScale:.13})
}
function sofa(){
 let p=group(scene,-197,1,6,pi/2);block(-197,6,93,227)
 ao(p,0,.13,1,294,146,.84,4)
 for(let i of [-1,1])for(let j of [-1,1])rod(p,[i*104,0,j*38],[i*99,20,j*34],2.55,walnut,4)
 box(p,0,17,0,222,8,89,walnut,3.3)
 box(p,0,26,-1,225,16,91,rust,6.8)
 box(p,0,54,-37,222,66,19,rust,7.8)
 for(let s of [-1,1])box(p,s*104,43,0,19,48,92,orange,8.2)
 const welt=fabric('#b96031')
 // Rolled piping follows the radius where the top panel meets the side.
 function seam(parent,x,y,z,width,height,r,flat){
 const points=[]
 for(let i=0;i<4;i++)for(let k=0;k<=8;k++){
 const t=(i+k/8)*pi/2,a=(width-r)*[1,-1,-1,1][i]+r*Math.cos(t),b=(height-r)*[1,1,-1,-1][i]+r*Math.sin(t)
 points.push(flat?V(x+a,y,z+b):V(x+a,y+b,z))
 }
 const path=new T.CatmullRomCurve3(points,true)
 mesh(parent,new T.TubeGeometry(path,128,.38,7,true),welt)
 }
 for(let x of [-63,0,63]){
 box(p,x,39,7,63.1,18.7,79,orange,8)
 seam(p,x,46,7,29.12,37.11,5.64,true)
 let back=group(p,x,68,-24)
 back.rotation.x=-.145
 box(back,0,0,0,63.4,53,22,orange,10.6)
 seam(back,0,0,7.83,28.57,23.38,7.48,false)
 for(let i of [-1,1])ball(back,i*14,4,10.76,1.4,1.4,.66,rust,12)
 }
 pillow(p,-70,67,1,white,.41);pillow(p,-47,63,12,stripe(),-.14,.78)
 pillow(p,72,67,1,honey,-.38);pillow(p,54,62,15,white,.12,.77)
}
function lamp(x,z){
 let p=group(scene,x,0,z);block(x,z,41,41)
 ao(p,0,.1,0,77,77,.79)
 cyl(p,0,2,0,19,3,iron);cyl(p,0,4,0,16,2,gold)
 cyl(p,0,79,0,1.75,152,gold)
 cyl(p,0,105,0,2,37,walnut)
 let shade=mat('#f1cd86',.76,0,{side:T.DoubleSide,emissive:new T.Color(.81,.43,.122)})
 let pts=[]
 for(let i=0;i<144;i++){
 let a=tau*i/144,b=tau*(i+1)/144,s=(i%2)*1.95,t=1.95-s
 for(let [u,r,y] of [[a,26+s,131],[b,26+t,131],[a,18+s,173],[a,18+s,173],[b,26+t,131],[b,18+t,173]])pts.push(r*Math.cos(u),y,r*Math.sin(u))
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.computeVertexNormals()
 mesh(p,g,shade).castShadow=false
 for(let [r,y] of [[27,131],[19,173]])ring(p,0,y,0,r,1,gold,'y')
 ball(p,0,151,0,7,10,7,new T.MeshBasicMaterial({color:0xffeed5}))
 let light=new T.PointLight(0xffac59,12700,242,2);p.add(light);light.position.set(0,150,0)
}
const veins=texture(256,512,(u,v)=>{
 const x=Math.abs(2*u-1),vein=Math.abs(Math.sin(pi*(10*v+1.5*x)))
 return 208+40*noise(u*13,v*19)+27*noise(u*74,v*84)+30*Math.exp(-vein*13)+55*Math.exp(-x*43)-27*x
})
const stems=mat('#465133'),leaves=['#324924','#556c36','#768541','#3d592f','#869142'].map(c=>mat(c,.52,0,{side:T.DoubleSide,map:veins,bumpMap:veins,bumpScale:.04}))
function leaf(p,start,tip,w){
 let a=V(...start),b=V(...tip),d=b.clone().sub(a),span=d.clone().cross(V(0,1,0)).normalize().applyAxisAngle(d.clone().normalize(),rnd()*.8-.4)
 let g=new T.PlaneGeometry(1,1,4,9),pos=g.attributes.position,uv=g.attributes.uv
 for(let i=0;i<pos.count;i++){
 let u=uv.getX(i)*2-1,t=uv.getY(i),r=Math.sin(t*pi)**.76
 let c=a.clone().lerp(b,t).addScaledVector(span,u*r*w)
 c.y+=r*(w*.76-Math.abs(u)*w*.27)
 pos.setXYZ(i,...c.toArray())}
 g.computeVertexNormals();mesh(p,g,choose(leaves))
}
function plant(p,x,y,z,size=1,large=false){
 let q=group(p,x,y,z);q.scale.setScalar(size)
 lathe(q,0,0,0,[[0,0],[7,0],[7.8,1],[9.4,15],[9.6,16],[8.5,16],[8.1,14],[0,14]],large?clay:ivory,36)
 ring(q,0,14.9,0,9.29,.65,large?clay:ivory,'y')
 cyl(q,0,14.5,0,8.6,.6,ebony)
 ao(q,0,.12,0,26,26,.84)
 for(let i=0;i<(large?12:9);i++){
 let a=tau*i*.38197,h=(large?40:12)*rnd()+20,len=large?14:11
 let pt=[Math.cos(a)*(4+rnd()*6),h,Math.sin(a)*(4+rnd()*6)]
 tube(q,[[rnd()*6-3,14,rnd()*6-3],[pt[0]*.48,h*.63+7,pt[2]*.48],pt],.24,stems,8,5)
 leaf(q,pt,[pt[0]+Math.cos(a)*len,h+4+rnd()*9,pt[2]+Math.sin(a)*len],large?5.3:4.2)
 if(large)for(let j=0;j<4;j++){
 let t=.48+.125*j,f=a+(j%2?1:-1)*1.18,c=[pt[0]*t,14+(h-14)*t,pt[2]*t]
 leaf(q,c,[c[0]+Math.cos(f)*13,c[1]+4,c[2]+Math.sin(f)*13],4.5)
 }
 }
}
function vase(p,x,y,z,m,k=1){
 let q=group(p,x,y,z);q.scale.setScalar(k)
 lathe(q,0,0,0,[[0,0],[6,0],[7,.6],[8.1,3],[8.6,9],[8.1,13],[6.2,16],[3.4,19],[3.3,23],[3.6,24],[2.8,24],[2.7,19],[0,16]],m,42)
 ao(q,0,.08,0,22,22,.59)
 return q
}
function flowers(p,x,y,z){
 let q=vase(p,x,y,z,jade,.9)
 for(let i=0;i<12;i++){
 let a=i*2.4,t=9+rnd()*12,h=33+rnd()*17,f=[Math.cos(a)*t,h,Math.sin(a)*t]
 tube(q,[[0,19,0],[Math.cos(a)*2,25,Math.sin(a)*2],f],.19,stems,8,5)
 let h1=[f[0]*.6,25+(h-25)*.6,f[2]*.6]
 leaf(q,h1,[h1[0]+8*Math.cos(a+1),h1[1]+6,h1[2]+8*Math.sin(a+1)],1.65)
 let bud=group(q,...f,a);bud.rotation.x=-.6
 let m=i%3===1?honey:cream
 for(let j=0;j<8;j++){
 let s=tau*j/8;ball(bud,2*Math.cos(s),2*Math.sin(s),0,1.7,.78,.64,m,9).rotation.z=s
 }
 ball(bud,0,0,.46,1.2,1.2,.8,clay,10)
 }
}
function stack(p,x,y,z,n=3,s=1){
 let g=group(p,x,y,z,.23);g.scale.setScalar(s)
 for(let i=0;i<n;i++){
 let q=group(g,0,i*3.6,0,rnd()*.26-.15),m=choose(mats)
 for(let v of [.18,3.4])box(q,0,v,0,26,.34,19,m,.12)
 box(q,0,1.8,0,25.4,3,18.5,paper,.36)
 box(q,0,1.8,9.4,26,3.6,.64,m,.28)
 for(let j of [-1,1])box(q,j*11,1.8,9.75,.2,3,.06,gold)
 if(i===n-1)plane(q,0,3.59,0,23,16,mat('#fff',.64,0,{map:poster(3)}),-pi/2)
 }
}
function table(showSamples){
 let p=group(scene,-74,1,17,pi/2)
 // Approximate the oval edge, keeping the strip along the sofa walkable.
 for(const [w,d] of [[67,80],[59,112],[43,135],[24,151]])block(-74,17,w,d)
 for(let s of [-1,1])for(let t of [-1,1]){
 rod(p,[s*49,0,t*22],[s*44,45,t*18],2.3,walnut,3.8)
 ao(p,s*49,.1,t*22,20,20,.85)}
 for(let [h,w,d,thick] of [[15,62,29,2.6],[46,76,38,4]]){
 let top=cyl(p,0,h,0,1,thick,oak,'y',1,96);top.scale.set(w,1,d)
 let edge=ring(p,0,h-1,0,1,.019,walnut,'y');edge.scale.set(w,d,61)
 }
 stack(p,-22,16.4,2,2,1.1)
 flowers(p,41,49,-9)
 if(showSamples)prints(group(p,-54,49,-7,.54))
}
export let deskChair
function desk(){
 const p=group(scene,-14,0,-245,0)
 block(-14,-245,146,69)
 ao(p,0,.1,0,208,113,.53,4)
 box(p,0,75,0,146,5,68,oak,1.5)
 box(p,0,65,1,133,16,55,walnut,1)
 for(let s of [-1,1]){
 for(let t of [-1,1]){rod(p,[s*65,0,t*25],[s*61,62,t*22],2.45,end,4.1)}
 if(s===1){letterDrawer(p);continue}
 box(p,s*32.7,65,29,63,13.3,2.8,oak,.47)
 cyl(p,s*33,65,32,1.4,4,gold,'z')
 }
 let first=scene.children.length
 camera();special.camera=new T.Group();special.camera.add(...scene.children.slice(first))
 mug();special.mug=new T.Group();special.mug.add(...scene.children.slice(first))
 special.mug.children[0].name='cup'

 let q=group(p,0,0,66,-.11);block(-14,-179,57,58)
 ao(q,0,.12,0,69,71,.66)
 for(let i of [-1,1])for(let j of [-1,1])rod(q,[i*20,0,j*19],[i*16,43,j*16],1.7,walnut,2.35)
 box(q,0,44,0,45,5,43,oak,2)
 box(q,0,48,0,42,6,39,teal,2.7)
 for(let i=-3;i<=3;i++)rod(q,[i*6,45,19],[i*6.5,85,25],1.16,oak)
 box(q,0,86,25,48,10,4,walnut,1.94)
 // Keep the chair separate from the room mesh. In a wide vertical field
 // of view the sitter would otherwise see an empty seat beneath them.
 deskChair=q
 q.traverse(o=>{o.userData.movable=true})
}
function bookcase(){
 const p=group(scene,0,0,-259)
 for(let [x,w] of [[-206,77],[-126,78],[99,79],[201,88]]){
 let low=x===201
 block(x,-259,w,49)
 box(p,x,38,0,w,76,45,walnut,1.1)
 for(let s of [-1,1]){
 let q=x+s*w*.24
 box(p,q,37,23,w*.46,65,3,oak,1)
 box(p,q,37,24.6,w*.36,56,.52,walnut,.18)
 cyl(p,q-s*11,52,27,1.34,4,gold,'z')
 }
 box(p,x,76,0,w-.05,4,50,oak,.6)
 if(low){plant(p,x+22,78,2,1.01);continue}
 box(p,x,176,-21,w-6.45,200,4,ebony)
 for(let s of [-1,1])box(p,x+s*(w/2-1.6),176.5,0,3.2,197,43,end,.43)
 for(let i=0;i<=5;i++){
 const y=78+i*39
 box(p,x,y,0,w-6.36,3.6,42.7,oak,.4)
 if(i===5)continue
 if(x===-126&&i<3||x===99&&i===1)continue
 if(x===-126&&i===3){tuckedRow(p,x,y+1.8,w-4);continue}
 if(x===-206&&i===4){plant(p,x,y+1.8,0,.82);continue}
 if(x===-206&&i===2||x===99&&i===4){vase(p,x+18,y+1.8,4,ivory,1.18);stackBooks(p,x-12,y+1.8,1,5,.9);continue}
 row(p,x,y+1.8,w-4)
 }
 }
 for(let i=0;i<3;i++){
 let y=195+i*39
 box(p,-14,y,0,146,3.75,42.7,oak,.49)
 if(i<2){box(p,-14,y+19,-21,146,39,4,ebony);row(p,-32,y+1.88,107)
 if(i===0)plant(p,37,y+1.9,1,.78);else stackBooks(p,35,y+1.9,2,6,.98)}
 }
 const desk=group(scene,36,77.6,-255)
 cyl(desk,0,1.45,0,10,2.9,gold);cyl(desk,0,4,0,6,3,gold)
 rod(desk,[0,4,0],[9,43,0],1.28,gold)
 rod(desk,[9,43,0],[-17,58,4],1.24,gold)
 ball(desk,9,43,0,2.1,2.1,2.1,ebony)
 let hood=group(desk,-17,57,4);hood.rotation.z=-.45
 lathe(hood,0,0,0,[[11,-12],[10.9,-11],[9,-6],[6,-3],[4,-2],[3,1],[1,3],[0,3]],gold,42)
 const diffuser=cyl(hood,0,-11.5,0,10,.6,new T.MeshBasicMaterial({color:0xffeca8}))
 let bulb=new T.PointLight(0xffbd5b,10200,175,2);desk.add(bulb);bulb.position.set(-23,38,5)
 letterLight(desk,bulb,diffuser.material)
}
function music(){
 const g=group(scene,-123,0,285,pi),p=group(g,0,0,27)
 block(-123,258,181,52)
 for(let s of [-1,1])for(let t of [-1,1])rod(p,[83*s,0,19*t],[s*80,21,t*17],2,walnut,3.4)
 box(p,0,44,0,180,59,48,walnut,1.2)
 for(let i of [-1,1]){
 box(p,i*60,44,24,56,54,2,ebony)
 for(let j=-8;j<=8;j++)box(p,i*60+j*3,44,25.5,1.6,53,2,end,.49)
 const speaker=i*70
 box(p,speaker,93,-1,26,38,24,oak,1)
 box(p,speaker,93,11,24,36,2,black,.6)
 for(let [y,r] of [[87,9.4],[104,4.2]]){
 cyl(p,speaker,y,12.8,r,2,iron,'z');ring(p,speaker,y,14,r-.49,.37,gold)
 cyl(p,speaker,y,14,r*.76,1,black,'z');ball(p,speaker,y,14.5,r*.4,r*.4,r*.29,iron)
 }}
 for(let i=0;i<3;i++){
 box(p,0,26+18*i,24,59,16.5,2.5,oak,.52)
 box(p,0,27+18*i,26,14,1,3,gold,.46)}
 let q=special.player=new T.Group()
 box(q,0,4,0,54,8,37,ebony,1);box(q,0,8,0,53,1,36,black)
 cyl(q,-6,9,0,16,1.5,iron);cyl(q,-6,10,0,15.1,.49,black)
 for(let i=0;i<16;i++)ring(q,-6,10.26,0,6+i*.52,.057,iron,'y')
 cyl(q,-6,10.38,0,5,.26,clay);cyl(q,-6,11.03,0,.4,2,gold)
 const disc=group(q,-6,10.52,0)
 label(disc,0,0,0,6,6,(c,w,h)=>{
 c.fillStyle='#fff2bc';c.textAlign='center';c.font='bold 165px Georgia'
 c.fillText('L O V E',w/2,h*.31);c.font='160px Georgia';c.fillText('♥',w/2,h*.86)
 },-pi/2)
 cyl(disc,10,-.12,0,.47,.12,gold)
 joint(disc,'vinyl')
 cyl(q,19,11,-11,3.5,6,iron)
 const arm=group(q,19,14,-11)
 rod(arm,[0,0,0],[-10,0,24],.63,gold)
 box(arm,-10,-2,24,3,3.8,5,black,.5)
 joint(arm,'arm')
 for(let s of [-1,1])frame(g,s*38,161,1.48,59,81,poster(s===1?1:3),ebony)
 ao(p,0,.13,0,235,96,.77,4)
}
const hands=[]
export function setMonth(m){
 hands.forEach((o,i)=>{o.rotation.z=i?0:-m*pi/6;o.updateMatrix()})
}
function entry(){
 const g=group(scene,0,0,285,pi)
 
 
 block(80,280,113,25)
 const clock=group(scene,198,217,-275)
 box(clock,0,-30,-3,44,98,12,walnut,2.1)
 box(clock,0,-44,3.3,33,57,1.4,ebony,.55)
 box(clock,0,-46,4.3,1.27,24,1,gold)
 cyl(clock,0,-56,5.7,9.2,2.1,mat("#cb8c35",.34,.39),'z')
 for(let y of [-81,-76,32])box(clock,0,y,0,54,4,18,ebony,1)
 label(clock,0,0,5.1,46,46,(c,w,h)=>{
 c.translate(512,512);c.font='118px Georgia';c.textAlign='center';c.textBaseline='middle'
 for(let j=1;j<=12;j++)c.fillText(j,380*Math.sin(j*pi/6),-380*Math.cos(j*pi/6))})
 cyl(clock,0,0,-1,32,8,ebony,'z',32,8).rotateY(pi/8)
 ring(clock,0,0,4.3,26.8,.91,gold)
 cyl(clock,0,0,0,28,7,walnut,'z');cyl(clock,0,0,3.8,25.7,1,cream,'z')
 for(let i=0;i<12;i++)box(clock,22*Math.sin(i*pi/6),22*Math.cos(i*pi/6),4.6,1,4,.56,black).rotation.z=-i*pi/6
 for(let a of [-1.13,1.29]){let q=group(clock);q.rotation.z=a;const hand=box(q,0,8,a<0?7.1:6.27,1.46,a<0?22:14,.72,black)
 hand.userData.movable=true;hands.push(q)}
 cyl(clock,0,0,7.45,1.72,2,gold,'z')
 plant(scene,208,0,156,1.77,true);block(208,156,86,86)
}
export function arrange(showSamples=true){
 sofa();lamp(-198,-150);table(showSamples);bookcase();music();entry();desk()
 plant(scene,-192,0,193,1.73,true);block(-192,193,98,98)
 const fixture=group(scene,0,286,-69)
 cyl(fixture,0,-6,0,2,14,gold);cyl(fixture,0,-1,0,10,3,gold)
 ring(fixture,0,-14,0,29,2,gold,'y')
 const glass=ball(fixture,0,-15,0,29,13,29,mat('#ffdfa6',.33,0,{emissive:new T.Color(1,.57,.2)}),48)
 ball(fixture,0,-28,0,4,2,4,gold)
 const glow=surface(768,256,(c,w,h)=>{
 for(let i=0;i<w;i++){
 let l=Math.floor(218+36*Math.sin(i*tau/16));c.fillStyle='rgb('+l+','+l+','+l+')';c.fillRect(i,0,1,h)}
 })
 glass.material.map=glow;glass.material.emissiveMap=glow
 for(let j=0;j<5;j++){
 let end=54+17*j,a=-224+j*9
 function v(t){return [a+Math.sin(8*t+j)*5,252-end*t,-245+28*Math.min(t*5,1)+Math.cos(j+t*6)*3]}
 tube(scene,[0,.1,.2,.4,.6,.8,1].map(v),.48,stems,20,5)
 for(let t=.08;t<=1;t+=.091){
 let b=v(t),s=Math.sin(t*63+j)>0?1:-1
 leaf(scene,b,[b[0]+s*(5+7*rnd()),b[1]-11-rnd()*6,b[2]+6],5.6)
 }
 }

}
