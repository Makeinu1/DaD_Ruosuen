import { windDrum } from "./home-gear.js";
// HOME retains its original A2 cage over 023. Only the rock face is temporary.
// No scene changes or sounds are scheduled on the projector.
export const DESCENT_MS = 4400;
export const REVEAL_MS = 2800;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const W = 540, H = 304;
export const onLift = image => image.classList.contains('visible') && image.naturalWidth > 0 &&
  image.src.endsWith('/E01-ST-003-r01.webp');

// Pixel coordinates on the 003 A2 plate. The cage, passengers and handrail
// stay still; only the shaft behind them travels upwards.
// Extend the rock behind the people and below the rail using only bare stone
// from 003. Bake once: the cuts in the strata and their silhouette must share
// a single translation. Sampling the whole plate would drag a second cage up.
function rockFace(plate) {
  const rock = layer("shaft", W*2, 584*2);
  const ctx = rock.getContext("2d");
  if (!ctx) return null;
  ctx.scale(2,2);
  const lip = new Path2D(`M-22 -16H562V524L505 539 493 538 489 543 461 549
    464 555 430 567 422 563 410 565 395 551 399 544 381 551 365 546
    342 542 351 534 326 542 321 540 286 552 271 551 268 555 246 560
    217 571 210 565 220 557 197 561 192 555 178 554 163 540 171 536
    158 535 146 525 132 530 117 524 90 536 76 534 41 550 -22 561Z`);
  ctx.clip(lip);
  // The lower course continues behind the handrail. 003's centre is free of machinery.
  ctx.save();
  ctx.translate(W,584);
  ctx.rotate(Math.PI);
  ctx.drawImage(plate,410,81,986,638,0,0,W,584);
  ctx.restore();
  // Keep the lower course in the shadow of the rail on the first frame.
  const shadow = ctx.createLinearGradient(0,196,0,405);
  shadow.addColorStop(0,"#102236c7");
  shadow.addColorStop(1,"#10223600");
  ctx.fillStyle = shadow;
  ctx.fillRect(0,0,W,584);
  const top = layer("stone", W*2, 480);
  const surface = top.getContext("2d");
  if (!surface) return null;
  surface.scale(2,2);
  surface.drawImage(plate,0,0,W,H);
  surface.globalCompositeOperation = "destination-in";
  const across = surface.createLinearGradient(0,0,W,0);
  for (const [x,a] of [[0,0],[75,0],[116,1],[420,1],[455,0],[540,0]]) {
    across.addColorStop(x/W, `rgba(0,0,0,${a})`);
  }
  surface.fillStyle = across;
  surface.fillRect(0,0,W,240);
  const down = surface.createLinearGradient(0,174,0,237);
  down.addColorStop(0,"black");
  down.addColorStop(1,"transparent");
  surface.fillStyle = down;
  surface.fillRect(0,0,W,240);
  ctx.drawImage(top,0,0,W,240);
  // A narrow underside catches the cool light only on projecting facets.
  ctx.translate(-12,-6);
  const ledge = new Path2D(lip);
  ledge.rect(-35,-28,620,650);
  ctx.fillStyle = "#07132279";
  ctx.fill(ledge, "evenodd");
  ctx.translate(7,4);
  ctx.fillStyle = "#a4dbf04a";
  ctx.fill(ledge, "evenodd");
  return rock;
}

let _beamGlowSprite = null;
function getBeamGlowSprite() {
  if (_beamGlowSprite) return _beamGlowSprite;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const gctx = c.getContext("2d");
  if (gctx) {
    const glow = gctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    glow.addColorStop(0, "#ffab58af");
    glow.addColorStop(1, "#ee883500");
    gctx.fillStyle = glow;
    gctx.fillRect(0, 0, 64, 64);
  }
  _beamGlowSprite = c;
  return c;
}

