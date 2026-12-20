import {createCharacterView} from '../member02/character.js';
import {findWardrobeItem} from '../member02/catalog.js';

let audio;
let enabled = false;

export function chime(notes) {
  if (!enabled || !audio) return;
  notes.forEach((frequency, index) => {
    const start = audio.currentTime + index * .095;
    const voice = audio.createOscillator();
    const gain = audio.createGain();
    voice.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(.055, start + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, start + .48);
    voice.connect(gain).connect(audio.destination);
    voice.start(start);
    voice.stop(start + .5);
  });
}

export function addSound(root) {
  const header = root.querySelector('header');
  const tools = document.createElement('div');
  tools.className = 'tools03';
  const spread = root.querySelector('.spread');
  const campus = root.classList.contains('campus03');
  const edition = document.createElement('div');
  edition.className = 'edition03';
  edition.innerHTML = '<span aria-hidden="true"></span>One Day at HKU';
  header.prepend(edition);
  const reset = document.createElement('button');
  reset.textContent = '↺  Reset view';
  let yaw = 0;
  let pitch = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const props = spread.querySelectorAll(':scope > img');
  const bend = (prop, strength) => {
    if (reduced.matches) return;
    prop.getAnimations().filter(effect => effect.id === 'touch03').forEach(effect => effect.cancel());
    const architecture = prop.matches('.gate,.campus,.street,.tower,.stairs');
    const amount = strength * (architecture ? .32 : 1);
    prop.animate([0, -1, .56, -.24, 0].map(factor => ({
      transform:'skewX('+ factor * amount +'deg)',
      scale:'1 '+(1 + Math.abs(factor) * .009 * Math.abs(amount))
    })),{id:'touch03',duration:880,easing:'ease-in-out'});
  };
  for (const prop of props) {
    prop.draggable = false;
    prop.onpointerenter = event => {
      if (event.pointerType === 'mouse' && !event.buttons) bend(prop, 2.4);
    };
    prop.onclick = () => {
      bend(prop, 6);
      chime(prop.matches('.gate,.tower') ? [523,784,1047] : [659,784]);
    };
  }
  reset.onclick = () => {
    yaw = pitch = 0;
    spread.style.removeProperty('--view03');
    spread.style.transform = '';
    spread.classList.remove('rotating03');
    chime([392,523]);
  };
  tools.append(reset);
  spread.title = 'Drag the scenery to look around';
  spread.onpointerdown = event => {
    if (event.target.closest('button') || !event.isPrimary || event.button !== 0) return;
    const {clientX,clientY,pointerId} = event;
    const initialYaw = yaw;
    const initialPitch = pitch;
    let moved = false;

    spread.classList.add('rotating03');
    spread.onpointermove = move => {
      if (!move.buttons) return;
      if (!moved && Math.hypot(move.clientX-clientX,move.clientY-clientY)<5) return;
      if (!moved) spread.setPointerCapture(pointerId);
      moved = true;
      yaw = Math.max(-12,Math.min(12,initialYaw+(move.clientX-clientX)*.1));
      pitch = Math.max(-6,Math.min(6,initialPitch+(clientY-move.clientY)*.08));
      spread.style.setProperty('--view03', yaw/12);
      spread.style.transform = 'perspective(1500px) rotateX('+pitch+'deg) rotateY('+yaw+'deg)';
    };
    spread.onpointerup = spread.onpointercancel = spread.onlostpointercapture = () => {
      spread.onpointermove = null;
      spread.classList.remove('rotating03');
    };
  };
  const footer = root.querySelector('footer');
  const narration = document.createElement('div');
  narration.className = 'storyline03';
  const section = document.createElement('small');
  section.textContent = campus ? 'The disguise' : 'Nai Long’s story';
  narration.append(section, footer.querySelector('p'));
  footer.prepend(narration);
  header.append(tools);
  if (!window.AudioContext) return;
  const button = document.createElement('button');
  button.className = 'sound03';
  function label() {
    button.textContent = enabled ? '♫  Sound on' : '♪  Sound off';
    button.setAttribute('aria-pressed', String(enabled));
  }
  label();
  button.onclick = () => {
    audio ??= new AudioContext();
    audio.resume();
    enabled = !enabled;
    label();
    chime([523, 784]);
  };
  tools.append(button);
}

export function dragBook(book, target) {
  let start;
  let dragged = false;
  book.onclick = event => {
    if (!dragged || !event.detail) book.dispatchEvent(new Event('pickup'));
  };
  book.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0 || book.disabled) return;
    dragged = false;
    book.setPointerCapture(event.pointerId);
    start = {x:event.clientX, y:event.clientY};
  };
  book.onpointermove = event => {
    if (!start || !book.hasPointerCapture(event.pointerId)) return;
    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    if (Math.hypot(x,y) < 6 && !start.dragging) return;
    start.dragging = true;
    book.style.translate = x + 'px ' + y + 'px';
    target.classList.add('catch03');
  };
  function release() {
    start = null;
    book.style.translate = '';
    target.classList.remove('catch03');
  }
  book.onpointercancel = release;
  book.onpointerup = event => {
    if (!start || !event.isPrimary) return;
    if (start.dragging) {
      const rect = target.getBoundingClientRect();
      const caught = event.clientX >= rect.left && event.clientX <= rect.right &&
        event.clientY >= rect.top && event.clientY <= rect.bottom;
      dragged = true;
      if (caught) book.dispatchEvent(new Event('pickup'));
    }
    release();
  };
}

export function inspect(root, mirror, state, reaction, dress) {
  const panel = document.createElement('dialog');
  panel.className = 'inspect03';
  panel.setAttribute('aria-label',mirror ? 'Mirror check' : 'Student prep pack');
  panel.innerHTML = `<button class="close03" aria-label="Close">×</button>
    <h2>${mirror ? 'Mirror check' : 'Student prep pack'}</h2>
    <div class="inside03"></div>
    <p></p><button class="prompt">Enter dressing room →</button>`;
  const content = panel.querySelector('.inside03');
  let reflection;
  if (mirror) {
    content.classList.add('glass03');
    reflection = createCharacterView(content, {expression:reaction.expression,outfit:state.outfit});
    panel.querySelector('p').textContent = reaction.text;
  } else {
    const slots = [['clothing','Clothing','outfit_hoodie'],['accessory','Accessory','acc_glasses'],['essential','Gear','item_backpack']];
    for (const [slot,label,example] of slots) {
      const item = findWardrobeItem(slot,state.outfit[slot]);
      const card = document.createElement('button');
      card.innerHTML = `<img alt="" src="./assets/images/${item?.iconFile || example+'.webp'}"><strong>${label}</strong><span>${item?.name || 'Choose →'}</span>`;
      card.onclick = () => { panel.close(); dress(slot); };
      content.append(card);
    }
    panel.querySelector('p').textContent = 'Choose a category to try something on.';
  }
  panel.querySelector('.close03').onclick = () => panel.close();
  panel.querySelector('.prompt').onclick = () => { panel.close(); dress(); };
  panel.onclose = () => { reflection?.destroy(); panel.remove(); };
  root.append(panel);
  panel.showModal();
}
