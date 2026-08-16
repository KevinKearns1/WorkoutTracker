import {
  getState, update, updateActive, startSession, finishSession, discardSession,
  addSetToEntry, newEntry, exerciseById, deleteSession, saveTemplate, uid
} from '../store.js';
import {
  bestsFor, foldSet, prsForSet, sessionVolume, formatDuration, formatClock,
  relativeDay, lastPerformance, sessionSetCount, e1rm
} from '../stats.js';
import { h, sheet, toast, confirmSheet, fmtNum, fmtWeight, fmtVolume, clear, emptyState } from '../ui.js';
import { openExercisePicker } from './picker.js';
import { startRest, stopRest, primeAudio } from '../timer.js';

const CHECK = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 13l4 4L19 7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const DOTS = `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>`;

const num = (v) => {
  const t = String(v).trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

// -------------------------------------------------------- start a workout

/** The one entry point for "I want to train now". */
export function openStartSheet() {
  const { templates } = getState();

  sheet({
    title: 'Start a workout',
    build: (self) => h('div', {},
      h('button', {
        class: 'btn btn-primary btn-block btn-lg',
        style: { marginBottom: '10px' },
        onclick: () => {
          self.close();
          openExercisePicker({
            multi: false,
            onPick: ([id]) => {
              startSession({ name: exerciseById(id).name, exerciseIds: [id] });
              location.hash = '#/session';
            }
          });
        }
      }, 'Just one exercise'),

      h('button', {
        class: 'btn btn-ghost btn-block',
        style: { marginBottom: '18px' },
        onclick: () => {
          self.close();
          startSession({ name: 'Quick Workout' });
          location.hash = '#/session';
        }
      }, 'Empty workout'),

      h('div', { class: 'section-label' }, templates.length ? 'Your workouts' : 'Saved workouts'),

      templates.length
        ? h('div', { class: 'card card-flush' },
            templates.map((t) => h('button', {
              class: 'list-item',
              onclick: () => {
                self.close();
                startSession({ templateId: t.id });
                location.hash = '#/session';
              }
            },
              h('div', { class: 'avatar' }, t.name.slice(0, 1).toUpperCase()),
              h('div', { class: 'list-main' },
                h('div', { class: 'list-title' }, t.name),
                h('div', { class: 'list-sub' },
                  `${t.items.length} exercise${t.items.length === 1 ? '' : 's'} · ` +
                  t.items.slice(0, 3).map((i) => exerciseById(i.exerciseId)?.name).filter(Boolean).join(', '))
              )
            ))
          )
        : h('p', { style: { color: 'var(--muted)', fontSize: '13.5px', margin: '0 2px' } },
            'Build one on the Workouts tab, or just start an empty workout and save it as a template when you finish.')
    )
  });
}

// ------------------------------------------------------------ active view

export function renderSession() {
  const state = getState();
  const active = state.active;

  if (!active) {
    return {
      title: 'Workout',
      el: emptyState('🏋️', 'No workout in progress', 'Start one from the Today tab.',
        h('a', { class: 'btn btn-primary', href: '#/home' }, 'Go to Today'))
    };
  }

  const { units, restDefaultSec, bodyweight } = state.settings;
  const wrap = h('div', {});
  const summaryEl = h('div', { class: 'stat-row' });

  const refreshSummary = () => {
    const done = active.entries.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0);
    const vol = sessionVolume({ entries: active.entries.map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) })) }, bodyweight);
    clear(summaryEl);
    summaryEl.append(
      h('div', { class: 'stat' }, h('div', { class: 'stat-value', id: 'elapsedVal' }, formatDuration(Date.now() - active.startedAt)), h('div', { class: 'stat-label' }, 'Elapsed')),
      h('div', { class: 'stat' }, h('div', { class: 'stat-value' }, String(done)), h('div', { class: 'stat-label' }, 'Sets done')),
      h('div', { class: 'stat' }, h('div', { class: 'stat-value' }, fmtVolume(vol, units)), h('div', { class: 'stat-label' }, 'Volume'))
    );
  };
  refreshSummary();

  const tick = setInterval(() => {
    const el = document.getElementById('elapsedVal');
    if (el) el.textContent = formatDuration(Date.now() - active.startedAt);
  }, 15000);

  wrap.appendChild(summaryEl);

  active.entries.forEach((entry, ei) => {
    wrap.appendChild(exerciseBlock(entry, ei, { units, restDefaultSec, bodyweight, refreshSummary }));
  });

  wrap.appendChild(h('button', {
    class: 'btn btn-accent-soft btn-block',
    style: { marginBottom: '10px' },
    onclick: () => openExercisePicker({
      exclude: active.entries.map((e) => e.exerciseId),
      onPick: (ids) => updateActive((a) => ids.forEach((id) => a.entries.push(newEntry(id, 3))))
    })
  }, '+ Add exercise'));

  wrap.appendChild(h('button', {
    class: 'btn btn-primary btn-block btn-lg',
    style: { marginBottom: '10px' },
    onclick: () => finishFlow()
  }, 'Finish workout'));

  wrap.appendChild(h('button', {
    class: 'btn btn-ghost btn-block',
    onclick: async () => {
      if (await confirmSheet({
        title: 'Discard workout?',
        message: 'Everything logged in this session will be thrown away.',
        confirmLabel: 'Discard',
        danger: true
      })) {
        stopRest();
        discardSession();
        location.hash = '#/home';
      }
    }
  }, 'Discard'));

  return {
    title: active.name,
    action: h('button', { class: 'link-btn', onclick: () => finishFlow() }, 'Finish'),
    el: wrap,
    destroy: () => clearInterval(tick)
  };
}

