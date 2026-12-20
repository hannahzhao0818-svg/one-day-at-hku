// Props remain independent while Member 01 folds each page.
import { SCENE_MANIFEST } from '../member01/index.js';
import { bookScenes } from '../member06/graduation-book.js';

export async function scenesForBook(){
  const r = await fetch('./assets/levels/grad-page-layout.json');
  if (!r.ok) throw Error('Graduation layout unavailable');
  const scenes = structuredClone(SCENE_MANIFEST);
  const lib = scenes.find(s=>s.chapter===2);
  const bs = scenes.find(s=>s.chapter===3);
  function prop(id,page,left,bottom,scale,asset,tooltip,delay=0) {
    return {id,page,position:{left,bottom},scale,asset,tooltip,delay,
      event:tooltip?id:null,interactive:!!tooltip,foldAxis:'bottom-edge',foldAngleDeg:90,rotation:0};
  }
  function sprite(id,kind,ratio,page,x,y,w,label,delay){
    return {...prop(id,page,x,y,w,null,label,delay),sprite:kind,ratio};
  }
  lib.placeholder = bs.placeholder = false;
  lib.objects = [
    sprite('shelf','shelf','552/623','left',.06,.29,.48,null,0),
    sprite('shelf2','shelf','552/623','left',.48,.29,.47,null,60),
    sprite('plant','plant','591/598','left',.025,.15,.28,null,140),
    sprite('library_librarian','cat','394/613','left',.38,.14,.29,'Ask the librarian',200),
    sprite('arch','arch','509/640','right',.065,.32,.36,null,0),
    sprite('arch2','arch','509/640','right',.48,.32,.36,null,80),
    sprite('desk','desk','636/510','right',.12,.08,.62,null,200),
    sprite('library_lamp','lamp','425/504','right',.125,.36,.205,'Switch the lamp',270),
    prop('library_coffee','right',.53,.32,.15,'prop_coffee.webp','Check your coffee',320),
    sprite('library_textbook','book','638/404','right',.285,.29,.256,'Start studying',400)
  ];
  lib.hero={page:'right',position:{left:.61,bottom:.13},scale:.345,expression:'sleepy'};
  lib.prompt='Start studying →';
  bs.objects = [
    prop('hall','left',.06,.31,.79,'bs-hall.svg'),
    prop('trees','left',.01,.23,.38,'ch01_campus_greenery.webp',null,100),
    prop('bschool_classmate','left',.66,.23,.23,'bs-student0.webp','Talk to a classmate',180),
    prop('bschool_textbook','left',.115,.15,.23,'prop_textbook.webp','Read a study tip',250),
    prop('bschool_screen','right',.08,.345,.635,'bs-screen.svg','Read the lecture topic',80),
    prop('bschool_professor','right',.54,.19,.32,'bs-li-neutral.webp','Answer three questions',215),
    prop('lectern','right',.52,.1,.31,'bs-lectern.svg',null,310)
  ];
  return bookScenes(scenes,await r.json());
}
