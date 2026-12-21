// Each moving leaf carries its own paper, scenery and light. All transforms
// are sampled from one clock, with the spine and each cutout's feet fixed.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ease = t => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, t)))) / 2;
const frames = fn => Array.from({length:61}, (_, i) => fn(i/60));

function timeline(duration) {
  const animations = [];
  function play(node, keyframes) {
    const a = node.animate(keyframes, {duration,fill:'both',id:'book-fold'});
    a.pause();
    animations.push(a);
  }
  async function run() {
    const start = document.timeline.currentTime;
    for (const a of animations) {
      a.play();
      if (start != null) a.startTime = start;
    }
    try { await Promise.all(animations.map(a => a.finished)); }
    finally { for (const a of animations) a.cancel(); }
  }
  return {play, run};
}

function leaf(layer, side, angle, play, printed=false) {
  layer.classList.add('hinged01');
  const shade=document.createElement('span');
  shade.className='leaf-shade01';
  layer.append(shade);
  const poses=frames(t=>Math.PI/2*angle(t));
  play(layer,poses.map(a=>({
    transform:'matrix('+Math.cos(a)+','+(-side*(printed ? .16 : .33)*Math.sin(a))+',0,1,0,0)',
    opacity:a>=Math.PI/2?0:1
  })));
  play(shade,poses.map(a=>({opacity:Math.sin(a)*.76})));
}

function standees(layer, height, play) {
  // Folding reduces height, never the distance between the feet. Only the
  // parent leaf foreshortens horizontally, even on the two halves of a hall.
  const poses=frames(t=>{
    const h=Math.sin(height(t)*Math.PI/2);
    return {transform:'scaleY('+(.09+.91*h)+')',opacity:ease(h/.4)};
  });
  const items=[...layer.querySelectorAll('.prop01')];
  const actor=layer.querySelector('.hero01');
  const baseline=layer.offsetHeight*.57;
  const gaps=items.map(item=>{
    const pivot=item.classList.contains('carried') && actor
      ? actor.offsetTop+actor.offsetHeight : baseline;
    return pivot-item.offsetTop-item.offsetHeight;
  });
  items.forEach((item,i)=>{
    // Sun, flags and clouds are printed on the same support as the skyline.
    const gap=gaps[i];
    if(gap>0)item.style.transformOrigin='50% calc(100% + '+gap+'px)';
    play(item,poses);
  });
}

function fold(scene, entering, direction, play, report) {
  for(const layer of scene.querySelectorAll('.props01')){
    const side=layer.dataset.page==='right'?1:-1;
    const moving=side===(entering?-direction:direction);
    const local=t=>entering?1-t:t;
    if (moving) leaf(layer,side,t=>Math.min(1,2*ease(local(t))),play,report);
    if (report) {
      // The certificate is printed on the sheet, not a pop-up.
      const paper=scene.querySelector('.page01--'+layer.dataset.page);
      layer.prepend(paper);
    } else {
      standees(layer,t=>1-ease((local(t)-(moving?0:.09))/(moving ? .5 : .63)),play);
      if(!moving)play(layer,frames(t=>({opacity:1-ease((local(t)-.57)/.2)})));
    }
  }
}

// Keep the binding in place as the shallow diorama opens into a full-size
// report. The incoming paper expands only after it has cleared the spine.
function reportTransition(volume,old,spread,box,play) {
  const scale=box.width/volume.offsetWidth;
  const dy=box.y-volume.offsetTop+(box.height-volume.offsetHeight)/2;
  const base=document.createElement('div');
  base.className='previous-book01';
  volume.prepend(base);
  old.style.transform='translateY('+dy+'px) scale('+scale+')';
  base.style.transform=old.style.transform;
  play(base,frames(t=>({opacity:1-ease((t-.68)/.21)})));
  play(spread.querySelector('.props01--right'),frames(t=>({opacity:ease((t-.05)/.19)})));
  const board=document.createElement('div');
  board.className='report-board01';
  volume.prepend(board);
  for(const node of [board,...volume.querySelectorAll('.ribbon01,.block01,.spine01')])
    play(node,frames(t=>({opacity:ease((t-.89)/.11)})));
  for(const layer of spread.querySelectorAll('.props01')){
    const k=layer.dataset.page==='left'?'100%':'0%';
    layer.style.transformOrigin=k+' 50%';
    // Individual scale and translate compose with the hinge rotation.
    play(layer,frames(t=>{
      const r=1-ease((t-.55)/.45);
      return {translate:'0 '+((dy+box.height*.135)*r)+'px',
        scale:(1+(.965*scale-1)*r)+' '+(1+(.49*scale-1)*r)};
    }));
  }
}

function clearFold(spread){
  for(const paper of spread.querySelectorAll('.props01 > .page01'))paper.parentNode.before(paper);
  for(const item of spread.querySelectorAll('.prop01'))item.style.removeProperty('transform-origin');
  spread.querySelectorAll('.leaf-shade01').forEach(el=>el.remove());
  spread.querySelectorAll('.props01').forEach(el=>{
    el.classList.remove('hinged01');
    el.style.removeProperty('transform-origin');
  });
  spread.classList.remove('live-fold01');
}