function exerciseBlock(entry, ei, ctx) {
  const ex = exerciseById(entry.exerciseId);
  const kind = ex?.kind || 'weight_reps';
  const { units, restDefaultSec, bodyweight, refreshSummary } = ctx;
  const state = getState();

  const block = h('div', { class: 'ex-block' });

  block.appendChild(h('div', { class: 'ex-head' },
    h('div', { class: 'ex-name' },
      ex?.name || 'Unknown',
      h('div', { class: 'ex-meta' }, [ex?.equipment, ex?.muscles?.[0]].filter(Boolean).join(' · '))
    ),
    h('button', {
      class: 'icon-btn',
      'aria-label': 'Exercise options',
      html: DOTS,
      onclick: () => openEntryMenu(entry, ei)
    })
  ));

  const grid = h('div', { class: 'set-grid' });

  const last = lastPerformance(state.sessions, entry.exerciseId);
  if (last) {
    const preview = last.sets.slice(0, 4).map((s) => summarizeSet(s, kind, units)).join(' · ');
    grid.appendChild(h('div', { class: 'prev-hint' },
      `${relativeDay(last.ts)}: ${preview}`,
      h('button', {
        onclick: () => {
          updateActive((a) => {
            const target = a.entries[ei];
            last.sets.forEach((src, i) => {
              if (!target.sets[i]) target.sets.push({ ...src, done: false });
              else if (!target.sets[i].done) Object.assign(target.sets[i], { ...src, done: false, prs: undefined });
            });
          });
        }
      }, 'Copy')
    ));
  }

  grid.appendChild(h('div', { class: 'set-head' },
    h('span', {}, 'Set'),
    kind === 'time' ? h('span', { style: { gridColumn: 'span 2' } }, 'Seconds') : h('span', {}, units),
    kind === 'time' ? null : h('span', {}, 'Reps'),
    h('span', {}, '✓')
  ));

  entry.sets.forEach((set, si) => grid.appendChild(setRow(entry, ei, set, si, kind, ctx)));

  grid.appendChild(h('div', { class: 'set-actions' },
    h('button', { class: 'mini', onclick: () => addSetToEntry(ei) }, '+ Add set'),
    entry.sets.length > 1
      ? h('button', {
          class: 'mini',
          onclick: () => updateActive((a) => a.entries[ei].sets.pop())
        }, '– Remove set')
      : null
  ));

  block.appendChild(grid);
  return block;

  function summarizeSet(s, k, u) {
    if (k === 'time') return `${s.seconds || 0}s`;
    if (k === 'bodyweight_reps' && !s.weight) return `${s.reps || 0} reps`;
    return `${fmtNum(s.weight)}${u} × ${s.reps || 0}`;
  }
}

