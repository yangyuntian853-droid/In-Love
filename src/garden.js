// Local window coordinates. The lake stays distant, while real branches move
// against the shoreline when the visitor walks from one pane to the next.
import {T,scene,pi,tau,V,mesh,mat,texture,noise} from './base.js'
import {rod} from './materials.js'
import lake from './web/lake.webp'

export const outside=new T.TextureLoader().loadAsync(lake).then(map=>{
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 const mist=texture(256,256,(x,y)=>128+178*noise(5*x,5*y)+86*noise(13*x,13*y)+42*noise(29*x,29*y)+24*noise(83*x,83*y))
 mist.wrapS=mist.wrapT=T.MirroredRepeatWrapping
 const sky=new T.ShaderMaterial({uniforms:{shore:{value:map},mist:{value:mist}},side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 ray;void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 ray=p.xyz-cameraPosition;
 gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`uniform sampler2D shore,mist;varying vec3 ray;
 void main(){
 vec3 d=normalize(ray);
 float a=atan(-d.z,-d.x), lat=asin(clamp(d.y,-1.,1.));
 float u=.5+a*.305, v=.52+lat*.737;
 vec3 lake=texture2D(shore,vec2(u,v)).rgb;
 // At high elevations the view changes into a sky dome. Sample in
 // Cartesian space so neither the clouds nor the gradient have a pole.
 vec2 air=d.xz/(.21+max(0.,d.y));
 float vapour=texture2D(mist,air*vec2(1.,1.9)).r*.75+texture2D(mist,air*vec2(2.,5.)).r*.25;
 float glow=pow(max(0.,dot(d,normalize(vec3(-.64,.54,.73)))),5.);
 vec3 blue=mix(vec3(.32,.58,.9),vec3(.071,.29,.63),smoothstep(.42,1.,d.y));
 vec3 sky=blue+glow*vec3(.48,.29,.09);
 sky=mix(sky,vec3(1.,.96,.87),.49*smoothstep(.50,.89,vapour));
 vec3 c=mix(lake,sky,smoothstep(.865,.998,v));
 // The steep bank below the houses is masked with actual foreground foliage.
 vec2 bank=d.xz/max(.18,-d.y);
 float grass=texture2D(mist,bank*4.).r*.67+texture2D(mist,bank*17.).r*.33;
 vec3 hill=mix(vec3(.031,.066,.013),vec3(.58,.48,.088),grass*grass);
 c=mix(hill,c,smoothstep(.003,.103,v));
 gl_FragColor=vec4(c*1.23+.012,1.);
 }`})
 const o=mesh(scene,new T.SphereGeometry(2010,48,28),sky,0,140,0)
 o.castShadow=o.receiveShadow=false
 o.renderOrder=2
})

