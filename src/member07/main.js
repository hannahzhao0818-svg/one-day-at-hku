import {createPopUpBook,resolveHotspot} from '../member01/index.js';
import {chime,startSound,toggleSound,isSoundOn} from '../member01/audio.js';
import {createCharacterView,mountDressingRoom,renderStudentIDCard,handleCh01Hotspot} from '../member02/index.js';
import {bindPrologue} from '../member03/prologue.js';
import {inspect} from '../member03/details.js';
import {BusinessSchool,hotspots} from '../member05/index.js';
import {bindBookGraduation,bindBookReport} from '../member06/graduation-book.js';
import {scenesForBook} from './scenes.js';
import {read,write,reset,settle} from './state.js';

const $=s=>document.querySelector(s);
const host=$('#book'),room=$('#room'),zoom=$('#zoom'),restart=$('#restart');
let state=read(), book, binding, active, inside=false, busy=true, destination=null, report;
const done=n=>state.progress.completedChapters.includes(n);
const allowed=n=>state.progress.unlockedChapters.includes(n) && (n<1||done(0));
const replay=()=>!done(4)&&state.progress.campusStamps.includes('library_participant');
const snapshot=()=>structuredClone(state);
function commit(next){
  state=next;
  write(state);
  book.setState(snapshot());
}
function pause(){
  active?.setPaused?.(document.hidden||campus.isOpen||restart.open||zoom.open||!!$('.backpack01[open]'));
}
const campus=window.CampusMap.create({
  mapOpened(){book.setMapOpen(true);pause()},
  mapChapterSelected(n){
    if(busy||!allowed(n))return false;
    destination=n;
    return true;
  },
  mapClosed(){
    book.setMapOpen(false);
    const n=destination;
    destination=null;
    if(n!==null && n!==Math.min(book.chapter,4)) turn(n);
    else if(n!==null && !inside && n>=1 && n<=3) {
      pause();
      if(n===1)dress();
      if(n===2)library();
      if(n===3)lecture();
    }
    else pause();
  },
  describe(n){
    if(n===2 && done(4) && !state.library.completed) return {text:'Your participation stamp is recorded. This adventure is complete. Start a new day to try again.',readOnly:true};
  },
  cue(){chime([523,659])}
});
function map(){
  if(busy||!done(0))return;
  campus.open(snapshot().progress,state.ending);
}
document.addEventListener('visibilitychange',pause);
restart.onclose=()=>restart.returnValue==='reset'?reset():pause();
zoom.querySelector('button').onclick=()=>zoom.close();
zoom.onclick=e=>{if(e.target===zoom)zoom.close()};
zoom.onclose=()=>{zoom.querySelector('div').replaceChildren();pause()};
function button(parent,label,click){
  const b=document.createElement('button');
  b.type='button'; b.textContent=label; b.onclick=click; parent.append(b);
  return b;
}
function closeRoom(){
  active?.destroy?.(); active=null;
  if(!inside)return;
  inside=false;
  room.replaceChildren(); room.hidden=true;
  host.hidden=false; book.handle('moduleDone',book.chapter);
  window.scrollTo(0,0);
  refresh();
}
function openRoom(n){
  inside=true;
  book.handle('enterModule',n);
  host.hidden=true; room.hidden=false; room.dataset.n=n;
  window.scrollTo(0,0);
}
function finish(result){
  if(!inside||result.chapter!==book.chapter)return;
  commit(settle(state,result));
  closeRoom();
  chime([523,659,784,1047]);
  map();
}
function dress(slot){
  if(inside)return;
  openRoom(1);
  const mount=document.createElement('div');
  room.append(mount);
  function soundControl(){
    const b=button(room,'',()=>{book.chrome.setSound(toggleSound());sync()});
    function sync(){
      b.textContent=isSoundOn()?'♫ Sound on':'♪ Sound off';
      b.setAttribute('aria-pressed',String(isSoundOn()));
    }
    b.className='dress-sound';room.prepend(b);sync();
  }
  if(done(1)){
    active=renderStudentIDCard(mount,{state:snapshot(),alreadySettled:true,
      onContinueToMap(){closeRoom();map()}});
    soundControl();return;
  }
  // The ID is a preview until the player leaves the dressing room. Adjusting
  // the outfit always recalculates from the same pre-entry stats.
  const entry=snapshot();
  active=mountDressingRoom(mount,{
    adapter:{getState:()=>structuredClone(entry)},editFromSnapshot:true,
    onBackToBook:closeRoom,
    onCommitState(){chime([523,659,784]);window.scrollTo(0,0)},
    onComplete(next){
      if(!inside||done(1))return;
      next.progress.currentChapter=2;
      commit(next);closeRoom();map();
    }
  });
  soundControl();
  if(slot)room.querySelector('[data-tab="'+slot+'"]')?.click();
}
function library(){
  if(inside)return;
  if(done(2)&&!replay()){
    book.setStory('Study record · '+state.library.cardsCollected+'/5 cards · '+state.library.sleepEpisodes+' naps · '+state.library.coffeeUsed+' coffees.');
    book.setPrompt('Open campus map →');
    return;
  }
  openRoom(2);
  const chapter=window.Library(room,snapshot(),{
    createCharacterView,complete:finish,retry(){chapter.start()}
  });
  active=chapter;
  const audio=room.querySelector('.lib-sound');
  if(isSoundOn())audio.click();
  audio.addEventListener('click',()=>book.chrome.setSound(toggleSound()));
  room.querySelector('.lib-hud').append(audio);
  button($('.lib-hud'),'Map',map).className='map07';
  chapter.start();
}
function lecture(){
  if(inside)return;
  openRoom(3);
  active=BusinessSchool(room,{snapshot:snapshot(),complete:finish,soundOn:isSoundOn()});
  const nav=$('.bs05 nav');

  nav.querySelector('.audio').addEventListener('click',()=>book.chrome.setSound(toggleSound()));
  button(nav,'Map',map);
  if(done(3))button($('.bs05 footer'),'Back to book',closeRoom).className='go';
}
function prologue(){
  const actor=$('.hero01'),textbook=$('[data-prop-id=prologue_book]');
  actor.setAttribute('role','button');actor.tabIndex=0;
  actor.setAttribute('aria-label','Say hello to Nai Long');
  actor.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();actor.click()}};
  actor.onpointerdown=e=>e.stopPropagation();
  const corner=$('[data-turn=next]');
  active=bindPrologue({
    root:book.root,actor,corner,book:textbook,sign:$('[data-prop-id=prologue_signpost]'),
    hero:{update:patch=>book.updateHero(patch)},caption:$('.storyline01 p'),prompt:$('.prompt01'),
    chime,shared:true,complete(result){
      if(!done(0))commit(settle(state,result));
      turn(1);
    }
  });
}
function mainAction(){
  if(busy||inside)return;
  switch(book.chapter){
    case 1:return done(1)?map():dress();
    case 2:return done(2)&&!replay()?map():library();
    case 3:return done(3)?map():lecture();
  }
}
function objectClicked(id){
  if(busy||inside)return;
  switch(book.chapter){
    case 1:
      return handleCh01Hotspot(resolveHotspot(id)?.object.alias,snapshot(),{
        onOpenDressingRoom:()=>dress(),
        onDialogue(reaction){
          book.updateHero({expression:reaction.expression});
          if(done(1)){dress();return}
          inspect($('.inspect-host07'),id==='entrance_mirror',snapshot(),reaction,dress);
        }
      });
    case 2:
      if(id==='library_textbook')return library();
      if(id==='library_lamp'){
        const lit=$('.spread01').classList.toggle('lit07');
        book.setStory(lit?'A little light for a lot of reading.':'Lights out. Try to stay awake!');
      }else if(id==='library_librarian')book.setStory('“Please keep quiet. This is a library.”');
      else book.setStory('You have '+(state.inventory.includes('library_bonus_coffee')?3:2)+' coffees. Each cup restores 25 energy.');
      break;
    case 3:
      if(id==='bschool_professor')return lecture();
      book.setStory(hotspots[id]);break;
    case 4:return active?.objectClicked(id);
  }
}
function toolbar(action){
  if(busy||inside)return;
  switch(action){
    case 'map':return map();
    case 'sound':return book.chrome.setSound(toggleSound());
    case 'backpack':
      $('.backpack-sub01').textContent=state.playerName+' · Suspicion '+state.stats.suspicion+'/100 · Academic '+state.stats.academic+' · Energy '+state.stats.energy;
      book.openBackpack(state.inventory);pause();return;
    case 'turn-prev':if(book.chapter>0)turn(book.chapter-1);break;
    case 'turn-next':if(book.chapter>0&&book.chapter<4)turn(book.chapter+1);break;
  }
}
function refresh(){
  const n=book.chapter;
  $('[data-turn=prev]').disabled=n===0||n===5;
  $('[data-turn=next]').disabled=n!==0 && (n>=4||!allowed(n+1));
  $('[data-turn=next]').hidden=n===0;
  $('[data-tool=map]').disabled=!done(0);
  if(n===1&&done(1)){
    book.setStory('Disguise confirmed. Tap the rack to see your student ID, or open the map to continue.');
    book.setPrompt('Open campus map →');
  }
  if(n===2&&done(2)){
    book.setStory(state.library.cardsCollected+'/5 cards collected. '+(replay()?'Try for all five, or use Map to continue to Business School.':'Tap the textbook to review your study session.'));
    book.setPrompt(replay()?'Retry library →':'Open campus map →');
  }
  if(n===3&&done(3)){
    book.setStory('Lecture survived! Tap the professor to review your answers, or open the map to continue.');
    book.setPrompt('Open campus map →');
  }
}
function showReport(){
  binding.labelReport(book);
  const release=bindBookReport(book,{file:report.file,resetAll:reset});
  active={destroy:release};
  [report.archive,report.documentPage].forEach((canvas,i)=>{
    const face=$('[data-prop-id=report_page_'+i+']');
    face.tabIndex=0;face.setAttribute('role','button');
    face.onpointerdown=e=>e.stopPropagation();
    face.onclick=()=>{
      zoom.querySelector('div').replaceChildren(canvas);
      zoom.showModal();
    };
    face.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();face.click()}};
  });
}
// Keep the ceremony artwork in the browser image cache while the player
// finishes the library and the lecture. A failed asset must not block play.
let ceremonyArt;
function preloadCeremony(){
  if(!ceremonyArt){
    const objects=binding.scenes.find(scene=>scene.chapter===4).objects;
    const files=new Set(objects.map(o=>o.asset).filter(Boolean));
    ceremonyArt=Promise.allSettled([...files].map(async file=>{
      const image=new Image();
      image.src='./assets/images/'+file;
      await image.decode();
      return image;
    }));
  }
  return ceremonyArt;
}
function ready(){
  const n=book.chapter;
  busy=false;
  book.root.classList.add('ready07');
  $('.prompt01').disabled=false;
  refresh();
  if(n===2||n===3)preloadCeremony();
  if(n===0)prologue();
  if(n===4)active=bindBookGraduation(book,{
    state:snapshot(),graduationStampId:'graduation_hall',
    play(){chime([523,659,784])},
    async complete(result){
      commit(settle(state,result));
      await turn(4);
    }
  });
  if(n===5)showReport();
  pause();
}
async function turn(n){
  if(busy||!allowed(n))return;
  busy=true;
  closeRoom();
  $('[data-turn=next]').onclick=null;
  $('[data-turn=next]').hidden=false;
  $('.spread01').classList.remove('lit07');
  delete $('.storyline01 p').dataset.speaker;
  const dest=n===4&&done(4)?5:n;
  if(dest===4){
    book.setPrompt('Opening Graduation Hall…');
    let timer;
    await Promise.race([preloadCeremony(),new Promise(resolve=>{timer=setTimeout(resolve,8000)})]);
    clearTimeout(timer);
  }
  if(dest===5){
    book.setPrompt('Preparing result…');
    report??=await binding.prepareReport(snapshot());
  }
  book.resetView();
  if(!await book.go(dest))busy=false;
}
async function init(){
  binding=await scenesForBook();
  const start=done(4)?5:state.progress.currentChapter;
  if(start===3||start===4)preloadCeremony();
  if(start===5)report=await binding.prepareReport(snapshot());
  book=createPopUpBook(host,{
    scenes:binding.scenes,state:snapshot(),startChapter:start,
    activeHotspotsFor(scene,n){
      if(n===0)return ['prologue_book'];
      if(n===4)return ['grad_cap'];
      return scene.objects.filter(o=>o.interactive).map(o=>o.event);
    },
    handlers:{objectClicked,toolbarAction:toolbar,bookOpened:ready,pageTurnDone:ready}
  });
  const inspector=document.createElement('div');
  inspector.className='story03 inspect-host07';
  book.root.append(inspector);
  book.onPrompt(mainAction);
  // Start within the player's first gesture, including resumed reports.
  document.addEventListener('click',event=>{
    if(!event.target.closest('[data-tool=sound]'))book.chrome.setSound(startSound());
  },{once:true,capture:true});
  $('.backpack01').onclose=pause;
  const newDay=()=>{restart.returnValue='keep';restart.showModal();pause()};
  button($('.tools01'),'Restart',newDay);
  if(start===5){
    // The verdict is already saved. Reopen it without replaying the cover animation.
    await book.open({instant:true});
  }else if(done(0)){
    $('.open-button01').textContent='Continue my day';
    button($('.booktitle'),'Start over',newDay).className='again07';
  }
  $('#loading').remove();
}
init().catch(e=>{console.error(e);$('#loading').textContent='Could not open the book. Please refresh this page.'});
