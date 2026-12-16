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
  const header = element('div', 'lsr-head');
  const body = element('div');
  panel.id = 'liveScriptReader';
  heading.id = 'liveScriptTitle';
  body.id = 'liveScriptBody';
  body.tabIndex = 0;
  body.setAttribute('role', 'region');
  body.setAttribute('aria-label', '台本を読む');
  header.append(heading, exit);
  panel.append(header, body);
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

  function open() {
    const content = element('div', 'lsr-page');
    heading.textContent = script.title + '　／　読み上げ';
    passages(content, script);
    if (script.more?.paragraphs?.length) {
      const more = element('details');
      more.id = 'liveScriptMore';
      more.append(element('summary', '', script.more.label || '会話が続いたら'));
      passages(more, script.more);
      more.addEventListener('toggle', () => {
        if (more.open) more.scrollIntoView({block: 'nearest'});
      });
      content.append(more);
    }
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
      if (event.target === trigger || (event.shiftKey ? event.target === exit : event.target === last)) {
        event.preventDefault();
        (event.shiftKey ? last : exit).focus();
      }
    } else if (event.repeat && ['Enter', ' '].includes(event.key) && event.target !== body) {
      event.preventDefault();
    }
  }
  trigger.addEventListener('keydown', keys);
  panel.addEventListener('keydown', keys);

  // Called after workspace renders. A new beat never opens a script on its own.
  function mount(host, data) {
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
    trigger.textContent = data.label + '　台本 ›';
    if (trigger.parentNode !== host) host.append(trigger);
    if (!panel.isConnected) workspace.after(panel);
    layout();
  }

  return { mount, close, isOpen };
}
