import { applyDocumentPerfClasses } from "./perf-profile.js";
applyDocumentPerfClasses();
import { setPortrait } from "./portraits.js";
import { syncActor, stopActor } from "./cast-motion.js";
import { portTraffic } from "./port-traffic.js";
import { homeDescent, onLift } from "./home-descent.js";
import {stageCue} from "/paint.js";
import { caveLight } from "./cave-light.js";
import { setNotice } from "./inn-notice.js";
import { createLivingBackground } from "./living-bg.js";

(() => {
  const CHANNEL_NAME = "ruosuen-e01-projector";
  const STORAGE_KEY = "ruosuen_e01_projector_state_v1";

  const WORKSHOP_C_RAUL = {
    raul_normal: "/assets/workshop/raul-ensemble-normal.webp",
    raul_smile: "/assets/workshop/raul-ensemble-smile.webp"
  };

  const imgA = document.getElementById("imgA");
  const imgB = document.getElementById("imgB");
  const loopVideo = document.getElementById("loopVideo");
  const filmVideo = document.getElementById("filmVideo");
  const cameraRig = document.getElementById("cameraRig");
  const webappFrame = document.getElementById("webappFrame");
  const studyFrame = document.getElementById("towerStudyFrame");
  const stage = document.getElementById("stage");
  const finMark = document.getElementById("finMark");
  const portraitLayer = document.getElementById("portraitLayer");
  const frame = document.getElementById("stillFrame");
  const projCaption = document.getElementById("projCaption");
  const projTitleCard = document.getElementById("projTitleCard");
  const opCrystal = document.getElementById("opCrystalGlow");

  const descent = homeDescent(frame);
  const ships = portTraffic(document.getElementById("stillPlane"));
  const showMotion = createLivingBackground(frame, document.getElementById("stillPlane"),
    document.getElementById("livingCanvas"), document.getElementById("livingFallback"));
  let activeImage = imgA;
  let activeMediaId = null;
  let pendingImage = null;
  let currentWebappUrl = "";
  let cast = [];
  const leaving = new Map();
  let currentVideoMediaId = null;
  let loopVideoTimer = 0;
  let handoffActiveSrc = "";
  let handoffTimer = 0;
  let handoffFadeOutTimer = 0;
  const missingVideoIds = new Set();
  let activeFilmRequest = null;
  let preloadedFilmUrl = "";
  let preloadedFilmMode = "";
  let lastFilmProgressAt = 0;

  function emitFilmEvent(event, extra = {}) {
    if (activeFilmRequest === null && event !== "preloaded") return;
    const msg = { type: "film-event", event, request: activeFilmRequest, ...extra };
    if (bc) bc.postMessage(msg);
    else {
      try { localStorage.setItem("e01_film_event", JSON.stringify({ ...msg, at: Date.now() })); } catch (_) {}
    }
  }

  function ensureFilmPreload(url, mode = "metadata") {
    const nextMode = mode === "auto" ? "auto" : "metadata";
    if (!filmVideo || !url) return;
    if (preloadedFilmUrl === url && (preloadedFilmMode === nextMode || preloadedFilmMode === "auto")) return;
    preloadedFilmUrl = url;
    preloadedFilmMode = nextMode;
    filmVideo.preload = nextMode;
    filmVideo.muted = true;
    if (filmVideo.getAttribute("src") !== url) filmVideo.src = url;
    try { filmVideo.load(); } catch (_) {}
  }

  function stopFilmVideo({ dropSrc = false } = {}) {
    activeFilmRequest = null;
    if (!filmVideo) return;
    filmVideo.classList.remove("visible");
    try { filmVideo.pause(); } catch (_) {}
    filmVideo.muted = true;
    try { if (filmVideo.readyState > 0) filmVideo.currentTime = 0; } catch (_) {}
    if (dropSrc) {
      preloadedFilmUrl = "";
      preloadedFilmMode = "";
      filmVideo.removeAttribute("src");
      try { filmVideo.load(); } catch (_) {}
    }
  }

  async function playFilmElement(requestId) {
    if (!filmVideo || activeFilmRequest !== requestId) return;
    filmVideo.muted = false;
    filmVideo.volume = 1;
    try {
      await filmVideo.play();
      if (activeFilmRequest !== requestId) return;
      filmVideo.classList.add("visible");
      emitFilmEvent("playing", {
        currentTime: filmVideo.currentTime || 0,
        duration: Number.isFinite(filmVideo.duration) ? filmVideo.duration : 81.25,
        muted: false
      });
    } catch (err) {
      if (activeFilmRequest !== requestId) return;
      if (err?.name === "NotAllowedError") {
        // Secondary projector popup had no direct click: play video muted and hand audio to DM window.
        filmVideo.muted = true;
        try {
          await filmVideo.play();
          if (activeFilmRequest !== requestId) return;
          filmVideo.classList.add("visible");
          emitFilmEvent("autoplay-muted", {
            currentTime: filmVideo.currentTime || 0,
            duration: Number.isFinite(filmVideo.duration) ? filmVideo.duration : 81.25,
            muted: true
          });
          return;
        } catch (mutedErr) {
          if (activeFilmRequest !== requestId) return;
          const msg = mutedErr?.message || "film-play-failed";
          emitFilmEvent("error", { message: msg });
          stopFilmVideo();
          return;
        }
      }
      if (err?.name === "AbortError") return;
      emitFilmEvent("error", { message: err?.message || "film-play-failed" });
      stopFilmVideo();
    }
  }

  function startFilmPlayback(payload) {
    if (!filmVideo || !payload.src) {
      activeFilmRequest = payload.filmRequest ?? 0;
      emitFilmEvent("error", { message: "no-film-src" });
      stopFilmVideo();
      return;
    }
    const requestId = payload.filmRequest ?? Date.now();
    if (activeFilmRequest === requestId && !filmVideo.paused) return;
    activeFilmRequest = requestId;
    unloadWebapp();
    stopLoopVideo();
    showMotion(null, false);
    finMark.hidden = true;
    clearPortraits();
    if (preloadedFilmUrl !== payload.src || filmVideo.error) {
      preloadedFilmUrl = payload.src;
      filmVideo.preload = "auto";
      filmVideo.src = payload.src;
    } else if (filmVideo.readyState >= 1) {
      try { filmVideo.currentTime = 0; } catch (_) {}
    }
    void playFilmElement(requestId);
  }

  function handleFilmCommand(cmd) {
    if (!filmVideo || !cmd) return;
    if (cmd.request !== undefined && activeFilmRequest !== null && cmd.request !== activeFilmRequest) return;
    if (cmd.command === "stop") {
      stopFilmVideo();
    } else if (cmd.command === "pause") {
      if (activeFilmRequest === null) return;
      try { filmVideo.pause(); } catch (_) {}
      emitFilmEvent("paused", {
        currentTime: filmVideo.currentTime || 0,
        duration: Number.isFinite(filmVideo.duration) ? filmVideo.duration : 81.25
      });
    } else if (cmd.command === "resume") {
      if (activeFilmRequest === null) return;
      void playFilmElement(activeFilmRequest);
    } else if (cmd.command === "seek" && Number.isFinite(cmd.time)) {
      if (activeFilmRequest === null) return;
      try { filmVideo.currentTime = Math.max(0, cmd.time); } catch (_) {}
    }
  }

  if (filmVideo) {
    filmVideo.addEventListener("timeupdate", () => {
      if (activeFilmRequest === null || filmVideo.paused) return;
      const now = performance.now();
      if (now - lastFilmProgressAt < 450) return;
      lastFilmProgressAt = now;
      emitFilmEvent("progress", {
        currentTime: filmVideo.currentTime || 0,
        duration: Number.isFinite(filmVideo.duration) ? filmVideo.duration : 81.25,
        muted: filmVideo.muted
      });
    });
    filmVideo.addEventListener("ended", () => {
      if (activeFilmRequest === null) return;
      emitFilmEvent("ended", {
        currentTime: Number.isFinite(filmVideo.duration) ? filmVideo.duration : 81.25,
        duration: Number.isFinite(filmVideo.duration) ? filmVideo.duration : 81.25
      });
      stopFilmVideo();
    });
    filmVideo.addEventListener("error", () => {
      if (activeFilmRequest === null) return;
      emitFilmEvent("error", { message: filmVideo.error?.message || "media-error" });
      stopFilmVideo({ dropSrc: true });
    });
  }

  // Projector is 100% display-only: block clicks, contextmenu, and stray key inputs
  const swallow = event => { event.preventDefault(); event.stopImmediatePropagation(); };
  for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "auxclick",
    "dblclick", "contextmenu", "keydown", "keyup", "dragstart", "wheel", "touchstart", "touchend"]) {
    window.addEventListener(type, swallow, { capture: true, passive: false });
  }

  function reportImage(type, payload) {
    if (!payload?.imageRequest) return;
    const message = { type, request: payload.imageRequest };
    if (bc) bc.postMessage(message);
    else localStorage.setItem("e01_image_report", JSON.stringify(message));
  }

  function clearPortraits() {
    cast = [];
    for (const timer of leaving.values()) clearTimeout(timer);
    leaving.clear();
    portraitLayer.querySelectorAll("img").forEach(stopActor);
    portraitLayer.replaceChildren();
  }

  function syncPortraits() {
    for (const img of portraitLayer.querySelectorAll("img")) {
      if (cast.some(p => p.id === img.dataset.id) || leaving.has(img)) continue;
      stopActor(img);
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
        if (portraitLayer.querySelectorAll("img").length >= 2) return;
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
      syncActor(img, person, i === cast.length - 1);
      const inC = stage.dataset.workshop === "ensemble" || stage.dataset.workshop === "ensemble-pending";
      const workshopSrc = inC && person.id === "raul" && person.position === "center" && !person.flip
        ? WORKSHOP_C_RAUL[person.face] : null;
      const asset = workshopSrc || person.face;
      if (img.dataset.asset === asset) return;
      img.dataset.face = person.face;
      img.dataset.asset = asset;
      delete img.dataset.workshopArt;
      if (workshopSrc) {
        img.style.visibility = "";
        img.dataset.workshopArt = "ensemble";
        img.onerror = () => {
          // If the optional workshop sprite fails, keep room and cast using the older face.
          if (img.dataset.asset !== asset) return;
          delete img.dataset.workshopArt;
          setPortrait(img, person.id, person.face);
        };
        img.src = workshopSrc;
      } else {
        setPortrait(img, person.id, person.face);
      }
    });
  }

  function stopLoopVideo() {
    currentVideoMediaId = null;
    clearTimeout(loopVideoTimer);
    loopVideoTimer = 0;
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
      loopVideo.classList.add("visible");
      loopVideo.play().catch(() => {});
      clearTimeout(loopVideoTimer);
      loopVideoTimer = setTimeout(() => {
        if (currentVideoMediaId === mediaId && loopVideo.classList.contains("visible")) {
          showMotion(null, false);
        }
      }, reducedMotion.matches ? 0 : 560);
    };
    loopVideo.onerror = () => {
      missingVideoIds.add(mediaId);
      if (currentVideoMediaId === mediaId) stopLoopVideo();
    };
    loopVideo.src = url;
  }

  function postVideoEvent(type, extra = {}) {
    const message = { type, ...extra };
    if (bc) bc.postMessage(message);
    else localStorage.setItem("e01_video_event", JSON.stringify({ ...message, at: Date.now() }));
  }

  function stopHandoffVideo({ smooth = false, restoreLake = false } = {}) {
    clearTimeout(handoffTimer);
    clearTimeout(handoffFadeOutTimer);
    handoffTimer = handoffFadeOutTimer = 0;
    const wasActive = Boolean(handoffActiveSrc);
    handoffActiveSrc = "";
    if (!filmVideo || !wasActive) {
      if (restoreLake) showMotion.cancelVideoHandoff();
      return;
    }
    filmVideo.onloadeddata = filmVideo.oncanplay = filmVideo.onended = filmVideo.onerror = null;
    filmVideo.classList.remove("visible");
    const finalize = () => {
      if (handoffActiveSrc || activeFilmRequest !== null) return;
      filmVideo.pause();
      preloadedFilmUrl = "";
      filmVideo.removeAttribute("src");
      filmVideo.load();
    };
    if (smooth && wasActive && !reducedMotion.matches) {
      handoffFadeOutTimer = setTimeout(finalize, 860);
    } else {
      finalize();
    }
    if (restoreLake) showMotion.cancelVideoHandoff();
  }

  // Seamless A10 <video> dissolve handoff (zero black flash, zero OS chrome).
  // Gracefully preserves the living lake if no local video is attached or decoding fails.
  function startHandoffVideo(src, opts = {}) {
    if (!filmVideo || !src || typeof src !== "string") {
      showMotion.cancelVideoHandoff();
      return false;
    }
    if (handoffActiveSrc === src && filmVideo.classList.contains("visible")) return true;
    stopHandoffVideo({ smooth: false, restoreLake: false });
    handoffActiveSrc = src;
    const fadeMs = reducedMotion.matches ? 0 : Math.max(120, Number(opts.fadeMs) || 850);
    filmVideo.controls = false;
    filmVideo.loop = Boolean(opts.loop);
    filmVideo.muted = Boolean(opts.muted);
    filmVideo.style.transitionDuration = `${fadeMs}ms`;
    showMotion.beginVideoHandoff(fadeMs);

    let revealed = false;
    const revealVideo = () => {
      if (revealed || handoffActiveSrc !== src) return;
      revealed = true;
      const playPromise = filmVideo.play();
      const finishReveal = () => {
        if (handoffActiveSrc !== src) return;
        filmVideo.classList.add("visible");
        postVideoEvent("a10-started", { src });
        clearTimeout(handoffTimer);
        handoffTimer = setTimeout(() => {
          if (handoffActiveSrc === src && filmVideo.classList.contains("visible")) {
            showMotion.completeVideoHandoff();
          }
        }, fadeMs + 30);
      };
      if (playPromise && typeof playPromise.then === "function") {
        playPromise.then(finishReveal).catch(() => {
          if (handoffActiveSrc !== src) return;
          stopHandoffVideo({ smooth: false, restoreLake: true });
          postVideoEvent("a10-error", { src, reason: "play-rejected" });
        });
      } else {
        finishReveal();
      }
    };
    filmVideo.onloadeddata = revealVideo;
    filmVideo.oncanplay = revealVideo;
    filmVideo.onended = () => {
      if (handoffActiveSrc !== src) return;
      stopHandoffVideo({ smooth: true, restoreLake: true });
      if (activeMediaId === "E01-ST-015" && opts.triggerAfterglow !== false) {
        showMotion.triggerAfterglow();
      }
      postVideoEvent("a10-ended", { src });
    };
    filmVideo.onerror = () => {
      if (handoffActiveSrc !== src) return;
      stopHandoffVideo({ smooth: false, restoreLake: true });
      postVideoEvent("a10-error", { src, reason: "load-failed" });
    };
    filmVideo.src = src;
    return true;
  }

  function setCameraTransform(transformCss) {
    if (!cameraRig) return;
    cameraRig.style.transform = transformCss || "scale(1) translate(0%, 0%)";
  }

  let webappLoading = false;
  let pendingOpPayload = null;

  function unloadWebapp() {
    webappFrame.classList.remove("visible");
    webappFrame.onload = null;
    webappLoading = false;
    pendingOpPayload = null;
    if (!currentWebappUrl) return;
    // Invalidate immediately, including a quick return from blackout.
    currentWebappUrl = "";
    webappFrame.src = "about:blank";
  }

  function cancelPendingImage() {
    if (!pendingImage) return;
    pendingImage.el.onload = pendingImage.el.onerror = null;
    pendingImage = null;
  }

  function hideImages() {
    finMark.hidden = true;
    descent.stop();
    cancelPendingImage();
    stopLoopVideo();
    stopHandoffVideo({ smooth: false, restoreLake: false });
    setCameraTransform("");
    setNotice(document.getElementById("stillPlane"), null);
    caveLight(null);
    showMotion(null, false);
    activeMediaId = null;
    imgA.classList.remove("visible");
    imgB.classList.remove("visible");
  }

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let requestedImage = null;
  reducedMotion.addEventListener("change", () => {
    if (!requestedImage) return;
    // A preference change is not an entrance: do not replay the lift or its audio.
    if (reducedMotion.matches && requestedImage.descentAt) reportImage("home-motion-stop", requestedImage);
    applyState({ ...requestedImage, descentAt: undefined });
  });

  function syncCrystal(payload, plate) {
    if (!opCrystal) return;
    const visible = payload.mode === "image" && payload.mediaId === "E01-ST-030" &&
      payload.motion && plate.classList.contains("visible") && plate.getAttribute("src") === payload.src;
    opCrystal.style.opacity = visible ? Math.min(1, Math.max(0, Number(payload.crystalGlow) || 0)) : 0;
  }

  function applyState(payload) {
    if (!payload || !payload.mode) return;
    if (payload.mode === "film") {
      stage.dataset.mode = "film";
      if (projCaption) projCaption.classList.remove("on");
      if (projTitleCard) projTitleCard.classList.remove("on");
      studyFrame.hidden = true;
      startFilmPlayback(payload);
      return;
    }
    if (activeFilmRequest !== null) stopFilmVideo();
    if (payload.preloadFilm) ensureFilmPreload(payload.preloadFilm, payload.preloadFilmMode);
    if (projCaption) {
      const text = typeof payload.caption === "string" ? payload.caption.trim() : "";
      if (projCaption.textContent !== text) projCaption.textContent = text;
      projCaption.classList.toggle("op-top", Boolean(payload.captionAtTop));
      projCaption.classList.toggle("op-band", Boolean(payload.captionBand));
      projCaption.classList.toggle("on", Boolean(text) && payload.mode !== "blackout");
    }
    if (projTitleCard) {
      const card = typeof payload.titleCard === "string" ? payload.titleCard.trim() : "";
      projTitleCard.textContent = card;
      projTitleCard.classList.toggle("on", Boolean(card));
    }
    studyFrame.hidden = payload.mode !== "tower-study";
    if (!studyFrame.hidden && !studyFrame.hasAttribute("src")) studyFrame.src = "/tower-study.html";
    requestedImage = payload.mode === "image" ? payload : null;
    if (requestedImage && reducedMotion.matches) {
      if (payload.descentAt) reportImage("home-motion-stop", payload);
      payload = { ...payload, motion: false, descentAt: undefined };
      // The old painting can remain visible while the next plate decodes.
      showMotion(null, false);
      stopLoopVideo();
    }
    if (payload.homeFrame && payload.descending) delete document.getElementById("stillPlane").dataset.camera;
    descent.update(payload, activeImage);
    ships.update(payload, activeImage);
    const inWorkshop = payload.mode === "image" && payload.workshopVariant === "ensemble";
    if (inWorkshop) {
      const ready = activeImage.getAttribute("src") === payload.src && activeImage.classList.contains("visible");
      stage.dataset.workshop = ready ? "ensemble" : "ensemble-pending";
    } else {
      delete stage.dataset.workshop;
    }

    syncCrystal(payload, activeImage);
    stage.dataset.mode = payload.mode;
    stageCue(payload,name=>{
      if(bc)bc.postMessage({type:"lift-sound",name});
      else localStorage.setItem("e01_lift_sound",JSON.stringify({name,at:Date.now()}));
    });
    // Stage the new cast while the destination image decodes, never on the previous location.
    const waitingForPlate = payload.mode === "image" && !!payload.src &&
      !(activeImage.getAttribute("src") === payload.src && activeImage.classList.contains("visible"));
    portraitLayer.style.visibility = waitingForPlate ? "hidden" : "";
    if (waitingForPlate && pendingImage?.src !== payload.src) clearPortraits();
    if (payload.finale || payload.mode === "webapp" || payload.mode === "blackout" || payload.mode === "tower-study") clearPortraits();
    else {
      const portraits = Array.isArray(payload.portraits) ? payload.portraits : [];
      cast = portraits
        .filter(p => p && typeof p.id === "string" && typeof p.face === "string" &&
          ["left", "center", "right"].includes(p.position))
        .map(p => ({ id: p.id, position: p.position, face: p.face, flip: Boolean(p.flip),
          pose: payload.motion && ["idle","explain","wave","think"].includes(p.pose) ? p.pose : "" }))
        .slice(-2);
      syncPortraits();
    }

    if (payload.mode === "blackout" || payload.mode === "portraits" || payload.mode === "tower-study") {
      if (payload.mode === "blackout") stopFilmVideo();
      hideImages();
      unloadWebapp();
      return;
    }

    if (payload.mode === "video" && payload.src) {
      unloadWebapp();
      clearPortraits();
      startHandoffVideo(payload.src, payload);
      return;
    }

    if (payload.mode === "image" && payload.src) {
      unloadWebapp();
      if (!payload.finale) finMark.hidden = true;
      if (pendingImage?.src === payload.src) {
        pendingImage.payload = payload;
        return;
      }
      cancelPendingImage();
      if (activeImage.getAttribute("src") === payload.src && activeImage.classList.contains("visible")) {
        activeMediaId = payload.mediaId;
        setNotice(document.getElementById("stillPlane"), payload.innClosed ? activeImage : null);
        caveLight(activeImage, payload);
        setCameraTransform(payload.cameraTransform);
        if (payload.a10Video?.src) {
          startHandoffVideo(payload.a10Video.src, payload.a10Video);
        } else {
          if (handoffActiveSrc) stopHandoffVideo({ smooth: payload.mediaId === "E01-ST-015", restoreLake: true });
          if (!loopVideo.classList.contains("visible")) {
            showMotion(payload.mediaId, payload.motion, activeImage, false, { art: payload.art, lake: payload.lake });
          }
          tryAttachLoopVideo(payload.mediaId, payload.motion && payload.video);
        }
        finMark.hidden = !payload.finale;
        reportImage("image-ready", payload);
        return;
      }
      const nextEl = activeImage === imgA ? imgB : imgA;
      const request = { el: nextEl, src: payload.src, payload };
      pendingImage = request;
      const reveal = () => {
        if (pendingImage !== request || !nextEl.complete || !nextEl.naturalWidth) return;
        cancelPendingImage();
        const prevImage = activeImage;
        const prevMediaId = activeMediaId;
        const instantBloomSwap = Boolean(
          request.payload.motion &&
          request.payload.mediaId === "E01-ST-013" &&
          (prevMediaId === "E01-ST-012" || prevMediaId === "E01-ST-012b")
        );
        stage.style.setProperty("--ratio", nextEl.naturalWidth / nextEl.naturalHeight);
        if (instantBloomSwap) {
          activeImage.classList.add("instant");
          nextEl.classList.add("instant");
        }
        activeImage.classList.remove("visible");
        nextEl.classList.add("visible");
        if (instantBloomSwap) {
          nextEl.getBoundingClientRect();
          activeImage.classList.remove("instant");
          nextEl.classList.remove("instant");
        }
        activeImage = nextEl;
        activeMediaId = request.payload.mediaId;
        portraitLayer.style.visibility = "";
        syncCrystal(request.payload, nextEl);
        if (stage.dataset.workshop === "ensemble-pending") stage.dataset.workshop = "ensemble";
        setNotice(document.getElementById("stillPlane"), request.payload.innClosed ? nextEl : null);
        ships.update(request.payload, nextEl);
        caveLight(nextEl, request.payload);
        setCameraTransform(request.payload.cameraTransform || "");
        const fromVideo = Boolean(handoffActiveSrc);
        if (fromVideo && !request.payload.a10Video?.src) {
          stopHandoffVideo({ smooth: request.payload.mediaId === "E01-ST-015", restoreLake: false });
        }
        showMotion(request.payload.mediaId, request.payload.motion, nextEl, !request.payload.homeFrame, {
          art: request.payload.art,
          lake: request.payload.lake,
          previousMediaId: prevMediaId,
          previousImage: prevImage
        });
        if (request.payload.a10Video?.src) {
          startHandoffVideo(request.payload.a10Video.src, request.payload.a10Video);
        } else {
          tryAttachLoopVideo(request.payload.mediaId, request.payload.motion && request.payload.video);
        }
        finMark.hidden = !request.payload.finale;
        reportImage("image-ready", request.payload);
      };
      nextEl.onload = reveal;
      nextEl.onerror = () => {
        if (pendingImage !== request) return;
        if (request.payload.mediaId === "E01-ST-023" && onLift(activeImage)) {
          // The shaft is still safe to narrate over if the vista could not load.
          cancelPendingImage();
          descent.stop();
          reportImage("home-vista-error", request.payload);
          return;
        }
        // Clear secondary layers as well: no stranded portraits or motion over black.
        applyState({ mode: "blackout" });
        reportImage("image-error", request.payload);
      };
      nextEl.src = payload.src;
      reveal();
      return;
    }

    if (payload.mode === "webapp" && payload.url) {
      hideImages();
      webappFrame.dataset.ver4 = JSON.stringify(payload.ver4 || null);
      webappFrame.dataset.closed = Boolean(payload.innClosed);
      webappFrame.dataset.innMotion = payload.motion !== false;
      if (payload.party) {
        localStorage.setItem("e01_cast",JSON.stringify(payload.party));
        webappFrame.contentWindow?.postMessage({type:"party", party:payload.party, motion:payload.motion},location.origin);
      }
      if (currentWebappUrl !== payload.url) {
        currentWebappUrl = payload.url;
        const targetUrl = payload.url;
        webappLoading = true;
        pendingOpPayload = payload;
        webappFrame.classList.remove("visible");
        webappFrame.onload = () => {
          if (currentWebappUrl !== targetUrl) return;
          webappLoading = false;
          const latest = pendingOpPayload;
          pendingOpPayload = null;
          webappFrame.classList.add("visible");
          if (latest) {
            if (latest.ver4) forwardOpCommand({ command: "frame", cue: latest.opCue });
            else if (!bc) forwardOpCommand({ command: "cue", cue: latest.opCue, silent: true });
          }
        };
        webappFrame.src = payload.url+"?cue="+(payload.opCue||0)+(payload.motion === false ? "&motion=0" : "");
      } else if (webappLoading) {
        pendingOpPayload = payload;
      } else {
        if (payload.ver4) forwardOpCommand({command:"frame", cue:payload.opCue});
        else if(!bc)forwardOpCommand({command:"cue",cue:payload.opCue,silent:true});
        webappFrame.classList.add("visible");
      }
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
  const viewer = crypto.randomUUID?.() || Date.now() + ":" + Math.random();
  function presence(type) {
    const payload = {type, viewer, at:Date.now()};
    if (bc) bc.postMessage(payload);
    else localStorage.setItem(type === "projector-ready" ? "e01_ready" : "e01_pong", JSON.stringify(payload));
  }
  if (typeof BroadcastChannel !== "undefined") {
    bc = new BroadcastChannel(CHANNEL_NAME);
    bc.onmessage = (ev) => {
      const data = ev.data;
      if (!data) return;
      if (data.type === "set-state") applyState(data.payload);
      else if (data.type === "op-command") forwardOpCommand(data.payload);
      else if (data.type === "film-command") handleFilmCommand(data.payload);
      else if (data.type === "ping") presence("pong");
    };
  }

  window.addEventListener("storage", (ev) => {
    if (ev.key === 'e01_ping' && !bc) presence('pong');
    // Don't apply a late storage copy after the channel has already delivered this shot.
    if (!bc && ev.key === "e01_film_command" && ev.newValue) {
      try { handleFilmCommand(JSON.parse(ev.newValue)); } catch (_) {}
    }
    if (!bc && ev.key === STORAGE_KEY && ev.newValue) {
      try { applyState(JSON.parse(ev.newValue)); } catch (_) {}
    }
  });

  // Non-interactive coordination hook for A10 handoff (#276 S5) and diagnostic verification.
  window.RuosuenLivingLake = Object.freeze({
    getState: () => ({ ...showMotion.getState(), filmVideoActive: Boolean(handoffActiveSrc) }),
    beginHandoff: durationMs => showMotion.beginVideoHandoff(durationMs),
    completeHandoff: () => showMotion.completeVideoHandoff(),
    cancelHandoff: () => showMotion.cancelVideoHandoff(),
    playHandoffVideo: (src, opts) => startHandoffVideo(src, opts),
    stopHandoffVideo: opts => stopHandoffVideo(opts),
    triggerAfterglow: () => showMotion.triggerAfterglow(),
    _setClockOffsetForTest: opts => showMotion._setClockOffsetForTest(opts)
  });

  // Start black until the current DM replies. Do not replay an abandoned table.
  presence('projector-ready');
  addEventListener('pagehide',()=>{
    stopHandoffVideo({ smooth: false, restoreLake: false });
    stopFilmVideo();
    ships.stop();
    descent.stop();
    presence('projector-closed');
  });
})();
