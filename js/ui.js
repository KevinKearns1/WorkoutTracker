// Small DOM helpers. Enough structure to build screens quickly, no framework.

/** h('div', {class:'card', onclick:fn}, child, child) */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const c of children.flat(4)) {
    if (c == null || c === false) continue;
    el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

export function svg(markup, props = {}) {
  const wrap = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, v] of Object.entries(props)) wrap.setAttribute(k, v);
  wrap.innerHTML = markup;
  return wrap;
}

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
  return el;
}

// ------------------------------------------------------------- formatting

export function fmtNum(n) {
  if (n == null || Number.isNaN(n)) return '–';
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

export function fmtWeight(n, units) {
  return `${fmtNum(n)} ${units}`;
}

export function fmtVolume(n, units) {
  if (n >= 1000000) return `${(n / 1000000).toFixed(2)}M ${units}`;
  if (n >= 10000) return `${Math.round(n / 1000)}k ${units}`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k ${units}`;
  return `${Math.round(n)} ${units}`;
}

// ----------------------------------------------------------- bottom sheet

let openSheets = 0;

/**
 * Slide-up panel. `build(api)` returns the body content; `api.close()` dismisses.
 * Sheets stack, so a picker can open on top of a builder.
 */
export function sheet({ title, build, full = false, onClose }) {
  const root = document.getElementById('sheetRoot');
  let closed = false;

  const api = {
    close(result) {
      if (closed) return;
      closed = true;
      openSheets -= 1;
      if (openSheets === 0) document.body.classList.remove('sheet-open');
      backdrop.classList.remove('in');
      panel.classList.remove('in');
      document.removeEventListener('keydown', onKey);
      setTimeout(() => backdrop.remove(), 220);
      if (onClose) onClose(result);
    },
    setTitle(t) {
      head.querySelector('.sheet-title').textContent = t;
    },
    body: null
  };

  const onKey = (e) => { if (e.key === 'Escape') api.close(); };

  const head = h('header', { class: 'sheet-head' },
    h('span', { class: 'sheet-title' }, title || ''),
    h('button', { class: 'sheet-close', 'aria-label': 'Close', onclick: () => api.close() }, '×')
  );

  const body = h('div', { class: 'sheet-body' });
  api.body = body;

  const panel = h('div', { class: `sheet${full ? ' sheet-full' : ''}`, role: 'dialog', 'aria-modal': 'true' },
    h('div', { class: 'sheet-grip' }), head, body
  );

  const backdrop = h('div', {
    class: 'sheet-backdrop',
    onclick: (e) => { if (e.target === backdrop) api.close(); }
  }, panel);

  append(body, [build(api)]);
  root.appendChild(backdrop);
  openSheets += 1;
  document.body.classList.add('sheet-open');
  document.addEventListener('keydown', onKey);

  requestAnimationFrame(() => {
    backdrop.classList.add('in');
    panel.classList.add('in');
  });

  return api;
}

export function confirmSheet({ title, message, confirmLabel = 'Confirm', danger = false }) {
  return new Promise((resolve) => {
    let answered = false;
    const api = sheet({
      title,
      onClose: () => { if (!answered) resolve(false); },
      build: () => h('div', { class: 'confirm' },
        h('p', {}, message),
        h('div', { class: 'confirm-actions' },
          h('button', { class: 'btn btn-ghost', onclick: () => api.close() }, 'Cancel'),
          h('button', {
            class: `btn ${danger ? 'btn-danger' : 'btn-primary'}`,
            onclick: () => { answered = true; resolve(true); api.close(); }
          }, confirmLabel)
        )
      )
    });
  });
}

// ------------------------------------------------------------------ toast

export function toast(message, { kind = '' } = {}) {
  const root = document.getElementById('toastRoot');
  const el = h('div', { class: `toast ${kind}` }, message);
  root.appendChild(el);
  requestAnimationFrame(() => el.classList.add('in'));
  setTimeout(() => {
    el.classList.remove('in');
    setTimeout(() => el.remove(), 250);
  }, 2400);
}

// ----------------------------------------------------------------- pieces

export function card(...children) {
  return h('section', { class: 'card' }, ...children);
}

export function emptyState(icon, title, body, action) {
  return h('div', { class: 'empty' },
    h('div', { class: 'empty-icon' }, icon),
    h('h3', {}, title),
    h('p', {}, body),
    action || null
  );
}

export function statTile(label, value, sub) {
  return h('div', { class: 'stat' },
    h('div', { class: 'stat-value' }, value),
    h('div', { class: 'stat-label' }, label),
    sub ? h('div', { class: 'stat-sub' }, sub) : null
  );
}