function beam(ctx, y) {
  const height = 14;
  ctx.save();
  ctx.translate(0, Math.round(y));
  ctx.fillStyle = "#131e2b";
  ctx.fillRect(0, 0, W, height);
  ctx.fillStyle = "#465566";
  ctx.fillRect(0, 0, W, 2);
  ctx.fillStyle = "#293746";
  ctx.fillRect(0, 4, W, height - 7);
  for (let x = 10; x < W; x += 54) {
    ctx.fillStyle = "#182430";
    ctx.fillRect(x, 1, 8, height - 2);
    ctx.fillStyle = "#72808a";
    ctx.fillRect(x + 2, 3, 3, 2);
    ctx.fillRect(x + 2, height - 5, 3, 2);
  }
  ctx.translate(176, 7);
  ctx.drawImage(getBeamGlowSprite(), -32, -32, 64, 64);
  ctx.fillStyle = "#e59747";
  ctx.fillRect(-6, -9, 12, 18);
  ctx.fillStyle = "#fff2bc";
  ctx.fillRect(-4, -7, 8, 14);
  ctx.restore();
}

// Coordinates on the 1672 × 941 A2 plate, not a viewport rectangle. Work
// around the actual silhouettes, including each gap below the handrail.
function opening() {
  const path = new Path2D(`
    M138 0 H1641 V83 L1615 95 V561
    L1605 559 1602 553 1595 557 1590 562 1584 562 1578 567 1562 565
    1552 550 1535 549 1539 543 1553 543 1557 533 1564 530 1566 525 1572 524
    1572 516 1581 511 1585 503 1591 503 1594 483 1589 463 1577 449 1563 442
    1548 437 1531 441 1521 449 1513 446 1501 445 1505 454 1514 459 1506 461
    1492 467 1504 472 1515 470 1506 481 1494 482 1487 491 1472 497 1451 505
    1429 524 1419 548 1416 574 1419 603 1422 611 1430 618 1430 630 1439 641
    1439 649 1428 654 1421 670 1418 694 1422 702 1418 718 1413 730 1410 755
    1404 761 1405 772 H1307 V765 H1296 Q1312 751 1297 741 Q1285 734 1278 744
    Q1270 754 1283 766 H1272 V772 H917 V766 H906 Q919 750 907 741 Q895 734 887 745
    Q880 757 892 766 H882 V772 H531 V766 H520 Q533 750 522 742 Q510 733 502 744
    Q493 756 506 766 H496 V773 H417 L410 763 403 762 401 756 390 751 382 752 375 746
    360 737 353 728 344 725 342 717 331 710 330 697 322 693 316 674 323 668
    325 659 313 642 306 636 299 616 286 600 284 585 273 579 260 575 253 562
    240 553 230 548 235 532 234 521 241 507 247 515 245 504 253 503 245 494
    254 499 247 484 256 486 240 468 252 468 240 459 221 455 230 453 210 449
    217 442 195 451 183 445 176 450 159 449 168 456 150 462 159 462 145 473
    152 470 142 486 133 498 142 495 136 507 143 502 139 517 146 514 145 529
    151 523 160 537 168 543 151 546 135 552 129 561 V139 L138 124 Z
    M289 793 H500 V916 H334 L327 889 321 879 310 847 Z
    M530 793 H886 V916 H530 Z
    M915 793 H1276 V916 H915 Z
    M1306 793 H1393 L1388 808 1380 818 1385 838 1378 916 H1306 Z
    M1418 916 L1423 857 1440 842 1458 824 1458 875 1439 884 1439 916 Z`);
  for (const x of [166, 1578]) {
    path.addPath(new Path2D(`M-4 0 H4 L6 19 12 24 12 40 7 44 13 53 13 61
      6 72 14 80 14 93 8 97 16 103 17 113 32 122 43 133 44 140 38 145
      38 199 43 205 39 218 16 225 11 235 6 236 4 246 -4 246 -8 236
      -15 231 -16 225 -40 217 -42 202 -37 198 -37 145 -42 138 -40 132
      -22 117 -15 109 -16 102 -7 96 -13 90 -14 78 -6 70 -12 60 -12 50
      -6 43 -13 36 -12 25 -5 19 Z`), new DOMMatrix().translate(x,0));
    for (const y of [31,55,85]) {
      // Leave the vertical return link running through the ring.
      for (const sign of [-1,1]) {
        path.moveTo(x+sign*2,y-8);
        path.quadraticCurveTo(x+sign*15,y,x+sign*2,y+8);
        path.closePath();
      }
    }
  }
  return path;
}

