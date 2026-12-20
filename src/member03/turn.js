const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = t => Math.min(1, Math.max(0, t));
const ease = t => (1 - Math.cos(Math.PI * clamp(t))) / 2;
const duration = 2150;
const elevation = .76;

// Each spread contributes one fixed bank and one face of the turning leaf.
function bindPage(scene, side, spread) {
  const moving = scene.cloneNode(false);
  moving.classList.add('fold-scene03', 'moving03');
  scene.classList.add('fold-scene03');
  for (const layer of [scene, moving]) {
    layer.setAttribute('aria-hidden', 'true');
    layer.inert = true;
  }
  for (const prop of scene.querySelectorAll('[id]')) {
    prop.dataset.foldId = prop.id;
    prop.removeAttribute('id');
  }
  const paper = scene.querySelector('.land');
  paper.className = 'leaf03';
  paper.classList.toggle('reverse03', side < 0);
  moving.append(paper);
  spread.append(scene, moving);
  const width = scene.clientWidth;
  const hero = scene.querySelector('.hero');
  const pieces = scene.querySelectorAll(':scope > img, :scope > .hero, :scope > button:not(.corner03,.hero)');
  const tabs = [];
  for (const piece of pieces) {
    const held = piece.matches('.picked');
    const base = held ? hero : piece;
    const center = base.offsetLeft + base.offsetWidth / 2;
    const bottom = base.offsetTop + base.offsetHeight;
    const distance = side * (center / width - .5);
    if (distance > 0) moving.append(piece);
    if (held) piece.querySelector('img').style.transform = 'rotate(-14deg)';
    piece.style.transformOrigin = (center - piece.offsetLeft) + 'px ' +
      (bottom - piece.offsetTop) + 'px';
    tabs.push({piece, distance});
  }
  return {moving, paper, tabs, side, width};
}

// Project the page and its perpendicular cutouts around the same spine.
// Flat paper extends in depth, while a standee extends upwards. At 90° the
// leaf is edge-on but the standee still has a visible, sideways silhouette.
function animatePage({moving, paper, tabs, side, width}, play) {
  const local = t => side === 1 ? t : 1 - t;
  const positions = Array.from({length:61}, (_, index) => {
    const phase = local(index / 60);
    const angle = Math.PI * ease(phase);
    return {phase, cos:Math.cos(angle), sin:side * Math.sin(angle)};
  });
  play(paper, positions.map(({cos,sin}) => ({
    transform:`matrix(${Math.max(0,cos)},${-elevation*sin},0,1,0,0)`
  })));
  play(moving, positions.map(({phase}) => ({zIndex:phase < .5 ? 3 : 2})));
  for (const {piece,distance} of tabs) {
    const x = side * distance * width;
    play(piece, positions.map(({phase, cos, sin}) => {
      if (distance > 0) {
        const dx = x * (cos - 1);
        const dy = -x * elevation * sin;
        // The fold closes into the underside just past the vertical.
        const tuck = 1 - ease((phase - .48) / .16);
        return {
          transform:`matrix(${cos},${-elevation*sin},${sin*tuck},${cos*tuck},${dx},${dy})`,
          opacity:1 - ease((phase - .55) / .075)
        };
      }
      const crease = ease((phase - .37 + distance * .43) / .21);
      return {
        transform:`matrix(${1-crease},0,${side*crease*.48},1,0,0)`,
        opacity:1 - ease((crease - .82) / .18)
      };
    }));
  }
}

export async function turnPage(root, render, reverse = false) {
  if (root.inert) return;
  const source = root.querySelector('.spread');
  source.style.transform = '';
  const top = source.getBoundingClientRect().top;
  const old = source.cloneNode(true);
  old.style.removeProperty('--view03');
  old.style.transform = "";
  render();
  if (reduced.matches) return;
  const spread = root.querySelector('.spread');
  const next = spread.cloneNode(true);
  root.inert = true;
  root.classList.add('turning03');
  const animations = [];
  const play = (element, frames) => {
    animations.push(element.animate(frames, {
      duration, fill:'both', direction:reverse ? 'reverse' : 'normal'
    }));
  };
  try {
    const first = bindPage(reverse ? next : old, 1, spread);
    const second = bindPage(reverse ? old : next, -1, spread);
    const offset = top - spread.getBoundingClientRect().top;
    const displacement = [{transform:'translateY(' + offset + 'px)'},{transform:'translateY(0px)'}];
    play(spread, reverse ? displacement.reverse() : displacement);
    for (const page of [first, second]) animatePage(page, play);
    for (const label of root.querySelectorAll('header,footer')) {
      play(label, Array.from({length:61}, (_,i) => ({opacity:ease(((reverse ? 1-i/60 : i/60) - .43) / .4)})));
    }
    const clock = document.timeline.currentTime;
    for (const animation of animations) animation.startTime = clock;
    await Promise.all(animations.map(animation => animation.finished));
  } finally {
    animations.forEach(animation => animation.cancel());
    spread.querySelectorAll('.fold-scene03').forEach(scene => scene.remove());
    root.classList.remove('turning03');
    root.inert = false;
  }
}
