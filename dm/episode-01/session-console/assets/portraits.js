// Both the remote and the projection use the same Keshin2D frame, never the retired portraits.
export function setPortrait(img, id, face) {
  const k2d = id === "bell" || id === "tucker";
  const dir = k2d ? "/assets/k2d-stills/" : "/assets/portraits/";
  img.style.visibility = "";
  img.onerror = () => {
    img.onerror = null;
    if (k2d && face !== id + "_normal") setPortrait(img, id, id + "_normal");
    else img.style.visibility = "hidden";
  };
  img.src = dir + encodeURIComponent(face) + ".webp";
}

const POSITIONS = { left: "左", center: "中央", right: "右" };

// Back to front: the last person in the cast is always the speaker.
export function restorePortraits(saved, catalog) {
  const cast = [];
  for (const person of Array.isArray(saved) ? saved : []) {
    if (!person || !Object.hasOwn(catalog, person.id) || !Object.hasOwn(POSITIONS, person.position)) continue;
    if (cast.some(p => p.id === person.id || p.position === person.position)) continue;
    const faces = catalog[person.id].faces;
    const face = Object.hasOwn(faces, person.face) ? person.face : Object.keys(faces)[0];
    cast.push({ id: person.id, position: person.position, face, flip: Boolean(person.flip) });
  }
  return cast.slice(-2);
}

function place(cast, person) {
  const previous = cast.find(p => p.id === person.id);
  // A person already on stage trades places with the occupant of the destination.
  const others = cast.filter(p => p.id !== person.id).flatMap(p => {
    if (p.position !== person.position) return [p];
    return previous ? [{ ...p, position: previous.position }] : [];
  });
  return [...others.slice(-1), person];
}

function button(group, action, value, label) {
  const el = document.createElement("button");
  el.type = "button";
  el.dataset.action = action;
  el.dataset.value = value;
  el.textContent = label;
  group.append(el);
  return el;
}

export function mountPortraitRemote(host, catalog, preferred, initialCast, blackout, onChange) {
  const template = document.getElementById("portraitRemoteTemplate");
  const panel = template.content.firstElementChild.cloneNode(true);
  host.append(panel);
  const castGroup = panel.querySelector(".portrait-cast");
  const positions = panel.querySelector(".portrait-positions");
  const faces = panel.querySelector(".portrait-faces");
  const status = panel.querySelector(".portrait-status");
  const ids = [...new Set([...preferred, ...Object.keys(catalog)])];
  let cast = initialCast;
  let selected = cast.at(-1)?.id || ids[0];
  const defaultFace = id => Object.keys(catalog[id].faces)[0];
  let face = cast.at(-1)?.face || defaultFace(selected);
  let flip = Boolean(cast.at(-1)?.flip);

  for (const id of ids) {
    const el = button(castGroup, "select", id, catalog[id].name);
    const img = document.createElement("img");
    setPortrait(img, id, defaultFace(id));
    img.alt = "";
    el.prepend(img);
    el.append(document.createElement("small"));
  }
  for (const [pos, label] of Object.entries(POSITIONS)) button(positions, "place", pos, label);
  const flipBtn = button(positions, "flip", "", "⇄ 反転");
  flipBtn.title = "選んだ人物の立ち絵を左右反転する";
  button(positions, "exit", "", "退場");

  function render() {
    const actor = cast.find(p => p.id === selected);
    const speaker = cast.at(-1);
    for (const el of castGroup.children) {
      const id = el.dataset.value;
      const live = cast.find(p => p.id === id);
      el.setAttribute("aria-pressed", String(id === selected));
      el.classList.toggle("speaking", speaker?.id === id);
      el.querySelector("small").textContent = live
        ? POSITIONS[live.position] + (live.flip ? "⇄" : "") + (speaker.id === id ? "・話者" : "・聞き手")
        : "";
    }
    for (const el of positions.querySelectorAll('[data-action="place"]')) {
      el.setAttribute("aria-pressed", String(actor?.position === el.dataset.value));
      el.disabled = blackout;
      el.title = catalog[selected].name + "を" + POSITIONS[el.dataset.value] + "に出す";
    }
    flipBtn.setAttribute("aria-pressed", String(flip));
    positions.querySelector('[data-action="exit"]').disabled = !actor;
    panel.querySelector('[data-action="clear"]').disabled = !cast.length;
    // Keep focused expression buttons alive when only the expression changes.
    if (faces.dataset.id !== selected) {
      faces.dataset.id = selected;
      faces.replaceChildren();
      const choices = Object.entries(catalog[selected].faces);
      if (choices.length > 1) {
        for (const [key, label] of choices) button(faces, "face", key, label);
      }
    }
    for (const el of faces.children) el.setAttribute("aria-pressed", String(el.dataset.value === face));
    if (blackout) status.textContent = "黒画面中です。[B] で投影を再開すると配置できます。";
    else if (cast.length === 2 && !actor) status.textContent = "空いている位置に出すと聞き手と交代します。";
    else status.textContent = cast.length ? "登場中の人物をタップすると話者が替わります。" : "人物と位置を選んで登場させます。";
  }

  panel.addEventListener("click", event => {
    const el = event.target.closest("button");
    if (!el || el.disabled) return;
    const { action, value } = el.dataset;
    const oldCast = cast;
    if (action === "select") {
      selected = value;
      const actor = cast.find(p => p.id === selected);
      face = actor?.face || defaultFace(selected);
      flip = Boolean(actor?.flip);
      if (actor && cast.at(-1) !== actor) cast = [...cast.filter(p => p !== actor), actor];
    } else if (action === "place") {
      cast = place(cast, { id: selected, position: value, face, flip });
    } else if (action === "flip") {
      flip = !flip;
      if (cast.some(p => p.id === selected)) cast = cast.map(p => p.id === selected ? { ...p, flip } : p);
    } else if (action === "face") {
      face = value;
      if (cast.some(p => p.id === selected)) cast = cast.map(p => p.id === selected ? { ...p, face } : p);
    } else if (action === "exit") {
      cast = cast.filter(p => p.id !== selected);
    } else if (action === "clear") {
      cast = [];
    }
    if (cast !== oldCast) onChange(cast);
    render();
  });
  render();
}
