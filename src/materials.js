import {T,V,scene,pi,tau,rnd,mat,surface,texture,noise,group,mesh,box,plane,cyl,lathe,ring,ball,tube,label,ao} from './base.js'
import {grain} from './room.js'
export const woodtex=texture(2048,1024,grain)
woodtex.wrapS=woodtex.wrapT=T.MirroredRepeatWrapping
export function timber(color,rough=.47,angle=0){
 const m=mat(color,rough,0,{map:woodtex,bumpMap:woodtex,bumpScale:.158})
 m.userData.finish={wood:true,length:161,width:80.5,vertical:angle!==0}
 return m
}
const tarnish=texture(512,256,(x,y)=>213+70*noise(x*12,y*11)+55*noise(x*41,y*73)+47*noise(x*88,y*208))
const brass=mat('#dca859',.384,.72,{roughnessMap:tarnish,bumpMap:tarnish,bumpScale:.018})
export const walnut=timber('#8c4c29'),oak=timber('#be7945'),light=timber('#daa467'),end=timber('#9a5b37',.46,pi/2),ebony=timber('#60321c'),cream=mat('#f1dfbc'),paper=mat('#f0ddba'),gold=brass,black=mat('#272321',.4,.21),ash=mat('#453e34'),clay=mat('#b65833'),ivory=mat('#efe5ca',.27),jade=mat('#426760',.29),iron=mat('#33332e',.31,.64)
// Interlaced linen. Thread-scale highlights fade to the dye pattern at a distance.
export const fiber=texture(768,768,(x,y,i,j)=>{
 const a=Math.sin(tau*(i+.7*noise(43*x,11*y))/6),b=Math.sin(tau*(j+.7*noise(8*x,52*y))/6)
 const weft=((Math.floor(i/6)+Math.floor(j/6))&1)?a:b
 const tuft=22*noise(x*28,y*3)+27*noise(x*13,y*72)+22*noise(x*154,y*6)
 return 209+24*weft+13*(a+b)+tuft+56*(rnd()-.5)
})
fiber.wrapS=fiber.wrapT=T.MirroredRepeatWrapping
export function fabric(c){
 const m=mat(c,.94,0,{map:fiber,bumpMap:fiber,bumpScale:.138})
 m.userData.finish={length:35,width:35}
 return m
}
const hide=texture(768,768,(x,y)=>{
 const n=noise(x*211,y*191),fold=noise(x*27,y*23),age=noise(x*6,y*4)
 return 206+54*age+27*fold+76*n-53*Math.max(0,1-8*Math.abs(n+fold*.25))+28*(rnd()-.5)
})
hide.wrapS=hide.wrapT=T.MirroredRepeatWrapping
export function leather(c){
 const m=mat(c,.63,0,{map:hide,bumpMap:hide,roughnessMap:hide,bumpScale:.125})
 m.userData.finish={length:42,width:42}
 return m
}
export const mats=['#834730','#c3975d','#313e42','#7e873f','#234b47','#936747','#e1cd9f','#dfd0b1','#bd5a36','#622f28','#ae8547','#4a6560'].map(c=>mat(c,.75))
export function choose(arr){return arr[Math.floor(rnd()*arr.length)]}
export function rod(p,a,b,r,m,r2=r,n=12){
 let u=V(...a),v=V(...b),d=v.clone().sub(u),c=u.add(v).multiplyScalar(.5),o=cyl(p,...c.toArray(),r2,d.length(),m,'y',r,n)
 o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o
}
export function frame(p,x,y,z,w,h,tex,edge=walnut,border=.085){
 const f=group(p,x,y,z)
 // Continuous bevelled moulding. No coincident box sides at the corners.
 const rim=2.26,W=w/2,H=h/2,shape=new T.Shape(),opening=new T.Path()
 shape.moveTo(-W,-H);shape.lineTo(-W,H);shape.lineTo(W,H);shape.lineTo(W,-H);shape.closePath()
 const a=W-rim,b=H-rim
 opening.moveTo(-a,-b);opening.lineTo(a,-b);opening.lineTo(a,b);opening.lineTo(-a,b);opening.closePath()
 shape.holes.push(opening)
 const moulding=new T.ExtrudeGeometry(shape,{depth:2.95,bevelSegments:3,bevelThickness:.2,bevelSize:.17,steps:1})
 const uv=moulding.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/87,uv.getY(i)/64)
 mesh(f,moulding,edge,0,0,-.94)
 // The mount has an actual opening. The print and mat occupy adjacent
 // regions of the same plane, even at shallow angles and long distances.
 const pw=w-2*h*border,ph=h*(1-2*border),mw=w-2*rim+.48,mh=h-2*rim+.48
 box(f,0,0,-.46,mw,mh,1.13,cream)
 for(let s of [-1,1]){
 plane(f,0,s*(mh+ph)/4,1.04,mw,(mh-ph)/2,cream)
 plane(f,s*(mw+pw)/4,0,1.04,(mw-pw)/2,ph,cream)
 }
 tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping
 tex.minFilter=T.LinearMipmapLinearFilter
 plane(f,0,0,1.04,pw,ph,mat('#ffffff',.78,0,{map:tex}))
 return f
}
export function poster(k=0){
 return surface(1280,896,(c,w,h)=>{
 const base=['#f7dfb4','#f5e0c3','#e6bb82','#e7e0bd'][k]
 c.fillStyle=base;c.fillRect(0,0,w,h)
 c.fillStyle=['#c9542d','#c23522','#fff4ce','#e6a431'][k]
 c.beginPath();c.arc(k%2?361:854,273,135,0,tau);c.fill()
 let pal=[['#e9ae71','#d88c51','#b7643c','#6c7968','#2b5450','#132f30'],['#cf9a62','#b37b52','#9f5444','#78412d','#583125','#241e1b'],['#d9965e','#ae6441','#805944','#584031','#34302a','#30271e'],['#c7b875','#9aaa88','#719484','#518582','#2a5861','#222e36']][k]
 for(let i=0;i<6;i++){
 c.fillStyle=pal[i];c.beginPath();c.moveTo(0,h)
 for(let j=0;j<=w;j+=2){
 let a=j/w,y=343+i*76+Math.sin(5*a+i*1.94+k)*102+noise(a*5,7*i+k)*68+noise(a*34,3*i)*18+rnd()*4
 c.lineTo(j,y)}
 c.lineTo(w,h);c.fill()
 if(!k&&i===3){
 c.fillStyle='#c2b993';c.fillRect(0,560,w,330)
 for(let j=0;j<400;j++){c.fillStyle=j%3?'#e9ce9b':'#94a58a';c.fillRect(610+rnd()*446,560+rnd()*150,12+37*rnd(),rnd()*4)}
 }}
 c.strokeStyle='#35382f';c.lineWidth=5
 for(let i=0;i<5;i++){
 let x=rnd()*307+206,y=rnd()*131+129
 c.beginPath();c.moveTo(x-22,y-9);c.quadraticCurveTo(x-13,y-11,x,y);c.quadraticCurveTo(x+10,y-13,x+21,y-11);c.stroke()
 }
 let a=c.getImageData(0,0,w,h)
 for(let i=0;i<a.data.length;i+=4){
 let d=37*(rnd()-.5);for(let j=0;j<3;j++)a.data[i+j]+=d}
 c.putImageData(a,0,0)
 })}