export function garden(parent){
 let seed=6321
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const positions=[],colors=[],indices=[]
 const barkTex=texture(256,256,(x,y)=>147+146*noise(x*33,y*4)+80*noise(x*137,y*18)+56*noise(x*93,y*86))
 const bark=mat('#846446',.9,0,{map:barkTex,emissive:0x3c2b1c,bumpMap:barkTex,bumpScale:.09})
 function limb(a,b,r,t){
 const shift=b.clone().sub(a).normalize().multiplyScalar(.36*r)
 const o=rod(parent,a.clone().sub(shift).toArray(),b.clone().add(shift).toArray(),r,bark,t,r>3?11:5)
 o.castShadow=o.receiveShadow=false
 }
 const palettes=[
 [0x586d1c,0x889526,0xb6ac30,0xdebd3a,0xffce45,0x62852b],
 [0x425e24,0x6f8520,0x9aab39,0xccbd31,0xeecc4e,0xadc44b],
 [0x304c23,0x68842b,0x92a534,0x4c711d,0x8d9a24,0xccaa2c]
 ].map(row=>row.map(col=>new T.Color(col)))
 function leaf(anchor,dir,pal,lit){
 const scale=6.5+rand()*9.5
 dir.normalize()
 const side=V(-dir.z,0,dir.x).normalize().applyAxisAngle(dir,rand()*1.75-.7)
 const offset=positions.length/3, base=pal[Math.floor(rand()*pal.length)].clone().multiplyScalar(lit*(.64+rand()*.92))
 const width=.22+rand()*.12, bend=.15+rand()*.25
 function point(t,u,brightness){
 const h=anchor.clone().addScaledVector(dir,scale*t).addScaledVector(side,u*scale*width)
 h.y+=scale*(t*(1.-t)*bend*2-.26*t*t-.069*Math.abs(u))
 positions.push(h.x,h.y,h.z)
 colors.push(base.r*brightness+.014,base.g*brightness+.013,base.b*brightness+.006)
 }
 point(0,0,.36);point(.25,-.9,.69);point(.29,1,.92);point(.48,0,1.13);point(.66,-.68,.73);point(.71,.65,1.02);point(1,0,.95)
 for(const j of [0,1,3,0,3,2,1,4,3,3,5,2,3,4,6,3,6,5])indices.push(offset+j)
 }
 function spray(base,tip,pal,lit){
 const t=tip.clone().sub(base).normalize()
 limb(base,tip,.48,.13)
 const phi=rand()*tau
 for(let i=0;i<9;i++){
 const a=phi+2.4*i,p=base.clone().lerp(tip,.12+.11*i)
 leaf(p,V(Math.cos(a),rand()*1.83-1,Math.sin(a)).addScaledVector(t,.51),pal,lit)
 }
 }
 function branch(start,finish,r,pal,level,lit){
 let last=start
 const n=level===2?6:4
 for(let i=1;i<=n;i++){
 const t=i/n,pt=start.clone().lerp(finish,t)
 pt.y+=(6*level+3)*Math.sin(t*pi)
 pt.add(V(rand()*6-3,rand()*6-3,rand()*9-4))
 limb(last,pt,r*(1.12-(i-1)/n),r*(1.12-t))
 last=pt
 if(level&&i>0){
 const sign=i%2?-1:1
 const vec=finish.clone().sub(start).normalize()
 const tip=pt.clone().addScaledVector(vec,level*(10+14*rand())).add(V((rand()-.5)*36,level*(rand()-.32)*31,level*sign*(12+rand()*25)))
 branch(pt,tip,r*.4,pal,level-1,lit)
 }else if(!level){
 const a=rand()*tau
 spray(pt,pt.clone().add(V(22*Math.cos(a),rand()*33-13,22*Math.sin(a))),pal,lit*(.78+rand()*.48))
 }
 }
 }
 // Sweep tapered, continuous fluted trunks through the branch nodes.
 function tree(points,radius){
 const path=new T.CatmullRomCurve3(points)
 const g=new T.TubeGeometry(path,64,1,17,false)
 const {position,uv}=g.attributes
 for(let i=0;i<position.count;i++){
 const t=uv.getX(i),angle=uv.getY(i)
 const c=path.getPointAt(t),q=V().fromBufferAttribute(position,i).sub(c)
 const r=radius*(1.08-.78*t)*(.98+.054*Math.sin(angle*tau*5+7*t)+.032*Math.sin(angle*tau*11))
 q.multiplyScalar(r).add(c);position.setXYZ(i,q.x,q.y,q.z)
 uv.setXY(i,angle*2,t*8)
 }
 g.computeVertexNormals()
 const trunk=mesh(parent,g,bark)
 trunk.castShadow=trunk.receiveShadow=false
 }
 for(const side of [-1,1]){
 const pal=palettes[side<0?0:1]
 const trunk=side<0
 ?[V(-498,-360,-307),V(-479,-100,-369),V(-452,75,-376),V(-396,148,-343),V(-374,254,-313),V(-309,378,-272),V(-353,549,-342)]
 :[V(414,-360,-386),V(393,-61,-359),V(373,35,-348),V(365,144,-318),V(342,218,-293),V(356,374,-347),V(389,585,-321)]
 tree(trunk,side<0?31:22)
 const arms=side<0?[[2,289,134,-329],[3,487,240,-244],[3,213,269,-269],[4,184,232,-201],[4,112,319,-243],[4,393,339,-175],[5,37,389,-263],[5,242,421,-341]]
 :[[2,265,96,-287],[3,461,211,-329],[3,245,276,-297],[4,183,263,-203],[4,236,339,-210],[4,432,333,-157],[5,107,387,-257],[5,315,505,-324]]
 for(let [i,x,y,z] of arms){
 branch(trunk[i],V(x*side,y,z),4+rand()*2.3,pal,2,1.05)
 }
 }
 // Low, dense shrubs outside the sill keep downward views layered.
 for(let j=-4;j<=4;j++){
 const x=j*76
 const start=V(x,-220,-134-rand()*50)
 for(let i=0;i<5;i++){
 let tip=V(x+75*(rand()-.5),-60+rand()*45+Math.abs(j)*9,start.z+rand()*109-58)
 branch(start,tip,2.5,palettes[2],1,.67+rand()*.48)
 }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setIndex(indices)
 const canopy=mesh(parent,geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 canopy.castShadow=canopy.receiveShadow=false
}