function setRow(entry, ei, set, si, kind, ctx) {
  const { units, restDefaultSec, bodyweight, refreshSummary } = ctx;

  const row = h('div', { class: `set-row${set.done ? ' is-done' : ''}` });
  const indexCell = h('div', { class: 'set-index' }, String(si + 1));

  const write = (patch) => updateActive((a) => Object.assign(a.entries[ei].sets[si], patch), { silent: true });

  const field = (opts) => h('input', {
    class: 'set-input',
    type: 'text',
    inputmode: opts.decimal ? 'decimal' : 'numeric',
    placeholder: opts.placeholder,
    value: opts.value ?? '',
    onfocus: (e) => e.target.select(),
    oninput: (e) => write({ [opts.key]: num(e.target.value) })
  });

  let inputs;
  if (kind === 'time') {
    const secs = field({ key: 'seconds', value: set.seconds, placeholder: '60' });
    secs.style.gridColumn = 'span 2';
    inputs = [secs];
  } else {
    const prev = lastPerformance(getState().sessions, entry.exerciseId);
    const ghost = prev?.sets?.[si];
    inputs = [
      field({
        key: 'weight',
        value: set.weight,
        decimal: true,
        placeholder: ghost?.weight != null ? fmtNum(ghost.weight) : (kind === 'bodyweight_reps' ? '+0' : '0')
      }),
      field({ key: 'reps', value: set.reps, placeholder: ghost?.reps != null ? String(ghost.reps) : '0' })
    ];
  }

  const check = h('button', {
    class: `set-check${set.done ? ' on' : ''}`,
    'aria-label': `Complete set ${si + 1}`,
    html: CHECK
  });

  check.onclick = () => {
    primeAudio();
    const live = getState().active.entries[ei].sets[si];

    if (live.done) {
      write({ done: false, prs: undefined });
      row.classList.remove('is-done');
      check.classList.remove('on');
      row.querySelector('.pr-flash')?.remove();
      refreshSummary();
      return;
    }

    // Pull whatever is currently typed, in case the field never fired input.
    if (kind === 'time') {
      write({ seconds: num(inputs[0].value) });
    } else {
      write({ weight: num(inputs[0].value), reps: num(inputs[1].value) });
    }

    const filled = getState().active.entries[ei].sets[si];
    const empty = kind === 'time'
      ? !filled.seconds
      : !filled.reps || (kind === 'weight_reps' && filled.weight == null);
    if (empty) {
      toast(kind === 'time' ? 'Add a duration first' : 'Add reps first');
      inputs[kind === 'time' ? 0 : 1].focus();
      return;
    }

    const prs = detectPRs(entry, ei, si, kind);
    write({ done: true, prs: prs.length ? prs : undefined });

    row.classList.add('is-done');
    check.classList.add('on');
    if (prs.length) {
      indexCell.appendChild(h('span', { class: 'pr-flash' }, 'PR'));
      toast(`${prs[0]} — ${exerciseById(entry.exerciseId)?.name}`, { kind: 'pr' });
    }

    refreshSummary();
    startRest(restDefaultSec);
  };

  row.append(indexCell, ...inputs, check);
  if (set.done && set.prs?.length) indexCell.appendChild(h('span', { class: 'pr-flash' }, 'PR'));
  return row;
}

/** Compare against saved history plus the sets already completed today. */
function detectPRs(entry, ei, si, kind) {
  const state = getState();
  const history = bestsFor(state.sessions, entry.exerciseId);

  // The first time you ever do a lift, every set is technically a record.
  // That is noise, not achievement — treat session one as the baseline.
  if (!history.weight && !history.reps && !history.seconds) return [];

  const best = { ...history };
  state.active.entries[ei].sets.forEach((s, i) => {
    if (i !== si && s.done) foldSet(best, s);
  });
  const set = state.active.entries[ei].sets[si];
  return prsForSet(set, best, kind);
}