export async function turnPage(root, render, {reverse=false,duration=1390}={}) {
  if(root.inert)return false;
  if(reduced.matches){render();return true}
  const spread=root.querySelector('.spread01'), volume=spread.parentNode;
  const box={width:volume.offsetWidth,height:volume.offsetHeight,y:volume.offsetTop};
  const old=spread.cloneNode(true);
  const previous=[...root.querySelectorAll('.masthead01,.reading01')].map(el=>el.cloneNode(true));
  old.inert=true;
  old.setAttribute('aria-hidden','true');
  root.inert=true;
  root.classList.add('is-turning01');
  const {play,run}=timeline(duration);
  try {
    render();
    spread.after(old);
    for(const page of [old,spread])page.classList.add('live-fold01');
    const report=spread.dataset.scene==='result06';
    const direction=reverse?-1:1;
    const leavingReport=old.dataset.scene==='result06';
    fold(old,false,direction,play,leavingReport);
    fold(spread,true,direction,play,report);
    if(report)reportTransition(volume,old,spread,box,play);
    if(leavingReport){
      // Return from the saved result through the map. Shrink the printed
      // leaves back to the atlas before revealing the pop-ups underneath.
      const ratio=box.width/volume.offsetWidth;
      const dy=box.y-volume.offsetTop+(box.height-volume.offsetHeight)/2;
      for(const layer of old.querySelectorAll('.props01')){
        const moving=layer.classList.contains('hinged01');
        layer.style.transformOrigin=layer.dataset.page==='left'?'100% 50%':'0% 50%';
        play(layer,frames(t=>{
          const u=ease(t/.5);
          return {translate:'0 '+(dy*(1-u)+volume.offsetHeight*.135*u)+'px',
            scale:(ratio+(.965-ratio)*u)+' '+(ratio+(.49-ratio)*u)};
        }));
        if(!moving)play(layer,frames(t=>({opacity:1-ease((t-.52)/.36)})));
      }
    }
    for(const label of root.querySelectorAll('.masthead01,.reading01'))
      play(label,frames(t=>({opacity:ease((t-.42)/.42)})));
    for (const label of previous) {
      label.inert=true;
      label.setAttribute('aria-hidden','true');
      root.append(label);
      play(label,frames(t=>({opacity:1-ease(t/.34)})));
    }
    await run();
  } finally {
    for (const label of previous) label.remove();
    old.remove();
    volume.querySelectorAll('.report-board01,.previous-book01').forEach(el=>el.remove());
    clearFold(spread);
    root.classList.remove('is-turning01');
    root.inert=false;
  }
  return true;
}

export async function openCover(root, volume, cover, instant) {
  const width=volume.offsetWidth, height=volume.offsetHeight;
  const x=volume.offsetLeft, y=volume.offsetTop;
  const spread=volume.querySelector('.spread01');
  root.inert=true;
  root.classList.remove('is-closed01');
  root.classList.add('is-open01','is-opening01');
  try {
    if(instant||reduced.matches)return;
    root.querySelector('.stage01').append(cover);
    Object.assign(cover.style,{width:width+'px',height:height+'px',left:x+'px',top:y+'px'});
    spread.classList.add('live-fold01');
    const {play,run}=timeline(1560);
    const dx=volume.offsetLeft+volume.offsetWidth/2-x;
    const dy=volume.offsetTop+volume.offsetHeight*.65-y-height/2;
    const sx=volume.offsetWidth*.48/width, sy=volume.offsetHeight*.54/height;
    const shift=t=>ease(t/.63);
    // Pass from front cover to the illustrated inside at the vertical edge.
    const swing=t=>2*ease(t/.8);
    play(cover,frames(t=>{
      const u=shift(t), c=Math.min(1,swing(t));
      return {
        transform:'translate('+dx*u+'px,'+(dy*u+width*.0157*(1-u))+'px) rotate('+(-1.8*(1-u))+'deg) scale('+(1+(sx-1)*u)+','+(1+(sy-1)*u)+') matrix('+Math.cos(c*Math.PI/2)+','+(-.21*Math.sin(c*Math.PI/2))+',0,1,0,0)',
        opacity:c===1?0:1
      };
    }));
    play(volume,frames(t=>{
      const v=1-shift(t);
      return {transform:'translate('+(-dx*v)+'px,'+(-dy*v)+'px) rotate('+(-1.8*v)+'deg) rotateX('+(5*(1-v))+'deg) scale('+(1+(1/sx-1)*v)+','+(1+(1/sy-1)*v)+')',
        opacity:ease(t/.18)};
    }));
    const left=spread.querySelector('.props01--left');
    leaf(left,-1,t=>Math.min(1,2-swing(t)),play);
    standees(left,t=>ease((t-.4)/.58),play);
    standees(spread.querySelector('.props01--right'),t=>ease((t-.22)/.65),play);
    for(const el of root.querySelectorAll('.masthead01,.tools01,.reading01'))
      play(el,frames(t=>({opacity:ease((t-.46)/.45)})));
    await run();
  } finally {
    cover.remove();
    clearFold(spread);
    root.classList.remove('is-opening01');
    root.inert=false;
  }
}
