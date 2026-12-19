// Both uses of 002 share the approved A2 plate; only the opening advances the first guest beat.
// Coordinates are in the 1672×941 painting, including the elbow and neck pivots.
export function innGuests(plane, opening = false) {
  // Only the crop x=500..1150, y=400..580 is allocated; it follows the plate zoom.
  const layer = document.createElement("canvas");
  layer.id = "innGuests";
  layer.width = 650;
  layer.height = 180;
  layer.className = "living-canvas";
  layer.style.cssText = `left:${50000 / 1672}%;top:${40000 / 941}%;width:${65000 / 1672}%;height:${18000 / 941}%`;
  const ctx = layer.getContext("2d");
  if (!ctx) return () => {};
  ctx.translate(-500, -400);
  let plate, previous = -1;

  function patch(outline, dx, dy, angle = 0, x = 0, y = 0) {
    ctx.save();
    ctx.translate(x + dx, y + dy);
    ctx.rotate(angle);
    ctx.translate(-x, -y);
    ctx.clip(new Path2D(outline));
    ctx.drawImage(plate, 0, 0);
    ctx.restore();
  }
  // Reveal a sliver of adjacent wall or sleeve behind a moving silhouette.
  function fill(outline, sx, sy, sw, sh, x, y, w, h) {
    ctx.save();
    ctx.clip(new Path2D(outline));
    ctx.drawImage(plate, sx, sy, sw, sh, x, y, w, h);
    ctx.restore();
  }

  function buckle(p) {
    // Lower the snout while the near hand reaches over the fastening.
    const head = "M1007 436L1029 442L1024 432Q1048 442 1063 466L1063 475Q1076 492 1056 496L1044 490L1031 498L1018 472L1008 462L1023 460Z";
    fill("M1007 435Q1014 436 1023 432Q1047 432 1066 463Q1076 488 1058 496L1032 496Z", 1068, 437, 26, 56, 1002, 432, 73, 65);
    patch(head, 0, p * 2, p * .105, 1023, 468);
    const hand = "M995 538L1011 530Q1022 531 1034 540L1047 545L1064 547L1074 557L1063 568L1045 563L1026 563L1000 557Z";
    fill("M1010 553L1052 549Q1069 558 1066 567Q1044 563 1017 563Z", 1028, 562, 25, 12, 1008, 550, 61, 19);
    const grip = "M1054 531L1067 528L1075 537L1091 546L1089 559L1072 563L1067 550L1058 546Z";
    fill("M1069 533L1095 542L1090 555L1067 548Z", 1092, 531, 16, 17, 1065, 527, 34, 28);
    patch(grip, 0, 0, .17 * p, 1056, 536);
    patch(hand, 4 * p, 0, -.10 * p, 1006, 546);
  }
  function tell(p) {
    const palm = "M613 511L619 499L620 491L628 481L627 490L643 479L643 489L630 502L626 511L633 517L625 531L617 526Z";
    fill("M618 492Q640 472 644 480Q647 490 628 506L630 508L620 508Z", 635, 452, 18, 29, 615, 476, 32, 33);
    patch(palm, 0, 0, -.37 * p, 619, 526);
    const head = "M551 454Q548 434 570 429L576 437Q604 430 609 453L609 460L612 467L605 479L589 475L574 468L563 474L566 457Z";
    fill("M593 462L612 458Q610 483 599 479Z", 615, 455, 13, 22, 592, 456, 22, 26);
    patch(head, p, p, -.05 * p, 576, 470);
  }
  function toast(p) {
    const head = "M675 449Q684 427 713 432L725 442L724 459L704 476L692 481L686 478L686 469L678 465L682 454Z";
    fill("M678 449L691 459L696 480L676 479Z", 662, 448, 11, 33, 674, 448, 24, 34);
    patch(head, p, -2 * p, .08 * p, 701, 474);
    const cup = "M642 505L667 504L682 509L687 515L682 531L673 531L666 526L643 525Z";
    const arm = "M677 515L694 513L711 508L728 516Q731 534 719 538L691 537L678 531Z";
    fill("M642 505Q652 502 668 504L687 510L690 525L643 525Z", 645, 480, 34, 21, 641, 502, 51, 24);
    fill("M666 525Q672 508 688 515L701 520L707 537L673 537Z", 803, 496, 22, 30, 665, 508, 44, 30);
    fill("M668 533Q683 530 705 533L710 537L663 537Z", 628, 535, 9, 6, 661, 531, 52, 7);
    patch(arm, 0, 0, .52 * p, 719, 523);
    patch(cup, 5 * p, -19 * p);
  }

  // Five 250 ms cels per gesture. One turn at a time, then let the room settle.
  return (image, seconds) => {
    if (!image || image.naturalWidth !== 1672 || image.naturalHeight !== 941) {
      layer.remove();
      plate = null;
      previous = -1;
      return;
    }
    const beat = Math.floor(seconds * 4) % 69;
    if (plate === image && beat === previous) return;
    previous = beat;
    plate = image;
    // The first shot of the inn is brief. Place the load adjustment before
    // the narration reaches the party, not in the third second of the plate.
    const i = beat >= 24 ? beat - 24 : beat >= 16 ? beat - 16 : beat - (opening ? 1 : 6);
    if (i < 0 || i > 4) { layer.hidden = true; return; }
    ctx.clearRect(500, 400, 650, 180);
    if (!layer.isConnected) plane.append(layer);
    layer.hidden = false;
    layer.dataset.actor = beat < 16 ? "dragonborn" : beat < 24 ? "elf" : "man";
    if (beat < 16) buckle([.34, .8, 1, .72, .26][i]);
    else if (beat < 24) tell([.36, 1, .65, -.18, .18][i]);
    else toast([.38, .88, 1, .74, .32][i]);
  };
}
