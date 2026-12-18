import { setPortrait } from "./portraits.js";
import { syncActor, stopActor } from "./cast-motion.js";
import { portTraffic } from "./port-traffic.js";
import { homeDescent, onLift } from "./home-descent.js";
import {stageCue} from "/paint.js";
import { caveLight } from "./cave-light.js";
import { setNotice } from "./inn-notice.js";
import { createLivingBackground } from "./living-bg.js";
import { createHdPixelStage, HD_PIXEL_MEDIA_IDS } from "./hd-pixel-living.js";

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
  const cameraRig = document.getElementById("cameraRig");
  const lightDoor = document.getElementById("lightDoor");
  const lightHearth = document.getElementById("lightHearth");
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
  const hdPixelStage = createHdPixelStage(document.getElementById("hdPixelStage"));
  let activeImage = imgA;
  let pendingImage = null;
  let currentWebappUrl = "";
  let cast = [];
  const leaving = new Map();
  let currentVideoMediaId = null;
  const missingVideoIds = new Set();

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
    setCameraTransform("");
    hdPixelStage.stop();
    setNotice(document.getElementById("stillPlane"), null);
    caveLight(null);
    showMotion(null, false);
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
    if (projCaption) {
      const text = typeof payload.caption === "string" ? payload.caption.trim() : "";
      if (projCaption.textContent !== text) projCaption.textContent = text;
      projCaption.classList.toggle("op-top", Boolean(payload.captionAtTop));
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
    const hdPixelActive = hdPixelStage.update(payload);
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
      hideImages();
      unloadWebapp();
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
        setNotice(document.getElementById("stillPlane"), payload.innClosed ? activeImage : null);
        caveLight(activeImage, payload);
        setCameraTransform(payload.cameraTransform);
        if (!loopVideo.classList.contains("visible")) showMotion(hdPixelActive ? null : payload.mediaId, !hdPixelActive && payload.motion, activeImage);
        tryAttachLoopVideo(payload.mediaId, payload.motion && payload.video);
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
        stage.style.setProperty("--ratio", nextEl.naturalWidth / nextEl.naturalHeight);
        activeImage.classList.remove("visible");
        nextEl.classList.add("visible");
        activeImage = nextEl;
        portraitLayer.style.visibility = "";
        syncCrystal(request.payload, nextEl);
        if (stage.dataset.workshop === "ensemble-pending") stage.dataset.workshop = "ensemble";
        setNotice(document.getElementById("stillPlane"), request.payload.innClosed ? nextEl : null);
        ships.update(request.payload, nextEl);
        caveLight(nextEl, request.payload);
        setCameraTransform(request.payload.cameraTransform || "");
        const hdOn = HD_PIXEL_MEDIA_IDS.has(request.payload.mediaId) && Boolean(request.payload.motion);
        showMotion(hdOn ? null : request.payload.mediaId, !hdOn && request.payload.motion, nextEl, !request.payload.homeFrame);
        tryAttachLoopVideo(request.payload.mediaId, request.payload.motion && request.payload.video);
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
      else if (data.type === "living-fx" && data.payload?.kind) triggerLightFx(data.payload.kind);
      else if (data.type === "ping") presence("pong");
    };
  }

  window.addEventListener("storage", (ev) => {
    if (ev.key === 'e01_ping' && !bc) presence('pong');
    // Don't apply a late storage copy after the channel has already delivered this shot.
    if (!bc && ev.key === STORAGE_KEY && ev.newValue) {
      try { applyState(JSON.parse(ev.newValue)); } catch (_) {}
    }
  });

  // Start black until the current DM replies. Do not replay an abandoned table.
  presence('projector-ready');
  addEventListener('pagehide',()=>{
    ships.stop();
    descent.stop();
    presence('projector-closed');
  });
})();
