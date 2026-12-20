// Per-question multinomial logistic regression. The supervised examples
// mirror the six feedback profiles. No player text is used for training.
import {rubric} from '../../assets/levels/grading.js'
const unrelated="The sky is blue|A yellow dinosaur|Hi professor|What is the weather today|I love pizza|I am hungry|No comment|今天的天气真好|不知道怎么回答|你好教授|我是一只奶龙|我想吃饭|再见|不知道"
const examples=[
 [
 "discover what people really need|understand the customer and deliver value|identify consumer wants and fulfil them|solve a problem for your target customers|create value for buyers|satisfying demand profitably|learn what people want and meet their needs|理解用户需求并创造价值|了解顾客真正需要什么|洞察需求满足消费者|帮客户解决问题|让产品满足人们的需要|创造价值|理解消費者需求",
 "tricking people into buying useless stuff|make someone buy what they don't need|convince customers to spend on unnecessary products|manipulating consumers|force people to buy more|sell useless things by lying|骗别人买没用的东西|忽悠消费者花钱|让人买不需要的产品|让顾客买不必要的东西|诱导消费|騙人買不需要的東西",
 "post on instagram|make a video on tiktok|post ads on social media and wait|put pictures online and hope for likes|create posts on instagram|小红书发帖|发个抖音视频|发朋友圈等人来|在社交媒体上发广告|在社交媒體發布影片",
 "research the market and set a good price|promote a product through advertising|communicate benefits to the right audience|connect a brand with consumers|selling goods and services|find buyers through surveys|product price place promotion|build brand awareness|communicate what a product does|宣传商品和服务|推广产品和品牌|市场调查分析定价|找到目标受众|向消费者传递产品信息|做广告促进销售|推廣產品建立品牌知名度",
 "let friends spread the word|influencers and word of mouth|make a funny viral campaign|create buzz through a community|encourage referrals from friends|share memes that go viral|让朋友口口相传|搞笑的活动让大家分享|口碑传播|网红推荐|讓朋友互相推薦|用梗吸引关注",unrelated
 ],[
 "emotional value and identity|products can express who you are|it means something to them|feelings and memories|symbolic meaning|an emotional connection to a brand|self expression and emotional benefits|情绪价值|有情感和象征意义|表达自我和身份|精神上的寄托|满足心理需求|情感寄託與象徵價值",
 "shopping is fun|it feels good|because it brings joy|to feel happy|pleasure and happiness|retail therapy after a stressful day|buying things cheers me up|开心快乐|喜欢购物的感觉|花钱让我高兴|减压让心情变好|購物很開心|买东西很爽",
 "it's a great investment|invest now to be rich later|everything will make me money|assets that will pay dividends|magical profit|升值投资|相信自己能暴富|买什么都是投资|以后发财|一定能賺錢",
 "a flash sale creates urgency|special offers and big discounts|advertising encourages impulse purchases|habit and scarcity|limited time only|promotions and coupons|cheap prices and persuasive ads|only a few left in stock|a countdown makes me buy impulsively|冲动消费|看到打折便宜|限时促销优惠|广告刺激|库存有限稀缺性|习惯性购买|被广告吸引|打折優惠限時特價|限量发售",
 "everyone else has one|friends and peer pressure|fear of missing out|fomo and fashion trends|to impress other people|status and belonging|fit in with a group|keep up with classmates|follow the crowd|朋友都有所以我也想要|跟风从众|攀比和面子|获得认同归属感|同伴压力|社交地位|为了合群|怕落伍|朋友都買了我也想買",unrelated
 ],[
 "deadline reminders|a planner that tracks homework and due dates|manage deadlines with AI|a calendar for assignments|schedule classes and exams|a smart timetable|alert before an essay is due|自动提醒作业截止日期|日程管理|安排课程表|考试提醒|避免忘记交作业|管理功課截止日期",
 "a sleeping service|sell naps before morning lectures|more time for sleep|rent a bed for a nap|time travel to sleep longer|magic teleportation|clone myself|帮学生多睡一会|早八代睡服务|午睡舱|时间穿越|分身魔法|瞬间移动|補眠服務",
 "find missing teammates|track down a group member|locate classmates who disappear during group projects|missing group members tracker|find my absent team|寻找失踪组员|找到消失的队友|小组作业找人|寻找划水的同组同学|幫忙找失蹤組員",
 "find free seats in the library|a study room booking app|live canteen queues|affordable meals and food delivery|campus laundry service|book tutors for difficult courses|cheap textbook rentals|second hand marketplace|shuttle bus tracking|dorm cleaning service|a campus printing kiosk|help students with housing|online mental health support for students|a university navigation app|图书馆空座位查询|找自习室和预约座位|食堂排队点餐外卖|宿舍洗衣服务|校园跑腿服务|二手书交易平台|课程辅导|查询校车|帮助大学生租房|学生打印店|校園餐廳排隊時間|查圖書館空位",
 "share textbooks with other students|a network for study partners|match people for language exchange|carpool together|connect students to make friends|peer tutoring exchange|swap skills and share resources|a community to trade notes|匹配学习伙伴|同学共享资源|语言交换|交友平台|分享笔记|学生互助组队|拼车社群|同學互相分享課本",unrelated
 ]]
const labels='ABCDEF',models=[]
function features(s){
 const out=new Set()
 for(const w of s.normalize('NFKC').toLowerCase().match(/[a-z]+|[\p{Script=Han}]+/gu)||[]){
  if(/^[a-z]/.test(w)){
   if(/^(a|i|of|to|the|my|and|an|is|for|in|on|are|it|can|your|you|me|with|us|be|that|we|they|people|because|what|their|them|will|by|do|as|how|this|would)$/.test(w))continue
   out.add(w.replace(/s$/,''))
   if(w.length>=5)for(let i=0;i<=w.length-4;i++)out.add('#'+w.slice(i,i+4))
  }else for(let n=1;n<=3;n++)for(let i=0;i<=w.length-n;i++)out.add(w.slice(i,i+n))
 }
 return [...out]
}
function fit(index){
 const weights=new Map(),samples=[],{profiles}=rubric(index)
 examples[index].forEach((group,y)=>{
  const texts=group.split('|').concat(profiles[labels[y]].example)
  for(const s of texts){
   const tokens=features(s)
   for(const t of tokens)if(!weights.has(t))weights.set(t,new Float64Array(6))
   samples.push({tokens,y})
  }
 })
 function predict(tokens){
  const values=new Float64Array(6)
  const vec=tokens.filter(t=>weights.has(t)).map(t=>[weights.get(t),t.length===1?.26:t.startsWith('#')?.5:1])
  const scale=Math.sqrt(vec.reduce((z,[,v])=>z+v*v,0))||1
  for(const [w,v] of vec)for(let j=0;j<6;j++)values[j]+=w[j]*v/scale
  return {values,vec,scale}
 }
 for(let epoch=0;epoch<38;epoch++)for(const {tokens,y} of samples){
  const {values,vec,scale}=predict(tokens)
  const exp=values.map(Math.exp),sum=exp.reduce((a,b)=>a+b,0)
  for(const [w,v] of vec)for(let j=0;j<6;j++)w[j]+=.45*v/scale*((j===y?1:0)-exp[j]/sum)
 }
 return predict
}
export function classify(index,s,hint){
 const model=models[index]??=fit(index)
 const {values}=model(features(s))
 if(hint!=='F')values[labels.indexOf(hint)]+=1.55
 else values[5]+=.95
 return labels[values.indexOf(Math.max(...values))]
}
