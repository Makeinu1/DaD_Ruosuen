(() => {
  const CHANNEL_NAME = "ruosuen-e01-projector";
  const STORAGE_KEY = "ruosuen_e01_projector_state_v1";

  const imgA = document.getElementById("imgA");
  const imgB = document.getElementById("imgB");
  const webappFrame = document.getElementById("webappFrame");
  const fsBtn = document.getElementById("fsBtn");

  let activeImgSlot = "A";
  let currentWebappUrl = "";
  let hideFsTimer = null;

  function unloadWebapp() {
    webappFrame.classList.remove("visible");
    if (currentWebappUrl) {
      // Unload Three.js / WebGL immediately to free GPU and silence fans
      setTimeout(() => {
        if (!webappFrame.classList.contains("visible")) {
          webappFrame.src = "about:blank";
          currentWebappUrl = "";
        }
      }, 360);
    }
  }

  function hideImages() {
    imgA.classList.remove("visible");
    imgB.classList.remove("visible");
  }

  function applyState(payload) {
    if (!payload || !payload.mode) return;

    if (payload.mode === "blackout") {
      hideImages();
      unloadWebapp();
      return;
    }

    if (payload.mode === "image" && payload.src) {
      unloadWebapp();
      const nextEl = activeImgSlot === "A" ? imgB : imgA;
      const prevEl = activeImgSlot === "A" ? imgA : imgB;
      if (prevEl.getAttribute("src") === payload.src && prevEl.classList.contains("visible")) {
        return;
      }
      const reveal = () => {
        nextEl.classList.add("visible");
        prevEl.classList.remove("visible");
        activeImgSlot = activeImgSlot === "A" ? "B" : "A";
      };
      nextEl.onload = reveal;
      nextEl.src = payload.src;
      if (nextEl.complete && nextEl.naturalWidth > 0) {
        reveal();
      }
      return;
    }

    if (payload.mode === "webapp" && payload.url) {
      hideImages();
      if (currentWebappUrl !== payload.url) {
        currentWebappUrl = payload.url;
        webappFrame.src = payload.url;
      }
      webappFrame.classList.add("visible");
      return;
    }
  }

  function forwardOpCommand(cmd) {
    if (!webappFrame.classList.contains("visible") || !webappFrame.contentWindow) return;
    webappFrame.contentWindow.postMessage({ type: "ruosuen:op-command", ...cmd }, "*");
  }

  // Relay events from opening-stage iframe back to DM console
  window.addEventListener("message", (ev) => {
    const d = ev.data;
    if (d && d.type === "ruosuen:op-event" && bc) {
      bc.postMessage({ type: "op-event", payload: d });
    }
  });

  // BroadcastChannel primary sync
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

  // localStorage fallback sync
  window.addEventListener("storage", (ev) => {
    if (ev.key === STORAGE_KEY && ev.newValue) {
      try {
        applyState(JSON.parse(ev.newValue));
      } catch (_) {}
    }
  });

  // Restore last known state on open
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) applyState(JSON.parse(saved));
  } catch (_) {}

  // Fullscreen helper (only visible briefly on mouse move, never during idle)
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  function revealFsBriefly() {
    if (document.fullscreenElement) return;
    fsBtn.classList.add("show");
    clearTimeout(hideFsTimer);
    hideFsTimer = setTimeout(() => fsBtn.classList.remove("show"), 2500);
  }

  fsBtn.addEventListener("click", toggleFullscreen);
  document.addEventListener("mousemove", revealFsBriefly);
  document.addEventListener("keydown", (e) => {
    if (e.key === "f" || e.key === "F") toggleFullscreen();
  });
  document.addEventListener("fullscreenchange", () => {
    if (document.fullscreenElement) fsBtn.classList.remove("show");
  });
})();
