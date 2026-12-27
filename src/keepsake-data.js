import {catalog} from './data.js'

export const moments={
 snowglobe:'下雪的时候，你最想和谁一起看？',
 musicbox:'哪段旋律一响，你就想起了那个人？',
 kite:'还记得陪你放风筝的那双手吗？',
 sewing:'谁曾一针一线，替你补好衣角？',
 cassette:'想和谁再分一次耳机？',
 kettle:'谁总会给你留一壶热水？',
 bento:'打开饭盒，最想闻到哪道菜？',
 scarf:'那个冬天，谁帮你系好了围巾？',
 case:'拖着行李箱，你走向了谁？',
 binoculars:'那天，你们一起看见了什么？',
 basket:'野餐布上，有谁爱吃的东西？',
 lantern:'天黑以后，谁为你留了一盏灯？',
 camera:'快门按下的那一刻，谁在笑？',
 flower:'这束花，想送给谁？',
 bear:'那时，你抱着它睡着了吗？',
 player:'唱针落下的时候，谁在你身边？',
 mug:'谁记得你喜欢几分甜？',
 train:'还记得陪你铺铁轨的人吗？',
 cake:'吹蜡烛之前，你看向了谁？',
 radio:'那年夏天，你和谁一起听广播？',
 boat:'要是风正好，你想和谁去看海？',
 orange:'谁把最甜的那瓣橘子留给了你？',
 clock:'那天起得很早，是为了见谁？',
 bag:'背包里，谁偷偷给你塞了点吃的？',
 jar:'每一颗星星里，藏着谁的心愿？',
 book:'哪一页上，留着熟悉的字迹？',
 house:'你心里的家，窗前站着谁？',
 phone:'听筒那头，最想听见谁的声音？',
 globe:'还想和谁一起去那个地方？',
 mail:'那封信的第一句，是怎么写的？',
 cactus:'谁把这点绿意带到你的窗前？',
 tv:'那时候，你们总一起看什么？'
}

// Optional words to pick, never attributed to someone automatically.
export const wishes={
 snowglobe:'下一场雪，还想和你一起看。',
 musicbox:'还想听你哼那段旋律。',
 kite:'风正好，一起去放风筝吧。',
 sewing:'你缝的那一针，我一直记得。',
 cassette:'这只耳机，还是留给你。',
 kettle:'这次，换我给你泡茶。',
 bento:'饭盒里，是我想念的家的味道。',
 scarf:'天冷了，记得把围巾系好。',
 case:'一路上，最想见的人是你。',
 binoculars:'你看，远处的云也像一颗心。',
 basket:'下次野餐，我带你爱吃的。',
 lantern:'再晚，我也为你留一盏灯。',
 camera:'最喜欢镜头里笑着的你。',
 flower:'这束花送给你。',
 bear:'想再抱抱你。',
 player:'再陪我听完这一面吧。',
 mug:'还想和你捧着热可可听雨。',
 train:'好想坐上去见你的那班车。',
 cake:'今年的愿望里也有你。',
 radio:'听着听着，就想起了你的声音。',
 boat:'一起去看海吧。',
 orange:'最甜的那一瓣，留给你。',
 clock:'明天醒来，也要跟你说早安。',
 bag:'背着它，像带着你的拥抱。',
 jar:'攒了一罐星星，想送给你。',
 book:'读到喜欢的句子，就想念给你听。',
 house:'有你在的地方，就像家。',
 phone:'好想再听一声你的「喂」。',
 globe:'下一站，还想和你一起。',
 mail:'有些话，想亲手写给你。',
 cactus:'谢谢你，连我的刺也喜欢。',
 tv:'沙发上，你的位置还留着。'
}

export const cabinet=group=>Object.keys(catalog).filter(k=>catalog[k][1]===group)

// A preview is disposable. Existing room records stay intact until the
// caller explicitly accepts these rows, even if all positions are occupied.
export function staging(rows,item,slot){
 const occupant=slot==null?null:rows.find(r=>r.kind==='item'&&r.slot===slot)
 const placed={...item,slot}
 const next=rows.map(r=>r===occupant?{...r,slot:null}:r)
 next.push(placed)
 return {placed,occupant,rows:next}
}
