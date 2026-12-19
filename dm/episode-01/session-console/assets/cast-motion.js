// The conversation sprites use the same transparent, silent models as the
// opening. Keep the still in place until this particular frame is ready.
const expressions = {
  bell_normal:"通常", bell_rush:"困り", bell_smile:"笑顔",
  tucker_normal:"通常", tucker_talk:"にこ"
};
const actors = new WeakMap();
let canAnimate;

// The embedded models require WebGL 2. Probe once, on the first animated
// entrance, so a projector without it never loads either model.
function supportsModels() {
  if (canAnimate === undefined) {
    const gl = document.createElement("canvas").getContext("webgl2", { antialias: true });
    canAnimate = !!gl && !gl.isContextLost();
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return canAnimate;
}

export function stopActor(img) {
  const actor = actors.get(img);
  if (!actor) return;
  actors.delete(img);
  clearTimeout(actor.timer);
  actor.frame.remove();
  img.classList.remove("rigged");
}

function direct(actor, person) {
  const {frame} = actor;
  const model = frame.contentWindow;
  const expression = expressions[person.face] || "通常";
  // Reset all voiced parameters. The DM is talking in the room. No microphone.
  if (actor.expression !== expression) {
    model.__cue("expr:" + expression);
    model.__param("mouthOpen", 0);
    actor.expression = expression;
  }
  const pose = person.pose;
  if (actor.pose !== pose && model.__handCan?.(pose)) {
    model.__cue("hand:" + pose);
    actor.pose = pose;
  }
  const side = ({left:.5,right:-.5,center:0})[person.position] * (person.flip ? -1 : 1);
  if (actor.side !== side) {
    model.dispatchEvent(new model.PointerEvent("pointermove", {
      clientX: (side+1)/2 * model.innerWidth, clientY: model.innerHeight/2
    }));
    actor.side = side;
  }
}

function mount(img, id) {
  const frame = document.createElement("iframe");
  frame.className = "live-actor";
  frame.dataset.actor = id;
  frame.tabIndex = -1;
  frame.inert = true;
  frame.setAttribute("aria-hidden","true");
  frame.setAttribute("allow", "camera 'none'; microphone 'none'; autoplay 'none'");
  const actor = {frame, ready:false};
  actors.set(img,actor);
  const deadline = performance.now() + 12000;
  const check = () => {
    if (actors.get(img) !== actor || !img.isConnected) return;
    try {
      const model = frame.contentWindow;
      const loading = model?.__loading;
      if (loading?.err) return stopActor(img);
      if (model?.__ready && loading?.n === loading?.total && typeof model.__cue === "function") {
        model.document.getElementById("view")?.addEventListener("webglcontextlost", () => {
          if (actors.get(img) === actor) stopActor(img);
        }, {once:true});
        direct(actor, actor.person);
        // Give the ready model a paint before hiding the fallback. A stale load
        // can never replace an actor after a new plate or blackout.
        actor.timer = setTimeout(() => {
          if (actors.get(img) !== actor || !img.isConnected) return;
          actor.ready = true;
          syncActor(img,actor.person,actor.speaking);
        },120);
        return;
      }
    } catch { return stopActor(img); }
    if (performance.now() > deadline) return stopActor(img);
    actor.timer = setTimeout(check,100);
  };
  // Tucker's cuffs are lower than Bell's. Frame the extended palm as well as
  // the face, even when the audience is watching from a short 16:9 display.
  frame.src = "/k2d/index.html?model=ruosuen_" + id +
    "&rig=knee&idleMouth=0&ui=0&bg=transparent" +
    (id === "bell" ? "&zoom=0.7" : "&cy=1190&zoom=0.575");
  img.after(frame);
  actor.timer = setTimeout(check,100);
  return actor;
}

export function syncActor(img, person, speaking) {
  if (!person.pose || !["bell","tucker"].includes(person.id) || !supportsModels()) return stopActor(img);
  const actor = actors.get(img) || mount(img,person.id);
  actor.person = person;
  actor.speaking = speaking;
  const {frame} = actor;
  frame.dataset.position = person.position;
  frame.dataset.flip = String(person.flip);
  frame.classList.toggle("speaker", speaking);
  if (!actor.ready) return;
  try { direct(actor,person); } catch { return stopActor(img); }
  frame.classList.add("on-stage");
  img.classList.add("rigged");
}
