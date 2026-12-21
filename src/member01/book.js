/**
 * Member 01 — PopUpBook Controller
 *
 * 交付：封面与开书动画、统一书本几何、五个外部跨页（+ 报告跨页）、折叠翻页、
 * 镜头推进与拉远、Reset View、统一标题/工具栏/翻页进度。
 * 不提交任何数据；只发 objectClicked / pageTurnDone，响应 07 的三个事件。
 */

import { SCENE_MANIFEST, SCENE_BY_CHAPTER, ASSET_BASE_PATH } from './scene-manifest.js';
import { createEventBridge } from './events.js';
import { createChrome } from './toolbar.js';
import { renderSpread, setActiveHotspots, updateHero } from './spread.js';
import { turnPage, openCover } from './turn.js';
import { chime } from './audio.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function coverMarkup(){
 const layer=(name,x,b,w,rot=0)=>`<img alt="" draggable="false" style="left:${x}%;bottom:${b}%;width:${w}%;rotate:${rot}deg" src="${ASSET_BASE_PATH+'/'+name+'.webp'}">`;
 return `<div class="front">
  <div class="fillet"><b>✦</b><b>✦</b><b>✦</b><b>✦</b></div>
  <div class="binding"></div>
  <div class="booktitle">
    <div class="imprint">A POP-UP ADVENTURE</div>
    <h1>Don’t Get<br>Caught<span>!</span></h1>
    <div class="sub">One Day at HKU</div>
    <div class="fleu">✦</div>
    <p>One dragon. Zero student ID.<br>One day to graduate.</p>
    <button class="open-button01">Open the Book</button>
  </div>
  <div class="plate">
    <div class="vista"><div class="orb"></div>
     <svg viewBox="0 0 400 420" aria-hidden="true"><path fill="#749299" d="M0 240L82 114 136 179 224 106 400 219V420H0Z"/><path fill="#577b75" d="M0 174L103 221 189 152 286 240 400 182V420H0Z"/><path fill="#91a26b" d="M0 280Q99 242 213 260T400 249V420H0Z"/><path fill="#e8cea1" d="M177 249Q242 263 102 325T141 420H391Q136 349 212 317T211 249Z"/></svg>
    ${layer('prologue-clouds',4,50,30)}
    ${layer('ch01_clock_tower',47,33,38)}
    ${layer('ch01_hku_building',4,23,65)}
    ${layer('prologue-trees',65,16,44)}
    ${layer('ch01_campus_greenery',-10,9,46)}
    </div>
    ${layer('nailong_happy',18,-8,64,-5)}
    ${layer('prop_backpack',4,-1,26,-8)}
    ${layer('prologue-book',69,-4,31,8)}
    <i>✦</i><i>✧</i><i>✦</i>
  </div>
 </div>`
}

/**
 * @param {HTMLElement} container 挂载容器
 * @param {Object} options { state, handlers, startChapter, scenes, activeHotspotsFor }
 */
