import { createLivingBackground } from "./living-bg.js";

(() => {
  const CHANNEL_NAME = "ruosuen-e01-projector";
  const STORAGE_KEY = "ruosuen_e01_projector_state_v1";

  const imgA = document.getElementById("imgA");
  const imgB = document.getElementById("imgB");
  const loopVideo = document.getElementById("loopVideo");
  const cameraRig = document.getElementById("cameraRig");
  const lightDoor = document.getElementById("lightDoor");
  const lightHearth = document.getElementById("lightHearth");
  const webappFrame = document.getElementById("webappFrame");

  const frame = document.getElementById("stillFrame");
  const showMotion = createLivingBackground(frame, document.getElementById("stillPlane"),
    document.getElementById("livingCanvas"), document.getElementById("livingFallback"));
  let activeImage = imgA;
  let pendingImage = null;
  let currentWebappUrl = "";
  let currentVideoMediaId = null;
  const missingVideoIds = new Set();

  // Projector is 100% display-only and UI-free: block clicks, contextmenu, and stray key inputs
  const swallow = (e) => { e.preventDefault(); e.stopPropagation(); };
  window.addEventListener("contextmenu", swallow, true);
  window.addEventListener("mousedown", swallow, true);
  window.addEventListener("click", swallow, true);
  window.addEventListener("dblclick", swallow, true);
  window.addEventListener("keydown", (e) => {
    if (e.key === "f" || e.key === "F") {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
      return;
    }
    e.preventDefault();
    e.stopPropagation();
  }, true);

  function stopLoopVideo() {
    currentVideoMediaId = null;
    if (!loopVideo) return;
    loopVideo.classList.remove("visible");
    loopVideo.pause();
    loopVideo.removeAttribute("src");
    loopVideo.load();
  }

  function tryAttachLoopVideo(mediaId, motionEnabled) {
    if (!loopVideo || !mediaId || !motionEnabled || missingVideoIds.has(mediaId)) {
      stopLoopVideo();
      return;
    }
    if (currentVideoMediaId === mediaId && loopVideo.classList.contains("visible")) return;
    stopLoopVideo();
    currentVideoMediaId = mediaId;
    const url = `/assets/v3-living/video/${mediaId}.mp4`;
    loopVideo.oncanplay = () => {
      if (currentVideoMediaId !== mediaId) return;
      showMotion(null, false);
      loopVideo.classList.add("visible");
      loopVideo.play().catch(() => {});
    };
    loopVideo.onerror = () => {
      missingVideoIds.add(mediaId);
      if (currentVideoMediaId === mediaId) stopLoopVideo();
    };
    loopVideo.src = url;
  }

  function triggerLightFx(kind) {
    const el = kind === "door" ? lightDoor : (kind === "hearth" ? lightHearth : null);
    if (!el) return;
    el.classList.add("on");
    setTimeout(() => el.classList.remove("on"), kind === "door" ? 1500 : 1200);
  }

  function setCameraTransform(transformCss) {
    if (!cameraRig) return;
    cameraRig.style.transform = transformCss || "scale(1) translate(0%, 0%)";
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
    stopLoopVideo();
    setCameraTransform("");
    showMotion(null, false);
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
      if (payload.cameraTransform !== undefined) setCameraTransform(payload.cameraTransform);
      if (pendingImage?.src === payload.src) {
        pendingImage.payload = payload;
        return;
      }
      cancelPendingImage();
      if (activeImage.getAttribute("src") === payload.src && activeImage.classList.contains("visible")) {
        showMotion(payload.mediaId, payload.motion, activeImage);
        tryAttachLoopVideo(payload.mediaId, payload.motion);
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
        setCameraTransform(request.payload.cameraTransform || "");
        showMotion(request.payload.mediaId, request.payload.motion, nextEl, true);
        tryAttachLoopVideo(request.payload.mediaId, request.payload.motion);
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
      else if (data.type === "living-fx" && data.payload?.kind) triggerLightFx(data.payload.kind);
      else if (data.type === "set-camera") setCameraTransform(data.payload?.transform || "");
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
