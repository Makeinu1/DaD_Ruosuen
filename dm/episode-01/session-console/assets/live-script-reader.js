// DM only. No session state, history, audio, or projector dependencies.
function element(name, className, text) {
  const node = document.createElement(name);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function button(id, label) {
  const node = element('button', '', label);
  node.type = 'button';
  node.id = id;
  return node;
}

function passages(parent, script) {
  if (script.note) parent.append(element('div', 'lsr-note', 'DM　' + script.note));
  for (const { speaker, text, tag } of script.paragraphs) {
    const part = element('div', 'lsr-part');
    const cue = element('div', 'lsr-speaker', speaker || '情景');
    if (tag) cue.append(element('small', '', tag));
    part.append(cue, element('p', '', text));
    parent.append(part);
  }
  if (script.pause) parent.append(element('div', 'lsr-pause', 'DM　' + script.pause));
}

export function createScriptReader() {
  const trigger = button('liveScriptTrigger');
  const panel = element('aside');
  const heading = element('h2');
  const exit = button('liveScriptClose', '閉じる　Esc');
  const pop = button("liveScriptWindow", "別窓で読む ↗");
  const status = element("span", "lsr-status");
  status.setAttribute("role", "status");
  const header = element('div', 'lsr-head');
  const body = element('div');
  panel.id = 'liveScriptReader';
  heading.id = 'liveScriptTitle';
  body.id = 'liveScriptBody';
  body.tabIndex = 0;
  body.setAttribute('role', 'region');
  body.setAttribute('aria-label', '台本を読む');
  header.append(heading, pop, exit);
  panel.append(header, status, body);
  panel.setAttribute('aria-labelledby', heading.id);
  trigger.setAttribute('aria-controls', panel.id);
  trigger.setAttribute('aria-expanded', 'false');
  panel.hidden = true;

  let script, workspace, covered, editor;
  const isOpen = () => !panel.hidden;
  const observer = new ResizeObserver(layout);

  function layout() {
    if (!isOpen()) return;
    // Mirror the console's actual work area, excluding both live control rails.
    const beside = matchMedia('(min-width: 921px)').matches;
    const reference = workspace.querySelector('.stage-reference');
    const single = workspace.querySelector('.stage-single');
    single?.classList.toggle('lsr-beside', beside);
    const area = workspace.getBoundingClientRect();
    const left = beside && (reference || single)?.getBoundingClientRect();
    const edge = left ? (reference ? left.left : left.right) : area.left;
    Object.assign(panel.style, {
      top: area.top + 'px', height: area.height + 'px',
      left: edge + 'px', width: (area.right - edge) + 'px',
    });
    const under = beside ? reference : workspace;
    if (covered !== under) {
      if (covered) covered.inert = false;
      covered = under && !under.inert ? under : null;
      if (covered) {
        if (covered.contains(document.activeElement)) exit.focus({preventScroll: true});
        covered.inert = true;
      }
    }
  }

  function close({restore = true} = {}) {
    if (!isOpen()) return;
    observer.disconnect();
    panel.hidden = true;
    if (covered) covered.inert = false;
    covered = null;
    workspace.querySelector('.lsr-beside')?.classList.remove('lsr-beside');
    trigger.setAttribute('aria-expanded', 'false');
    if (restore) {
      const target = editor?.isConnected ? editor : trigger;
      target.focus({preventScroll: true});
      const rect = target.getBoundingClientRect();
      const area = workspace.getBoundingClientRect();
      if (rect.bottom <= area.top || rect.top >= area.bottom)
        target.scrollIntoView({block: 'nearest'});
    }
    editor = null;
    body.replaceChildren();
  }

  // The popup is a DM-only document: no controller, audio, localStorage or projector channel.
  let popup = null, popupId, popupSize = 22;
  function pageContent(data) {
    const content = element('div', 'lsr-page');
    passages(content, data);
    if (data.more?.paragraphs?.length) {
      const more = element('details');
      more.className = 'lsr-more';
      more.append(element('summary', '', data.more.label || '会話が続いたら'));
      passages(more, data.more);
      content.append(more);
      more.addEventListener('toggle', () => {
        if (more.open) more.scrollIntoView({block: 'nearest'});
      });
    }
    return content;
  }
  function updatePopup(data) {
    if (!popup || popup.closed) { popup = null; return; }
    // A presenter may navigate or close this auxiliary window without touching the controller.
    let doc;
    try { doc = popup.document; } catch { popup = null; return; }
    if (!doc || !doc.body.classList.contains('lsr-detached')) { popup = null; return; }
    const id = data?.id || '';
    if (popupId === id) return; // preserve the reader's scroll position on unrelated DM updates
    popupId = id;
    doc.querySelector('h1').textContent = data?.title || '台本は待機中';
    doc.querySelector('main').replaceChildren(data ? pageContent(data) : element('p', '', 'この場面で読む台本はありません。'));
    doc.querySelector('main').scrollTop = 0;
  }
  pop.onclick = () => {
    if (!popup || popup.closed) {
      popup = window.open('about:blank', '_blank', 'popup,width=760,height=780');
      if (!popup) { status.textContent = '別窓を開けません。ここでそのまま台本を読めます。'; return; }
      popup.opener = null;
      const doc = popup.document;
      doc.title = 'DM専用 ｜ ルオスエン読み上げ台本';
      doc.documentElement.lang = 'ja';
      const css = doc.createElement('link');
      css.rel = 'stylesheet'; css.href = new URL('./live-script-reader.css', import.meta.url).href;
      doc.head.append(css);
      doc.body.className = 'lsr-detached';
      const head = doc.createElement('header');
      const title = doc.createElement('h1');
      const size = element('button', '', '文字を大きく');
      size.type = 'button';
      size.onclick = () => { popupSize = popupSize === 22 ? 28 : 22; doc.body.style.setProperty('--read-size', popupSize + 'px'); size.textContent = popupSize === 22 ? '文字を大きく' : '標準の文字'; };
      const finish = element('button', '', '別窓を閉じる');
      finish.onclick = () => popup?.close();
      const main = doc.createElement('main');
      main.tabIndex = 0;
      const meta = doc.createElement('meta'); meta.name = 'viewport'; meta.content = 'width=device-width, initial-scale=1'; doc.head.append(meta);
      doc.body.style.setProperty('--read-size', popupSize + 'px');
      size.textContent = popupSize === 22 ? '文字を大きく' : '標準の文字';
      head.append(title, size, finish);
      doc.body.append(head, main);
      doc.addEventListener('keydown', event => { if (event.key === 'Escape' && !event.isComposing) popup?.close(); });
      popupId = undefined;
    }
    status.textContent = '';
    updatePopup(script);
    popup?.focus();
    close();
  };
  window.addEventListener('pagehide', () => { popup?.close(); popup = null; });
  function open() {
    status.textContent = '';
    const content = pageContent(script);
    const more = content.querySelector('.lsr-more');
    if (more) more.id = 'liveScriptMore';
    heading.textContent = script.title + '　／　読み上げ';
    body.replaceChildren(content);
    body.scrollTop = 0;
    panel.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    layout();
    observer.observe(workspace);
    exit.focus({preventScroll: true});
  }

  // A pointer press otherwise replaces the focused, uncommitted editor with the launcher.
  trigger.addEventListener('pointerdown', () => {
    if (!isOpen()) editor = document.activeElement?.closest('input, textarea, select');
  });
  trigger.addEventListener('click', () => isOpen() ? close() : open());
  exit.addEventListener('click', () => close());
  function keys(event) {
    // Keep the console's Tab=overview, Space=next, arrows, and Esc=stop out of reading.
    if (!event.repeat && !event.isComposing && event.keyCode !== 229 &&
        !event.ctrlKey && !event.metaKey && !event.altKey && /^[bmd]$/i.test(event.key)) return;
    event.stopPropagation();
    if (event.isComposing || event.keyCode === 229 || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'Escape' && isOpen()) {
      event.preventDefault();
      close();
    } else if (event.key === 'Tab' && isOpen()) {
      const last = body.querySelector('summary') || body;
      if (event.target === trigger || (event.shiftKey ? event.target === pop : event.target === last)) {
        event.preventDefault();
        (event.shiftKey ? last : pop).focus();
      }
    } else if (event.repeat && ['Enter', ' '].includes(event.key) && event.target !== body) {
      event.preventDefault();
    }
  }
  trigger.addEventListener('keydown', keys);
  panel.addEventListener('keydown', keys);

  // Called after workspace renders. A new beat never opens a script on its own.
  function mount(host, data) {
    updatePopup(data);
    const ws = host?.closest('#workspace');
    if (!ws || !data?.paragraphs?.length || script?.id !== data.id || ws !== workspace) {
      close({restore: false});
      trigger.remove();
      panel.remove();
      script = null;
      if (!ws || !data?.paragraphs?.length) return;
    }
    script = data;
    workspace = ws;
    // The encounter heading already contains the full name.
    trigger.textContent = host.classList.contains('d100-result-title') ? '台本 ›' : data.label + '　台本 ›';
    if (trigger.parentNode !== host) host.append(trigger);
    if (!panel.isConnected) workspace.after(panel);
    layout();
  }

  return { mount, close, isOpen };
}

// A compact score on the DM's desk. Conditional lines stay exactly where
// they belong in the exchange, behind one disclosure per consecutive group.
export function playbackScript(script) {
  const section = element("section", "playback-script");
  section.setAttribute("aria-label", "今読む台本");
  const head = element("div", "playback-head");
  head.append(element("h2", "", script.title));
  section.append(head);
  if (script.note) section.append(element("div", "playback-note", script.note));
  let group, lastTag;
  for (const {speaker, text, tag, direction} of script.paragraphs) {
    const optional = direction ? "" : tag;
    if (optional && lastTag !== optional) {
      group = element("details", "playback-option");
      group.append(element("summary", "", tag));
      section.append(group);
    }
    const line = element("div", "playback-line");
    const name = element("b", "", speaker);
    if (direction) name.append(element("small", "", tag));
    line.append(name, element("p", "", text));
    (optional ? group : section).append(line);
    lastTag = optional;
  }
  if (script.pause) section.append(element("div", "lsr-pause", "DM　" + script.pause));
  return section;
}
