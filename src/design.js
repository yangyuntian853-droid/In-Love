// Legacy custom items still need validation when rooms are loaded or imported.
const templates={
 mug:   ['ceramic','#fff5df','#264b7e','#bc4139','flower'],
 vase:  ['ceramic','#d4e1cd','#397264','#bd5a46','flower'],
 box:   ['wood','#a95f3d','#e3b45b','#9c332e','heart'],
 lamp:  ['wood','#f4c477','#754128','#c9673d','stripe'],
 frame: ['wood','#ad6232','#e2b45f','#bd483a','heart'],
 book:  ['fabric','#3a685c','#e3b85f','#ffd79a','star'],
 bottle:['metal','#84afa0','#c98649','#f9e1a1','stripe'],
 parts: ['metal','#b4382c','#f4d992','#a4ccdc','none']
}
const materials=['wood','ceramic','metal','fabric','plastic']
const motifs=['none','flower','heart','star','stripe','dot']
const types=['box','sphere','cylinder','cone','torus']
const keys=['shape','body','trim','accent','material','motif','height','width','wear','parts']
const fields=['type','size','at','rotation','color']
const exact=(o,fields)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&
 (Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null)&&
 Reflect.ownKeys(o).length===fields.length&&fields.every(k=>Object.hasOwn(o,k))
const range=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max
const color=v=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v)
function array(v,min,max,check){
 if(!Array.isArray(v)||!range(v.length,min,max)||Reflect.ownKeys(v).length!==v.length+1)return false
 for(let i=0;i<v.length;i++)if(!Object.hasOwn(v,i)||!check(v[i]))return false
 return true
}
const vec=(v,min,max)=>array(v,3,3,n=>range(n,min,max))
function part(p){
 return exact(p,fields)&&types.includes(p.type)&&color(p.color)&&
  vec(p.size,.03,10)&&vec(p.at,-6,6)&&vec(p.rotation,-360,360)
}
export function designValid(s){
 return exact(s,keys)&&typeof s.shape==='string'&&Object.hasOwn(templates,s.shape)&&
  color(s.body)&&color(s.trim)&&color(s.accent)&&materials.includes(s.material)&&motifs.includes(s.motif)&&
  range(s.height,.65,1.45)&&range(s.width,.7,1.35)&&range(s.wear,0,1)&&
  (s.shape==='parts'?array(s.parts,1,24,part):array(s.parts,0,0,part))
}
export function defaultDesign(shape){
 if(typeof shape!=='string'||!Object.hasOwn(templates,shape))return null
 const [material,body,trim,accent,motif]=templates[shape]
 return {shape,body,trim,accent,material,motif,height:1,width:1,wear:0,parts:[]}
}
