(() => {
  const GAP = 8;
  const CSS = `
    :host { all: initial; }
    .box {
      --bg: #fff; --fg: #1d2329; --muted: #626c76; --line: #dfe3e8; --accent: #004990;
      position: fixed; z-index: 2147483647; box-sizing: border-box;
      width: min(340px, calc(100vw - 16px)); max-height: min(380px, calc(100vh - 16px));
      display: flex; flex-direction: column;
      background: var(--bg); color: var(--fg);
      border: 1px solid var(--line); border-radius: 10px;
      box-shadow: 0 6px 24px rgba(0, 0, 0, .18);
      font: 14px/1.5 system-ui, sans-serif; text-align: left;
    }
    .body { overflow-y: auto; overscroll-behavior: contain; padding: 12px 14px; }
    .entry + .entry { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--line); }
    .head { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; }
    .word { font-size: 18px; font-weight: 700; overflow-wrap: anywhere; }
    .pron, .pos { color: var(--muted); }
    .pos { font-style: italic; }
    ol { margin: 6px 0 0; padding-left: 20px; }
    li + li { margin-top: 4px; }
    p { margin: 0; }
    button { font: inherit; color: var(--accent); background: none; cursor: pointer; }
    .speak { display: inline-flex; padding: 4px; border: 0; border-radius: 50%; }
    .speak:hover { background: var(--line); }
    .speak.failed { color: #c62828; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .chips button { padding: 2px 10px; border: 1px solid var(--line); border-radius: 12px; }
    .foot {
      flex: none; display: flex; align-items: center; justify-content: space-between;
      padding: 6px 14px; border-top: 1px solid var(--line);
    }
    .foot a { color: var(--accent); }
    .foot img { width: 50px; height: 50px; }
    .dark { display: none; }
    button:focus-visible, a:focus-visible { outline: 2px solid var(--accent); }
    @media (prefers-color-scheme: dark) {
      .box { --bg: #22272d; --fg: #e8ebee; --muted: #a3adb7; --line: #3d454e; --accent: #8abfff; }
      .light { display: none; }
      .dark { display: block; }
    }
  `;

  let host = null;
  let box = null;
  let anchor = null;
  let requestId = 0;
  let downAt = null;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function button(className, text, onClick) {
    const node = el('button', className, text);
    node.type = 'button';
    node.addEventListener('click', onClick);
    return node;
  }

  function close() {
    requestId++;
    host?.remove();
    host = box = null;
  }

  function open() {
    close();
    host = el('div');
    const root = host.attachShadow({ mode: 'closed' });
    // Constructed sheets are not subject to the page's style-src CSP.
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(CSS);
    root.adoptedStyleSheets = [sheet];
    box = el('div', 'box');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Merriam-Webster definition');
    root.append(box);
    document.documentElement.append(host);
  }

  function place() {
    const { width, height } = box.getBoundingClientRect();
    const maxLeft = document.documentElement.clientWidth - width - GAP;
    const maxTop = window.innerHeight - height - GAP;
    let top = anchor.bottom + GAP;
    if (top > maxTop && anchor.top - GAP - height >= GAP) top = anchor.top - GAP - height;
    box.style.left = `${Math.max(GAP, Math.min(anchor.left, maxLeft))}px`;
    box.style.top = `${Math.max(GAP, Math.min(top, maxTop))}px`;
  }

  function send(message) {
    // Throws synchronously if the extension was reloaded under an open page.
    try {
      return chrome.runtime.sendMessage({ target: 'background', ...message });
    } catch (err) {
      return Promise.reject(err);
    }
  }

  function speaker(audio) {
    const node = button('speak', null, async () => {
      const result = await send({ action: 'play', audio }).catch(() => null);
      node.classList.toggle('failed', !result?.ok);
      node.title = result?.ok ? 'Play pronunciation' : 'Playback failed. Click to retry.';
    });
    node.title = 'Play pronunciation';
    node.setAttribute('aria-label', 'Play pronunciation');
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: 18, height: 18 })) {
      svg.setAttribute(k, v);
    }
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('fill', 'currentColor');
    path.setAttribute(
      'd',
      'M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z',
    );
    svg.append(path);
    node.append(svg);
    return node;
  }

  function renderEntry(entry) {
    const section = el('div', 'entry');
    const head = el('div', 'head');
    head.append(el('span', 'word', entry.word));
    if (entry.pronunciation) head.append(el('span', 'pron', `\\${entry.pronunciation}\\`));
    if (entry.audio) head.append(speaker(entry.audio));
    if (entry.partOfSpeech) head.append(el('span', 'pos', entry.partOfSpeech));
    const list = el('ol');
    for (const def of entry.definitions) list.append(el('li', null, def));
    section.append(head, list);
    return section;
  }

  function footer(query) {
    const foot = el('div', 'foot');
    const link = el('a', null, 'View full entry');
    link.href = `https://www.merriam-webster.com/dictionary/${encodeURIComponent(query)}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    foot.append(link);
    for (const theme of ['light', 'dark']) {
      const logo = el('img', theme);
      logo.src = chrome.runtime.getURL(`icons/mw-logo-${theme}.png`);
      logo.alt = 'Merriam-Webster';
      foot.append(logo);
    }
    return foot;
  }

  const MESSAGES = {
    'missing-key': 'Add your Merriam-Webster API key to get started.',
    'invalid-key': 'This API key is invalid or is not for the Collegiate Dictionary.',
    'network-error': 'Could not connect. Check your network and try again.',
    error: 'Lookup failed. Try again later.',
    stale: 'The extension was updated. Refresh this page to look up words.',
  };

  function render(query, result) {
    const body = el('div', 'body');
    if (result.type === 'entries') {
      body.append(...result.entries.map(renderEntry));
    } else if (result.type === 'suggestions' || result.type === 'not-found') {
      body.append(el('p', null, `No entry found for “${query}”`));
      if (result.words) {
        const chips = el('div', 'chips');
        chips.append(...result.words.map((w) => button(null, w, () => search(w))));
        body.append(chips);
      }
    } else {
      body.append(el('p', null, MESSAGES[result.type] ?? MESSAGES.error));
      if (result.type.endsWith('-key')) {
        const chips = el('div', 'chips');
        chips.append(button(null, 'Open settings', () => send({ action: 'options' }).catch(() => {})));
        body.append(chips);
      }
    }
    box.replaceChildren(body);
    if (result.type === 'entries') box.append(footer(query));
    place();
  }

  async function search(query) {
    open();
    const id = requestId;
    const body = el('div', 'body');
    body.append(el('p', 'pron', 'Looking up…'));
    box.append(body);
    place();
    const result = await send({ action: 'define', text: query }).catch(() => ({ type: 'stale' }));
    if (id === requestId) render(query, result ?? { type: 'error' });
  }

  function isEditable(node) {
    const element = node instanceof Element ? node : node?.parentElement;
    return Boolean(element?.isContentEditable || element?.closest('input, textarea'));
  }

  const inPopup = (event) => host !== null && event.composedPath().includes(host);

  window.addEventListener(
    'mousedown',
    (event) => {
      if (inPopup(event)) {
        downAt = null;
        return;
      }
      downAt = event.button === 0 ? { x: event.clientX, y: event.clientY } : null;
      close();
    },
    true,
  );

  window.addEventListener(
    'mouseup',
    (event) => {
      const start = downAt;
      downAt = null;
      if (!start || event.button !== 0) return;
      // A plain click can leave an old selection in place; only react to new ones.
      const dragged = Math.hypot(event.clientX - start.x, event.clientY - start.y) > 3;
      if (!dragged && event.detail < 2 && !event.shiftKey) return;
      if (isEditable(event.composedPath()[0])) return;

      // Let the browser finish updating the selection first.
      setTimeout(() => {
        const selection = window.getSelection();
        if (!selection.rangeCount || selection.isCollapsed) return;
        if (isEditable(selection.anchorNode)) return;
        const query = normalizeQuery(selection.toString());
        if (!query) return;
        const rect = selection.getRangeAt(0).getBoundingClientRect();
        if (!rect.width && !rect.height) return;
        anchor = rect;
        search(query);
      });
    },
    true,
  );

  window.addEventListener('keydown', (event) => event.key === 'Escape' && close(), true);
  window.addEventListener('scroll', () => host && close(), { capture: true, passive: true });
  window.addEventListener('resize', () => host && close());
})();