export function rug(){
 const map=surface(1536,1056,(c,w,h)=>{
 const red='#586960',sand='#baa478',cream='#dbca9e',ink='#32473e',teal='#957a55'
 c.fillStyle=red;c.fillRect(0,0,w,h);c.translate(w/2,h/2)
 const poly=(x,y,r,n,col,rot=0,scale=1)=>{
 c.fillStyle=col;c.beginPath()
 for(let i=0;i<n;i++){let a=tau*i/n+rot;c.lineTo(x+r*Math.cos(a)*(i%2?scale:1),y+r*Math.sin(a)*(i%2?scale:1))}c.closePath();c.fill()}
 function flower(x,y,r,col){
 poly(x,y,r,16,col,0,.55);poly(x,y,r*.57,8,red,pi/4,.61);poly(x,y,r*.29,4,cream)}
 for(let x=-9;x<=9;x++)for(let y=-6;y<=6;y++){
 let a=x*74,b=y*74
 flower(a,b,13,(x+y)%2?sand:teal)
 if(!((x+y)%2)){poly(a,b,31,4,sand);poly(a,b,27,4,red);flower(a,b,21,ink)}
 }
 for(let x of [-407,0,407]){
 c.save();c.translate(x,0);c.scale(.79,1.18)
 for(let [r,col] of [[251,ink],[239,sand],[226,teal],[196,cream],[185,ink],[151,red],[131,sand],[116,ink]])poly(0,0,r,4,col)
 for(let i=0;i<4;i++){flower(0,173,26,red);flower(82,85,20,sand);c.rotate(pi/2)}
 flower(0,0,96,cream);flower(0,0,42,teal);c.restore()
 }
 for(let [off,thick,col] of [[4,12,ink],[15,8,sand],[29,16,teal],[73,74,ink],[116,8,sand],[126,9,red],[136,7,cream],[146,6,ink]]){
 c.strokeStyle=col;c.lineWidth=thick;c.strokeRect(-w/2+off,-h/2+off,w-off*2,h-off*2)}
 for(let s of [-1,1]){for(let i=-11;i<=11;i++)flower(i*62,s*456,29,i%2?red:sand);for(let i=-6;i<=6;i++)flower(s*697,i*65,29,i%2?cream:red)}
 c.translate(-w/2,-h/2);let a=c.getImageData(0,0,w,h)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
 let g=53*(rnd()-.5)+16*Math.sin(j*1.7)+noise(i/92,j/56)*31
 for(let k=0;k<3;k++)a.data[4*(i+j*w)+k]+=g}
 c.putImageData(a,0,0)
 })
 let p=group(scene,-112,0,16,pi/2)
 box(p,0,.45,0,331,.88,226,mat('#6b3927'),.2)
 plane(p,0,.91,0,331,226,mat('#fff',.94,0,{map,bumpMap:fiber,bumpScale:.08}),-pi/2)
 for(let s of [-1,1])for(let j=0;j<155;j++){
 let f=box(p,s*167,.39,j*1.43-110,3+rnd()*2,.4,1.04,paper)
 f.rotation.y=(rnd()-.5)*.35}
}
