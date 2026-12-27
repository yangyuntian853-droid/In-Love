import {T,V,scene,pi,tau,rnd,mat,surface,texture,noise,group,mesh,box,plane,cyl,lathe,ring,ball,tube,label,ao} from './base.js'
import {woodtex,walnut,oak,light,ebony,cream,paper,gold,black,clay,ivory,jade,iron,fiber,choose,timber,fabric,rod,frame,poster,rug} from './materials.js'
export const solids=[]
export function block(x,z,w,d){solids.push({x,z,w:w/2,d:d/2})}
const plaster=texture(512,512,(x,y)=>206+noise(x*9,y*9)*13+noise(x*52,y*52)*15+28*rnd())
plaster.repeat.set(3,2)
const paint=c=>mat(c,.92,0,{map:plaster,bumpMap:plaster,bumpScale:.11})
const warm=paint('#f2debd'),green=paint('#706f56'),trim=mat('#eee2c7',.45)
import {garden} from './garden.js'
export {outside} from './garden.js'
// Morph the fabric itself so the folds retain their depth as the rings
// slide apart. The last two centimetres overlap to seal the centre seam.
const curtains=[],carriers=[]
let closure=0
export function drawCurtains(progress){
 const t=Math.max(0,Math.min(1,progress))
 if(t===closure)return
 closure=t
 for(const panel of curtains)panel.morphTargetInfluences[0]=t
 for(const {hook,open,closed} of carriers){
 hook.position.x=open+(closed-open)*t
 hook.updateMatrix()
 }
}
function windows(){
 const g=group(scene,-253,0,0,pi/2)
 box(g,0,34,-6,570,68,12,warm);box(g,0,283,-6,570,44,12,warm)
 for(let s of [-1,1]){
 box(g,s*220.5,164.5,-6,129,193,12,warm)
 box(g,s*157,165,1,9,200,9,trim,.65)
 box(g,s*151,165,-4,6,186,9,oak,.38)
 box(g,s*152,165,1,2,186,2,trim,.38)
 }
 for(let y of [70,260])box(g,0,y,.5,324,9,10,trim,.45)
 box(g,0,68,-11,327,5,34,light,.7)
 box(g,0,72.4,-6.2,301,5.4,10,oak,.45)
 box(g,0,257.5,-6.2,301,5.5,10,oak,.45)
 box(g,0,263,-16,326,5,14,trim,.48)
 const sash=mat('#f5edd7',.39)
 for(let x of [-74,0,74]){
 box(g,x,165,-2,5,181.9,7,trim,.48)
 box(g,x,165,1.5,3,181.6,1.21,sash,.32)
 }
 // Separate crossbars end at a mullion, avoiding coincident face flicker.
 for(let y of [106,218])for(let i=0;i<4;i++){
 const x=(i-1.5)*74+(i===0?-1.25:i===3?1.25:0),w=i===0||i===3?71.5:69
 box(g,x,y,-2,w,4.2,6.94,trim,.32)
 box(g,x,y,1.5,w,2.1,1.17,sash,.25)
 }
 // A subtle glancing sheen only. The panes do not cast opaque shadows.
 const glass=new T.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:`varying vec3 v;void main(){vec4 p=modelMatrix*vec4(position,1.);v=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`varying vec3 v;void main(){vec3 d=normalize(v);float rim=pow(1.-abs(d.x),3.);
 float glow=pow(max(0.,dot(d,normalize(vec3(-.85,.31,.42)))),19.);
 gl_FragColor=vec4(mix(vec3(.66,.77,.85),vec3(1.,.77,.43),glow),.017+.17*rim+.038*glow);}`})
 plane(g,0,165,-5,300,182,glass)
 cyl(g,0,276,14,1.45,374,ebony,'x')
 const curtain=fabric('#ffefd5'),heavy=fabric('#926744')
 curtain.side=heavy.side=T.DoubleSide;curtain.emissive.setRGB(.27,.21,.15)
 for(let s of [-1,1]){
 function drape(m,outer){
 const geo=new T.PlaneGeometry(1,1,100,46),pos=geo.attributes.position,uv=geo.attributes.uv
 const shut=outer?pos.clone():null
 for(let i=0;i<pos.count;i++){
 let t=uv.getY(i),u=uv.getX(i),k=1-t
 const fold=u*tau*(outer?5:6)+.59*Math.sin(6*k+u*5)*k, wave=Math.sin(fold)+.23*Math.sin(fold*2)
 const x=outer?180-u*(31+k*4):169-u*(51-6*k+2*Math.sin(k*5))
 const z=outer?18.75+2.74*wave:11.1+2.91*wave
 pos.setXYZ(i,s*x,4.2+t*267+Math.sin(fold-.4)*1.25*k,z)
 if(outer)shut.setXYZ(i,s*(180-u*181),pos.getY(i),z+s*1.6*u**8)
 uv.setXY(i,u*(outer?1.55:1.9),t*5.3)
 }
 if(!outer){geo.computeVertexNormals();mesh(g,geo,m);return}
 geo.setAttribute('position',shut);geo.computeVertexNormals()
 geo.morphAttributes.position=[shut]
 geo.morphAttributes.normal=[geo.attributes.normal.clone()]
 geo.setAttribute('position',pos);geo.computeVertexNormals()
 const panel=mesh(g,geo,m)
 panel.userData.movable=true
 curtains.push(panel)
 }
 drape(curtain,false);drape(heavy,true)
 for(let j=0;j<13;j++){
 const x=s*(119+j*5)
 const hook=group(g,x)
 ring(hook,0,275,14,4.36,.53,gold,'x').userData.movable=true
 rod(hook,[0,271,14],[0,269,j<6?10.7:18.3],.6,gold).userData.movable=true
 carriers.push({hook,open:x,closed:s*(1+j*178/12)})
 }
 ball(g,188*s,276,14,4,3.5,3.5,gold)
 }
 garden(g)
}
function door(g){
 let d=group(g,-80,0,2)
 const doorMat=timber('#905637',.5,pi/2)
 box(d,0,111,0,103,222,5.4,doorMat)
 for(let s of [-1,1])box(d,s*55,114,.6,8,229,9.8,endMat,.5)
 box(d,0,227,.61,119,8,10,walnut,.45)
 for(let [y,h] of [[49,74],[153,111]]){
 box(d,0,y,2.9,76,h,1,ebony)
 box(d,0,y,3.65,71,h-5,1.4,doorMat,.5)
 for(let s of [-1,1]){
 box(d,0,y+s*(h/2),4,81,3.3,3,walnut,.42)
 box(d,s*39,y,4,3.3,h,3,endMat,.42)
 }}
 box(d,42,99,4,6,18,2,gold,.8);cyl(d,42,103,8,2.3,9,gold,'z');box(d,36,103,13,14,2.6,2.8,gold,1)
}
const endMat=timber('#693b22',.49,pi/2)
export function shell(){
 box(scene,0,-3,0,530,5.5,590,ebony)
 let floors=['#c48b58','#b47545','#b77a49','#b47643','#bd8554','#af7140','#c18854'].map(c=>timber(c,.55))
 for(let i=0;i<32;i++){
 let x=-253-(i%3)*61
 while(x<253){
 let l=197+25*rnd()
 let x1=Math.max(-253,x),x2=Math.min(253,x+l)
 if(x2-x1>1)box(scene,(x1+x2)*.5,-1,-285+(i+.5)*570/32,x2-x1-.115,2,570/32-.105,choose(floors),.095)
 x+=l
 }}
 box(scene,0,152.5,-291,530,305,12,green)
 box(scene,259,152.5,0,12,305,570,warm)
 box(scene,0,152.5,291,530,305,12,warm)
 box(scene,0,299,0,530,12,590,warm)
 windows()
 for(let [x,z,w,a] of [[0,-285,506,0],[253,0,570,-pi/2],[0,285,506,pi],[-253,0,570,pi/2]]){
 const g=group(scene,x,0,z,a)
 for(let [y,h,d,m] of [[5.4,10.8,3.2,walnut],[11.2,1.8,4,oak],[287,14,5,trim],[281,3,8,trim],[291,6,14,trim]])box(g,0,y,d/2,w,h,d,m,.53)
 if(a===pi)door(g)
 if(a===0){
 for(let i=-2;i<=2;i++){
 for(let s of [-1,1])box(g,i*92+s*41,48,.9,2,59,2,green,.43)
 for(let y of [18,78])box(g,i*92,y,.9,84,2,2,green,.43)}
 box(g,0,86,2,506,4,5,green,.64)
 
 }
 }
 rug()
}
