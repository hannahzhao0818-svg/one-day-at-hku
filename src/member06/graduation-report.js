import {createCharacterView} from '../member02/character.js';
import {summarise,graduationOutfit} from './graduation.js';
const ink='#233c4c',brick='#963f35',gold='#ad793c',green='#24493f',brown='#674c35';
const serif='Georgia,serif',mono='G6Mono,monospace';
async function bounded(task,limit=3200){
 let timer;
 try{return await Promise.race([task,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Image operation timed out')),limit)})])}
 finally{clearTimeout(timer)}
}
const load=async src=>{
 const i=new Image();i.src=src;
 try{await bounded(i.decode())}catch{if(!i.naturalWidth)return null}
 return i;
};
function paper(canvas) {
 const ctx=canvas.getContext('2d');canvas.width=1500;canvas.height=2010;ctx.scale(1.5,1.5);
 const g=ctx.createLinearGradient(0,0,900,1340);g.addColorStop(0,'#fff6dc');g.addColorStop(.45,'#f9efd8');g.addColorStop(1,'#f2dfb8');ctx.fillStyle=g;ctx.fillRect(0,0,1000,1340);
 function text(t,x,y,px,color=ink,font=serif,weight='normal',align='center',max=860){
  ctx.fillStyle=color;ctx.textAlign=align;ctx.font=weight+' '+px+'px '+font;ctx.fillText(String(t),x,y,max);
 }
 function line(x,y,end,c='#b38a59',w=2){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(end,y);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()}
 function para(t,x,y,width,size,color=ink,align='center',limit=4){
  let lines=[];
  do{
   ctx.font=size+'px '+serif;lines=[''];
   for(let word of String(t).split(/\s+/)){
    let i=lines.length-1,next=(lines[i]+' '+word).trim();
    if(ctx.measureText(next).width>width&&lines[i])lines.push(word);else lines[i]=next;
   }
   if(lines.length<=limit)break;
   size-=1;
  }while(size>17);
  lines.slice(0,limit).forEach((ln,i)=>text(ln,x,y+i*size*1.24,size,color,serif,'normal',align,width));
 }
 function frame(){
  ctx.lineWidth=2;ctx.strokeStyle='#8d6944';ctx.strokeRect(29,29,942,1282);ctx.strokeStyle='#bf955998';ctx.strokeRect(36,36,928,1268);
 }
 return {ctx,text,line,para,frame};
}
function reportStamp(c,t,x,y){
 const {ctx,text}=c;ctx.save();ctx.translate(x,y);ctx.rotate(-.14);
 ctx.lineWidth=5;ctx.strokeStyle=brick;ctx.strokeRect(-181,-41,362,82);ctx.lineWidth=2;ctx.strokeRect(-172,-32,344,64);
 text(t,0,13,34,brick,mono,700,'center',317);ctx.restore()
}
function showIncident(c,s){
 const {ctx,text,line,para}=c;c.frame();
 ctx.fillStyle=brick;ctx.fillRect(68,68,864,79);
 text('CAMPUS SECURITY   /   CASE 04',96,119,28,'#fff2cf',mono,700,'left');
 text('CLOSED',902,119,28,'#fff2cf',mono,700,'right');
 text('Campus Incident Report',500,248,72,ink,serif,700);
 text('IDENTITY EXPOSED    ·    SUSPICION 100 / 100',500,315,28,brick,mono,700);
 line(80,357,920,brick,3);
 text('SUBJECT',90,415,25,brown,mono,700,'left');
 text(s.player,90,482,53,ink,serif,700,'left',470);
 reportStamp(c,'NO CERTIFICATE',731,442);
 line(80,530,920);
 const sections=[
  ['01   /   LIBRARY LOG','The library recorded '+s.cards+' of 5 knowledge cards, '+s.coffee+' coffee break'+(s.coffee===1?'':'s')+' and '+s.sleep+' nap'+(s.sleep===1?'':'s')+'.'],
  ['02   /   LECTURE LOG',s.entrepreneur?'The visitor pitched a start-up in the marketing lecture. A business plan could not establish student status.':'The visitor answered '+s.answered+' of 3 questions. Attendance was confirmed. Enrolment was not.'],
  ['03   /   GRADUATION HALL','At the certificate check, the bear host spotted a yellow tail beneath the gown. The name on the one-day pass was missing from the graduation list.']
 ];
 sections.forEach(([k,v],i)=>{let y=589+i*190;text(k,90,y,27,brick,mono,700,'left');para(v,90,y+53,814,34,ink,'left',3)});
 line(80,1145,920,brick);
 text('Graduation denied',500,1211,46,brick,serif,700);
 text('FICTIONAL INCIDENT   ·   FOR ENTERTAINMENT ONLY',500,1270,24,brown,mono,700);
}
// Reopen a stored result even after 01 has torn down the live stage.
export async function renderReport({state,ending=state.ending,art=f=>'./assets/images/'+f,archive,documentPage,avatar,assetBasePath='./assets/images'}){
 if(!ending||(!ending.identityExposed&&!ending.graduated))throw Error('Graduation not settled');
 if(!avatar){
  const mount=document.createElement('div');
  mount.style.cssText='position:fixed;left:-2000px;top:0;width:300px;height:300px;visibility:hidden;pointer-events:none';
  mount.setAttribute('aria-hidden','true');document.body.append(mount);
  let view;
  try{
   view=createCharacterView(mount,{assetBasePath,outfit:graduationOutfit(state),expression:ending.identityExposed?'nervous':'happy'});
   return await renderReport({state,ending,art,archive,documentPage,avatar:mount});
  }finally{view?.destroy();mount.remove()}
 }

 const s=summarise(state),exposed=ending.identityExposed===true;
 if(document.fonts)await bounded(document.fonts.load('700 24px G6Mono'),600).catch(()=>{});
 if(!exposed&&ending.graduated!==true)throw new Error('Graduation not settled');
 const c=paper(documentPage),a=paper(archive);
 const files=['paper-fibre.svg','stamp-entrance.svg',s.libraryWin?'stamp-library.svg':'stamp-participant.svg','stamp-business.svg'];
 if (!exposed)files.push('stamp-graduation.svg','grad-award-frame.svg');
 const [fibre,...icons]=await Promise.all(files.map(f=>load(art('member06/'+f))));
 if(exposed){showIncident(c,s)}
 else {
  const frame=icons.pop();const {text,line,para,ctx}=c;
  if(frame)ctx.drawImage(frame,0,0,1000,1340);else c.frame();
  text('ONE DAY AT HKU   ·   CHAPTER IV',500,152,28,brick,mono,700);
  text('Certificate of Survival',500,272,76,ink,serif,700);
  line(178,318,822,gold);text('This certifies that',500,400,36,brown);
  text(s.player,500,505,84,green,serif,700,'center',799);line(153,542,847,gold,1.5);
  text('survived one day on campus as',500,609,35,brown);
  text(ending.personality,500,693,65,brick,serif,700);
  text(ending.fictionalDegree,500,756,40,ink,serif,'normal','center',815);
  text('SURVIVAL GPA   '+Number(ending.survivalGPA).toFixed(2)+' / 4.00',500,851,34,green,mono,700);
  line(369,897,631,gold);
  para('“'+ending.graduationComment+'”',500,955,790,32,brown,'center',4);
  ctx.save();ctx.translate(500,1178);ctx.rotate(-.13);if(icons[3])ctx.drawImage(icons[3],-79,-79,158,158);ctx.restore();
  text('For Entertainment Only',500,1280,25,brick,mono,700)
 }
 const {ctx,text,para,line}=a;a.frame();
 text('ONE DAY AT HKU    /    04',500,113,27,brick,mono,700);text(exposed?'Incident File':'My Student Archive',500,210,74,green,serif,700);
 line(74,256,926);
 ctx.fillStyle='#efe0b9';ctx.fillRect(77,302,300,313);ctx.strokeStyle='#a28754';ctx.strokeRect(77,302,300,313);
 ctx.save();ctx.translate(226,300);ctx.rotate(-.065);ctx.fillStyle='#d9b36d88';ctx.fillRect(-59,-12,118,28);ctx.restore();
 for(const [x,y,dir] of [[77,302,1],[377,615,-1]]){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+39*dir,y);ctx.lineTo(x,y+39*dir);ctx.closePath();ctx.fillStyle='#9e7649';ctx.fill()
 }
 for(const layer of avatar.querySelectorAll('img[src]')){
  if(!layer.complete)await bounded(layer.decode()).catch(()=>{});
  if(!layer.naturalWidth)continue;
  ctx.save();const matrix=new DOMMatrix(getComputedStyle(layer).transform==='none'?undefined:getComputedStyle(layer).transform);
  const k=300/(layer.getBoundingClientRect().width||300);ctx.translate(77+141,309+63);ctx.transform(matrix.a,matrix.b,matrix.c,matrix.d,matrix.e*k,matrix.f*k);ctx.drawImage(layer,-141,-63,300,300);ctx.restore();
 }
 text(s.player,422,367,54,green,serif,700,'left',495);
 para(exposed?'Identity exposed':ending.personality,422,426,480,38,brick,'left',2);
 text('SUSPICION   '+s.suspicion+' / 100',422,536,29,ink,mono,700,'left');
 ctx.fillStyle='#dcc8a2';ctx.fillRect(422,565,470,14);ctx.fillStyle=s.suspicion>=60?brick:green;ctx.fillRect(422,565,4.7*s.suspicion,14);
 ['Academic','Social','Energy','Delulu'].forEach((key,i)=>{
  const x=176+i*215;text(key.toUpperCase(),x,710,27,brown,mono,700);text(s[key.toLowerCase()],x,785,60,ink,serif,700)
 });
 line(74,834,926);
 const perf=s.seminar;
 [['Library',s.cards+' / 5 cards  ·  '+s.coffee+' coffee'+(s.coffee===1?'':'s')+'   ·   '+s.sleep+' nap'+(s.sleep===1?'':'s')],['Professor',perf+'   ·   '+s.answered+' / 3']].forEach(([name,value],i)=>{
  text(name,87,912+74*i,38,green,serif,700,'left');text(value,912,912+74*i,34,ink,serif,'normal','right',603);
 });
 line(74,1034,926);
 text(exposed?'PRIOR CAMPUS STAMPS':'CAMPUS STAMPS',500,1100,28,brick,mono,700);
 const completed=state.progress?.completedChapters||[];
 const earned=icons.filter((_,i)=>icons[i]&&(i===3||completed.includes(i+1)));
 earned.forEach((im,i)=>{ctx.save();ctx.translate(500+185*(i-(earned.length-1)/2),1201);ctx.rotate(i%2===0?-.14:.11);ctx.drawImage(im,-66,-66,132,132);ctx.restore()});
 // WebKit taints a canvas when an SVG filter is used directly in createPattern.
 // Flatten only the decorative tile first. Never let it block the result.
 if(fibre?.naturalWidth && fibre.naturalHeight){
  const tile=document.createElement('canvas');
  tile.width=fibre.naturalWidth;tile.height=fibre.naturalHeight;
  try{
   const brush=tile.getContext('2d');
   brush.drawImage(fibre,0,0);
   brush.getImageData(0,0,1,1);
   for(const {ctx} of [c,a]){
    const pattern=ctx.createPattern(tile,'repeat');
    if(!pattern)continue;
    ctx.save();ctx.globalAlpha=.25;ctx.fillStyle=pattern;
    ctx.fillRect(0,0,1000,1340);ctx.restore();
   }
  }catch(e){console.warn('Skipping paper texture',e)}
 }
 archive.setAttribute('aria-label',(exposed?'Incident File. '+s.player+', identity exposed':'My Student Archive. '+s.player+', '+ending.personality)+'. Academic '+s.academic+', Social '+s.social+', Energy '+s.energy+', Delulu '+s.delulu+', Suspicion '+s.suspicion+'. Library cards '+s.cards+', coffee '+s.coffee+', naps '+s.sleep+', professor questions '+s.answered+', '+perf+'.');
 documentPage.setAttribute('aria-label',exposed?'Campus Incident Report. At the ceremony the bear host spotted a yellow tail under the gown. The name was missing from the graduation list. No certificate was issued.':'Certificate of Survival. '+s.player+', '+ending.personality+', '+ending.fictionalDegree+', GPA '+ending.survivalGPA+'. '+ending.graduationComment);
 const name=exposed?'campus-incident-report.png':'certificate-of-survival.png';
 try{
  const blob=await bounded(new Promise(resolve=>documentPage.toBlob(resolve,'image/png')));
  if(blob)return new File([blob],name,{type:'image/png'});
 }catch{}
 const raw=atob(documentPage.toDataURL('image/png').split(',')[1]);
 const bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return new File([bytes],name,{type:'image/png'});
}
export async function saveResult(file,share=false){
 if(share&&navigator.share){
  try{if(navigator.canShare?.({files:[file]})){await navigator.share({title:'One Day at HKU',files:[file]});return 'Shared.'}}catch(e){if(e.name==='AbortError')return 'Sharing cancelled.'}
 }
 const url=URL.createObjectURL(file),a=document.createElement('a');a.download=file.name;a.href=url;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 if(file.type==='text/plain')return 'Text report downloaded.';
 return share?'File sharing is unavailable. Image downloaded.':'Image downloaded.';
}

// 07 supplies resetAll. The offline harness only resets the graduation preview.
export function bindResultActions({file,save,share,again,resetAll,status}) {
 const listeners=new AbortController();
 save.textContent=file.type==='text/plain'?'Save text report':file.name==='campus-incident-report.png'?'Save Incident Report':'Save My Certificate';
 for(const button of [save,share]){
  button.addEventListener('click',async()=>{
   if(button.disabled)return;
   button.disabled=true;
   try{const text=await saveResult(file,button===share);if(status&&!listeners.signal.aborted)status.textContent=text}
   catch{if(status&&!listeners.signal.aborted)status.textContent='Could not save the report. Please try again.'}
   finally{button.disabled=false}
  },{signal:listeners.signal});
 }
 again.addEventListener('click',()=>resetAll(),{once:true,signal:listeners.signal});
 return ()=>listeners.abort();
}
