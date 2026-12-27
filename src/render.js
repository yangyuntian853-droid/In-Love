import {T,scene,V,pi} from './base.js'
// Static batches preserve material identity and limit work when looking away.
export function batch(root=scene){
 root.updateMatrixWorld(true)
 const groups=new Map()
 root.traverse(o=>{
 if(!o.isMesh||o.userData.movable||o.material.transparent||o.material.alphaTest||o.material.vertexColors)return
 let center=V().setFromMatrixPosition(o.matrixWorld)
 let key=[o.material.id,o.castShadow,o.receiveShadow,Math.floor((center.x+340)/226),Math.floor((center.z+290)/193)].join(':')
 if(!groups.has(key))groups.set(key,[])
 groups.get(key).push(o)
 })
 for(let objects of groups.values()){
 if(objects.length<2)continue
 let n=0,k=0
 for(let o of objects){let g=o.geometry;n+=g.attributes.position.count;k+=g.index?.count??g.attributes.position.count}
 let g=new T.BufferGeometry(),id=new Uint32Array(k),pos=new Float32Array(3*n),nor=new Float32Array(3*n),uv=new Float32Array(2*n)
 let i=0,j=0
 for(let o of objects){
 let geo=o.geometry;geo.applyMatrix4(o.matrixWorld)
 let a=geo.attributes
 pos.set(a.position.array,i*3);nor.set(a.normal.array,i*3);if(a.uv)uv.set(a.uv.array,i*2)
 if(geo.index)for(let t of geo.index.array)id[j++]=i+t
 else for(let t=0;t<a.position.count;t++)id[j++]=i+t
 i+=a.position.count;o.removeFromParent()
 }
 for(let [name,b,s] of [['position',pos,3],['normal',nor,3],['uv',uv,2]])g.setAttribute(name,new T.BufferAttribute(b,s))
 g.setIndex(new T.BufferAttribute(id,1))
 let el=objects[0],o=new T.Mesh(g,el.material);o.castShadow=el.castShadow;o.receiveShadow=el.receiveShadow;root.add(o)
 }
 root.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false})
}
export function makeRenderer(canvas,cam){
 const r=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false})
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap
 const sun=new T.DirectionalLight(0xffd898,8.4)
 sun.position.set(-922,489,412)
 sun.target.position.set(-26,60,0);scene.add(sun,sun.target);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-482,right:482,top:524,bottom:-432,near:12,far:1810})
 sun.shadow.camera.updateProjectionMatrix()
 const size=Math.min(r.capabilities.maxTextureSize,innerWidth<700?2048:4096)
 sun.shadow.mapSize.set(size,size);sun.shadow.normalBias=.22;sun.shadow.bias=-.000093;sun.shadow.radius=6.2
 r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true
 const sky=new T.HemisphereLight(0xf6f8ff,0xffdcc0,1.0)
 scene.add(sky)
 const fill=new T.PointLight(0xfff6e7,54000,740,2);fill.position.set(-159,210,13);scene.add(fill)
 const hue=new T.PointLight(0xffe3b6,40800,535,2);hue.position.set(129,220,27);scene.add(hue)
 scene.background=new T.Color(0xf4ecd1)
 const lamps=[]
 scene.traverse(o=>{if(o.isLight&&o!==sun&&o!==sky&&o!==fill&&o!==hue) lamps.push([o,o.intensity])})
 const hdr=!!r.extensions.has('EXT_color_buffer_float')
 const target=new T.WebGLRenderTarget(2,2,{type:hdr?T.HalfFloatType:T.UnsignedByteType,depthTexture:new T.DepthTexture(2,2,T.UnsignedIntType)})
 const u={matrix:{value:new T.Matrix4()},pic:{value:target.texture},dep:{value:target.depthTexture},pixel:{value:new T.Vector2()},span:{value:1},fast:{value:0}}
 // Reuse the depth reconstruction below. A pool of lamplight stays on the
 // actual keepsake, even as the viewer moves past an object in front of it.
 const spots=Array.from({length:30},()=>new T.Vector4())
 Object.assign(u,{spots:{value:spots},spotCount:{value:0},shade:{value:0}})
 const mat=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`
 varying vec2 v;uniform mat4 matrix;uniform vec2 pixel;uniform sampler2D pic,dep;uniform float span,fast;
 uniform vec4 spots[30];
 uniform int spotCount;
 uniform float shade;
 vec3 lightAt(vec2 coord){
 vec3 rgb=texture2D(pic,coord).rgb;
 return clamp(rgb,vec3(0.),vec3(3.5));
 }
 float depth(vec2 p){return 9000./(3000.-texture2D(dep,p).r*2997.);}
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00584))));}
 void main(){
 float z=depth(v),side=span*z;
 vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
 float l=z-depth(v-dx),r=depth(v+dx)-z,b=z-depth(v-dy),t=depth(v+dy)-z;
 vec3 normal=normalize(vec3(abs(l)<abs(r)?l:r,abs(b)<abs(t)?b:t,side));
 float phi=hash(gl_FragCoord.xy)*6.283;
 vec2 m=vec2(cos(phi),sin(phi));float occ=0.;
 int n=fast>.5?7:20;
 for(int i=0;i<20;i++){
 if(i>=n)break;
 float k=(float(i)+.4)/float(n);
 vec2 d=m*(1.4*side+min(31.,z*.102)*k*k);
 vec3 a=vec3(d,z-depth(v+pixel*d/side));float dist=length(a);
 occ+=max(0.,dot(normal,a)/dist-.095-.14*side/dist)*(1.-smoothstep(1.,39.,dist));
 m=mat2(-.73737,.67549,-.67549,-.73737)*m;
 }
 vec3 col=lightAt(v);
 if(max(col.r,max(col.g,col.b))>.11){
 vec3 c1=lightAt(v+dx*1.7),c2=lightAt(v-dx*1.7);
 vec3 c3=lightAt(v+dy*1.7),c4=lightAt(v-dy*1.7);
 float bound=min(max(c1.r,c2.r),max(c3.r,c4.r));
 if(col.r>bound*2.2+.09)col=(c1.r+c2.r<c3.r+c4.r?c1+c2:c3+c4)*.5;
 }
 if(fast<.5){
 vec3 glow=vec3(0.);
 for(int j=0;j<10;j++){
 glow+=max(vec3(0.),lightAt(v+pixel*m*(2.+float(j)*2.2))-.95);
 m=mat2(-.73737,.67549,-.67549,-.73737)*m;
 }
 col+=glow*.009;
 }
 col*=exp(-vec3(3.65,3.89,4.13)*occ/float(n));
 vec2 pt=v-.5;
 vec4 world=matrix*vec4(v*2.-1.,texture2D(dep,v).r*2.-1.,1.);
 vec3 p=world.xyz/world.w;
 float walls=min(253.-abs(p.x),285.-abs(p.z));
 float wallDist=max(0.,walls);
 
 float bounce=.82+.18*smoothstep(0.,72.,wallDist);
 if(walls<.6)bounce=.82+.18*smoothstep(0.,68.,min(p.y,293.-p.y));
 if(walls>0.&&p.y<1.5)bounce*=.6+.4*smoothstep(0.,59.,wallDist);
 if(p.y<2.){
 vec2 desk=abs(p.xz-vec2(-14.,-245.))/vec2(102.,47.);
 vec2 sofa=abs(p.xz-vec2(-197.,6.))/vec2(69.,152.);
 vec2 table=abs(p.xz-vec2(-74.,17.))/vec2(56.,94.);
 vec2 shelves=abs(p.xz-vec2(-24.,-259.))/vec2(260.,42.);
 vec2 music=abs(p.xz-vec2(-123.,258.))/vec2(116.,43.);
 float f=min(max(desk.x,desk.y),max(sofa.x,sofa.y));
 f=min(f,min(max(shelves.x,shelves.y),max(music.x,music.y)));
 bounce*=.35+.65*smoothstep(.39,1.24,f);
 bounce*=.44+.56*smoothstep(.13,1.08,length(table));
 }
 if(p.x< -265.)bounce=1.;
 col*=bounce*(1.016-.93*dot(pt,pt));
 if(spotCount>0){
  float warm=0.;
  for(int i=0;i<30;i++){
   if(i>=spotCount)break;
   vec3 offset=(p-spots[i].xyz)/spots[i].w;
   float d=dot(offset,offset);
   warm=max(warm,1.-smoothstep(.20,2.8,d));
  }
  vec3 lamplight=vec3(1.,.68,.32);
  col*=mix(vec3(1.),vec3(.18,.155,.135),shade*(1.-warm));
  col+=warm*lamplight*(.095+.74*min(col,vec3(.75)));
 }
 
 col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);
 col=mix(vec3(dot(col,vec3(.24,.69,.07))),col,.89);
 col=pow(max(vec3(0.),col),vec3(.47));
 col=col*.986+vec3(.016,.019,.022);
 col+=.012*(hash(gl_FragCoord.yx*1.34)-.5);
 gl_FragColor=vec4(col,1.);
 }`})
 const post=new T.Mesh(new T.PlaneGeometry(2,2),mat),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 let scale=1,elapsed=0,steps=0
 const resize=()=>{
 let dpr=Math.min(2,Math.max(devicePixelRatio,1.25),Math.sqrt(2700000/innerWidth/innerHeight))
 r.setSize(Math.round(innerWidth*dpr),Math.round(innerHeight*dpr),false)
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 }
 resize()
 return {resize,illuminate(boxes,shade=1){
 const center=V()
 u.spotCount.value=Math.min(spots.length,boxes.length)
 u.shade.value=shade
 for(let i=0;i<u.spotCount.value;i++){
  const box=boxes[i]
  box.getCenter(center)
  spots[i].set(center.x,center.y,center.z,Math.max(13,box.getSize(V()).length()*.68))
 }
 },dim(t){
 sun.intensity=8.4*(1-t)**3
 sky.intensity=1-.962*t
 fill.intensity=54000*(1-.985*t)
 hue.intensity=40800*(1-.921*t)
 for(const [o,p] of lamps)o.intensity=p*(1-.93*t)
 },refresh(){r.shadowMap.needsUpdate=true},draw(moving,dt){
 if(moving&&dt<.25){elapsed+=dt;steps++
 if(steps>=20){if(elapsed/steps>.035)scale=Math.max(.69,scale-.14);else if(elapsed/steps<.019)scale=Math.min(1,scale+.09)
 steps=0;elapsed=0}}
 let s=moving?Math.min(1,Math.sqrt(1170000/canvas.width/canvas.height))*scale:1
 let w=Math.round(canvas.width*s),h=Math.round(canvas.height*s)
 target.samples=Math.min(r.capabilities.maxSamples,moving?2:4)
 if(target.width!==w||target.height!==h||u.fast.value!==Number(moving)){target.dispose();target.setSize(w,h)}
 u.fast.value=Number(moving);u.span.value=2*Math.tan(cam.fov*pi/360)/h
 u.pixel.value.set(1/w,1/h)
 r.setRenderTarget(target);r.render(scene,cam);u.matrix.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse)
 r.setRenderTarget(null);r.render(post,ortho)
 }}
}
