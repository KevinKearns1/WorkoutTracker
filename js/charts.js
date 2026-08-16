// Hand-rolled inline SVG charts. No library, no canvas, themeable via CSS.

import { h } from './ui.js';

const NS = 'http://www.w3.org/2000/svg';
const W = 340;

function s(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v != null) el.setAttribute(k, v);
  }
  kids.flat().forEach((k) => el.appendChild(typeof k === 'string' ? document.createTextNode(k) : k));
  return el;
}

function frame(height) {
  return s('svg', {
    class: 'chart',
    viewBox: `0 0 ${W} ${height}`,
    preserveAspectRatio: 'xMidYMid meet',
    role: 'img'
  });
}

/** Vertical bars, one per period. `data` is [{ label, value }], oldest first. */
export function barChart(data, { height = 150, format = String, label = 'Chart' } = {}) {
  const svg = frame(height);
  svg.setAttribute('aria-label', label);

  const padT = 18;
  const padB = 20;
  const plot = height - padT - padB;
  const max = Math.max(...data.map((d) => d.value), 1);
  const n = data.length || 1;
  const slot = W / n;
  const bw = Math.max(4, Math.min(26, slot * 0.62));

  svg.appendChild(s('line', { class: 'grid-line', x1: 0, y1: padT + plot, x2: W, y2: padT + plot }));
  svg.appendChild(s('line', { class: 'grid-line', x1: 0, y1: padT + plot / 2, x2: W, y2: padT + plot / 2, 'stroke-dasharray': '2 4' }));

  data.forEach((d, i) => {
    const cx = slot * (i + 0.5);
    const bh = max > 0 ? (d.value / max) * plot : 0;
    const y = padT + plot - bh;
    svg.appendChild(s('rect', {
      class: d.value > 0 ? 'bar' : 'bar dim',
      x: cx - bw / 2,
      y: d.value > 0 ? y : padT + plot - 2,
      width: bw,
      height: d.value > 0 ? Math.max(2, bh) : 2,
      rx: Math.min(4, bw / 2)
    }));
    if (d.label && (n <= 8 || i % Math.ceil(n / 6) === 0 || i === n - 1)) {
      svg.appendChild(s('text', {
        class: 'axis-text',
        x: cx,
        y: height - 6,
        'text-anchor': 'middle'
      }, d.label));
    }
  });

  const peak = data.reduce((a, b) => (b.value > a.value ? b : a), { value: 0 });
  if (peak.value > 0) {
    svg.appendChild(s('text', { class: 'axis-text', x: 0, y: 11 }, `peak ${format(peak.value)}`));
  }
  return svg;
}

/** Line with soft area fill. `points` is [{ ts, value }], oldest first. */
export function lineChart(points, { height = 170, format = String, label = 'Progress' } = {}) {
  const svg = frame(height);
  svg.setAttribute('aria-label', label);

  const padT = 16;
  const padB = 20;
  const padX = 8;
  const plot = height - padT - padB;
  const innerW = W - padX * 2;

  const values = points.map((p) => p.value);
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  if (hi === lo) { hi = lo + 1; lo = Math.max(0, lo - 1); }
  const span = hi - lo;
  // Breathing room so the peak never touches the top edge.
  lo -= span * 0.12;
  hi += span * 0.12;

  const n = points.length;
  const x = (i) => (n === 1 ? W / 2 : padX + (i / (n - 1)) * innerW);
  const y = (v) => padT + plot - ((v - lo) / (hi - lo)) * plot;

  const grad = s('defs', {},
    s('linearGradient', { id: 'areaGrad', x1: 0, y1: 0, x2: 0, y2: 1 },
      s('stop', { offset: '0%', 'stop-color': 'var(--accent)', 'stop-opacity': '0.28' }),
      s('stop', { offset: '100%', 'stop-color': 'var(--accent)', 'stop-opacity': '0' })
    )
  );
  svg.appendChild(grad);

  svg.appendChild(s('line', { class: 'grid-line', x1: 0, y1: padT + plot, x2: W, y2: padT + plot }));

  const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  svg.appendChild(s('path', { class: 'area', d: `${d} L${x(n - 1).toFixed(1)},${padT + plot} L${x(0).toFixed(1)},${padT + plot} Z` }));
  svg.appendChild(s('path', { class: 'line', d }));

  points.forEach((p, i) => {
    if (n > 26 && i !== 0 && i !== n - 1) return;
    svg.appendChild(s('circle', { class: 'dot', cx: x(i), cy: y(p.value), r: 3.4 }));
  });

  svg.appendChild(s('text', { class: 'axis-text', x: 0, y: 10 }, format(Math.max(...values))));
  const fmtDate = (ts) => new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  svg.appendChild(s('text', { class: 'axis-text', x: 0, y: height - 5 }, fmtDate(points[0].ts)));
  if (n > 1) {
    svg.appendChild(s('text', { class: 'axis-text', x: W, y: height - 5, 'text-anchor': 'end' }, fmtDate(points[n - 1].ts)));
  }
  return svg;
}

/** Horizontal bars for category comparisons, e.g. sets per muscle group. */
export function hBars(rows, { format = String } = {}) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return h('div', {},
    rows.map((r) => h('div', { class: 'hbar-row' },
      h('div', { class: 'hbar-name' }, r.name),
      h('div', { class: 'hbar-track' },
        h('div', { class: 'hbar-fill', style: { width: `${Math.max(3, (r.value / max) * 100)}%` } })
      ),
      h('div', { class: 'hbar-val' }, format(r.value))
    ))
  );
}

/** GitHub-style training calendar. `days` is [{ ts, count, future }]. */
export function heatmap(days) {
  const grid = h('div', { class: 'heat' },
    days.map((d) => {
      const level = d.future ? 'future' : d.count === 0 ? '' : d.count === 1 ? 'l1' : 'l2';
      const when = new Date(d.ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      return h('div', {
        class: `heat-cell ${level}`,
        title: d.future ? when : `${when} — ${d.count} workout${d.count === 1 ? '' : 's'}`
      });
    })
  );

  return h('div', {},
    grid,
    h('div', { class: 'heat-legend' },
      'rest',
      h('i', { class: 'heat-cell' }),
      h('i', { class: 'heat-cell l1' }),
      h('i', { class: 'heat-cell l2' }),
      'trained'
    )
  );
}
