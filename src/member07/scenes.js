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
  // All x/width measurements are relative to ONE leaf. Keep movable
  // pieces on their own leaf so the book's fold projection stays intact.
  const opening=scenes.find(s=>s.chapter===0);
  function arrange(scene,placements){
    for(const item of scene.objects){
      const pos=placements[item.id];
      if(!pos)continue;
      const [left,bottom,scale]=pos;
      Object.assign(item,{position:{left,bottom},scale});
    }
  }
  arrange(opening,{
    prologue_hills:[.245,.446,.73], prologue_street:[.085,.396,.586],
    prologue_stairs:[.21,.308,.28], prologue_grove:[.013,.32,.22],
    prologue_book:[.702,.176,.22], prologue_sun:[.028,.58,.267],
    prologue_clouds:[.521,.586,.415], prologue_gate:[.122,.376,.714],
    prologue_trees:[.647,.335,.312], prologue_signpost:[.298,.159,.318]
  });
  opening.objects.push(
    prop('tram','left',.065,.193,.31,'prologue-tram.png'),
    prop('lane_light','right',.595,.236,.228,'prologue-lamp.png'),
    prop('garden_seat','right',.646,.166,.297,'prologue-bench.png'),
    prop('orchids','right',.106,.175,.226,'prologue-flowers.png'),
    prop('street_flowers','left',.046,.144,.204,'prologue-flowers.png')
  );
  opening.hero={page:'left',position:{left:.31,bottom:.136},scale:.49,expression:'base'};

  const campus=scenes.find(s=>s.chapter===1);
  campus.hero={page:'left',position:{left:.254,bottom:.146},scale:.51,expression:'confused'};
  campus.objects=campus.objects.filter(o=>!['ch01_desk','ch01_clock_tower','ch01_campus_greenery','ch01_textbook'].includes(o.id));
  const campusImages={ch01_hku_building:'member06/campus-entrance.webp',entrance_backpack:'campus-satchel.svg'};
  for(const o of campus.objects)if(campusImages[o.id])o.asset=campusImages[o.id];
  arrange(campus,{
    ch01_hku_building:[.073,.302,.878], dressing_rack:[.019,.369,.521],
    entrance_mirror:[.465,.319,.461], entrance_backpack:[.094,.166,.18],
    ch01_coffee:[.374,.269,.119]
  });
  campus.objects.unshift(
    prop('campus_hills','left',.172,.402,.774,'prologue-hills.webp'),
    sprite('mirror_arch','arch','509/640','right',.39,.415,.421)
  );
  campus.objects.push(
    prop('campus_lamp','left',.056,.21,.256,'prologue-lamp.png'),
    prop('campus_flowers','left',.076,.155,.247,'prologue-flowers.png'),
    prop('campus_bench','left',.629,.193,.319,'prologue-bench.png'),
    sprite('dressing_table','desk','3/1','right',.318,.146,.536),
    sprite('dressing_plant','plant','591/598','right',.707,.25,.143),
    sprite('ch01_textbook','book','2.15/1','right',.491,.232,.205)
  );
  Object.assign(lib,{
    eyebrow:'CHAPTER 02 / 04 · THE LIBRARY',title:'Fighting for My Life',
    subtitle:'Main Library',
    story:'Five minutes into studying, our future academic weapon was already fighting for its life.',
    prompt:'Tap the textbook to start studying →'
  });
  lib.objects = [
    sprite('shelf','shelf','552/623','left',.15,.38,.421,null,0),
    sprite('shelf2','shelf','552/623','left',.56,.398,.40,null,60),
    sprite('plant','plant','591/598','left',.66,.27,.19,null,140),
    sprite('library_librarian','cat','394/613','left',.28,.213,.241,'Ask the librarian',200),
    sprite('arch','arch','509/640','right',.05,.42,.413,null,0),
    sprite('arch2','arch','509/640','right',.45,.42,.413,null,80),
    sprite('desk','desk','3/1','right',.05,.128,.755,null,200),
    sprite('library_lamp','lamp','425/504','right',.577,.365,.16,'Switch the lamp',270),
    prop('library_coffee','right',.121,.342,.158,'prop_coffee.webp','Check your coffee',320),
    sprite('library_textbook','book','2.15/1','right',.29,.254,.267,'Start studying',400)
  ];
  lib.hero={page:'right',position:{left:.14,bottom:.186},scale:.57,expression:'base'};
  // Member 05 composes in hundredths of a 100 x 62.5 frame. The atlas
  // starts at (2.4,27.2), spans 95.2 units, and each leaf is 47.6 wide.
  // Project each cutout separately so both halves of the hall fold at x=50.
  const width=47.6;
  function cut(id,file,x,y,w,tooltip){
    const right=x>=50;
    const item=prop(id,right?'right':'left',(x-(right?50:2.4))/width,0,w/width,file,tooltip);
    item.top=.36+(y-27.2)*2.05/95.2;
    return item;
  }
  Object.assign(bs,{
    title:'I Definitely Did the Reading',subtitle:'HKU Business School',
    eyebrow:'CHAPTER 03 / 04 · THE LECTURE',
    story:'After an extremely productive library session, the dragon was convinced it knew everything about Marketing.',
    prompt:'Tap the professor to begin →'
  });
  bs.objects=[
    cut('morning','bs-sun.svg',20.7,12,7.8),
    cut('cloud','bs-cloud.svg',58.6,13.9,12),
    cut('hall_west','bs-hall.svg',18,14.3,32),
    cut('hall_east','bs-hall.svg',50,14.3,32),
    cut('west_tree','ch01_campus_greenery.webp',7.6,23.8,16.8),
    cut('east_tree','ch01_campus_greenery.webp',76.5,24,16.8),
    cut('bschool_classmate','bs-student0.webp',19.1,22.95,7.7,'Talk to a classmate'),
    cut('seatmate','bs-student1.webp',37,23.55,7.1),
    cut('back_desk','bs-desk.svg',16,32.15,31),
    cut('bschool_screen','bs-screen.svg',52.75,24.35,16.8,'Read the lecture topic'),
    cut('front_desk','bs-desk.svg',21,37.25,26),
    cut('desk_coffee','prop_coffee.webp',22.9,33.15,5.9),
    cut('desk_laptop','prop_laptop.webp',21.85,31.01,9.1),
    cut('bschool_textbook','prop_textbook.webp',37.4,31.85,8,'Read a study tip'),
    cut('bschool_professor','bs-li-neutral.webp',70,21.35,12,'Answer three questions'),
    cut('lectern','bs-lectern.svg',68.2,33.95,15.8)
  ];
  bs.hero={...cut('student',null,22,24.65,20),expression:'proud'};
  return bookScenes(scenes,await r.json());
}