export function createPopUpBook(container, options = {}) {
  // 组员可用 options.scenes 传入自己的占位跨页，先验证折叠翻页再换最终素材；
  // 不传时用 01 登记的 SCENE_MANIFEST。场景结构与 scene-manifest.js 一致即可。
  const manifest = options.scenes || SCENE_MANIFEST;
  const byChapter = options.scenes
    ? new Map(manifest.map(scene => [scene.chapter, scene]))
    : SCENE_BY_CHAPTER;
  const root = document.createElement('div');
  root.className = 'book01 is-closed01';
  root.style.setProperty('--yaw01', '0deg');
  root.style.setProperty('--pitch01', '0deg');
  root.innerHTML = `<div class="stage01">
      <div class="volume01">
        <div class="block01" aria-hidden="true"></div>
        <div class="spread01"></div>
        <div class="spine01" aria-hidden="true"></div>
        <div class="ribbon01" aria-hidden="true"></div>
        <div class="cover01">${coverMarkup()}</div>
      </div>
    </div>`;
  container.append(root);

  const bridge = createEventBridge(options.handlers || {});
  const chrome = createChrome(root, { bridge, chime });
  const volume = root.querySelector('.volume01');
  const spread = root.querySelector('.spread01');
  const cover = root.querySelector('.cover01');

  let state = options.state || { outfit: {}, inventory: [], progress: {} };
  let chapter = options.startChapter ?? 0;
  let current = null;
  let opened = false;
  let yaw = 0;
  let pitch = 0;
  const disposers = [];

  function activeIdsFor(scene) {
    // 07 可通过 activeHotspotsFor 精确控制「当前可交互物件」的发光提示
    if (typeof options.activeHotspotsFor === 'function') {
      return options.activeHotspotsFor(scene, chapter, state);
    }
    return scene.objects.filter(o => o.interactive).map(o => o.event);
  }

  function renderCurrent() {
    const scene = byChapter.get(chapter);
    root.dataset.page = chapter;
    current?.destroy();
    current = renderSpread(spread, scene, state, {
      root,
      chime,
      onClick: (objectId, object) => bridge.emit('objectClicked', objectId)
    });
    chrome.setScene(scene, chapter, manifest.length);
    setActiveHotspots(spread, activeIdsFor(scene));
  }

  // Fetch ahead, including CSS sprite sheets and the clothes on the rail.
  // Never hold the page indefinitely if an image is slow or unavailable.
  const warming=new Map();
  function warmUp(n) {
    const scene=byChapter.get(n);
    if (!scene) return;
    if(warming.has(n))return warming.get(n);
    const files=new Set(['prologue-atlas.webp']);
    for (const item of scene.objects) {
      if(item.id==='dressing_rack'){
        for(const name of ['hoodie','shirt','suit'])files.add('prop_'+name+'.webp');
      }else if(item.asset)files.add(item.asset);
      if(item.sprite){
        files.add('library-furniture.webp');
        files.add('library-props.webp');
      }
    }
    const ready=Promise.all([...files].map(file=>{
      const img=new Image();
      img.src=ASSET_BASE_PATH+'/'+file;
      return img.decode().catch(()=>{});
    }));
    warming.set(n,ready);
    return ready;
  }
  async function prepare(n){
    let timer;
    root.inert=true;
    try{
      await Promise.race([warmUp(n),new Promise(resolve=>{timer=setTimeout(resolve,650)})]);
    }finally{clearTimeout(timer);root.inert=false}
  }
  async function open({instant=false}={}) {
    if (opened) return;
    opened = true;
    if(!instant)await prepare(chapter);
    await openCover(root,volume,cover,instant);
    warmUp(chapter+1);
    chrome.setTurnEnabled(true);
    bridge.emit('bookOpened');
  }

  cover.querySelector('.open-button01').addEventListener('click', open);

  /** 翻到指定章节；转场期间禁用点击，结束后发 pageTurnDone */
  async function go(toChapter, opts = {}) {
    if (!byChapter.has(toChapter) || root.inert) return false;
    const reverse = opts.reverse ?? toChapter < chapter;
    const useTurn = opts.turn !== false && !reduced.matches;
    if (useTurn) {
      await prepare(toChapter);
      const ok = await turnPage(root, () => { chapter = toChapter; renderCurrent(); }, { reverse });
      if (!ok) return false;
    } else {
      chapter = toChapter;
      renderCurrent();

    }
    warmUp(chapter+1);
    bridge.emit('pageTurnDone', chapter);
    return true;
  }

  /** 07 → 01 的统一入口 */
  function handle(name, payload) {
    switch (name) {
      case 'enterModule':
        chrome.setModuleView(true);
        chrome.setTurnEnabled(false);
        break;
      case 'moduleDone':
        chrome.setModuleView(false);
        chrome.setTurnEnabled(true);
        break;
      case 'requestPageTurn':
        return go(Number(payload));
      case 'setState':
        state = payload || state;
        if (current?.hero && chapter !== 0 && chapter !== 4) current.hero.update?.({
          outfit: chapter === 2 || (chapter === 3 && state.outfit?.essential !== 'backpack') ? {...state.outfit,essential:null} : state.outfit || {}
        });
        return true;
      case 'setActiveHotspots':
        setActiveHotspots(spread, payload);
        return true;
      case 'setMapOpen':
        chrome.setMapOpen(Boolean(payload));
        return true;
      case 'resetView':
        resetView();
        return true;
      default:
        return false;
    }
  }

  function resetView() {
    yaw = pitch = 0;
    root.style.setProperty('--yaw01', '0deg');
    root.style.setProperty('--pitch01', '0deg');
    volume.classList.remove('is-rotating01');
  }

  root.addEventListener('member01:reset-camera', resetView);

  // 07 也可以完全通过 DOM 事件接入，无需持有 controller 引用
  const inbound = ['enterModule', 'moduleDone', 'requestPageTurn', 'setState',
    'setActiveHotspots', 'setMapOpen'];
  for (const name of inbound) {
    const listener = event => handle(name, event.detail);
    window.addEventListener('member07:' + name, listener);
    disposers.push(() => window.removeEventListener('member07:' + name, listener));
  }

  // 固定正面略俯视镜头：只允许小角度查看，不改变构图
  spread.addEventListener('pointerdown', event => {
    if (event.target.closest('button') || !event.isPrimary || event.button !== 0) return;
    const { clientX, clientY, pointerId } = event;
    const initialYaw = yaw;
    const initialPitch = pitch;
    let moved = false;
    volume.classList.add('is-rotating01');
    const move = e => {
      if (!e.buttons) return;
      if (!moved && Math.hypot(e.clientX - clientX, e.clientY - clientY) < 5) return;
      if (!moved) spread.setPointerCapture(pointerId);
      moved = true;
      yaw = Math.max(-10, Math.min(10, initialYaw + (e.clientX - clientX) * 0.08));
      pitch = Math.max(-5, Math.min(5, initialPitch + (clientY - e.clientY) * 0.06));
      root.style.setProperty('--yaw01', yaw + 'deg');
      root.style.setProperty('--pitch01', pitch + 'deg');
    };
    const stop = () => {
      spread.removeEventListener('pointermove', move);
      volume.classList.remove('is-rotating01');
    };
    spread.addEventListener('pointermove', move);
    spread.addEventListener('pointerup', stop, { once: true });
    spread.addEventListener('pointercancel', stop, { once: true });
  });

  renderCurrent();
  if(chapter!==5)warmUp(chapter);
  chrome.setTurnEnabled(false);

  return {
    root,
    bridge,
    chrome,
    open,
    handle,
    go,
    get scene() { return byChapter.get(chapter); },
    get chapter() { return chapter; },
    get state() { return state; },
    setState(snapshot) { handle('setState', snapshot); },
    setActiveHotspots(ids) { handle('setActiveHotspots', ids); },
    updateHero(patch) { updateHero(current, patch); },
    setStory(text) { chrome.setStory(text); },
    setPrompt(text) { chrome.setPrompt(text); },
    onPrompt(fn) { chrome.onPrompt(fn); },
    setMapOpen(open) { chrome.setMapOpen(open); },
    openBackpack(inventory) { chrome.openBackpack(inventory || state.inventory || []); },
    resetView,
    destroy() {
      disposers.forEach(fn => fn());
      current?.destroy();
      root.remove();
    }
  };
}
