// Native pixel bounds in the two transparent sprite sheets. Each prop has
// its own hinge, so paper motion never changes the hit box of a button.
function libraryProp(name) {
  const sprites = {
    shelf: ["furniture", 56, 10, 552, 623],
    arch: ["furniture", 680, 0, 509, 640],
    cat: ["furniture", 95, 633, 394, 613],
    desk: ["furniture", 600, 713, 636, 510],
    lamp: ["props", 100, 65, 425, 504],
    book: ["props", 594, 158, 638, 404],
    card: ["props", 99, 650, 412, 556],
    plant: ["props", 597, 634, 591, 598]
  };
  const [sheet, x, y, width, height] = sprites[name];
  const size = 1254;
  const position = (offset, length) => (offset / (size - length) * 100) + "%";
  return `<i class="lib-cutout lib-${sheet}" aria-hidden="true"
    style="background-size:${100 * size / width}% ${100 * size / height}%;
           background-position:${position(x, width)} ${position(y, height)}"></i>`;
}

function libraryCharacter(container, outfit, createCharacterView) {
  // Accept both the v0.4 example names and Member 02's current catalog IDs.
  const clothes = { casual_shirt: "shirt", business_suit: "suit" };
  const accessories = { round_glasses: "glasses", baseball_cap: "cap" };
  const clothing = clothes[outfit.clothing] || outfit.clothing;
  const accessory = accessories[outfit.accessory] || outfit.accessory;
  if (createCharacterView) {
    // The coffee cup is a separate interactive prop on the desk.
    const view = createCharacterView(container, { outfit: { clothing, accessory }, showShadow: false });
    return {
      show(expression) { view.update({ expression }); },
      destroy() { view.destroy(); }
    };
  }

  // Offline double-click preview uses Member 02's original aligned WebP layers.
  function addLayer(name) {
    const img = new Image();
    img.draggable = false;
    img.alt = "";
    img.src = "./assets/images/" + name.replaceAll("-", "_") + ".webp";
    container.append(img);
    return img;
  }
  const layers = new Map();
  const dressed = ["hoodie", "shirt", "suit"].includes(clothing);
  for (const id of ["base", "sleepy", "drowsy", "asleep", "surprised"]) {
    const pose = [addLayer("nailong-" + id)];
    if (dressed) {
      const suffix = id === "base" ? "" : "-" + id;
      pose.push(addLayer("outfit-" + clothing + suffix));
    }
    layers.set(id, pose);
  }
  const hat = ["glasses", "cap", "headphones"].includes(accessory) ? addLayer("acc-" + accessory) : null;
  if (hat) hat.style.transformOrigin = "47% 21%";
  const offsets = {
    sleepy: "translate(.05%, 1.1%)",
    drowsy: "translate(-1%, 1.5%) rotate(-3deg)",
    asleep: "translate(-1.5%, 1.75%) rotate(-5.5deg)",
    surprised: "translate(.4%, -.1%)"
  };
  return {
    show(expression) {
      for (const [id, pose] of layers) {
        for (const img of pose) img.hidden = id !== expression;
      }
      if (hat) hat.style.transform = offsets[expression] || "";
    },
    destroy() { container.replaceChildren(); }
  };
}

// Opening is controlled by a single page angle. The host can supply the
// same 0..1 progress on each frame of its fold/unfold, in either direction.
function libraryBinding(room) {
  return function setPageProgress(progress) {
    const open = Math.max(0, Math.min(1, progress));
    room.style.setProperty("--lib-fold", 1 - open);
    room.inert = open < 1;
    room.classList.toggle("lib-folding", open < 1);
  };
}

// Only standalone previews drive the hinge. The team viewer supplies its own
// progress instead, so finishing a page turn never starts a second animation.
function openLibraryPreview(library) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  library.setPageProgress(0);
  const began = performance.now();
  function unfold(now) {
    const fraction = Math.min(1, Math.max(0, (now - began) / 2100));
    library.setPageProgress((1 - Math.cos(Math.PI * fraction)) / 2);
    if (fraction < 1) requestAnimationFrame(unfold);
  }
  requestAnimationFrame(unfold);
}
