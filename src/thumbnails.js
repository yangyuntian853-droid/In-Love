import {turntable} from './model-preview.js'
import {arrange} from './home.js'
import {catalog} from './data.js'
arrange()
const stage=turntable(338,true),all={}
for(const key of Object.keys(catalog)){
 stage.show(key)
 all[key]=stage.canvas.toDataURL('image/webp',.92)
}
stage.clear()
window.models=all
