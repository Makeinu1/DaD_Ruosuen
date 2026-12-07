import { createLivingBackground } from "./living-bg.js";

(() => {
  const CHANNEL_NAME = "ruosuen-e01-projector";
  const STORAGE_KEY = "ruosuen_e01_projector_state_v1";

  const imgA = document.getElementById("imgA");
  const imgB = document.getElementById("imgB");
  const webappFrame = document.getElementById("webappFrame");
  const stage = document.getElementById("stage");
  const portraitLayer = document.getElementById("portraitLayer");
  const frame = document.getElementById("stillFrame");

  const showMotion = createLivingBackground(frame, document.getElementById("stillPlane"),
    document.getElementById("livingCanvas"), document.getElementById("livingFallback"));
  let activeImage = imgA;
  let pendingImage = null;
  let currentWebappUrl = "";
  let cast = [];
  const leaving = new Map();

  // Projector is 100% display-only: block clicks, contextmenu, and stray key inputs
  const swallow = event => { event.preventDefault(); event.stopImmediatePropagation(); };
  for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "auxclick",
    "dblclick", "contextmenu", "keydown", "keyup", "dragstart", "wheel", "touchstart", "touchend"]) {
    window.addEventListener(type, swallow, { capture: true, passive: false });
  }

  function clearPortraits() {
    cast = [];
    for (const timer of leaving.values()) clearTimeout(timer);
    leaving.clear();
    portraitLayer.replaceChildren();
  }

  function syncPortraits() {
    for (const img of portraitLayer.children) {
      if (cast.some(p => p.id === img.dataset.id) || leaving.has(img)) continue;
      img.classList.remove("on-stage", "speaker");
      const duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 280;
      leaving.set(img, setTimeout(() => {
        leaving.delete(img);
        img.remove();
        syncPortraits();
      }, duration));
    }
    cast.forEach((person, i) => {
      let img = Array.from(portraitLayer.children).find(el => el.dataset.id === person.id);
      if (!img) {
        // A replacement waits for a free layer, including during rapid repeated taps.
        if (portraitLayer.childElementCount >= 2) return;
        img = document.createElement("img");
        img.alt = "";
        img.dataset.id = person.id;
        img.classList.toggle("mob", person.id.startsWith("mob_"));
        img.onload = () => {
          if (!img.isConnected || leaving.has(img)) return;
          img.getBoundingClientRect(); // Commit the starting pose even for a cached image.
          img.classList.add("on-stage");
        };
        portraitLayer.append(img);
      }
      if (leaving.has(img)) {
        clearTimeout(leaving.get(img));
        leaving.delete(img);
        if (img.complete && img.naturalWidth) img.classList.add("on-stage");
      }
      img.dataset.position = person.position;
      img.dataset.flip = person.flip ? "true" : "false";
      img.classList.toggle("speaker", i === cast.length - 1);
      if (img.dataset.face !== person.face) {
        img.dataset.face = person.face;
        img.src = "/assets/portraits/" + encodeURIComponent(person.face) + ".webp";
      }
    });
  }

  function unloadWebapp() {
    webappFrame.classList.remove("visible");
    if (currentWebappUrl) {
      setTimeout(() => {
        if (!webappFrame.classList.contains("visible")) {
          webappFrame.src = "about:blank";
          currentWebappUrl = "";
        }
      }, 360);
    }
  }

  function cancelPendingImage() {
    if (!pendingImage) return;
    pendingImage.el.onload = pendingImage.el.onerror = null;
    pendingImage = null;
  }

  function hideImages() {
    cancelPendingImage();
    showMotion(null, false);
    imgA.classList.remove("visible");
    imgB.classList.remove("visible");
  }

  function applyState(payload) {
    if (!payload || !payload.mode) return;
    stage.dataset.mode = payload.mode;
    if (payload.mode === "webapp" || payload.mode === "blackout") clearPortraits();
    else {
      const portraits = Array.isArray(payload.portraits) ? payload.portraits : [];
      cast = portraits
        .filter(p => p && typeof p.id === "string" && typeof p.face === "string" &&
          ["left", "center", "right"].includes(p.position))
        .map(p => ({ id: p.id, position: p.position, face: p.face, flip: Boolean(p.flip) }))
        .slice(-2);
      syncPortraits();
    }

    if (payload.mode === "blackout" || payload.mode === "portraits") {
      hideImages();
      unloadWebapp();
      return;
    }

    if (payload.mode === "image" && payload.src) {
      unloadWebapp();
      // BroadcastChannel and storage can deliver the same request before decoding finishes.
      if (pendingImage?.src === payload.src) {
        pendingImage.payload = payload;
        return;
      }
      cancelPendingImage();
      if (activeImage.getAttribute("src") === payload.src && activeImage.classList.contains("visible")) {
        showMotion(payload.mediaId, payload.motion, activeImage);
        return;
      }
      const nextEl = activeImage === imgA ? imgB : imgA;
      const request = { el: nextEl, src: payload.src, payload };
      pendingImage = request;
      const reveal = () => {
        if (pendingImage !== request || !nextEl.complete || !nextEl.naturalWidth) return;
        cancelPendingImage();
        frame.style.setProperty("--ratio", nextEl.naturalWidth / nextEl.naturalHeight);
        activeImage.classList.remove("visible");
        nextEl.classList.add("visible");
        activeImage = nextEl;
        showMotion(request.payload.mediaId, request.payload.motion, nextEl, true);
      };
      nextEl.onload = reveal;
      nextEl.onerror = () => { if (pendingImage === request) hideImages(); };
      nextEl.src = payload.src;
      reveal();
      return;
    }

    if (payload.mode === "webapp" && payload.url) {
      hideImages();
      if (currentWebappUrl !== payload.url) {
        currentWebappUrl = payload.url;
        webappFrame.src = payload.url;
      }
      webappFrame.classList.add("visible");
    }
  }

  function forwardOpCommand(cmd) {
    if (!webappFrame.classList.contains("visible") || !webappFrame.contentWindow) return;
    webappFrame.contentWindow.postMessage({ type: "ruosuen:op-command", ...cmd }, "*");
  }

  window.addEventListener("message", (ev) => {
    const d = ev.data;
    if (d && d.type === "ruosuen:op-event" && bc) {
      bc.postMessage({ type: "op-event", payload: d });
    }
  });

  let bc = null;
  if (typeof BroadcastChannel !== "undefined") {
    bc = new BroadcastChannel(CHANNEL_NAME);
    bc.onmessage = (ev) => {
      const data = ev.data;
      if (!data) return;
      if (data.type === "set-state") applyState(data.payload);
      else if (data.type === "op-command") forwardOpCommand(data.payload);
      else if (data.type === "ping") bc.postMessage({ type: "pong" });
    };
    bc.postMessage({ type: "projector-ready" });
  }

  window.addEventListener("storage", (ev) => {
    if (ev.key === STORAGE_KEY && ev.newValue) {
      try { applyState(JSON.parse(ev.newValue)); } catch (_) {}
    }
  });

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) applyState(JSON.parse(saved));
  } catch (_) {}
})();
