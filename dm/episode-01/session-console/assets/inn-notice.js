// Only the bright central commission comes down. The other notices stay put.
export function setNotice(plane, image) {
  const old = plane.querySelector(".taken-slip");
  if (!image) { old?.remove(); return; }
  if (old) return;
  const paper = document.createElement("canvas");
  paper.width = 57; paper.height = 72;
  paper.className = "taken-slip";
  paper.style.cssText = `position:absolute;left:${28000/1672}%;top:${35300/941}%;width:${5700/1672}%;height:${7200/941}%`;
  const g = paper.getContext("2d");
  g.translate(-280, -353);
  g.clip(new Path2D("M281 353L335 361L336 423L282 422Z"));
  // Sample exposed vertical boards on the same wall, behind and below the notices.
  g.drawImage(image, 350, 454, 26, 50, 280, 353, 29, 72);
  g.drawImage(image, 350, 451, 26, 51, 309, 353, 28, 72);
  plane.append(paper);
}
