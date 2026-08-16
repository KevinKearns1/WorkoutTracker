import { getState, exerciseById } from '../store.js';
import {
  weeklyVolume, muscleDistribution, trainingCalendar, exerciseProgression,
  lifetimeTotals, bestsFor, formatDuration, relativeDay, e1rm, startOfWeek
} from '../stats.js';
import { h, card, fmtVolume, fmtWeight, fmtNum, emptyState, clear } from '../ui.js';
import { barChart, lineChart, hBars, heatmap } from '../charts.js';
import { openExercisePicker } from './picker.js';

const RANGES = [
  { label: '8w', weeks: 8 },
  { label: '16w', weeks: 16 },
  { label: '1y', weeks: 52 }
];

export function renderProgress() {
  const state = getState();
  const { sessions, settings } = state;
  const { units, bodyweight } = settings;

  if (sessions.length === 0) {
    return {
      title: 'Progress',
      el: emptyState('📊', 'No data yet',
        'Log a workout or two and this fills up: weekly volume, estimated one-rep maxes per lift, which muscles you are actually hitting, and a training calendar.')
    };
  }

  const wrap = h('div', {});
  const totals = lifetimeTotals(sessions, bodyweight);

  wrap.appendChild(h('div', { class: 'stat-row' },
    h('div', { class: 'stat' },
      h('div', { class: 'stat-value' }, String(totals.workouts)),
      h('div', { class: 'stat-label' }, 'Workouts')),
    h('div', { class: 'stat' },
      h('div', { class: 'stat-value' }, String(totals.sets)),
      h('div', { class: 'stat-label' }, 'Sets')),
    h('div', { class: 'stat' },
      h('div', { class: 'stat-value' }, formatDuration(totals.ms)),
      h('div', { class: 'stat-label' }, 'Time'))
  ));

  // ---- weekly volume, with a range switch
  let weeks = 16;
  const volCard = card();
  const volBody = h('div', {});

  const drawVolume = () => {
    clear(volBody);
    const rows = weeklyVolume(sessions, weeks, bodyweight);
    volBody.appendChild(barChart(
      rows.map((r) => ({
        label: new Date(r.week).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        value: r.volume
      })),
      { format: (v) => fmtVolume(v, units), label: 'Weekly training volume' }
    ));

    const active = rows.filter((r) => r.volume > 0);
    const avg = active.length ? active.reduce((a, b) => a + b.volume, 0) / active.length : 0;
    volBody.appendChild(h('div', { class: 'kv' },
      h('span', {}, 'Average active week'),
      h('span', {}, fmtVolume(avg, units))));
  };

  volCard.appendChild(h('div', { class: 'card-head' },
    h('h2', {}, 'Weekly volume'),
    h('div', { class: 'seg', style: { width: '150px' } },
      RANGES.map((r) => h('button', {
        class: r.weeks === weeks ? 'active' : '',
        onclick: (e) => {
          weeks = r.weeks;
          [...e.target.parentNode.children].forEach((c) => c.classList.remove('active'));
          e.target.classList.add('active');
          drawVolume();
        }
      }, r.label)))
  ));
  drawVolume();
  volCard.appendChild(volBody);
  wrap.appendChild(volCard);

  // ---- per-exercise progression
  const trackable = topExercises(sessions);
  if (trackable.length) {
    let currentId = trackable[0];
    const exCard = card();
    const exBody = h('div', {});
    const exHead = h('div', { class: 'card-head' });

    const drawExercise = () => {
      clear(exHead);
      clear(exBody);
      const ex = exerciseById(currentId);
      exHead.append(
        h('h2', {}, ex?.name || 'Exercise'),
        h('button', {
          class: 'link-btn',
          style: { color: 'var(--accent)', fontWeight: '600', fontSize: '13px', padding: '8px 4px', margin: '-8px -4px' },
          onclick: () => openExercisePicker({
            multi: false,
            onPick: ([id]) => { currentId = id; drawExercise(); }
          })
        }, 'Change')
      );

      const series = exerciseProgression(sessions, currentId).filter((p) => p.e1rm > 0);
      if (series.length < 2) {
        exBody.appendChild(h('p', { style: { color: 'var(--muted)', fontSize: '13.5px' } },
          series.length === 1
            ? 'One session logged. The trend line appears after the second.'
            : 'No weight-and-reps sets logged for this one yet.'));
      } else {
        exBody.appendChild(lineChart(
          series.map((p) => ({ ts: p.ts, value: p.e1rm })),
          { format: (v) => fmtWeight(v, units), label: `Estimated 1RM for ${ex?.name}` }
        ));
        const first = series[0].e1rm;
        const last = series[series.length - 1].e1rm;
        const delta = last - first;
        exBody.appendChild(h('div', { class: 'kv' },
          h('span', {}, 'Change over this span'),
          h('span', { style: { color: delta >= 0 ? 'var(--good)' : 'var(--danger)' } },
            `${delta >= 0 ? '+' : ''}${fmtWeight(delta, units)}`)));
      }

      const best = bestsFor(sessions, currentId);
      if (best.weight) {
        exBody.appendChild(h('div', { class: 'kv' },
          h('span', {}, 'Heaviest set'), h('span', {}, fmtWeight(best.weight, units))));
      }
      if (best.e1rm) {
        exBody.appendChild(h('div', { class: 'kv' },
          h('span', {}, 'Best estimated 1RM'), h('span', {}, fmtWeight(best.e1rm, units))));
      }
      if (best.reps) {
        exBody.appendChild(h('div', { class: 'kv' },
          h('span', {}, 'Most reps in a set'), h('span', {}, String(best.reps))));
      }
      exBody.appendChild(h('a', {
        class: 'btn btn-ghost btn-block',
        style: { marginTop: '12px' },
        href: `#/exercise/${currentId}`
      }, 'Full history'));
    };

    drawExercise();
    exCard.append(exHead, exBody);
    wrap.appendChild(exCard);
  }

  // ---- muscle split
  const dist = muscleDistribution(sessions, 30);
  if (dist.length) {
    wrap.appendChild(card(
      h('div', { class: 'card-head' },
        h('h2', {}, 'Muscle split'),
        h('span', { class: 'hint' }, 'last 30 days')),
      hBars(dist.map((d) => ({ name: d.muscle, value: d.sets })), { format: (v) => fmtNum(v) }),
      h('p', { style: { color: 'var(--muted-2)', fontSize: '11.5px', margin: '10px 0 0' } },
        'Sets counted per muscle. The primary mover gets full credit, assisting muscles half.')
    ));
  }

  // ---- calendar
  wrap.appendChild(card(
    h('div', { class: 'card-head' },
      h('h2', {}, 'Training calendar'),
      h('span', { class: 'hint' }, 'last 16 weeks')),
    heatmap(trainingCalendar(sessions, 16))
  ));

  wrap.appendChild(card(
    h('div', { class: 'card-head' }, h('h2', {}, 'Lifetime')),
    h('div', { class: 'kv' }, h('span', {}, 'Total volume'), h('span', {}, fmtVolume(totals.volume, units))),
    h('div', { class: 'kv' }, h('span', {}, 'Total reps'), h('span', {}, totals.reps.toLocaleString())),
    h('div', { class: 'kv' }, h('span', {}, 'Total sets'), h('span', {}, String(totals.sets))),
    h('div', { class: 'kv' }, h('span', {}, 'Time under the bar'), h('span', {}, formatDuration(totals.ms)))
  ));

  return { title: 'Progress', el: wrap };
}

