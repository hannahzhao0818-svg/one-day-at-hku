// Member 06 • the scene is a renderer for 01. The state machine only notifies 07.
import {createCharacterView} from '../member02/character.js';
export const order=['grad_cap','grad_stage','grad_certificate'];
const personas=[
 ['Definitely Not a Student','Unqualified Campus Explorer','The name on the pass was convincing. The tail was harder to explain.'],
 ['The Delulu CEO','Delusional Entrepreneurship','You pitched a company before the professor finished the question. The company is still looking for a product.'],
 ['The Academic Weapon','Advanced Academic Survival','Five knowledge cards, one very short study session. Even the librarian was taking notes.'],
 ['The Caffeine Addict','Applied Caffeine Studies','Your most reliable study partner came with a lid. The library would like its mugs back.'],
 ['The Bare Minimum Student','Strategic Minimum Effort','You found the shortest route from the front gate to a degree. Please keep it a secret.']
];
const cap=(v,limit=100)=>Math.max(0,Math.min(limit,Number(v)||0));
export function summarise(s) {
 const st=s.stats||{},l=s.library||{},b=s.businessSchool||{};
 const stamps=s.progress?.campusStamps||s.campusStamps||[];
 const libraryWin=stamps.includes('library_survivor')||(!stamps.includes('library_participant')&&l.completed===true&&l.cardsCollected===5);
 const answers=Array.isArray(b.answers)?b.answers:[];
 const grades=Array.isArray(b.grades)?b.grades:[];
 // 05 classifies D per question. Use its recorded category, never infer from free text.
 const fixed=[['academic','delulu','social'],['academic','social','delulu'],['academic','delulu','social']];
 const categories=fixed.map((table,i)=>{
  const grade=grades[i],choice=grade?.matched||grade?.choice||answers[i];
  const stored=b.categories?.[i]||answers[i]?.category;
  if(stored)return ['academic','social','delulu','creative','irrelevant'].includes(stored)?stored:'irrelevant';
  return table[['A','B','C'].indexOf(choice)]||'';
 });
 const answered=b.completed?3:categories.filter((c,i)=>c||grades[i]?.choice||answers[i]).length;
 const highlights=categories[2]==='delulu'&&categories.filter(x=>x==='delulu').length>=2;
 const seminar=({academic:'Practical pitch',social:'Social venture',creative:'Creative pitch',delulu:'Bold pitch',irrelevant:'Off-topic pitch'})[categories[2]]||'Questions';
 return {academic:cap(st.academic),energy:cap(st.energy),social:cap(st.social),delulu:cap(st.delulu),suspicion:cap(st.suspicion),
 cards:cap(l.cardsCollected??(libraryWin?5:0),5),coffee:cap(l.coffeeUsed),sleep:cap(l.sleepEpisodes),libraryWin,answered,categories,
 entrepreneur:highlights,seminar,
 player:String(s.playerName||'Nai Long').trim().slice(0,48)||'Nai Long'};
}
export function evaluateEnding(state) {
 const s=summarise(state);
 const index=s.suspicion>=100?0:s.delulu>=65&&s.entrepreneur?1:s.academic>=70&&s.libraryWin?2:s.coffee>=2?3:4;
 const [personality,fictionalDegree,graduationComment]=personas[index];
 // Provisional task score: equal weight for library cards and business responses.
 const task=(s.cards/5+s.answered/3)/2;
 const survivalGPA=Number((4*(.4*s.academic/100+.4*task+.2*(1-s.suspicion/100))).toFixed(2));
 return {personality,graduated:index!==0,identityExposed:index===0,survivalGPA,fictionalDegree,graduationComment};
}
// Optional adapter. The team host opts in when the shared endpoint exists.
export async function requestGraduationComment(payload,{signal}={}) {
 const response=await fetch('/api/graduation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal});
 if(!response.ok)throw Error('Graduation comment unavailable');
 return response.json();
}
export function createGraduation({state,complete,view,requestComment,graduationStampId,timeout=8000}) {
 const snapshot=structuredClone(state);
 let step=0,paused=false,closed=false,busy=false,submitted=false;
 const review=snapshot.progress?.completedChapters?.includes(4);
 const aborter=new AbortController();
 let resolvePause=null;
 const running=async()=>{if(paused&&!closed)await new Promise(r=>resolvePause=r);return !closed};
 function setPaused(flag) {
  if(closed||paused===!!flag)return;
  paused=!!flag;view.pause?.(paused);
  if(!paused){resolvePause?.();resolvePause=null}
 }
 async function enrich(e) {
  if (!requestComment||e.identityExposed) return e;
  let id;
  try {
   const s=summarise(snapshot);
   const payload={playerName:s.player,personality:e.personality,stats:{academic:s.academic,energy:s.energy,delulu:s.delulu,social:s.social,suspicion:s.suspicion},
    highlights:{cardsCollected:s.cards,coffeeUsed:s.coffee,sleepEpisodes:s.sleep,librarySuccess:s.libraryWin,
     answered:s.answered,categories:s.categories,entrepreneur:s.entrepreneur}};
   const stopper=new Promise(resolve=>{
    id=setTimeout(()=>aborter.abort(),timeout);
    aborter.signal.addEventListener('abort',()=>resolve(null),{once:true});
   });
   const ai=await Promise.race([stopper,requestComment(payload,{signal:aborter.signal})]);
   const value=(key,max)=>typeof ai?.[key]==='string'&&ai[key].trim()&&ai[key].length<=max?ai[key].trim():e[key];
   return {...e,fictionalDegree:value('fictionalDegree',52),graduationComment:value('graduationComment',155)};
  } catch {return e} finally {clearTimeout(id)}
 }
 async function objectClicked(id) {
  if(closed||paused||submitted||busy||review||view.isOpen===false||id!==order[step])return false;
  busy=true;
  try{
   view.enable(null);
   if(step<2) {
    await (step===0?view.dress():view.walk());
    if(!(await running())||closed)return false;
    step++;view.enable(order[step]);return true;
   }
   const ending=evaluateEnding(snapshot);
   const [final]=await Promise.all([enrich(ending),view.verdict(ending.graduated)]);
   if(!(await running())||closed)return false;
   const owned=snapshot.progress?.campusStamps||snapshot.campusStamps||[];
   const reward=final.graduated&&graduationStampId&&!owned.includes(graduationStampId)?[graduationStampId]:[];
   submitted=true;step=3;
   await complete({chapter:4,outcome:'success',statsDelta:{},inventoryAdd:[],stampsAdd:reward,moduleData:{ending:final}});
   return true;
  } finally {busy=false}
 }
 view.enable(review?null:order[0]);
 return {objectClicked,setPaused,get step(){return step},get completed(){return submitted||!!review},
 destroy(){closed=true;aborter.abort();resolvePause?.();view.destroy?.()}};
}
// Relative dimensions are percentages of a spread with an aspect ratio of 2.08.
// x = centre, y = bottom hinge from top, width = fraction of spread width.
// Bounds are in native pixels on the transparent 1254px sheet.
export const cuts={host:[78,0,470,631],backdrop:[551,36,693,589],flowers:[0,633,643,621],certificate:[594,679,657,519]};
export const pieces=[
 ['sky',50,57,90],['sun',45,46,14],['moon',54.8,24,4.7],['cloud',34,27,6],['cloud',51.8,35,5.4],
 ['skyline',50,59,91],['trees',9.7,66,10],['trees',44.4,63,8],['trees',90,65,10],
 ['hall',25,64,39.5],['trees',9,75,7],['trees',43,70,6],
 ['flag',54.3,65,6.2],['flag',91.7,65,6.2],['backdrop',73,66,34],['lights',73,40,25],
 ['stage',73,80,40,'grad_stage'],['stand',73,76,8.2],['host',83,72.5,11.5],
 ['flowers',56.4,81,7.5],['flowers',89.6,81,7.5],['certificate',73,61,7.6,'grad_certificate'],
 ['actor',24,86,14.1],['cap',36,82,9.4,'grad_cap']
].map(([name,x,y,width,id],i)=>({name,x,y,width,id,z:i+1,angle:0,hinge:'bottom center',
 page:['sky','skyline','sun','cloud'].includes(name)&&Math.abs(x-50)<width/2?'both':x<50?'left':'right',
 crop:cuts[name],asset:cuts[name]?'member06/grad-ceremony.png':name==='actor'?null:name==='cap'?'acc_mortarboard.webp':name==='hall'?'member06/campus-entrance.webp':'member06/grad-'+name+'.svg'}));
export function graduationOutfit(state){
 const item=state.outfit?.essential;
 return {clothing:'grad_gown',accessory:'mortarboard',essential:item==='marketing_textbook'?'textbook':item||null};
}
export function renderStage(root,{state,art=f=>'./assets/images/'+f,notify,play=()=>{},assetBasePath='./assets/images',still=false,baseImage=null}) {
 let reduced=matchMedia('(prefers-reduced-motion:reduce)').matches||still;
 const dom={},previous=root.querySelector('.g6-set');
 previous?.remove();
 const set=document.createElement('div');set.className='g6-set';root.append(set);
 const names={grad_cap:'Put on the graduation cap',grad_stage:'Walk onto the stage',grad_certificate:'Collect your graduation certificate'};
 const sides=['left','right'].map(side=>{
  const wing=document.createElement('div');wing.className='g6-wing g6-'+side+'-wing';set.append(wing);
  if(baseImage){const base=new Image();base.alt='';base.draggable=false;base.src=baseImage;base.className='g6-base';wing.append(base)}
  return wing;
 });
 for(const p of pieces){
  const piece=document.createElement(p.id?'button':'div');
  piece.className='g6-piece g6-'+p.name;
  piece.style.cssText='left:'+p.x+'%;bottom:'+(100-p.y)+'%;width:'+p.width+'%;z-index:'+p.z;
  if(p.id){
   piece.type='button';piece.dataset.objectId=p.id;
   piece.setAttribute('aria-label',names[p.id]);piece.disabled=true;
   const cue=document.createElement("i");cue.className="g6-cue";cue.setAttribute("aria-hidden","true");piece.append(cue);
   piece.addEventListener('click',()=>notify(p.id));
  }
  if(p.asset){
   const img=new Image();img.alt='';img.src=art(p.asset);img.draggable=false;
   if(p.crop){
    const [x,y,w,h]=p.crop;
    const cut=document.createElement('span');cut.className='g6-cut';cut.style.aspectRatio=w+'/'+h;
    img.style.cssText='width:'+125400/w+'%;left:'+(-100*x/w)+'%;top:'+(-100*y/h)+'%';
    cut.append(img);piece.append(cut);
   }else piece.append(img);
  }
  if(p.page==='both'){
   const other=piece.cloneNode(true),seam=(.5+(50-p.x)/p.width)*100;
   piece.style.clipPath='inset(0 '+(100-seam)+'% 0 0)';
   other.style.clipPath='inset(0 0 0 '+seam+'%)';
   sides[1].append(other);
  }
  sides[p.page==='right'?1:0].append(piece);dom[p.name]=piece;
 }
 // Stars remain children of their own sky panels during a page turn.
 for(const sky of set.querySelectorAll('.g6-sky')){
  [[27,32],[38,21],[46,14],[58,22],[65,17],[77,25]].forEach(([x,y],i)=>{
   const star=document.createElement('i');star.className='g6-spark';
   star.style.cssText='left:'+x+'%;top:'+y+'%;animation-delay:-'+i*.77+'s';
   sky.append(star);
  });
 }
 const outfit={...state.outfit};
 outfit.clothing=({casual_shirt:'shirt',business_suit:'suit'})[outfit.clothing]||outfit.clothing;
 outfit.accessory=({round_glasses:'glasses',baseball_cap:'cap'})[outfit.accessory]||outfit.accessory;
 outfit.essential=graduationOutfit(state).essential;
 const actor=createCharacterView(dom.actor,{expression:'base',outfit,assetBasePath});
 const gown=graduationOutfit(state);
 let disposed=false,paused=false,progress=1;
 const effects=new Set();
 async function run(el,frames,duration,easing='ease-in-out',delay=0){
  if(reduced||disposed)return;
  const effect=el.animate(frames,{duration,easing,delay,fill:'both'});
  effects.add(effect);if(paused)effect.pause();
  try{await effect.finished}catch{}finally{effect.cancel();effects.delete(effect)}
 }

 function enable(id){

  set.dataset.step=id||'';

  for(const b of set.querySelectorAll('button')){b.disabled=b.dataset.objectId!==id;b.classList.toggle('g6-live',!b.disabled)}
 }
 function pause(flag){
  paused=flag;set.inert=flag||progress<1;set.classList.toggle('g6-hold',flag);
  effects.forEach(a=>flag?a.pause():a.play());
 }
 async function dress(){
  play('dress');
  const hat=dom.cap;
  const a=dom.actor.getBoundingClientRect(),h=hat.getBoundingClientRect();
  const dx=a.left+a.width*.51-h.left-h.width/2,dy=a.top+a.height*.16-h.top-h.height/2;
  await run(hat,[{transform:'translateX(-50%) rotate(-6deg)'},{transform:'translateX(-50%) translate('+dx*.46+'px,'+(dy-a.height*.35)+'px) scale(.85) rotate(15deg)',offset:.49},{transform:'translateX(-50%) translate('+dx+'px,'+dy+'px) scale(.46)'}],690);
  if(disposed)return;
  hat.hidden=true;actor.update({outfit:gown,expression:'proud'});
  await run(dom.actor,[{scale:'1.03 .91'},{scale:'.98 1.06',offset:.47},{scale:'1 1'}],320);
 }
 async function walk(){
  play('walk');const frames=[];
  if(!reduced)for(let i=0;i<6;i++){
   const trail=document.createElement('span');trail.className='g6-footfall';
   trail.style.left=(27+i*5.5)+'%';trail.style.bottom=(14+i*.46+(i%2)*1.2)+'%';
   set.append(trail);
   run(trail,[{opacity:0,scale:'.2'},{opacity:1,scale:'1',offset:.22},{opacity:0,scale:'.8'}],460,'ease-out',160+i*230).then(()=>trail.remove());
  }
  for(let i=0;i<=14;i++){
   const u=i/14,up=i%2,stair=Math.max(0,(u-.64)/.36);
   frames.push({left:(24+39*u)+'%',bottom:(14+3*u+9*stair+up*2.2)+'%',rotate:(up?(i%4===1?4:-4):0)+'deg',offset:u});
  }
  await run(dom.actor,frames,1700,'linear');
  if(disposed)return;
  sides[1].append(dom.actor);
  dom.actor.style.left='63%';dom.actor.style.bottom='26%';
  await run(dom.host,[{rotate:'0deg'},{rotate:'-9deg'},{rotate:'0deg'}],380);
 }
 async function verdict(ok){
  play(ok?'win':'exposed');
  if(ok){
   await run(dom.certificate,[{left:'73%',bottom:'39%'},{left:'69%',bottom:'52%',rotate:'-18deg'},{left:'67%',bottom:'34%',rotate:'10deg',scale:'.78'}],560);
   if(disposed)return;
   dom.certificate.style.cssText+=';left:67%;bottom:34%;scale:.78;z-index:26';
   actor.update({expression:'happy'});
   const seal=document.createElement('img');seal.className='g6-award';seal.alt='Graduation stamp';seal.src=art('member06/stamp-graduation.svg');set.append(seal);
   run(seal,[{scale:'2.1',opacity:0},{scale:'.91',opacity:1,offset:.55},{scale:'1'}],420);
   for(let i=0;i<32;i++){
    const bit=document.createElement('i');bit.className='g6-bit';bit.style.background=['#ffda75','#bc5037','#f8edc9','#62886e'][i%4];set.append(bit);
    const x=49+(i*17%44);
    run(bit,[{left:'72%',bottom:'43%',opacity:0},{left:x+'%',bottom:(65+i%7*4)+'%',rotate:i*30+'deg',opacity:1,offset:.37},{left:(x+3)+'%',bottom:'24%',rotate:(720+i*30)+'deg',opacity:0}],1100,'ease-out',i%6*40).then(()=>bit.remove());
   }
   await run(dom.actor,[{translate:'0 0'},{translate:'0 -15%',offset:.24},{translate:'0 0',offset:.49},{translate:'0 -6%',offset:.69},{translate:'0 0'}],1350);
  }else{
   actor.update({expression:'surprised'});
   set.classList.add('g6-inspection');
   run(dom.host,[{rotate:'0deg'},{rotate:'-11deg'},{rotate:'-4deg'}],600);
   await run(dom.certificate,[{rotate:'0deg'},{rotate:'-8deg',offset:.24},{rotate:'6deg',offset:.45},{left:'80%',bottom:'44%',rotate:'-22deg',scale:'.58',opacity:0}],650);
   if(disposed)return;
   dom.certificate.hidden=true;actor.update({expression:'nervous'});
   const alert=document.createElement('span');alert.className='g6-alert';alert.textContent='!';set.append(alert);
   await run(alert,[{scale:'.3',opacity:0},{scale:'1.2',opacity:1,offset:.2},{scale:'1'}],1270);
  }
 }
 // The same progress drives both halves and all props, in either direction.
 function setPageProgress(value) {
  if(disposed)return;
  progress=cap(value,1);
  set.inert=paused||progress<1;
  if(progress<1)set.classList.remove('g6-inspection');
  if(progress<1)set.querySelectorAll('.g6-award,.g6-alert,.g6-bit').forEach(node=>node.remove());
  set.classList.toggle('g6-folding',progress<1);
  set.style.setProperty('--shut',1-progress);
 }
 let raf,finishFold;
 function fold(close=false){
  cancelAnimationFrame(raf);finishFold?.();
  if(close)set.querySelectorAll('.g6-award,.g6-alert,.g6-bit').forEach(el=>el.remove());
  const end=close?0:1;
  if(reduced||disposed){setPageProgress(end);return Promise.resolve()}
  const duration=close?1450:2050;
  setPageProgress(1-end);
  return new Promise(resolve=>{
   finishFold=resolve;
   let time=0,last=performance.now();
   function frame(now){
    if(!paused)time+=Math.max(0,now-last);
    last=now;
    const t=reduced?1:Math.min(1,time/duration);
    const eased=(1-Math.cos(t*Math.PI))/2;
    setPageProgress(close?1-eased:eased);
    if(t<1&&!disposed)raf=requestAnimationFrame(frame);
    else {finishFold=null;resolve()}
   }
   raf=requestAnimationFrame(frame);
  });
 }
 function setMotion(on){
  reduced=!on;
  set.classList.toggle('g6-still',reduced);
  if(reduced)effects.forEach(effect=>effect.finish());
 }
 setMotion(!reduced);
 return {enable,dress,walk,verdict,pause,fold,setPageProgress,setMotion,actor,dom,get isOpen(){return progress===1&&!disposed},
 destroy(){disposed=true;cancelAnimationFrame(raf);finishFold?.();effects.forEach(a=>a.cancel());actor.destroy();set.remove()}};
}