function cutCage(ctx, plate) {
  ctx.drawImage(plate, 0, 0);
  ctx.save();
  ctx.clip(opening(), "evenodd");
  ctx.clearRect(0, 0, 1672, 941);
  // Keep the edge of the original warm pool of light on the cold air.
  for (const x of [166,1578]) {
    const light = ctx.createRadialGradient(x,170,30,x,170,121);
    light.addColorStop(0, "#ffad592d");
    light.addColorStop(1, "#ffc98100");
    ctx.fillStyle = light;
    ctx.fillRect(x-121,49,242,242);
  }
  ctx.restore();
  ctx.canvas.dataset.ready = "true";
}

// Scroll the painted fibres upwards by their measured local pitch. Crossfade
// neighbouring turns instead of stretching a line, moving a post or moving a lamp.
function ropes(ctx, plate, progress, linear = false) {
  const turns = linear ? progress : 8 * progress ** 2 * (3 - 2 * progress);
  windDrum(ctx, turns);
  const phase = turns % 1;
  for (const [x,y,width,height,pitch] of [[94,138,21,259,23],[1644,56,23,476,25]]) {
    const offset = Math.round(phase * pitch);
    ctx.drawImage(plate,x,y+offset,width,height,x,y,width,height);
    ctx.globalAlpha = phase;
    ctx.drawImage(plate,x,y+offset-pitch,width,height,x,y,width,height);
    ctx.globalAlpha = 1;
  }
}

function layer(id, width, height) {
  const el = document.createElement("canvas");
  el.className = "living-canvas";
  el.id = id;
  el.width = width;
  el.height = height;
  return el;
}

