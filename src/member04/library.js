function Library(root, snapshot, { complete, retry, newPreview, createCharacterView }) {
  const images = "./assets/images/";
  const { stats, outfit = {} } = snapshot;
  const bonusCoffee = outfit.essential === "coffee" || snapshot.inventory?.includes("library_bonus_coffee");
  const cups = bonusCoffee ? 3 : 2;
  const reviewOnly = snapshot.library?.completed || snapshot.progress?.campusStamps?.includes("library_survivor");
  const duration = 15000;
  const readyTime = 3000;
  const limit = value => Math.max(0, Math.min(100, value));
  const signed = value => (value > 0 ? "+" : "") + value;

  root.innerHTML = `
    <div class="lib-room">
      <header class="lib-header">
        <div class="lib-edition"><span>✦</span> One Day at HKU</div>
        <button class="lib-sound" aria-pressed="false">♪ Sound off</button>
        <button class="lib-motion" aria-pressed="false" hidden>Motion off</button>
        <small>Chapter 02 / 04 · The Library</small>
        <h1>Fighting for My Life</h1>
        <em>Main Library</em>
      </header>
      <section class="library" aria-label="Don't Fall Asleep!">
        <div class="lib-left">
          <div class="lib-shelf">${libraryProp("shelf")}</div>
          <div class="lib-shelf lib-second">${libraryProp("shelf")}</div>
          <div class="lib-plant">${libraryProp("plant")}</div>
          <button class="lib-cat" aria-label="Librarian" id="library_librarian">
            ${libraryProp("cat")}<b class="lib-spark" aria-hidden="true"></b><span class="lib-sign">Quiet Please</span>
          </button>
        </div>
        <div class="lib-right">
          <div class="lib-window">${libraryProp("arch")}</div>
          <div class="lib-window lib-twin">${libraryProp("arch")}</div>
          <div class="lib-backrest"></div>
          <button class="lib-dragon" aria-label="Nai Long"><span></span><b class="lib-spark" aria-hidden="true"></b></button>
          <div class="lib-desk">${libraryProp("desk")}</div>
          <button class="lib-lamp" id="library_lamp" aria-label="Desk lamp" aria-pressed="false">
            ${libraryProp("lamp")}<b class="lib-spark" aria-hidden="true"></b>
          </button>
          <button class="lib-book" id="library_textbook" aria-label="Start studying">
            ${libraryProp("book")}<b class="lib-spark" aria-hidden="true"></b>
          </button>
          <button class="lib-coffee" id="library_coffee">
            <img draggable="false" alt="" src="${images}prop_coffee.webp"><span></span>
            <i class="lib-steam" aria-hidden="true"></i><b class="lib-spark" aria-hidden="true"></b>
          </button>
        </div>
        <div class="lib-speech" role="status" hidden></div>
        <div class="lib-sleep" hidden>Z<span>z</span>z</div>
        <div class="lib-hud">
          <div class="lib-progress lib-paper">
            <i class="lib-card-icon"></i>
            <div>Study Progress <b></b><div class="lib-track"><i></i><i></i><i></i><i></i><i></i></div></div>
          </div>
          <div class="lib-stats lib-paper">
            <label>Suspicion <meter min="0" max="100"></meter> <b></b></label>
            <label>Energy <meter min="0" max="100"></meter> <b></b></label>
          </div>
          <button class="lib-pause" aria-label="Pause" hidden>Ⅱ</button>
          <div class="lib-timer" hidden></div>
        </div>
        <div class="lib-hint"></div>
        <div class="lib-cards"></div>
        <div class="lib-feedback" aria-live="polite" hidden></div>
        <div class="lib-curtain" hidden>
          <section class="lib-sheet lib-paper" role="dialog" aria-modal="true" aria-labelledby="lib-title"></section>
        </div>
      </section>
      <footer class="lib-story"><div><small>The Library</small><p></p></div><button></button></footer>
    </div>`;

  const find = selector => root.querySelector(selector);
  const stage = find(".library");
  const room = find(".lib-room");
  const setPageProgress = libraryBinding(room);
  const action = find(".lib-story button");
  const sound = find(".lib-sound");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const motion = find(".lib-motion");
  motion.hidden = !reducedMotion.matches;
  function setMotion(enabled) {
    room.classList.toggle("lib-still", !enabled);
    motion.setAttribute("aria-pressed", String(enabled));
    motion.textContent = enabled ? "Motion on" : "Motion off";
  }
  setMotion(!reducedMotion.matches);
  motion.onclick = () => setMotion(room.classList.contains("lib-still"));
  const book = find(".lib-book");
  const dragon = find(".lib-dragon");
  const cat = find(".lib-cat");
  const coffee = find(".lib-coffee");
  const lamp = find(".lib-lamp");
  const timer = find(".lib-timer");
  const pause = find(".lib-pause");
  const speech = find(".lib-speech");
  const hint = find(".lib-hint");
  const feedback = find(".lib-feedback");
  const cards = find(".lib-cards");
  const curtain = find(".lib-curtain");
  const sheet = find(".lib-sheet");
  const character = libraryCharacter(dragon.querySelector("span"), outfit, createCharacterView);
  const narrative = "Five minutes into studying, our future academic weapon was already fighting for its life.";

  let phase, energy, suspicion, collected, sleeps, used, elapsed, nextTick, nextCard;
  let lastWake, lastFrame, frame, alertUntil, feedbackUntil, endResult;
  let introTimeout, audio;
  const pauses = new Set();
  const active = () => phase === "ready" || phase === "playing";
  function showFace(name) {
    character.show(name);
    dragon.dataset.expression = name;
  }
  // Keep hit targets fixed while the artwork moves. The pop stays visible
  // even if its source becomes disabled on the same click.
  function pulse(target) {
    if (room.classList.contains("lib-still")) return;
    const effect = document.createElement("i");
    effect.className = "lib-pulse";
    effect.setAttribute("aria-hidden", "true");
    target.append(effect);
    effect.onanimationend = () => effect.remove();
  }
  function collectCard(card) {
    const icon = find(".lib-card-icon");
    if (!room.classList.contains("lib-still")) {
      const start = card.getBoundingClientRect();
      const end = icon.getBoundingClientRect();
      const graphic = card.querySelector("i");
      const flight = document.createElement("div");
      flight.className = "lib-flight";
      flight.style.left = card.offsetLeft + "px";
      flight.style.top = card.offsetTop + "px";
      flight.style.width = card.offsetWidth + "px";
      flight.style.height = card.offsetHeight + "px";
      flight.append(graphic);
      stage.append(flight);
      const x = end.left + end.width / 2 - start.left - start.width / 2;
      const y = end.top + end.height / 2 - start.top - start.height / 2;
      const animation = flight.animate([
        { transform: "rotate(-7deg)" },
        { transform: "translate(" + x * .4 + "px," + (y * .6 - 35) + "px) scale(.78) rotate(12deg)", offset: .46 },
        { transform: "translate(" + x + "px," + y + "px) scale(.24)", opacity: .1 }
      ], { duration: 430, easing: "ease-in-out" });
      animation.onfinish = () => flight.remove();
    }
    rebound(icon);
    card.remove();
  }
  function rebound(element) {
    if (room.classList.contains("lib-still")) return;
    pulse(element);
    element.animate([{ rotate: "0deg" }, { rotate: "-5deg", scale: "1.06" },
      { rotate: "2deg" }, { rotate: "0deg" }], { duration: 420, easing: "ease-out" });
  }
  sound.onclick = () => {
    if (!window.AudioContext) return;
    audio ??= new AudioContext();
    const enabled = sound.getAttribute("aria-pressed") !== "true";
    sound.setAttribute("aria-pressed", String(enabled));
    sound.textContent = enabled ? "♫ Sound on" : "♪ Sound off";
    if (enabled) audio.resume().catch(() => {});
    else audio.suspend().catch(() => {});
  };
  function snore() {
    if (sound.getAttribute("aria-pressed") !== "true" || !audio || audio.state !== "running") return;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    const now = audio.currentTime;
    tone.type = "triangle";
    tone.frequency.setValueAtTime(114, now);
    tone.frequency.linearRampToValueAtTime(61, now + 0.5);
    volume.gain.setValueAtTime(0, now);
    volume.gain.linearRampToValueAtTime(0.12, now + 0.19);
    volume.gain.linearRampToValueAtTime(0, now + 0.52);
    tone.connect(volume).connect(audio.destination);
    tone.start();
    tone.stop(now + 0.53);
  }
  function warn() {
    speech.textContent = suspicion >= 100 ? "Wait... Are you even a student?" : "Please keep quiet. This is a library.";
    alertUntil = elapsed + 2200;
  }
  function fallAsleep() {
    sleeps++;
    suspicion = limit(suspicion + 15);
    warn();
    rebound(cat);
    snore();
  }
  function render() {
    stage.dataset.phase = phase;
    const playing = phase === "playing";
    const intro = phase === "intro";
    const returned = phase === "submitted" || phase === "review";
    room.classList.toggle("lib-spread", intro || returned);
    if (intro || returned) {
      find(".lib-story p").textContent = intro ? narrative : "“I think I’m ready for Business School now.”";
      action.textContent = intro ? "Tap the textbook to start studying  →" : "Play again  ↻";
      action.hidden = reviewOnly || (returned && !newPreview);
    }
    book.disabled = !intro;
    cat.disabled = !intro;
    lamp.disabled = !intro;
    coffee.disabled = !intro && (!playing || used === cups);
    dragon.disabled = !intro && (!playing || energy > 60 || elapsed - lastWake < 1000);
    pause.hidden = !active();
    timer.hidden = !active();
    timer.textContent = phase === "ready" ? Math.ceil(-elapsed / 1000) : Math.ceil((duration - elapsed) / 1000) + "s";
    timer.classList.toggle("urgent", playing && elapsed >= 10000);
    find(".lib-progress b").textContent = collected + "/5";
    root.querySelectorAll(".lib-track i").forEach((el, i) => el.classList.toggle("filled", i < collected));
    root.querySelectorAll(".lib-stats label").forEach((label, index) => {
      const value = index ? energy : suspicion;
      label.querySelector("meter").value = value;
      label.querySelector("b").textContent = value;
    });
    find(".lib-coffee span").textContent = "Coffee × " + (cups - used);
    coffee.setAttribute("aria-label", "Coffee, +25 energy, " + (cups - used) + " left");
    dragon.setAttribute("aria-label", intro ? "Nai Long" : "Wake up Nai Long, +10 energy");
    showFace(returned || energy > 60 ? "base" : energy > 30 ? "sleepy" : energy > 0 ? "drowsy" : "asleep");
    find(".lib-sleep").hidden = !playing || energy > 30;
    cat.classList.toggle("alert", playing && energy === 0);
    speech.hidden = !playing || (energy !== 0 && elapsed >= alertUntil);
    feedback.hidden = !playing || elapsed >= feedbackUntil;
    if (phase === "ready") hint.textContent = "Don’t Fall Asleep!";
    else if (energy <= 60) hint.textContent = "Tap your dragon (+10) or use coffee (+25).";
    else if (collected === 5) hint.textContent = "All five collected! Keep your dragon awake.";
    else hint.textContent = "Collect knowledge cards and keep your dragon awake.";
  }
  function reset() {
    cancelAnimationFrame(frame);
    clearTimeout(introTimeout);
    phase = reviewOnly ? "review" : "intro";
    energy = limit(stats.energy);
    suspicion = limit(stats.suspicion);
    collected = sleeps = used = 0;
    elapsed = -readyTime;
    lastWake = alertUntil = feedbackUntil = -Infinity;
    nextTick = 1000;
    nextCard = 1000;
    pauses.clear();
    cards.replaceChildren();
    stage.querySelectorAll(".lib-flight,.lib-pulse").forEach(el => el.remove());
    curtain.hidden = true;
    lamp.setAttribute("aria-pressed", "false");
    room.classList.remove("lib-paused");
    render();
  }
  function start() {
    if (reviewOnly) return;
    const lit = lamp.getAttribute("aria-pressed");
    const entering = phase === "intro";
    reset();
    phase = "ready";
    lamp.setAttribute("aria-pressed", lit);
    render();
    if (entering && !room.classList.contains("lib-still")) {
      stage.animate([{ transform: "scale(.86)", transformOrigin: "70% 60%" },
        { transform: "scale(1)", transformOrigin: "70% 60%" }],
        { duration: 520, easing: "cubic-bezier(.2,.8,.3,1)" });
      pulse(book);
    }
    lastFrame = performance.now();
    if (document.hidden) setPause("background", true);
    else frame = requestAnimationFrame(loop);
  }

  function notify(message, target) {
    feedback.textContent = message;
    feedback.dataset.target = target;
    feedbackUntil = elapsed + 900;
    if (!room.classList.contains("lib-still")) {
      feedback.animate([{ translate: "-50% 10px", opacity: .2 }, { translate: "-50% -4px", offset: .32 },
        { translate: "-50% 0", opacity: 1 }], { duration: 320 });
    }
  }
  function spawn(at) {
    const free = [0,1,2,3,4].filter(slot => !cards.querySelector('[data-slot="' + slot + '"]'));
    const card = document.createElement("button");
    card.className = "lib-card";
    card.dataset.slot = free[Math.floor(Math.random() * free.length)];
    card.dataset.expires = at + 2000;
    card.setAttribute("aria-label", "Collect knowledge card");
    card.innerHTML = libraryProp("card") + "<strong>+5</strong>";
    card.onclick = () => {
      if (!canPlay() || !cards.contains(card)) return;
      collected++;
      collectCard(card);
      if (collected === 5) cards.replaceChildren();
      notify("Academic +5", "score");
      render();
    };
    cards.append(card);
  }
  function result() {
    const success = collected === 5;
    const stamp = success ? "library_survivor" : "library_participant";
    // A partial replay only grants academic points for additional cards.
    const previous = snapshot.library?.cardsCollected || 0;
    const academic = Math.max(0, collected - previous) * 5;
    return {
      chapter: 2,
      outcome: success ? "success" : "partial",
      statsDelta: {
        energy: energy - limit(stats.energy),
        academic,
        suspicion: limit(suspicion - (success ? 10 : 0)) - limit(stats.suspicion)
      },
      inventoryAdd: success && !snapshot.inventory?.includes("marketing_textbook") ? ["marketing_textbook"] : [],
      stampsAdd: snapshot.progress?.campusStamps?.includes(stamp) ? [] : [stamp],
      moduleData: { library: {
        cardsCollected: Math.max(previous, collected), sleepEpisodes: sleeps,
        coffeeUsed: used, completed: success
      } }
    };
  }
  function dialog(title, body, actions) {
    curtain.hidden = false;
    sheet.innerHTML = '<div class="lib-location">Main Library</div><h2 id="lib-title"></h2>' + body + '<footer></footer>';
    sheet.querySelector("h2").textContent = title;
    for (const [text, action] of actions) {
      const button = document.createElement("button");
      button.textContent = text;
      button.onclick = action;
      sheet.querySelector("footer").append(button);
    }
    sheet.querySelector("button")?.focus({ preventScroll: true });
  }
  function finish() {
    phase = "result";
    cards.replaceChildren();
    endResult = result();
    const success = endResult.outcome === "success";
    const delta = endResult.statsDelta;
    const title = !success ? "Barely Survived!" : sleeps ? "Study Session Completed!" : "Future Academic Weapon!";
    const summary = `<dl>
      <div><dt>Knowledge cards</dt><dd>${collected}/5</dd></div>
      <div><dt>Times asleep</dt><dd>${sleeps}</dd></div>
      <div><dt>Coffee used</dt><dd>${used}/${cups}</dd></div>
      <div><dt>Academic</dt><dd>${signed(delta.academic)}</dd></div>
      <div><dt>Suspicion</dt><dd>${signed(delta.suspicion)}</dd></div>
      <div><dt>Energy left</dt><dd>${energy}</dd></div>
    </dl><p>${success ? "Marketing Textbook · Library Survivor Stamp" : "Continue for the Library Participant Stamp."}</p>`;
    const actions = [["Continue", submit]];
    if (!success) actions.unshift(["Retry", () => { if (phase === "result") retry(); }]);
    render();
    dialog(title, summary, actions);
  }
  function submit() {
    if (phase !== "result") return;
    phase = "submitted";
    curtain.hidden = true;
    render();
    if (!action.hidden) action.focus({ preventScroll: true });
    complete(endResult);
  }

  // Use one clock for countdown, energy, cooldown and card lifetimes.
  function advance() {
    const now = performance.now();
    const before = elapsed;
    elapsed += now - lastFrame;
    lastFrame = now;
    if (phase === "ready" && elapsed >= 0) {
      phase = "playing";
      if (energy === 0) fallAsleep();
      else if (suspicion >= 100) warn();
    }
    while (nextTick <= Math.min(duration, elapsed)) {
      if (energy > 0) {
        energy = limit(energy - 8);
        if (energy === 0) fallAsleep();
      } else if (nextTick % 2000 === 0) snore();
      nextTick += 1000;
    }
    if (elapsed >= duration) {
      finish();
      return;
    }
    for (const card of [...cards.children]) {
      if (elapsed >= Number(card.dataset.expires)) card.remove();
    }
    while (collected < 5 && elapsed >= nextCard) {
      if (elapsed < nextCard + 2000) spawn(nextCard);
      nextCard += 1000 + Math.random() * 500;
    }
    const secondChanged = Math.floor(before / 1000) !== Math.floor(elapsed / 1000);
    const expired = [lastWake + 1000, alertUntil, feedbackUntil]
      .some(time => before < time && elapsed >= time);
    if (secondChanged || expired) render();
  }
  function loop() {
    if (!active() || pauses.size) return;
    advance();
    if (active()) frame = requestAnimationFrame(loop);
  }
  function canPlay() {
    if (phase !== "playing" || pauses.size) return false;
    advance();
    return phase === "playing";
  }
  function setPause(reason, value) {
    if (!active() || pauses.has(reason) === value) return;
    if (value) {
      if (!pauses.size) {
        cancelAnimationFrame(frame);
        advance();
        if (!active()) return;
        audio?.suspend().catch(() => {});
      }
      pauses.add(reason);
    } else pauses.delete(reason);
    room.classList.toggle("lib-paused", pauses.size > 0);
    for (const flight of stage.querySelectorAll(".lib-flight")) {
      for (const animation of flight.getAnimations()) {
        if (pauses.size) animation.pause();
        else animation.play();
      }
    }
    if (pauses.size) {
      const actions = pauses.has("manual") ? [["Resume", () => setPause("manual", false)]] : [];
      dialog("Paused", "", actions);
    } else {
      curtain.hidden = true;
      lastFrame = performance.now();
      if (sound.getAttribute("aria-pressed") === "true") audio?.resume().catch(() => {});
      frame = requestAnimationFrame(loop);
    }
  }
  function visibility() { setPause("background", document.hidden); }
  document.addEventListener("visibilitychange", visibility);
  pause.onclick = () => setPause("manual", true);
  book.onclick = start;
  action.onclick = () => {
    if (phase === "intro") start();
    else newPreview?.();
  };
  lamp.onclick = () => {
    lamp.setAttribute("aria-pressed", String(lamp.getAttribute("aria-pressed") !== "true"));
    rebound(lamp);
  };
  function previewInteraction(face, message = "") {
    clearTimeout(introTimeout);
    showFace(face || "base");
    find(".lib-sleep").hidden = face !== "sleepy";
    speech.textContent = message;
    speech.hidden = !message;
    introTimeout = setTimeout(render, 1600);
  }
  cat.onclick = () => {
    rebound(cat);
    previewInteraction(null, "Please keep quiet. This is a library.");
  };
  dragon.onclick = () => {
    rebound(dragon);
    if (phase === "intro") return previewInteraction("sleepy");
    if (!canPlay() || dragon.disabled) return;
    lastWake = elapsed;
    energy = limit(energy + 10);
    notify("Energy +10", "dragon");
    render();
  };
  coffee.onclick = () => {
    rebound(coffee);
    if (phase === "intro") return previewInteraction("surprised");
    if (!canPlay() || used === cups) return;
    used++;
    const gain = Math.min(25, 100 - energy);
    energy += gain;
    notify("Energy +" + gain, "coffee");
    render();
  };
  reset();
  return {
    start, reset, setPageProgress,
    setPaused(value) { setPause("host", value); },
    destroy() {
      cancelAnimationFrame(frame);
      clearTimeout(introTimeout);
      audio?.close();
      character.destroy();
      document.removeEventListener("visibilitychange", visibility);
      root.replaceChildren();
    }
  };
}
