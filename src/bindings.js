import {T,mat,surface,texture,noise,group,mesh,box,plane,pi} from './base.js'
import {fiber,gold} from './materials.js'

// All printed spines share an atlas. The six editable journal titles use
// their own smaller sheet so changes never disturb the printed collection.
const dyes=['#516964','#a65b3c','#d0af82','#53352c','#90927e','#8d4130','#e4d1ae','#49545a','#997350','#bc9763','#79714e','#c48258']
const titles=['边城','小王子','山海经','浮生六记','朝花夕拾','城南旧事','人间草木','雪国','野草','背影','瓦尔登湖','老人与海','长安的荔枝','茶馆','围城','飞鸟集','故乡','呼兰河传','繁星','海底两万里','呐喊','月亮与六便士','平凡的世界','红楼梦','草房子','昆虫记','局外人','傅雷家书','鲁滨逊漂流记','百年孤独','简爱','乡土中国']
const tucked=['我与地坛','爱的艺术','你一生的故事']
const colors=[2,0,6,3,4,11,6,7,8,1,9,5,10,6,0,2,11,8,2,7,5,6,9,0,4,1,10,8,6,3,2,11,0,1,6]
const personal=[0,1,7,6,5,10]
const printed=titles.concat(tucked),columns=Math.ceil(printed.length/4)
const spines=[]
const cloth=dyes.map(c=>mat(c,.8,0,{bumpMap:fiber,bumpScale:.052}))
const leaves=texture(512,256,(u,v,i,j)=>213+noise(12*u,215*v)*44+noise(3*u,109*v)*39+Math.sin(j*2.8)*13)
const paper=mat('#f2ddb1',.86,0,{map:leaves,bumpMap:leaves,bumpScale:.04})
const W=168,H=720
function paint(c,k,idx,title,color,user=false){
 const cols=user?personal.length:columns
 c.save();c.translate((k%cols)*W,Math.floor(k/cols)*H)
 c.beginPath();c.rect(0,0,W,H);c.clip()
 const dark=[2,4,6,9,11].includes(color),style=user?1:idx%5
 const ink=dark?'#472e22':'#f4d395',accent=dark?'#7e4528':'#daa85c'
 c.drawImage(fiber.image,0,0,W,H)
 c.fillStyle=dyes[color];c.globalCompositeOperation='multiply';c.fillRect(0,0,W,H)
 c.globalCompositeOperation='source-over'
 c.fillStyle='#ffe7c624';c.fillRect(0,0,W,H)
 function rule(y,h=3,x=18,col=accent){c.fillStyle=col;c.fillRect(x,y,W-2*x,h)}
 function text(s,y,sz,color=ink){
 c.font='600 '+sz+'px "Songti SC",STSong,serif';c.fillStyle=color;c.textAlign='center';c.fillText(s,W/2,y,W-38)
 }
 const chars=Array.from(title).slice(0,6)
 if(style===2||style===4){
 const y=85,h=chars.length*58+40
 c.fillStyle=style===2?'#e8d6af':'#643326';c.fillRect(33,y,102,h)
 c.strokeStyle=style===2?'#98754c':'#d4a15a';c.lineWidth=2;c.strokeRect(39,y+6,90,h-12)
 chars.forEach((t,i)=>text(t,y+58+i*58,43,style===2?'#483429':'#f6d699'))
 }else{
 const dy=user?74:style===1?65:55,sz=user?59:style===1?50:42
 const start=user?329-(chars.length-1)*dy/2:style===1?172:145
 chars.forEach((t,i)=>text(t,start+dy*i,sz))
 }
 if(style===0||style===4||user){
 for(const y of [41,647]){rule(y,3);rule(y+9,5)}
 text('✦',user?610:521,34,accent)
 }else if(style===1){rule(64,9,0);rule(579,4,0);rule(650,9,0)}
 else if(style===3){rule(540,2,41);text('❦',490,57,accent)}
 if(!user){
 text(['文 库','小 舟','拾 光','远 山','松 风'][style],625,24)
 if(style===1||style===2)text(['Ⅰ','Ⅱ','Ⅲ','Ⅳ'][idx%4],543,39)
 }
 const edge=c.createLinearGradient(0,0,W,0)
 for(const [a,b] of [[0,'#241406a0'],[.07,'#23180733'],[.12,'#ffefd135'],[.23,'#ffe3a906'],[.8,'#30170c10'],[.96,'#25130545'],[1,'#eacf9d70']])edge.addColorStop(a,b)
 c.fillStyle=edge;c.fillRect(0,0,W,H)
 for(let i=0;i<1200;i++){
 const u=(Math.sin(i*7321+idx)*4423)%1,v=Math.abs(Math.sin(i*3.93+k)*4567%1)
 c.fillStyle=i%3?'#37140721':'#fff4c141'
 c.fillRect(u<0?W*u**4*.5:W-W*u**4*.5,H*v,1+i%3,1+i%7)
 }
 c.restore()
}
const map=surface(W*columns,H*4,c=>printed.forEach((t,i)=>paint(c,i,i,t,colors[i])))
const jacket=mat('#ffffff',.66,.04,{map})
const live=surface(W*personal.length,H,()=>{})
const journal=mat('#ffffff',.56,.06,{map:live})
const memory=[]
export function retitle(i,name){
 if(name===memory[i])return
 memory[i]=name
 paint(live.image.getContext('2d'),i,i,name,personal[i],true)
 live.needsUpdate=true
}
// Local origin is the centre of the foot. Page edges run across the
// thickness of the binding, including the head and fore-edge of a laid book.
export function volume(parent,w,h,d,id,user=false){
 const p=group(parent),m=cloth[user?personal[id]:colors[id]]
 const board=Math.min(.26,w*.066),bow=Math.min(.68,w*.11)
 const block=box(p,0,h/2,-.12,w-2*board,h-.52,d-.66,paper)
 const uv=block.geometry.attributes.uv
 for(let i=0;i<uv.count;i++){
 const a=uv.getX(i),b=uv.getY(i)
 uv.setXY(i,b,a*w*.17)
 }
 for(const s of [-1,1])box(p,s*(w-board)/2,h/2,-.15,board,h,d-.30,m,.075)
 const g=new T.BoxGeometry(w,h,.49,12,1,1),a=g.attributes.position,tex=g.attributes.uv
 const cols=user?personal.length:columns
 for(let i=0;i<a.count;i++){
 const u=a.getX(i)/w+.5,v=a.getY(i)/h+.5
 const curve=Math.sqrt(1-.88*(u*2-1)**2)
 a.setZ(i,a.getZ(i)+bow*(curve-.35))
 tex.setXY(i,(id%cols+.012+.976*u)/cols,(Math.floor(id/cols)+.992-.984*v)/(user?1:4))
 }
 for(let i=0;i<tex.count;i++)tex.setY(i,1-tex.getY(i))
 g.computeVertexNormals()
 const spine=mesh(p,g,user?journal:jacket,0,h/2,d/2-.25)
 if(!user&&id>=titles.length){
  // Keep just these curved faces intact for click picking after static batching.
  spine.userData.movable=true
  spines[id-titles.length]=spine
 }
 if(user||id%5===0){
 for(let y of [h*.115,h*.89]){
 const fillet=new T.PlaneGeometry(w*.91,.13,12,1),pos=fillet.attributes.position
 for(let i=0;i<pos.count;i++)pos.setZ(i,bow*(Math.sqrt(1-.88*(2*pos.getX(i)/w)**2)-.35))
 fillet.computeVertexNormals()
 mesh(p,fillet,gold,0,y,d/2+.036)
 }
 }
 return p
}
let seed=92
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
export function row(p,x,y,w){
 // Reserve the full horizontal projection of each leaning volume.
 let left=x-w/2+2,stop=x+w/2-2
 let n=0,series=Math.floor(random()*titles.length),common=23+random()*7
 while(stop-left>2.9){
 const id=(series+n*7)%titles.length,h=n%5===2?common:21+random()*11.5
 const width=Math.min(stop-left,2.55+random()*3.6),d=h*.48+4.4+random()*2.5
 let tilt=0
 if(n&&stop-left>width+4&&random()<.18)tilt=.10+random()*.115
 tilt=Math.min(tilt,Math.asin(Math.min(1,(stop-left-width)/h)))
 const a=Math.abs(tilt),c=Math.cos(a),s=Math.sin(a)
 const book=volume(p,width,h,d,id)
 book.rotation.z=tilt
 book.position.set(left+h*s+width*c/2,y+width*s/2,15.3+random()*4.4-d/2)
 left+=h*s+width*c+.09+random()*.22
 if(++n%6===0&&stop-left>10)left+=random()*2.3
 }
}
// Ordinary room markers and hover picking never see these bindings.
export function tuckedRow(p,x,y,w){
 // Follow the varying trim size, depth and spacing of ordinary neighbours.
 // x offsets include the horizontal projection of the slight lean.
 const sizes=[[5.5,27.3,18.8,18.8,.046],[4.65,24.8,18,18.35,0],[5.75,29.1,20,18.7,0]]
 const left=x-w/2,right=x+w/2
 let foot=x-4.6
 row(p,(left+foot)/2,y,foot-left+1.45)
 sizes.forEach(([width,h,d,front,angle],i)=>{
  const book=volume(p,width,h,d,titles.length+i)
  const c=Math.cos(angle),s=Math.sin(angle)
  book.rotation.z=angle
  book.position.set(foot+h*s+width*c/2,y+width*s/2,front-d/2)
  foot+=h*s+width*c+.18
 })
 row(p,(foot+right)/2,y,right-foot+1.45)
}
export function spineAt(raycaster){
 const hit=raycaster.intersectObjects(spines,false)[0]
 return hit&&hit.face.normal.z>0?spines.indexOf(hit.object):-1
}
export function stackBooks(p,x,y,z,n,scale=1,ids=[]){
 const g=group(p,x,y,z,.085)
 g.scale.setScalar(scale)
 let foot=0
 for(let i=0;i<n;i++){
 const w=3.1+random()*1.9,h=28-i*.75+random(),d=19-i*.4
 const pivot=group(g,random()*1.5-.75,foot+w/2,random()-.5,random()*.16-.08)
 const id=ids[i]??Math.floor(random()*titles.length),b=volume(pivot,w,h,d,id)
 b.rotation.z=-pi/2;b.position.x=-h/2
 if(i===n-1){
 const m=mat('#fff',.65,0,{map:surface(512,352,(c,W,H)=>{
 c.strokeStyle=c.fillStyle='#e3be79';c.lineWidth=2
 c.strokeRect(10,10,W-20,H-20);c.strokeRect(16,16,W-32,H-32)
 c.textAlign='center';c.font='600 44px "Songti SC",serif'
 c.fillText(titles[id],W/2,157)
 c.font='30px Georgia';c.fillText('✦',W/2,226)
 }),transparent:true,depthWrite:false})
 plane(pivot,0,w/2+.035,-.4,h-1.3,d-1.5,m,-pi/2)
 }
 foot+=w
 }
 return g
}