function openEntryMenu(entry, ei) {
  const ex = exerciseById(entry.exerciseId);
  sheet({
    title: ex?.name || 'Exercise',
    build: (self) => h('div', { class: 'card card-flush' },
      ei > 0 ? h('button', {
        class: 'list-item',
        onclick: () => {
          updateActive((a) => a.entries.splice(ei - 1, 0, a.entries.splice(ei, 1)[0]));
          self.close();
        }
      }, h('div', { class: 'list-main' }, h('div', { class: 'list-title' }, 'Move up'))) : null,

      ei < getState().active.entries.length - 1 ? h('button', {
        class: 'list-item',
        onclick: () => {
          updateActive((a) => a.entries.splice(ei + 1, 0, a.entries.splice(ei, 1)[0]));
          self.close();
        }
      }, h('div', { class: 'list-main' }, h('div', { class: 'list-title' }, 'Move down'))) : null,

      h('button', {
        class: 'list-item',
        onclick: () => { self.close(); location.hash = `#/exercise/${entry.exerciseId}`; }
      }, h('div', { class: 'list-main' }, h('div', { class: 'list-title' }, 'View history'))),

      h('button', {
        class: 'list-item',
        onclick: () => {
          updateActive((a) => a.entries.splice(ei, 1));
          self.close();
        }
      }, h('div', { class: 'list-main' },
        h('div', { class: 'list-title', style: { color: 'var(--danger)' } }, 'Remove from workout')))
    )
  });
}

// ---------------------------------------------------------------- finish

function finishFlow() {
  const active = getState().active;
  if (!active) return;

  const done = active.entries.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0);
  if (done === 0) {
    toast('Check off at least one set first');
    return;
  }

  const wasAdHoc = !active.templateId;
  const name = active.name;
  const entrySnapshot = active.entries.map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) })).filter((e) => e.sets.length);
  const session = finishSession();
  if (!session) return;

  stopRest();
  location.hash = '#/home';
  openSummarySheet(session, { offerTemplate: wasAdHoc, name, entrySnapshot });
}

function openSummarySheet(session, { offerTemplate, name, entrySnapshot }) {
  const { units, bodyweight } = getState().settings;

  // A climbing set of sets can break the same record three times. Report the
  // best one per exercise per record type, not every rung of the ladder.
  const bestPR = new Map();
  session.entries.forEach((e) => e.sets.forEach((s) => {
    (s.prs || []).forEach((what) => {
      const key = `${e.exerciseId}|${what}`;
      const score = what === 'Best est. 1RM' ? e1rm(s.weight, s.reps)
        : what === 'Longest hold' ? (s.seconds || 0)
        : what === 'Most reps' ? (s.reps || 0)
        : (s.weight || 0);
      const prev = bestPR.get(key);
      if (!prev || score > prev.score) bestPR.set(key, { what, exerciseId: e.exerciseId, set: s, score });
    });
  }));
  const prs = [...bestPR.values()];

  const prValue = (p) => {
    const s = p.set;
    if (p.what === 'Longest hold') return formatClock(s.seconds || 0);
    if (p.what === 'Most reps') return `${s.reps} reps`;
    if (p.what === 'Best est. 1RM') return fmtWeight(e1rm(s.weight, s.reps), units);
    return `${fmtWeight(s.weight, units)} × ${s.reps}`;
  };

  sheet({
    title: 'Workout complete',
    build: (self) => h('div', {},
      h('div', { class: 'stat-row' },
        h('div', { class: 'stat' },
          h('div', { class: 'stat-value' }, formatDuration(session.endedAt - session.startedAt)),
          h('div', { class: 'stat-label' }, 'Duration')),
        h('div', { class: 'stat' },
          h('div', { class: 'stat-value' }, String(sessionSetCount(session))),
          h('div', { class: 'stat-label' }, 'Sets')),
        h('div', { class: 'stat' },
          h('div', { class: 'stat-value' }, fmtVolume(sessionVolume(session, bodyweight), units)),
          h('div', { class: 'stat-label' }, 'Volume'))
      ),

      prs.length
        ? h('div', {},
            h('div', { class: 'section-label' }, `${prs.length} personal record${prs.length === 1 ? '' : 's'}`),
            h('div', { class: 'pr-list' }, prs.map((p) => h('div', { class: 'pr-item' },
              h('div', {},
                h('b', {}, exerciseById(p.exerciseId)?.name || '—'),
                h('div', { style: { color: 'var(--muted)', fontSize: '12px' } }, prValue(p))),
              h('span', { class: 'pr-what' }, p.what)
            )))
          )
        : h('p', { style: { color: 'var(--muted)', fontSize: '13.5px' } },
            'No records this time — consistency is the point. Logged and counted.'),

      offerTemplate
        ? h('button', {
            class: 'btn btn-outline btn-block',
            style: { marginTop: '16px' },
            onclick: () => { self.close(); openSaveTemplateSheet(name, entrySnapshot); }
          }, 'Save this as a template')
        : null,

      h('button', {
        class: 'btn btn-primary btn-block btn-lg',
        style: { marginTop: '10px' },
        onclick: () => self.close()
      }, 'Done')
    )
  });
}

