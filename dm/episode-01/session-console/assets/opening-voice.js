// A manual line lives only in the DM window. Never store or replay a play request.
const lines = {
  1: ["女神の語り（宿へ）", "01"],
  6: ["タッカー", "06"],
  7: ["ベル", "07"],
  8: ["タッカー", "08"],
  9: ["ベル", "09"],
  10: ["タッカー → ベル", "10", "10b"]
};

let current = null;
let bellAt = 0;
function label() {
  const button = document.getElementById("playLine");
  if (button) button.textContent = current ? "■ 声を止める" : button.dataset.play;
}

export function stopLine(completed = false) {
  if (!current) return;
  const { audio, timer, cue, caption } = current;
  current = null;
  clearTimeout(timer);
  audio.onended = audio.onerror = audio.onplaying = null;
  audio.pause();
  if (cue === 10 && completed !== true) caption("");
  label();
}
window.addEventListener("pagehide", stopLine);

export function changeLine(cue, motion, silent) {
  stopLine();
  // Footfalls and door chime precede Bell's entrance. Skip the wait on a silent seek.
  bellAt = cue === 7 && motion && !silent ? performance.now() + 1420 : 0;
}

export function voiceButton(host, cue, files, muted, caption, notify) {
  if (!lines[cue]) return;
  const [name, ...keys] = lines[cue];
  const button = document.createElement("button");
  button.type = "button";
  button.id = "playLine";
  button.className = "btn-sub";
  const missing = keys.some(k => !files?.[k]);
  button.disabled = missing;
  button.dataset.play = missing ? "音声未配置（DM読み）" : "▶ " + name;
  host.prepend(button);
  label();
  button.onclick = () => {
    if (current) { stopLine(); return; }
    if (muted()) { notify("消音中です。解除してから再生してください"); return; }
    const audio = new Audio();
    const run = current = { cue, audio, caption };
    label();
    function fail() {
      if (current !== run) return;
      stopLine();
      notify("音声を再生できません。台詞を読み上げてください");
    }
    function play(index) {
      if (current !== run) return;
      const key = keys[index];
      audio.onplaying = () => { if (current === run && cue === 10) caption(key); };
      audio.onended = () => {
        if (current !== run) return;
        if (keys[index + 1]) play(index + 1);
        else stopLine(true);
      };
      audio.onerror = fail;
      audio.src = files[key];
      audio.play().catch(fail);
    }
    const wait = bellAt - performance.now();
    if (wait > 0) run.timer = setTimeout(() => play(0), wait);
    else play(0);
  };
}
