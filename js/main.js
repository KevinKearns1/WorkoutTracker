import { subscribe, getState } from './store.js';
import { clear, h } from './ui.js';
import { renderHome } from './views/home.js';
import { renderWorkouts, renderTemplateEditor } from './views/workouts.js';
import { renderSession } from './views/session.js';
import { renderProgress, renderExercise } from './views/progress.js';
import { renderSettings } from './views/settings.js';

const ROUTES = [
  { re: /^#?\/?$/,                 tab: 'home',      view: renderHome },
  { re: /^#\/home$/,               tab: 'home',      view: renderHome },
  { re: /^#\/session$/,            tab: null,        view: renderSession },
  { re: /^#\/workouts$/,           tab: 'workouts',  view: renderWorkouts },
  { re: /^#\/template\/(.+)$/,     tab: 'workouts',  view: renderTemplateEditor, keys: ['id'] },
  { re: /^#\/progress$/,           tab: 'progress',  view: renderProgress },
  { re: /^#\/exercise\/(.+)$/,     tab: 'progress',  view: renderExercise, keys: ['id'] },
  { re: /^#\/settings$/,           tab: 'settings',  view: renderSettings }
];

const viewEl = document.getElementById('view');
const titleEl = document.getElementById('topbarTitle');
const backBtn = document.getElementById('backBtn');
const actionEl = document.getElementById('topbarAction');

let current = null;
let currentHash = null;

function resolve(hash) {
  for (const r of ROUTES) {
    const m = hash.match(r.re);
    if (!m) continue;
    const params = {};
    (r.keys || []).forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
    return { route: r, params };
  }
  return { route: ROUTES[0], params: {} };
}

function render() {
  const hash = location.hash || '#/home';
  const { route, params } = resolve(hash);
  const sameScreen = hash === currentHash;
  const scroll = sameScreen ? viewEl.scrollTop : 0;

  if (current?.destroy) current.destroy();

  let result;
  try {
    result = route.view(params);
  } catch (err) {
    console.error(err);
    result = {
      title: 'Something broke',
      el: h('div', { class: 'empty' },
        h('div', { class: 'empty-icon' }, '⚠️'),
        h('h3', {}, 'This screen failed to load'),
        h('p', {}, String(err && err.message ? err.message : err)))
    };
  }

  current = result;
  currentHash = hash;

  titleEl.textContent = result.title || '';

  clear(actionEl);
  if (result.action) actionEl.appendChild(result.action);

  backBtn.hidden = !result.back;
  backBtn.onclick = () => { location.hash = result.back; };

  clear(viewEl);
  viewEl.appendChild(result.el);
  viewEl.scrollTop = scroll;

  document.querySelectorAll('.tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.tab === route.tab);
  });
}

window.addEventListener('hashchange', render);
subscribe(render);

// A workout left open should reopen where you were, not on the home screen.
if (!location.hash && getState().active) location.hash = '#/session';
render();

// Service workers need a secure context: https, or localhost during development.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('SW registration failed', err));
  });
}