export function homeDescent(frame) {
  let raf, wall, cage, plate, lastStart = 0, revealStart = 0, looping = false;
  function settle() {
    cancelAnimationFrame(raf);
    looping = false;
    revealStart = 0;
    if (wall) {
      wall.remove();
      if (cage && plate) ropes(cage.getContext("2d"), plate, 1);
      wall = null;
    }
  }
  function clearReleaseCamera() {
    const plane = frame.closest("#stillPlane");
    if (plane && plane.dataset.camera === "release") delete plane.dataset.camera;
  }
  function stop() {
    settle();
    clearReleaseCamera();
    cage?.remove();
    cage = plate = null;
  }
  function update(payload, source) {
    if (!payload.homeFrame || payload.mediaId !== "E01-ST-023") return stop();
    const start = payload.motion && !reducedMotion.matches && payload.descentAt;
    const wantsLoop = Boolean(payload.descending && start && !reducedMotion.matches);
    // If currently looping and DM clicked "視界が開ける" (descending turned false), begin smooth reveal.
    if (looping && !wantsLoop && wall && !revealStart) {
      revealStart = performance.now();
      const plane = frame.closest("#stillPlane");
      if (plane) {
        delete plane.dataset.camera;
        void plane.offsetWidth;
        plane.dataset.camera = "release";
      }
      return;
    }
    if (start && start === lastStart && (looping || revealStart)) return;
    settle();
    if (cage) return;
    cage = layer("homeAperture", 1672, 941);
    const rim = cage.getContext("2d");
    if (!rim) return stop();
    frame.append(cage);
    if (!onLift(source)) {
      rim.fillRect(0, 0, cage.width, cage.height);
      const image = plate = new Image();
      image.onload = () => { if (plate === image) cutCage(rim, image); };
      image.onerror = () => { if (plate === image) stop(); };
      image.src = payload.homeFrame;
      return;
    }
    plate = source;
    cutCage(rim, plate);
    if (!start || document.hidden || Date.now() - start > 500) return;
    lastStart = start;
    const rock = rockFace(plate);
    if (!rock) return;
    wall = layer("homeDescent", W * 2, H * 2);
    const ctx = wall.getContext("2d");
    if (!ctx) return settle();
    frame.insertBefore(wall, cage);
    ctx.scale(2, 2);
    looping = wantsLoop;
    // Build a full-height stone tile without the bottom lip for seamless shaft looping.
    const shaftTile = layer("shaftTile", W * 2, H * 2);
    const tileCtx = shaftTile.getContext("2d");
    if (tileCtx) {
      tileCtx.scale(2, 2);
      tileCtx.drawImage(rock, 0, 0, W * 2, H * 2, 0, 0, W, H);
    }
    const entered = performance.now();
    let lastNow = entered;
    let scrollY = 0;
    let ropeTurns = 0;
    function draw() {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;
      const elapsed = Math.max(0, (now - entered) / 1000);
      if (reducedMotion.matches) return settle();
      let revealK = 0;
      if (revealStart) {
        revealK = Math.min(1, (now - revealStart) / REVEAL_MS);
        if (revealK >= 1) return settle();
      }
      const speed = revealStart ? Math.max(0.2, 1 - revealK * 0.8) : 1;
      scrollY += dt * 135 * speed;
      ropeTurns += dt * 2.4 * speed;
      ropes(rim, plate, ropeTurns, true);
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      const tileOff = Math.round((scrollY % H) * 2) / 2;
      const blend = revealStart ? Math.min(1, (now - revealStart) / 280) : 0;
      if (!revealStart) {
        // Continuous shaft descent: seamless rock tile scrolling upward
        if (tileCtx) {
          ctx.drawImage(shaftTile, 0, -tileOff, W, H);
          ctx.drawImage(shaftTile, 0, H - tileOff, W, H);
        } else {
          ctx.drawImage(rock, 0, 0, W, 584);
        }
        const u = Math.min(1, elapsed / 0.46);
        if (u < 1) {
          ctx.globalAlpha = 1 - u * u * (3 - 2 * u);
          ctx.drawImage(plate, 0, 0, W, H);
          ctx.globalAlpha = 1;
        }
      } else {
        // Physical cavern reveal: crossfade briefly from scrolling tile into the rock lip,
        // then lift the jagged rock lip upward out of frame over REVEAL_MS.
        const ease = revealK * revealK * (3 - 2 * revealK);
        const lift = Math.round(584 * ease * 2) / 2;
        if (blend < 1 && tileCtx) {
          ctx.drawImage(shaftTile, 0, -tileOff, W, H);
          ctx.drawImage(shaftTile, 0, H - tileOff, W, H);
          ctx.globalAlpha = blend;
          ctx.drawImage(rock, 0, -lift, W, 584);
          ctx.globalAlpha = 1;
        } else {
          ctx.drawImage(rock, 0, -lift, W, 584);
        }
      }
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = `rgba(7,18,33,${Math.min(.42, elapsed * .14)})`;
      ctx.fillRect(0, 0, W, H);
      // Crossbeams belong to the looping shaft. Fade them with its tile so
      // they cannot slide through the opening at a different speed to the lip.
      if (blend < 1) {
        const travel = scrollY * 1.45;
        const b1 = ((264 - travel) % 420 + 420) % 420 - 60;
        const b2 = ((474 - travel) % 420 + 420) % 420 - 60;
        ctx.globalAlpha = 1 - blend;
        beam(ctx, b1);
        ctx.globalAlpha *= .58;
        ctx.transform(1, -.035, 0, .68, 0, 10);
        beam(ctx, b2 / .68);
      }
      ctx.restore();
      raf = requestAnimationFrame(draw);
    }
    draw();
  }
  return { update, stop };
}
