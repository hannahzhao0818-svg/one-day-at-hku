// Optional bridge for Member 01's createPopUpBook. No second book, no second clock.
import {createGraduation,graduationOutfit,order} from './graduation.js';
import {renderReport,bindResultActions} from './graduation-report.js';

export function bookScenes(manifest,layout){
 const report={chapter:5,id:'result06',owner:'06',title:'',eyebrow:'ONE DAY AT HKU',subtitle:'',story:'',prompt:'',objects:[]};
 const scenes=manifest.map(s=>s.chapter===4?layout:s.chapter===5?report:s);
 // Supply explicit image bounds before turn.js clones either spread.
 const css=document.createElement('style');
 const rules=[];
 for(const o of layout.objects){
  const p='.spread01[data-scene="graduation"] [data-prop-id="'+o.id+'"]';
  const body=p+' > .prop-body01',img=body+' > img';
  rules.push(p+'{z-index:'+o.z+'}');
  if(o.window){
   const [start,length]=o.window;
   rules.push(body+'{overflow:hidden;animation:none}',img+'{width:'+100/length+'%;margin-left:'+(-100*start/length)+'%;max-width:none}');
  }
  if(o.height)rules.push(p+'{height:'+100*o.height+'%}',body+','+img+'{height:100%}');
  if(o.crop){
   const [x,y,w,h]=o.crop;
   rules.push(body+'{overflow:hidden;aspect-ratio:'+(o.aspectRatio||w/h)+';filter:drop-shadow(2px 4px 3px #432a2055);'+(o.mirrorX?'scale:-1 1;':'')+'}',
    img+'{position:absolute;max-width:none;filter:none;width:'+125400/w+'%;height:'+125400/h+'%;left:'+(-100*x/w)+'%;top:'+(-100*y/h)+'%}');
  }
 }
 css.textContent=rules.join('\n');document.head.append(css);
 // 01 prefixes supplied assets with ./assets/images/. Use CSS for generated pages
 // so cloneNode preserves their pixels through the full turn.
 const faces=document.createElement('style');document.head.append(faces);
 let textPages=null;
 async function prepareReport(state,options={}){
  let archive=document.createElement('canvas'),documentPage=document.createElement('canvas');
  const end=state.ending,failed=end.identityExposed;
  report.title=failed?'Campus Incident Report':'Certificate of Survival';
  let timer,file;
  try{
   file=await Promise.race([
    renderReport({...options,state,ending:end,archive,documentPage}),
    new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Report timeout')),10000)})
   ]);
   // Use small previews for the page-turn clones. Zoom and download retain full resolution.
   const images=[archive,documentPage].map(c=>{
    const mini=document.createElement('canvas');
    mini.width=800;mini.height=1072;
    mini.getContext('2d').drawImage(c,0,0,mini.width,mini.height);
    return mini.toDataURL('image/jpeg',.93);
   });
   if(images.some(src=>!src.startsWith('data:image/')))throw Error('Empty report image');
   faces.textContent=images.map((src,i)=>'.spread01[data-scene="result06"] [data-prop-id="report_page_'+i+'"] .prop-body01{background:#fff1cf url("'+src+'") center/contain no-repeat}').join('\n');
   textPages=null;
  }catch(error){
   console.warn('Using the saved result without image export',error);
   faces.textContent='';
   const s=state.stats,l=state.library;
   const left=[failed?'Incident File':'My Student Archive',state.playerName,
    'Suspicion '+s.suspicion+'/100','Academic '+s.academic+' · Social '+s.social,
    'Energy '+s.energy+' · Delulu '+s.delulu,'Library '+l.cardsCollected+'/5 cards',
    'Coffee '+l.coffeeUsed+' · Naps '+l.sleepEpisodes,
    'Lecture '+state.businessSchool.answers.length+'/3'];
   const right=[report.title,state.playerName,...(failed?
    ['Identity exposed','Suspicion 100/100','A yellow tail gave the visitor away during the final ID check. The name was missing from the graduation list.','Graduation denied. No certificate issued.']:
    [end.personality,end.fictionalDegree,'Survival GPA '+Number(end.survivalGPA).toFixed(2)+' / 4.00',end.graduationComment]),'For entertainment only'];
   textPages=[left,right].map(lines=>{
    const el=document.createElement('article');el.className='paperText07';
    el.setAttribute('aria-label',lines.join('. '));
    lines.forEach((line,i)=>{const row=document.createElement(i?'p':'h2');row.textContent=line;el.append(row)});
    return el;
   });
   [archive,documentPage]=textPages;
   file=new File([left.join('\n')+'\n\n'+right.join('\n')],failed?'campus-incident-report.txt':'certificate-of-survival.txt',{type:'text/plain'});
  }finally{clearTimeout(timer)}
  report.story=failed?'Identity exposed. Graduation denied.':'One day. Four campus stamps. Graduated somehow.';
  report.prompt='Save '+(failed?'Incident Report':'My Certificate');
  report.objects=[archive,documentPage].map((canvas,i)=>({
   id:'report_page_'+i,page:i?'right':'left',position:{left:.17,bottom:.04},scale:.66,rotation:0,
   foldAxis:'bottom-edge',foldAngleDeg:0,delay:0,interactive:false,event:null,description:canvas.getAttribute('aria-label')
  }));
  return {file,archive,documentPage};
 }
 function labelReport(book){
  for(const o of report.objects){
   const face=book.root.querySelector('[data-prop-id="'+o.id+'"]');
   if(textPages&&face)face.querySelector('.prop-body01').replaceChildren(textPages[o.page==='left'?0:1].cloneNode(true));
   face?.setAttribute('role','img');face?.setAttribute('aria-label',o.description);
  }
 }
 return {scenes,prepareReport,labelReport,destroy(){faces.remove();css.remove()}};
}

