import {catalog} from './data.js'
import {privateFrame} from './reels.js'
import {maxFov} from './movement.js'

// Only stable, public features belong in the tour. Labels never interpolate
// a person's name, story, letter, photo caption or custom object title.
export function tourStops(hits,touch=false,lessonHit,empty=false){
 const named=id=>hits.find(h=>h.doit===id)
 const spot=(hit,label,cmd=hit?.doit)=>({hit,label,cmd})
 const tableBook=hits.find(h=>h.doit==='album'&&h.box.min.z>0)
 const table=[2,0].map(n=>hits.find(h=>h.record?.kind==='item'&&h.record.slot===n&&!privateFrame(h.record)))
 const prop=table.find(h=>h?.record.key==='mug')||table.find(Boolean)
 const cup=prop?.record.key==='mug'
 const name=catalog[prop?.record.key]?.[0]||'信物'
 const frame=hits.find(h=>h.frame===2)
 const stops=[
  {id:'front',place:'门口',title:'欢迎来到爱里',
   text:touch?'拖动画面看看四周，推左侧摇杆走几步。':'拖动画面看看四周，按 W A S D 在屋里走走。',
   tip:'接下来，跟着光点逛逛小屋。点亮起的物件，就能走近它的故事。',targets:[]},
  {id:'table',place:'茶几',art:prop?'table':'album',title:prop?'一件信物，一个故事':'翻开茶几上的相册',
   text:cup?'点一下热可可，读读杯子里的故事。再碰一下杯子，看看会发生什么。':prop?
    '点一下茶几上的信物，走近读它的故事。试着再碰一下，看看它有什么变化。':
    '点开相册，轻点空位就能放入照片。茶几上还有空位，留给你喜欢的物件。',
   tip:'自由探索时，拖动信物可以换个位置。点「添加回忆」，就能放进新物件。',
   aim:prop?[-67,56,28]:[-74,53,52],span:[54,98],
   targets:[prop?spot(prop,name):null,spot(tableBook,'相册')]},
  {id:'shelf',place:'书架',title:'想起一个人',
   text:empty?'红书《爱的来处》会记住你在回忆里写下的人。等有了名字，就能点亮与那个人有关的物件。':'点开红书《爱的来处》。选一个人，再点「点亮房间」，看看哪些物件亮了。',
   tip:'红书旁的六册书，收着最近的文字。点有标题的书脊就能读。',
   aim:[-122,172,-242],span:[34,94],
   targets:[spot(named('people'),'爱的来处')]},
  {id:'desk',place:'书桌',title:'把今天写下来',
   text:'点日记写下今天，点信封给人写信。红邮箱里能收信，没寄出的信藏在右边抽屉里。',
   tip:'走到椅子旁还可以坐下，慢慢翻相册、读日记。想起身时，点「起身」。',
   eye:[-14,154,-122],aim:[-19,80,-240],span:[46,165],
   targets:[spot(named('diary'),'日记'),spot(named('inbox'),'红邮箱'),spot(named('letters'),'信封')]},
  {id:'clock',place:'摆钟',title:'回到某年某月',
   text:empty?'点开摆钟，试着拨动指针。等你留下第一段回忆，对应的月份就会亮起一个红点。':'点墙上的摆钟，拨动指针按月找回忆。记不清日子的话，碰一下钟摆，随机读一段。',
   tip:'钟面上的红点代表那个月有回忆。选好月份，还可以从那里开始放映。',
   aim:[198,192,-270],span:[54,106],
   targets:[spot(named('timeline'),'按月查找')]},
  {id:'wall',place:'照片墙',title:'挂起来，或好好收藏',
   text:empty?'空相框留给你喜欢的照片。点开下方的收藏箱，可以挑一件物品，放进小屋。':'点相框翻翻相册，再打开下方的收藏箱。没摆出来的照片和信物都在里面。',
   tip:'自由探索时，点空相框挂上照片，拖动就能换位置。误删的回忆可以去收藏箱找回。',
   aim:[236,136,-28],span:[79,282],
   // A tutorial marker must not open a file picker on an empty frame.
   targets:[spot(frame,'翻相册','album'),spot(named('box'),'收藏箱')]},
  {id:'projector',place:'唱片柜',title:'把回忆放成电影',
   text:empty?'放映机会按时间串起你的故事。点开它，选择「添加第一段回忆」，就能开始记录。':'点门边的放映机，让回忆按时间播放。选一位想念的人，也能只看与对方有关的片段。',
   tip:'想亲手选片，在「房间导览」里打开「自选胶卷」，就能剪一部自己的电影。',
   aim:[-81,113,258],span:[55,75],
   targets:[spot(named('cinema'),'放映机')]},
  {id:'parcel',place:'家门口',title:'门前有一份礼物',
   text:'点开这个示例包裹，拆开绸带，转一转里面的礼物。朋友寄来的包裹也会放在这里。',
   tip:'想送朋友一份礼物？点「添加回忆 → 定制礼物」，选条绸带，再写张卡片。',
   eye:[52,77,148],aim:[80,16,240],span:[48,78],
   targets:[spot(lessonHit,'试拆包裹')]}
 ]
 for(const stop of stops)stop.targets=stop.targets.filter(t=>t?.hit)
 return stops
}

// Keep secondary objects in the lesson usable without crowding the scene
// with more labels. Only explicitly requested actions open a reader.
export function tourAction(stop,hit){
 if(!hit||!stop)return
 const target=stop.targets.find(t=>t.hit===hit||t.hit.record&&t.hit.record.id===hit.record?.id)
 if(target)return target.cmd
 if(stop.id==='wall'&&Number.isInteger(hit.frame))return 'album'
 if(stop.id==='desk'&&hit.view==='desk'&&['far','lamps','album'].includes(hit.doit))return hit.doit
 if(stop.id==='shelf'&&hit.view==='shelf'&&!hit.record&&hit.doit!=='people')return hit.doit
 if(stop.id===hit.view&&hit.record?.kind==='item'&&!privateFrame(hit.record))return hit.doit
}

// Frame the subject above the note. Pull back on narrow screens so the
// outer targets stay in view without changing their actual picking bounds.
export function tourView(stop,views,width,height,cardHeight){
 const [x,y,z]=stop.eye||views[stop.id]
 const [a,b,c]=stop.aim,dx=a-x,dy=b-y,dz=c-z
 const aspect=width/height,dist=Math.hypot(dx,dy,dz)
 const angle=2*Math.atan(stop.span[1]/(dist*2*aspect))*180/Math.PI
 const fov=Math.min(maxFov(aspect,3),Math.max(angle,stop.span[0]))
 const shift=Math.min(.42,Math.max(.17,cardHeight/height-.035))
 const pitch=Math.atan2(dy,Math.hypot(dx,dz))-Math.atan(shift*Math.tan(fov*Math.PI/360))
 return [x,y,z,Math.atan2(-dx,-dz),pitch,fov]
}

export const tourKey='sunroom:first-visit:1'
export function offerTour(route){
 if(route)return route==='tour'
 try{return localStorage.getItem(tourKey)!=='seen'}catch{return true}
}
export function rememberTour(){
 try{localStorage.setItem(tourKey,'seen')}catch{}
}
