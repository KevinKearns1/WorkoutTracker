import { getState } from '../store.js';
import {
  sessionsThisWeek, weekStreak, daysSinceLast, sessionVolume, lifetimeTotals,
  relativeDay, formatDuration, sessionSetCount, startOfWeek, DAY
} from '../stats.js';
import { h, card, fmtVolume, emptyState } from '../ui.js';
import { openStartSheet, openSessionDetail } from './session.js';

const CHEVRON = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 5l7 7-7 7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function ring(done, goal) {
  const size = 96;
  const r = 40;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, goal > 0 ? done / goal : 0);
  const complete = done >= goal;

  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'ring');
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `${done} of ${goal} workouts this week`);
  svg.innerHTML = `
    <circle class="ring-track" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="9"/>
    <circle class="ring-fill${complete ? ' done' : ''}" cx="${size / 2}" cy="${size / 2}" r="${r}"
            fill="none" stroke-width="9"
            stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}"
            transform="rotate(-90 ${size / 2} ${size / 2})"/>
    <text class="ring-text" x="${size / 2}" y="${size / 2 + 2}">${done}/${goal}</text>
    <text class="ring-sub" x="${size / 2}" y="${size / 2 + 17}">THIS WEEK</text>`;
  return svg;
}

export function renderHome() {
  const state = getState();
  const { sessions, settings, active } = state;
  const { units, weeklyGoal, bodyweight } = settings;

  const done = sessionsThisWeek(sessions);
  const streak = weekStreak(sessions, weeklyGoal);
  const since = daysSinceLast(sessions);
  const totals = lifetimeTotals(sessions, bodyweight);

  const weekStart = startOfWeek(Date.now());
  const weekVolume = sessions
    .filter((s) => s.startedAt >= weekStart)
    .reduce((sum, s) => sum + sessionVolume(s, bodyweight), 0);

  const wrap = h('div', {});

  if (active) {
    wrap.appendChild(card(
      h('div', { class: 'card-head' },
        h('h2', {}, 'Workout in progress'),
        h('span', { class: 'hint' }, formatDuration(Date.now() - active.startedAt))),
      h('p', { style: { color: 'var(--muted)', fontSize: '13.5px', margin: '0 0 14px' } },
        `${active.name} · ${active.entries.length} exercise${active.entries.length === 1 ? '' : 's'}`),
      h('a', { class: 'btn btn-primary btn-block', href: '#/session' }, 'Resume')
    ));
  }

  // Week ring + streak.
  wrap.appendChild(h('section', { class: 'card week-card' },
    ring(done, weeklyGoal),
    h('div', { class: 'week-copy' },
      h('h2', {},
        done >= weeklyGoal ? 'Week complete' :
        done === 0 ? 'Fresh week' :
        `${weeklyGoal - done} to go`),
      h('p', {},
        since === null ? 'No workouts logged yet.' :
        since === 0 ? 'You trained today.' :
        since === 1 ? 'Last trained yesterday.' :
        `Last trained ${since} days ago.`),
      streak > 0
        ? h('span', { class: 'streak-pill' }, `🔥 ${streak} week streak`)
        : sessions.length
          ? h('span', { class: 'streak-pill', style: { background: 'var(--bg-2)', color: 'var(--muted)' } },
              `Hit ${weeklyGoal} this week to start a streak`)
          : null
    )
  ));

  if (!active) {
    wrap.appendChild(h('button', {
      class: 'btn btn-primary btn-block btn-lg',
      style: { marginBottom: '16px' },
      onclick: openStartSheet
    }, 'Start Workout'));
  }

  if (sessions.length === 0) {
    wrap.appendChild(emptyState(
      '📈',
      'Nothing logged yet',
      'Tap Start Workout, pick an exercise or a saved routine, and log your first set. Charts and records fill in from there.'
    ));
    return { title: 'Today', el: wrap };
  }

  wrap.appendChild(h('div', { class: 'stat-row' },
    h('div', { class: 'stat' },
      h('div', { class: 'stat-value' }, fmtVolume(weekVolume, units)),
      h('div', { class: 'stat-label' }, 'Week volume')),
    h('div', { class: 'stat' },
      h('div', { class: 'stat-value' }, String(totals.workouts)),
      h('div', { class: 'stat-label' }, 'Workouts')),
    h('div', { class: 'stat' },
      h('div', { class: 'stat-value' }, fmtVolume(totals.volume, units)),
      h('div', { class: 'stat-label' }, 'All time'))
  ));

  wrap.appendChild(h('div', { class: 'section-label' }, 'Recent'));
  wrap.appendChild(h('div', { class: 'card card-flush' },
    sessions.slice(0, 6).map((s) => h('button', {
      class: 'list-item',
      onclick: () => openSessionDetail(s)
    },
      h('div', { class: 'avatar' }, s.name.slice(0, 1).toUpperCase()),
      h('div', { class: 'list-main' },
        h('div', { class: 'list-title' }, s.name),
        h('div', { class: 'list-sub' },
          `${relativeDay(s.startedAt)} · ${sessionSetCount(s)} sets · ${fmtVolume(sessionVolume(s, bodyweight), units)}`)),
      h('span', { class: 'chevron', html: CHEVRON })
    ))
  ));

  return { title: 'Today', el: wrap };
}
