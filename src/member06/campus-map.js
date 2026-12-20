/* Member 06 · classic script, no build step. Load with campus-map.css. */
(function (scope) {
  'use strict';
  const script = document.currentScript;
  const base = script?.src ? new URL('../../assets/images/member06/', script.src).href : './assets/images/member06/';
  const places = [
    ['Campus Entrance', 'campus-entrance', 'entrance', 'Pick an outfit and collect your student ID before you head to class.', 'Your disguise is ready. Take another look at your first day on campus.'],
    ['Main Library', 'main-library', 'library', 'Collect 5 knowledge cards and stay awake for the full 15 seconds!', 'All 5 knowledge cards collected. Revisit your study session.'],
    ['Business School', 'business-school', 'business', 'Answer three marketing questions and survive the professor’s lecture.', 'Lecture survived. Revisit your answers and the professor’s feedback.'],
    ['Graduation Hall', 'graduation-hall', 'graduation', 'Put on your cap, walk on stage and discover how your day ends.', 'Revisit the final chapter and your result.']
  ];
  const lock = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" d="M7 11V8a5 5 0 0 1 10 0v3"/><rect fill="currentColor" x="4" y="10" width="16" height="12" rx="3"/><path stroke="#625442" stroke-width="2" d="M12 14v5"/></svg>';
  const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const statusNames = {locked:'Locked',available:'Available',success:'Completed',partial:'Completed · Participation stamp',exposed:'Completed · Incident report',recorded:'Completed · Result recorded'};
  const modes = {locked:null,available:'enter',success:'review',partial:'replay',exposed:'review',recorded:'review'};
  function getChapterState(progress, chapter, ending) {
    if (!Number.isInteger(chapter) || chapter < 1 || chapter > 4) throw new RangeError('Chapter must be 1–4');
    const stamps = progress?.campusStamps || [];
    const completed = !!progress?.completedChapters?.includes(chapter);
    let status = progress?.unlockedChapters?.includes(chapter) ? 'available' : 'locked';
    if (completed) {
      status = 'success';
      if (chapter === 2 && stamps.includes('library_participant') && !stamps.includes('library_survivor')) status = 'partial';
      if (chapter === 4) {
        // A finished interaction alone does not prove the player graduated.
        if (ending?.identityExposed === true) status = 'exposed';
        else if (ending?.graduated !== true) status = 'recorded';
      }
    }
    return {chapter, status, completed, mode:modes[status]};
  }
  function create(options = {}) {
    const {mapOpened, mapClosed, mapChapterSelected} = options;
    const asset = file => options.asset ? options.asset(file) : base + file;
    const dialog = document.createElement('dialog');
    dialog.className = 'm6-map';
    dialog.setAttribute('aria-label', 'The HKU Paper Campus');
    dialog.setAttribute('lang', 'en');
    dialog.innerHTML = `
      <section class="m6-sheet">
        <header class="m6-head">
          <div class="m6-titles"><div class="m6-eyebrow">One day. Four chapters.</div><h2 tabindex="-1" autofocus>The HKU Paper Campus</h2></div>
          <div class="m6-passport" aria-hidden="true"></div>
          <button type="button" class="m6-close" data-object-id="map_close" aria-label="Close campus map"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
        </header>
        <div class="m6-art">
          <img class="m6-terrain" alt=""><img class="m6-trail" alt=""><svg class="m6-water" viewBox="0 0 1200 675" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke-linecap="round">
            <g stroke="#324c44" stroke-width="3" opacity=".84">
              <path class="m6-flock" d="M502 324q12-3 17 6 3-10 15-11m-7-21q10-1 14 5 4-9 12-9"/>
              <path class="m6-flock" d="M672 480q10-1 14 5 3-9 13-9m-58 20q8-2 12 4 2-7 10-8"/>
            </g>
            <g stroke="#fff7cf" stroke-width="2.5">
              <path class="m6-ripple" d="M45 628h26m63 22h14m93-19h22m277 5h18m91 12h27m77-13h10m122 13h31m145-34h16m51-12h18"/>
              <path class="m6-ripple" d="M32 632h14m95 13h28m130-16h18m219 12h10m110 2h16m91-11h14m128 11h16m166-34h13m40 38h18"/>
            </g>
            <g class="m6-traces" stroke-width="5.4" stroke="#b75428">
              <path pathLength="100" d="M291 486C180 487 118 403 183 356S404 356 361 216"/>
              <path pathLength="100" d="M361 216C447 220 439 138 543 168S655 267 740 220Q792 192 838 216"/>
              <path pathLength="100" d="M838 216C808 334 1086 298 1050 402Q1029 470 905 486"/>
            </g>
            <path class="m6-beacon" d="M0 -14 4 -4 14 0 4 4 0 14 -4 4 -14 0 -4 -4Z"/>
          </svg>
          <svg class="m6-compass" viewBox="0 0 120 120" fill="none" aria-hidden="true"><g transform="translate(60 60)" stroke="#304d48">
<circle r="40" fill="#f9edc8" fill-opacity=".82" stroke-width="1.6"/><circle r="35" stroke-dasharray="1.3 3.28" stroke-width="4"/><circle r="29"/>
<path d="M-26-26 0-8 26-26 8 0 26 26 0 8-26 26-8 0Z" fill="#b58d53" stroke="none"/>
<g class="m6-rose"><path d="M0-54 9-9 47 0 9 9 0 50-9 9-47 0-9-9Z" fill="#f8eac4" stroke-width="1.5"/>
<path d="M0 0V-54L-9-9ZM0 0H47L9-9ZM0 0V50L9 9ZM0 0H-47L-9 9Z" fill="#304d48"/><path d="M0 0v-54l-9 45z" fill="#a64731"/>
<circle r="5.5" fill="#e0b35c" stroke-width="2"/></g></g>
</svg>
          <span class="m6-north" aria-hidden="true">N</span>
          <div class="m6-stops" role="group" aria-label="Campus landmarks"></div>
        </div>
        <footer class="m6-foot" aria-live="polite"><span><b></b> of 4 campus stamps</span><i>·</i><span>Choose your next landmark</span></footer>
        <div class="m6-fold"></div>
        <div class="m6-wings" aria-hidden="true"><i></i><i></i></div>
      </section>
      <div class="m6-shade" hidden>
        <section role="dialog" aria-modal="true" aria-label="Chapter details" class="m6-ticket">
          <div class="m6-caption"></div><div class="m6-vignette"><img alt="" class="m6-mini"><span class="m6-seal" aria-hidden="true"></span></div><h3></h3>
          <p></p><div class="m6-action-row">
            <button type="button" class="m6-return" data-object-id="map_back">Back to Map</button>
            <button type="button" class="m6-enter" data-object-id="map_confirm"></button>
          </div>
        </section>
      </div>`;
    const $ = s => dialog.querySelector(s);
    $('.m6-terrain').src = asset('campus-hills.webp');
    dialog.style.setProperty('--m6-landscape','url("'+$('.m6-terrain').src+'")');
    for(const corner of ['nw','ne','se','sw']){
      $('.m6-art').insertAdjacentHTML('beforeend','<svg aria-hidden="true" class="m6-gilt '+corner+'" viewBox="0 0 50 50" fill="none" stroke="#ffe8a8" stroke-width="2.2"><path d="M3 46V3H46M8 31Q12 12 31 8M8 19Q9 9 19 8"/><path d="M18 28Q18 17 28 18Q27 27 18 28" fill="#ffeac0"/></svg>');
    }
    $('.m6-trail').src = asset('campus-route.svg');
    const shade = $('.m6-shade'), sheet = $('.m6-sheet'), submit = $('.m6-enter');
    let states = [], selected = null, busy = false, token = 0, destroyed = false, origin;
    const stops = places.map(([name, file], i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.objectId = 'map_' + file.replaceAll('-', '_');
      button.className = 'm6-stop m6-place-' + (i + 1);
      button.innerHTML = `<span class="m6-building"><img alt=""><span class="m6-badge" aria-hidden="true"></span><span class="m6-guide" aria-hidden="true"><svg viewBox="0 0 40 50" fill="none"><path d="M20 48C17 41 2 32 2 20a18 18 0 1 1 36 0C38 32 23 41 20 48Z" fill="#9c3f2c" stroke="#fff1c1" stroke-width="2.4"/><circle cx="20" cy="20" r="13.5" stroke="#e9b964"/><path d="m20 8 3 9 8 3-8 3-3 9-3-9-8-3 8-3Z" fill="#ffda85"/></svg></span></span>
        <span class="m6-label"><span class="m6-medal"></span>${name}</span><span class="m6-retry">↻ Replay</span>`;
      button.style.setProperty('--order',i);
      button.querySelector('img').src = asset(file + '.webp');
      button.addEventListener('click', () => details(i));
      $('.m6-stops').append(button);
      const slot = document.createElement('span');
      slot.className = 'm6-slot';
      $('.m6-passport').append(slot);
      return {button, slot};
    });
    (options.mount || document.body).append(dialog);
    let motion=options.motion;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const stopMotion=()=>motion===false||(motion==null&&still.matches);
    function setMotion(enabled){
      motion=enabled;
      dialog.classList.toggle('m6-quiet',stopMotion());
    }
    setMotion(motion);
    const compass=$('.m6-rose');
    function indicate(index){
      const side=[144,79,89,110][index];
      compass.style.rotate=(index<0?0:side)+'deg';
      dialog.dataset.point=String(index+1);
    }
    for(const [i,{button}] of stops.entries()){
      button.addEventListener('pointerenter',()=>indicate(i));
      button.addEventListener('focus',()=>indicate(i));
      button.addEventListener('pointerleave',()=>indicate(-1));
      button.addEventListener('blur',()=>indicate(-1));
    }
    const traces = [...dialog.querySelectorAll('.m6-traces path')];
    function animateStamp(badge, slot, delay) {
      if (stopMotion() || dialog.closest('.g6-no-motion') || !badge.animate) return;
      const easing = 'cubic-bezier(.24,.69,.28,1)';
      [badge,slot].forEach((target,j)=>{
        const imprint = j ? slot.querySelector('img') : badge;
        if (!imprint) return;
        imprint.animate([
          {opacity:0,scale:'1.85',rotate:'-16deg',offset:0},
          {opacity:1,scale:'0.89',rotate:'1deg',offset:.49},
          {scale:'1.08',rotate:'-1deg',offset:.72},
          {opacity:1,scale:'1',rotate:'0deg'}
        ],{duration:470,delay:delay+j*135,easing,fill:'backwards'});
      });
      for(let i=0;i<10;i++) {
        const dot=document.createElement('i');
        dot.className='m6-ink';
        const a=2*Math.PI*i/10, d=i%2?92:115;
        dot.style.setProperty('--x',Math.cos(a)*d+'%');
        dot.style.setProperty('--y',Math.sin(a)*d+'%');
        badge.append(dot);
        const burst=dot.animate([{opacity:0,scale:'.5'},{opacity:1,scale:'.66',offset:.2},{opacity:0,scale:'1.05'}],
          {duration:440,delay:delay+170,fill:'both',easing:'ease-out'});
        burst.finished.then(()=>dot.remove(),()=>dot.remove());
      }
    }
    function update(progress, ending) {
      if (destroyed) return;
      if (!progress || !Array.isArray(progress.unlockedChapters) || !Array.isArray(progress.completedChapters)) {
        throw new TypeError('CampusMap expects progress.unlockedChapters and progress.completedChapters');
      }
      back(false);
      const previous = states;
      const opening = !dialog.open;
      let impressions=0;
      states = stops.map(({button,slot},i) => {
        const state = getChapterState(progress,i+1,ending);
        const {status,completed} = state;
        const badge = button.querySelector('.m6-badge');
        const changed = button.dataset.state !== status;
        button.dataset.state = status;
        button.setAttribute('aria-label', `Chapter ${i+1}, ${places[i][0]}, ${statusNames[status]}`);
        button.setAttribute('aria-haspopup','dialog');
        if (changed) {
          button.querySelector('.m6-medal').innerHTML = status === 'locked' ? lock : '0'+(i+1);
          badge.getAnimations().forEach(a=>a.cancel());
          badge.replaceChildren();
          slot.replaceChildren();slot.removeAttribute('title');
          slot.dataset.state = status;
          if (completed && status !== 'exposed' && status !== 'recorded') {
            const stamp = new Image();
            stamp.alt = '';
            stamp.src = asset('stamp-'+(status === 'partial' ? 'participant' : places[i][2])+'.svg');
            slot.append(stamp);
            badge.append(stamp.cloneNode());
            if (previous.length && (!previous[i].completed || (previous[i].status==='partial' && status==='success') ||
              (i===3 && previous[i].status!=='success'))) {
              animateStamp(badge,slot,(opening?660:30)+impressions++*105);
            }
          } else if (status === 'exposed') {
            slot.textContent = '!';slot.title='Campus Incident Report · No stamp awarded';
            badge.textContent = '!';
          } else if (status === 'recorded') {
            slot.textContent = '04';
            badge.textContent = '04';
          } else {
            slot.textContent = '0'+(i+1);
          }
        }
        return state;
      });
      if(impressions)options.cue?.('stamp');
      const count = $('.m6-foot b');
      const total=states.filter(s=>s.completed&&!['exposed','recorded'].includes(s.status)).length;
      if (dialog.open && count.animate && Number(count.textContent)!==total && !stopMotion()) {
        count.animate([{transform:'translateY(25%)',opacity:.15},{transform:'translateY(-10%)',opacity:1,offset:.65},{transform:'none'}],{duration:390});
      }
      count.textContent=total;
      // Chapter 4 can be completed without earning its stamp. Keep both facts visible.

      count.nextSibling.textContent=' of 4 campus stamps';
      $('.m6-foot span:last-child').textContent='Choose your next landmark';
      const next = states.findIndex(s=>s.status==='available');
      traces.forEach((path,i)=>{
        path.classList.toggle('m6-current',i===next-1);
        path.classList.toggle('m6-done',states[i+1].completed);
        if(i===next-1) $('.m6-beacon').style.offsetPath='path("'+path.getAttribute('d')+'")';
      });
      $('.m6-beacon').classList.toggle('active',next>0);
      if (!opening && next>=0 && next!==previous.findIndex(s=>s.status==='available') && !stopMotion()) {
        const building=stops[next].button.querySelector('.m6-building');
        building.animate([{translate:'0 0'},{translate:'0 -7%',offset:.46},{translate:'0 0'}],{duration:420,easing:'ease-out'});
      }
    }
    function details(i) {
      if (!dialog.open || busy || !shade.hidden) return;
      selected = i;
      options.cue?.('select');
      indicate(i);
      const [name,file,,task,review] = places[i];
      const {status} = states[i];
      const descriptions = { locked: i ? 'Complete '+places[i-1][0]+' to unlock this landmark.' : 'Finish the prologue to unlock this landmark.',
        available:task, success:review, partial:'You earned a participation stamp. Collect all 5 cards and last 15 seconds to upgrade it. This stop still counts once.',
        recorded:'Revisit your final result.',
        exposed:'Four landmarks visited. No graduation stamp was awarded. Revisit your Campus Incident Report.' };
      $('.m6-caption').textContent = 'Chapter 0'+(i+1)+' · '+statusNames[status];
      $('.m6-ticket').dataset.state=status;
      $('.m6-mini').src = asset(file+'.webp');
      const seal=$('.m6-seal');
      seal.replaceChildren();
      const mark=stops[i].button.querySelector('.m6-badge img');
      if (mark) seal.append(mark.cloneNode());
      if (status==='locked') seal.innerHTML=lock;
      if (status==='exposed') seal.textContent='!';
      $('.m6-ticket h3').textContent = name;
      $('.m6-ticket p').textContent = descriptions[status];
      const preview=options.describe?.(i+1,{...states[i]});
      if(preview?.text) $('.m6-ticket p').textContent=preview.text;
      submit.hidden = status === 'locked'||preview?.readOnly===true;
      submit.innerHTML = ({available:'Enter Chapter',success:'Review Chapter',exposed:'View Report',recorded:'Review Chapter',partial:'Replay Chapter',locked:''})[status]+arrow;
      shade.hidden = false;
      sheet.inert = true;
      $('.m6-ticket').scrollTop=0;
      (submit.hidden ? $('.m6-return') : submit).focus({preventScroll:true});
    }
    function back(focus = true) {
      token++;
      const i = selected;
      selected = null; busy = false; submit.disabled = false;submit.removeAttribute('aria-busy');
      shade.hidden = true; sheet.inert = false;
      if (focus && i !== null && dialog.open) stops[i].button.focus({preventScroll:true});
    }
    function close() {
      if (!dialog.open) return;
      indicate(-1);
      back(false);
      dialog.querySelectorAll('.m6-badge,.m6-slot img,.m6-ink').forEach(el=>el.getAnimations().forEach(a=>a.cancel()));
      dialog.close();
      if (origin?.isConnected) origin.focus({preventScroll:true});
      mapClosed?.();
    }
    function open(progress, ending) {
      if (destroyed) throw new Error('CampusMap instance destroyed');
      update(progress, ending);
      if (dialog.open) return;
      origin = document.activeElement;
      dialog.showModal();
      mapOpened?.();options.cue?.("unfold");
    }
    submit.addEventListener('click', async () => {
      if (selected === null || busy || submit.hidden || !states[selected]?.mode) return;
      const request = ++token;
      busy = submit.disabled = true;
      submit.setAttribute('aria-busy','true');
      try {
        const allowed = typeof mapChapterSelected === 'function' && await mapChapterSelected(selected+1);
        if (request !== token) return;
        if (allowed !== false) {close(); return;}
        $('.m6-ticket p').textContent = 'This chapter is not available right now. Return to the map and try again.';
      } catch {
        if (request === token) $('.m6-ticket p').textContent = 'Could not open this chapter. Please try again.';
      } finally {
        if (request === token){busy = submit.disabled = false;submit.removeAttribute('aria-busy')}
      }
    });
    // Use the screen layout for directional movement between the four sites.
    $('.m6-stops').addEventListener('keydown', e=>{
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const i=stops.findIndex(s=>s.button===e.target);
      if(i<0) return;
      const moves={ArrowUp:[1,1,2,2],ArrowDown:[0,0,3,3],ArrowLeft:[0,1,1,0],ArrowRight:[3,2,2,3]};
      const target=moves[e.key]?.[i];
      if(!Number.isInteger(target))return;
      e.preventDefault();
      stops[target].button.focus({preventScroll:true});
    });
    $('.m6-close').onclick = close;
    $('.m6-return').onclick = () => back();
    shade.onclick = e => { if(e.target === shade) back(); };
    dialog.addEventListener('cancel', e => {e.preventDefault(); shade.hidden ? close() : back();});
    dialog.addEventListener('click', e => {if(e.target === dialog && shade.hidden) close();});
    return {open, close, update, setMotion, get isOpen(){return dialog.open;},
      destroy(){destroyed = true; close(); dialog.remove();}};
  }
  scope.CampusMap = Object.freeze({create, getChapterState});
})(window);
