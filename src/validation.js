import {designValid} from './design.js'
import {catalog} from './data.js'
import {validPairs} from './echo-data.js'
import {validVoice} from './voice.js'

export function validateRoom(data,positions=12,frames=8){
 const rows=data.rows
 if(data.version!==1||!Array.isArray(rows))throw Error()
 const keys=new Set()
 for(let m of rows){
 if(!m||typeof m.id!=='string'||!/^\w+$/.test(m.id)||keys.has(m.id)||typeof m.title!=='string'||typeof m.when!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(m.when))throw Error()
 if(!validPairs(m))throw Error()
 keys.add(m.id)
 if(m.pocket!=null&&(!Number.isInteger(m.pocket)||m.pocket<0||m.pocket>50000))throw Error()
 if(m.dx!=null&&!Number.isFinite(m.dx)||m.dy!=null&&!Number.isFinite(m.dy))throw Error()
 for(const name of ['who','story','now'])if(m[name]!=null&&typeof m[name]!=='string')throw Error()
 if(m.mood!=null&&(!Number.isInteger(m.mood)||m.mood<0||m.mood>3))throw Error()
 if(m.sourceLetterId!=null&&(typeof m.sourceLetterId!=='string'||!/^\w+$/.test(m.sourceLetterId)))throw Error()
 if(m.voice!=null&&(m.kind!=='item'||!validVoice(m.voice)))throw Error()
 if(m.image!=null&&m.kind!=='photo')throw Error()
 if(!['text','photo','item'].includes(m.kind))throw Error()
 if(m.kind==='item'){
  if(!Number.isInteger(m.color)||m.color<0||m.color>7)throw Error()
  if(m.key==='custom'||m.key==='tripo'){
   if(m.key==='custom'&&!designValid(m.design))throw Error()
   if(m.key==='tripo'&&(typeof m.asset!=='string'||!/^[0-9a-f]{64}$/.test(m.asset)))throw Error()
   if(typeof m.preview!=='string'||m.preview.length>300000||
      !/^data:image\/(webp|png);base64,[a-zA-Z0-9+/=]+$/.test(m.preview))throw Error()
  }else if(typeof m.key!=='string'||!Object.hasOwn(catalog,m.key))throw Error()
 }
 if(m.design!=null&&(m.kind!=='item'||m.key!=='custom'))throw Error()
 if(m.asset!=null&&(m.kind!=='item'||m.key!=='tripo'))throw Error()
 if(m.preview!=null&&(m.kind!=='item'||!['tripo','custom'].includes(m.key)))throw Error()
 if(m.kind==='photo'&&typeof m.image!=='string')throw Error()
 if(m.kind==='photo'&&!/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(m.image))throw Error()
 if(m.kind==='text'&&!['letters','diary'].includes(m.type))throw Error()
 if(m.slot!=null){
 const k=m.kind+':'+m.slot
 if(!Number.isInteger(m.slot)||m.slot<0||m.slot>=(m.kind==='item'?positions:frames)||keys.has(k))throw Error()
 keys.add(k)
 }
 }
 return rows
}