/** Exercises with the most logged sets — the ones worth charting by default. */
function topExercises(sessions) {
  const counts = new Map();
  for (const s of sessions) {
    for (const e of s.entries) counts.set(e.exerciseId, (counts.get(e.exerciseId) || 0) + e.sets.length);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

// -------------------------------------------------------- exercise detail

export function renderExercise({ id }) {
  const state = getState();
  const ex = exerciseById(id);
  const { units, bodyweight } = state.settings;

  if (!ex) {
    return { title: 'Exercise', back: '#/workouts', el: emptyState('🤷', 'Unknown exercise', 'It may have been deleted.') };
  }

  const wrap = h('div', {});
  const series = exerciseProgression(state.sessions, id);
  const best = bestsFor(state.sessions, id);

  wrap.appendChild(card(
    h('div', { class: 'card-head' },
      h('h2', {}, ex.name),
      h('span', { class: 'hint' }, ex.equipment)),
    h('div', { class: 'tpl-dots' }, ex.muscles.map((m) => h('span', { class: 'tpl-dot' }, m)))
  ));

  if (series.length === 0) {
    wrap.appendChild(emptyState('🕓', 'Never logged', `Add ${ex.name} to a workout and it starts tracking here.`));
    return { title: ex.name, back: '#/progress', el: wrap };
  }

  const charted = series.filter((p) => p.e1rm > 0);
  if (charted.length >= 2) {
    wrap.appendChild(card(
      h('div', { class: 'card-head' }, h('h2', {}, 'Estimated 1RM')),
      lineChart(charted.map((p) => ({ ts: p.ts, value: p.e1rm })), { format: (v) => fmtWeight(v, units) })
    ));
  }

  wrap.appendChild(card(
    h('div', { class: 'card-head' }, h('h2', {}, 'Records')),
    best.weight ? h('div', { class: 'kv' }, h('span', {}, 'Heaviest set'), h('span', {}, fmtWeight(best.weight, units))) : null,
    best.e1rm ? h('div', { class: 'kv' }, h('span', {}, 'Best estimated 1RM'), h('span', {}, fmtWeight(best.e1rm, units))) : null,
    best.volume ? h('div', { class: 'kv' }, h('span', {}, 'Best single-set volume'), h('span', {}, fmtVolume(best.volume, units))) : null,
    best.reps ? h('div', { class: 'kv' }, h('span', {}, 'Most reps'), h('span', {}, String(best.reps))) : null,
    best.seconds ? h('div', { class: 'kv' }, h('span', {}, 'Longest hold'), h('span', {}, `${best.seconds}s`)) : null
  ));

  wrap.appendChild(h('div', { class: 'section-label' }, 'Session history'));
  wrap.appendChild(h('div', { class: 'card card-flush' },
    [...series].reverse().map((p) => h('div', { class: 'list-item' },
      h('div', { class: 'list-main' },
        h('div', { class: 'list-title' }, relativeDay(p.ts)),
        h('div', { class: 'list-sub' },
          `${p.sets} set${p.sets === 1 ? '' : 's'}` +
          (p.weight ? ` · top ${fmtNum(p.weight)}${units} × ${p.reps}` : ''))),
      p.e1rm
        ? h('div', { style: { textAlign: 'right' } },
            h('div', { style: { fontWeight: '650' } }, fmtNum(p.e1rm)),
            h('div', { style: { fontSize: '11px', color: 'var(--muted-2)' } }, 'est. 1RM'))
        : null
    ))
  ));

  return { title: ex.name, back: '#/progress', el: wrap };
}
