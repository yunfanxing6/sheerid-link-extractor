(() => {
  'use strict';

  if (window.__sheeridLinkExtractorLoaded) return;
  window.__sheeridLinkExtractorLoaded = true;

  const HOST_ID = 'sheerid-link-extractor';
  const SHEERID_RE = /https?:\/\/(?:[a-z0-9-]+\.)*sheerid\.com\/[^\s"'<>\\)]+/gi;

  const state = {
    urls: [],
    signature: '',
    collapsed: false,
    observer: null,
  };

  let hostEl = null;
  let shadow = null;
  let refs = null;
  let scanTimer = null;
  let toastTimer = null;
  let dragState = null;
  let dragMoved = false;

  const CSS = `
    :host { all: initial; }
    * { box-sizing: border-box; }
    .card {
      width: 348px;
      max-width: calc(100vw - 32px);
      background: #ffffff;
      color: #1f1f1f;
      border: 1px solid rgba(0, 0, 0, .08);
      border-radius: 14px;
      box-shadow: 0 8px 28px rgba(0, 0, 0, .18), 0 2px 6px rgba(0, 0, 0, .08);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Google Sans", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif;
      font-size: 13px;
      line-height: 1.45;
      overflow: hidden;
      position: relative;
    }
    .head {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      padding: 11px 12px;
      background: none;
      border: 0;
      color: inherit;
      font: inherit;
      text-align: left;
      cursor: grab;
      user-select: none;
      touch-action: none;
    }
    .head:active { cursor: grabbing; }
    .head:hover { background: rgba(26, 115, 232, .05); }
    .mark {
      flex: 0 0 auto;
      width: 26px;
      height: 26px;
      border-radius: 8px;
      background: linear-gradient(135deg, #1a73e8, #4285f4);
      color: #fff;
      font-weight: 700;
      font-size: 12px;
      letter-spacing: .3px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .titles { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
    .title { font-weight: 600; font-size: 13px; }
    .sub { font-size: 11px; color: #5f6368; }
    .badge {
      flex: 0 0 auto;
      min-width: 20px;
      height: 20px;
      padding: 0 6px;
      border-radius: 10px;
      background: #e8f0fe;
      color: #1967d2;
      font-size: 11px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .badge.zero { background: #f1f3f4; color: #80868b; }
    .chev {
      flex: 0 0 auto;
      width: 16px;
      text-align: center;
      color: #5f6368;
      font-size: 16px;
      line-height: 1;
      transform: rotate(90deg);
      transition: transform .18s ease;
    }
    .card[data-collapsed="true"] .chev { transform: rotate(0deg); }
    .body { display: block; border-top: 1px solid rgba(0, 0, 0, .06); }
    .card[data-collapsed="true"] .body { display: none; }
    .list { max-height: 42vh; overflow: auto; }
    .row {
      display: flex;
      gap: 10px;
      align-items: flex-start;
      padding: 10px 12px;
      border-bottom: 1px solid rgba(0, 0, 0, .05);
    }
    .row:last-child { border-bottom: 0; }
    .meta { flex: 1 1 auto; min-width: 0; }
    .row-name { display: block; font-weight: 600; font-size: 12px; }
    .row-id {
      display: inline-block;
      margin: 2px 0 4px;
      padding: 0 5px;
      border-radius: 4px;
      background: #f1f3f4;
      color: #5f6368;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 10px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 100%;
    }
    .row-url {
      display: block;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 10.5px;
      color: #80868b;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .row-actions { flex: 0 0 auto; display: flex; align-items: center; gap: 4px; }
    .btn {
      appearance: none;
      border: 1px solid #dadce0;
      background: #fff;
      color: #3c4043;
      font: inherit;
      font-size: 12px;
      line-height: 1;
      padding: 7px 10px;
      border-radius: 8px;
      cursor: pointer;
      white-space: nowrap;
      transition: background .15s ease, border-color .15s ease, color .15s ease;
    }
    .btn:hover { background: #f8f9fa; }
    .btn:active { background: #f1f3f4; }
    .btn.primary { background: #1a73e8; border-color: #1a73e8; color: #fff; }
    .btn.primary:hover { background: #1967d2; border-color: #1967d2; }
    .btn.tiny { padding: 6px 9px; font-size: 11.5px; }
    .btn.ok { background: #e6f4ea; border-color: #ceead6; color: #137333; }
    .icon-link {
      flex: 0 0 auto;
      width: 26px;
      height: 26px;
      border-radius: 8px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #5f6368;
      text-decoration: none;
      font-size: 14px;
      line-height: 1;
    }
    .icon-link:hover { background: #f1f3f4; color: #1a73e8; }
    .foot {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 12px;
      background: #fafafa;
      border-top: 1px solid rgba(0, 0, 0, .06);
    }
    .foot .spacer { flex: 1 1 auto; }
    .empty { padding: 14px 12px; color: #5f6368; font-size: 12px; }
    .empty b { color: #3c4043; }
    .toast {
      position: absolute;
      left: 50%;
      bottom: 52px;
      transform: translate(-50%, 8px);
      padding: 6px 12px;
      border-radius: 999px;
      background: rgba(32, 33, 36, .92);
      color: #fff;
      font-size: 11.5px;
      opacity: 0;
      pointer-events: none;
      transition: opacity .18s ease, transform .18s ease;
      white-space: nowrap;
    }
    .toast.show { opacity: 1; transform: translate(-50%, 0); }
    @media (prefers-color-scheme: dark) {
      .card { background: #202124; color: #e8eaed; border-color: rgba(255,255,255,.1); }
      .head:hover { background: rgba(138, 180, 248, .1); }
      .sub, .row-url, .chev, .icon-link { color: #9aa0a6; }
      .badge { background: #1a3a6b; color: #8ab4f8; }
      .badge.zero { background: #3c4043; color: #9aa0a6; }
      .body, .row, .foot { border-color: rgba(255,255,255,.08); }
      .row-id { background: #3c4043; color: #bdc1c6; }
      .btn { background: #2d2e30; border-color: #5f6368; color: #e8eaed; }
      .btn:hover { background: #3c4043; }
      .btn.primary { background: #8ab4f8; border-color: #8ab4f8; color: #202124; }
      .btn.primary:hover { background: #aecbfa; border-color: #aecbfa; }
      .btn.ok { background: #1e4620; border-color: #2e6b32; color: #a8dab5; }
      .icon-link:hover { background: #3c4043; color: #8ab4f8; }
      .foot { background: #292a2d; }
      .empty { color: #9aa0a6; }
      .empty b { color: #e8eaed; }
    }
  `;

  function h(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (value === null || value === undefined) continue;
      if (key === 'class') node.className = value;
      else if (key === 'text') node.textContent = value;
      else if (key === 'style') node.style.cssText = value;
      else if (key === 'dataset') Object.assign(node.dataset, value);
      else node.setAttribute(key, value);
    }
    for (const child of [].concat(children)) {
      if (child === null || child === undefined) continue;
      node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    }
    return node;
  }

  function decodeEscapes(input) {
    return input
      .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
      .replace(/\\x([0-9a-fA-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
      .replace(/\\\//g, '/')
      .replace(/&amp;/g, '&');
  }

  function verificationId(url) {
    try {
      return new URL(url).searchParams.get('verificationId') || '';
    } catch {
      return '';
    }
  }

  function collectFromText(text, found) {
    SHEERID_RE.lastIndex = 0;
    let match;
    while ((match = SHEERID_RE.exec(text))) {
      const url = match[0].replace(/[\\'"<>.,;]+$/g, '');
      if (!/^https?:\/\//i.test(url)) continue;
      if (!/\/verify\//i.test(url) && !/verificationId=/i.test(url)) continue;
      const key = verificationId(url) || url;
      if (!found.has(key)) found.set(key, url);
    }
  }

  function scan({ includeHtml = false } = {}) {
    const found = new Map();

    for (const script of document.scripts) {
      const text = script.textContent;
      if (text && /sheerid/i.test(text)) collectFromText(decodeEscapes(text), found);
    }

    for (const el of document.querySelectorAll('a[href], [data-href]')) {
      const raw = `${el.getAttribute('href') || ''}\n${el.getAttribute('data-href') || ''}`;
      if (/sheerid/i.test(raw)) collectFromText(decodeEscapes(raw), found);
    }

    if (includeHtml || found.size === 0) {
      const html = document.documentElement.innerHTML;
      if (/sheerid/i.test(html)) collectFromText(decodeEscapes(html), found);
    }

    const urls = [...found.values()];
    const signature = urls.join('\n');
    if (signature === state.signature) {
      if (urls.length && !hostEl) render();
      return urls;
    }

    state.signature = signature;
    state.urls = urls;
    render();
    if (urls.length && state.observer) {
      state.observer.disconnect();
      state.observer = null;
    }
    return urls;
  }

  function shortUrl(url) {
    try {
      const u = new URL(url);
      return `${u.host}${u.pathname}`;
    } catch {
      return url;
    }
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      /* 回退到 execCommand */
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none;';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }

  function showToast(text) {
    if (!refs || !refs.toast) return;
    refs.toast.textContent = text;
    refs.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => refs.toast.classList.remove('show'), 1500);
  }

  function markCopied(button, ok) {
    if (!button) return;
    const original = button.textContent;
    button.textContent = ok ? '已复制' : '复制失败';
    button.classList.toggle('ok', ok);
    setTimeout(() => {
      button.textContent = original;
      button.classList.remove('ok');
    }, 1400);
  }

  function ensureHost() {
    if (hostEl) return;

    hostEl = document.createElement('div');
    hostEl.id = HOST_ID;
    hostEl.style.cssText = 'all:initial;position:fixed;right:20px;bottom:20px;z-index:2147483645;';
    shadow = hostEl.attachShadow({ mode: 'open' });

    const head = h('button', { class: 'head', type: 'button', 'data-action': 'toggle', 'aria-expanded': 'true' }, [
      h('span', { class: 'mark', text: 'S' }),
      h('span', { class: 'titles' }, [
        h('span', { class: 'title', text: 'SheerID 认证链接' }),
        h('span', { class: 'sub', text: '直接取自页面数据，未打开跳转' }),
      ]),
      h('span', { class: 'badge', text: '0' }),
      h('span', { class: 'chev', text: '›' }),
    ]);

    const copyAll = h('button', { class: 'btn primary', type: 'button', 'data-action': 'copy-all', text: '复制全部' });
    const rescan = h('button', { class: 'btn', type: 'button', 'data-action': 'rescan', text: '重新扫描' });
    const toast = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite' });

    const card = h('div', { class: 'card', 'data-collapsed': 'false' }, [
      head,
      h('div', { class: 'body' }, [
        h('div', { class: 'list' }),
        h('div', { class: 'foot' }, [copyAll, rescan, h('span', { class: 'spacer' })]),
      ]),
      toast,
    ]);

    shadow.appendChild(card);

    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(CSS);
      shadow.adoptedStyleSheets = [sheet];
    } catch {
      shadow.insertBefore(h('style', { text: CSS }), shadow.firstChild);
    }

    refs = {
      card,
      head,
      badge: shadow.querySelector('.badge'),
      list: shadow.querySelector('.list'),
      copyAll,
      rescan,
      toast,
    };

    shadow.addEventListener('click', onShadowClick);
    head.addEventListener('pointerdown', onHeadPointerDown);
    head.addEventListener('pointermove', onHeadPointerMove);
    head.addEventListener('pointerup', endDrag);
    head.addEventListener('pointercancel', endDrag);
    document.documentElement.appendChild(hostEl);
  }

  function onHeadPointerDown(event) {
    if (event.button !== 0) return;
    const rect = hostEl.getBoundingClientRect();
    dragState = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      left: rect.left,
      top: rect.top,
      moved: false,
    };
    hostEl.style.left = `${rect.left}px`;
    hostEl.style.top = `${rect.top}px`;
    hostEl.style.right = 'auto';
    hostEl.style.bottom = 'auto';
    try {
      refs.head.setPointerCapture(event.pointerId);
    } catch {
      /* ignore */
    }
  }

  function onHeadPointerMove(event) {
    if (!dragState || event.pointerId !== dragState.pointerId) return;
    const dx = event.clientX - dragState.startX;
    const dy = event.clientY - dragState.startY;
    if (!dragState.moved && Math.hypot(dx, dy) < 4) return;
    dragState.moved = true;

    const rect = hostEl.getBoundingClientRect();
    const maxLeft = Math.max(0, window.innerWidth - rect.width - 4);
    const maxTop = Math.max(0, window.innerHeight - rect.height - 4);
    const left = Math.min(Math.max(0, dragState.left + dx), maxLeft);
    const top = Math.min(Math.max(0, dragState.top + dy), maxTop);
    hostEl.style.left = `${left}px`;
    hostEl.style.top = `${top}px`;
  }

  function endDrag(event) {
    if (!dragState) return;
    dragMoved = dragState.moved;
    dragState = null;
    try {
      refs.head.releasePointerCapture(event.pointerId);
    } catch {
      /* ignore */
    }
  }

  function emptyState() {
    return h('div', { class: 'empty' }, [
      '暂未在页面数据中找到 SheerID 链接。',
      h('br'),
      h('b', { text: '请确认已登录符合资格的账号' }),
      '，然后点击「重新扫描」。',
    ]);
  }

  function buildRow(url, index, total) {
    const meta = h('div', { class: 'meta' });
    meta.appendChild(
      h('span', { class: 'row-name', text: total > 1 ? `学生认证链接 ${index + 1}` : '学生认证链接' })
    );

    const id = verificationId(url);
    if (id) {
      const idText = id.length > 16 ? `${id.slice(0, 10)}…${id.slice(-4)}` : id;
      meta.appendChild(h('code', { class: 'row-id', text: `ID · ${idText}`, title: id }));
    }

    meta.appendChild(h('span', { class: 'row-url', text: shortUrl(url), title: url }));

    const copyBtn = h('button', {
      class: 'btn primary tiny',
      type: 'button',
      text: '复制',
      'data-action': 'copy-one',
      'data-url': url,
    });

    const openLink = h('a', {
      class: 'icon-link',
      href: url,
      target: '_blank',
      rel: 'noopener noreferrer',
      title: '在新标签页打开',
      text: '↗',
    });

    return h('div', { class: 'row' }, [meta, h('div', { class: 'row-actions' }, [copyBtn, openLink])]);
  }

  function render() {
    ensureHost();

    const urls = state.urls;
    refs.badge.textContent = String(urls.length);
    refs.badge.classList.toggle('zero', urls.length === 0);
    refs.copyAll.disabled = urls.length === 0;
    refs.copyAll.style.opacity = urls.length === 0 ? '.5' : '';

    refs.list.textContent = '';
    if (urls.length === 0) {
      refs.list.appendChild(emptyState());
      return;
    }

    urls.forEach((url, index) => refs.list.appendChild(buildRow(url, index, urls.length)));
  }

  async function onShadowClick(event) {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;

    if (action === 'toggle') {
      if (dragMoved) {
        dragMoved = false;
        return;
      }
      state.collapsed = !state.collapsed;
      refs.card.dataset.collapsed = String(state.collapsed);
      refs.head.setAttribute('aria-expanded', String(!state.collapsed));
      return;
    }

    if (action === 'copy-one') {
      const ok = await copyText(target.dataset.url);
      markCopied(target, ok);
      showToast(ok ? '链接已复制' : '复制失败，请手动选择');
      return;
    }

    if (action === 'copy-all') {
      if (!state.urls.length) return;
      const ok = await copyText(state.urls.join('\n'));
      markCopied(target, ok);
      showToast(ok ? `已复制 ${state.urls.length} 条链接` : '复制失败，请手动选择');
      return;
    }

    if (action === 'rescan') {
      const urls = scan({ includeHtml: true });
      showToast(urls.length ? '扫描完成' : '仍未找到 SheerID 链接');
    }
  }

  function scheduleScan() {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(() => scan(), 600);
  }

  function startObserver() {
    if (state.observer) return;
    state.observer = new MutationObserver(scheduleScan);
    state.observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  const isCandidatePage = /student/i.test(location.pathname + location.search);

  scan({ includeHtml: isCandidatePage });
  if (isCandidatePage && !state.urls.length) {
    ensureHost();
    render();
  }

  startObserver();
  setTimeout(() => scan(), 1500);
  setTimeout(() => scan(), 4500);
})();