function openSaveTemplateSheet(defaultName, entries) {
  sheet({
    title: 'Save as template',
    build: (self) => {
      const input = h('input', { class: 'input', placeholder: 'Workout 1', value: defaultName === 'Quick Workout' ? '' : defaultName });
      return h('div', {},
        h('div', { class: 'field' },
          h('label', {}, 'Name'),
          input,
          h('p', { style: { color: 'var(--muted)', fontSize: '12.5px', marginTop: '8px' } },
            `${entries.length} exercise${entries.length === 1 ? '' : 's'}, with today's set counts as the target.`)
        ),
        h('button', {
          class: 'btn btn-primary btn-block btn-lg',
          onclick: () => {
            const name = input.value.trim() || `Workout ${getState().templates.length + 1}`;
            saveTemplate({
              id: uid('tpl'),
              name,
              items: entries.map((e) => ({
                exerciseId: e.exerciseId,
                targetSets: e.sets.length,
                targetReps: e.sets.find((s) => s.reps)?.reps || null
              }))
            });
            self.close();
            toast(`Saved “${name}”`, { kind: 'good' });
          }
        }, 'Save template')
      );
    }
  });
}

// -------------------------------------------------------- history detail

export function openSessionDetail(session) {
  const { units, bodyweight } = getState().settings;

  sheet({
    title: session.name,
    build: (self) => h('div', {},
      h('p', { style: { color: 'var(--muted)', fontSize: '13px', marginTop: 0 } },
        `${new Date(session.startedAt).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} · ` +
        `${formatDuration(session.endedAt - session.startedAt)} · ` +
        `${fmtVolume(sessionVolume(session, bodyweight), units)}`),

      session.entries.map((e) => {
        const kind = exerciseById(e.exerciseId)?.kind || 'weight_reps';
        return h('div', { class: 'card' },
          h('div', { class: 'card-head' },
            h('h2', {}, exerciseById(e.exerciseId)?.name || 'Unknown'),
            h('span', { class: 'hint' }, `${e.sets.length} set${e.sets.length === 1 ? '' : 's'}`)),
          e.sets.map((s, i) => h('div', { class: 'kv' },
            h('span', {}, `Set ${i + 1}`),
            h('span', {},
              kind === 'time'
                ? formatClock(s.seconds || 0)
                : kind === 'bodyweight_reps' && !s.weight
                  ? `${s.reps} reps`
                  : `${fmtWeight(s.weight, units)} × ${s.reps}`,
              s.prs?.length ? h('span', { class: 'pr-flash' }, 'PR') : null)
          ))
        );
      }),

      h('button', {
        class: 'btn btn-ghost btn-block',
        onclick: async () => {
          if (await confirmSheet({
            title: 'Delete workout?',
            message: 'This removes it from your history and your charts.',
            confirmLabel: 'Delete',
            danger: true
          })) {
            deleteSession(session.id);
            self.close();
            toast('Workout deleted');
          }
        }
      }, 'Delete this workout')
    )
  });
}