export function bindBookGraduation(book,{state,complete,requestComment,graduationStampId,play=()=>{},still=false}){
 if(book.chapter!==4||book.root.inert)throw Error('Wait for pageTurnDone(4)');
 const spread=book.root.querySelector('.spread01');
 const prop=id=>spread.querySelector('[data-prop-id="'+id+'"]');
 const cap=prop('grad_cap'),actor=spread.querySelector('.hero01'),scroll=prop('grad_certificate');
 const right=spread.querySelector('.props01--right');
 const prompt=book.root.querySelector('.prompt01');
 let live=true,paused=false,motion=!still&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
 const animations=new Set();
 async function move(node,frames,duration,easing='ease-in-out'){
  if(!live||!motion)return;
  const a=node.animate(frames,{duration,easing,fill:'both'});animations.add(a);
  if(paused)a.pause();
  try{await a.finished}catch{}finally{animations.delete(a);a.cancel()}
 }
 const view={
  get isOpen(){return live&&book.chapter===4&&!book.root.inert&&actor.isConnected},
  enable(id){
   book.setActiveHotspots(id?[id]:[]);
   prompt.disabled=!id;
   if(id)book.setPrompt(['Put on the cap →','Walk on stage →','Collect your graduation certificate.'][order.indexOf(id)]);
  },
  pause(flag){
   paused=flag;spread.inert=flag;
   spread.classList.toggle('g6-hold',flag);
   for(const a of animations)flag?a.pause():a.play();
  },
  async dress(){
   play('dress');
   const r=actor.getBoundingClientRect(),h=cap.getBoundingClientRect();
   const dx=r.left+r.width*.5-h.left-h.width*.5,dy=r.top+r.height*.17-h.top-h.height*.5;
   await move(cap,[{}, {translate:dx*.44+'px '+(dy-r.height*.32)+'px',rotate:'14deg'}, {translate:dx+'px '+dy+'px',scale:'.5'}],675);
   if(!live)return;
   cap.hidden=true;book.updateHero({outfit:graduationOutfit(state),expression:'proud'});
   book.setStory('The cap stays on. Time to cross the stage.');
   await move(actor,[{scale:'1 .91'},{scale:'.98 1.05'},{scale:'1'}],310);
  },
  async walk(){
   play('walk');
   const steps=Array.from({length:15},(_,i)=>{
    const t=i/14;
    return {left:(33.9+78*t)+'%',bottom:(14+t*3+Math.max(0,(t-.64)/.36)*9+i%2*2)+'%',rotate:(i%2?i%4===1?4:-4:0)+'deg'};
   });
   await move(actor,steps,1700,'linear');
   if(!live)return;
   right.append(actor);actor.dataset.page='right';actor.style.left='11.9%';actor.style.bottom='26%';
   book.setStory('The host unrolls the graduation list. Just one last check.');
  },
  async verdict(ok){
   play(ok?'win':'exposed');
   book.updateHero({expression:ok?'happy':'nervous'});
   book.setStory(ok?'A one-day student, a lifelong story.':'The host spotted a yellow tail. The ceremony stopped at the ID check.');
   book.setPrompt(ok?'Certificate of Survival':'Campus Incident Report');
   await move(scroll,[{}, {translate:'0 -70%',rotate:'-12deg'}, {translate:ok?'-80% 40%':'95% -15%',scale:'.72',opacity:ok?1:0}],610);
   if(!live)return;
   scroll.hidden=!ok;
   if(ok){scroll.style.left='26%';scroll.style.bottom='33%';scroll.style.zIndex=29}
   const mark=document.createElement(ok?'img':'span');
   mark.className='g6-book-mark prop01';
   if(ok){mark.src='./assets/images/member06/stamp-graduation.svg';mark.alt='Graduation stamp'}
   else mark.textContent='!';
   right.append(mark);
   await move(mark,[{opacity:0,scale:'1.9'},{opacity:1,scale:'.91',offset:.28},{scale:'1',offset:.45},{scale:'1'}],1080);
  },
  destroy(){
   live=false;for(const a of animations)a.cancel();
   spread.inert=false;spread.classList.remove('g6-hold');prompt.disabled=false;
   prompt.removeEventListener('click',advance);
  }
 };
 const logic=createGraduation({state,complete,view,requestComment,graduationStampId});
 function advance(){if(view.isOpen&&order[logic.step])book.bridge.emit('objectClicked',order[logic.step])}
 prompt.addEventListener('click',advance);
 return {...logic,get step(){return logic.step},get completed(){return logic.completed},setMotion(on){motion=!!on;if(!motion)for(const a of animations)a.finish()}};
}

// On page 5, preserve the host toolbar and reuse its prompt as the save button.
export function bindBookReport(book,{file,resetAll}){
 if(book.chapter!==5||book.root.inert)throw Error('Wait for pageTurnDone(5)');
 const save=book.root.querySelector('.prompt01');
 const box=document.createElement('div');box.className='g6-book-actions';
 box.innerHTML='<button type="button">Share My Result</button><button type="button">Start Another Adventure</button><span role="status"></span>';
 const [share,again,status]=box.children;
 const footer=book.root.querySelector('.reading01');
 const previous=save.disabled;save.disabled=false;
 footer.append(box);
 const unbind=bindResultActions({file,save,share,again,status,resetAll});
 return ()=>{unbind();box.remove();save.disabled=previous};
}
