import {
  getState, saveTemplate, deleteTemplate, templateById, exerciseById,
  startSession, uid, allExercises, deleteCustomExercise
} from '../store.js';
import { h, card, toast, confirmSheet, emptyState, sheet } from '../ui.js';
import { openExercisePicker, openCustomExerciseSheet } from './picker.js';

const CHEVRON = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 5l7 7-7 7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

// ------------------------------------------------------------ list screen

export function renderWorkouts() {
  const { templates } = getState();
  const wrap = h('div', {});

  if (templates.length === 0) {
    wrap.appendChild(emptyState(
      '📋',
      'No saved workouts',
      'A saved workout is just a named list of exercises — "Push Day", "Workout 1". Pick it once and every exercise is queued up with empty sets ready to fill.',
      h('a', { class: 'btn btn-primary', href: '#/template/new' }, 'Build one')
    ));
  } else {
    wrap.appendChild(h('div', { class: 'card card-flush' },
      templates.map((t) => h('button', {
        class: 'list-item',
        onclick: () => { location.hash = `#/template/${t.id}`; }
      },
        h('div', { class: 'avatar' }, t.name.slice(0, 1).toUpperCase()),
        h('div', { class: 'list-main' },
          h('div', { class: 'list-title' }, t.name),
          h('div', { class: 'tpl-dots' },
            t.items.slice(0, 4).map((i) =>
              h('span', { class: 'tpl-dot' }, exerciseById(i.exerciseId)?.name || '?')),
            t.items.length > 4 ? h('span', { class: 'tpl-dot' }, `+${t.items.length - 4}`) : null)
        ),
        h('span', { class: 'chevron', html: CHEVRON })
      ))
    ));

    wrap.appendChild(h('a', {
      class: 'btn btn-accent-soft btn-block',
      href: '#/template/new'
    }, '+ New workout'));
  }

  wrap.appendChild(h('div', { class: 'section-label' }, 'Exercise library'));
  wrap.appendChild(h('div', { class: 'card card-flush' },
    h('button', {
      class: 'list-item',
      onclick: () => openExercisePicker({
        multi: false,
        onPick: ([id]) => { location.hash = `#/exercise/${id}`; }
      })
    },
      h('div', { class: 'avatar' }, '🔍'),
      h('div', { class: 'list-main' },
        h('div', { class: 'list-title' }, 'Browse all exercises'),
        h('div', { class: 'list-sub' }, `${allExercises().length} available · view history for any of them`)),
      h('span', { class: 'chevron', html: CHEVRON })
    ),
    h('button', {
      class: 'list-item',
      onclick: () => openCustomExerciseSheet('', () => toast('Added to your library', { kind: 'good' }))
    },
      h('div', { class: 'avatar' }, '+'),
      h('div', { class: 'list-main' },
        h('div', { class: 'list-title' }, 'Add a custom exercise'),
        h('div', { class: 'list-sub' }, 'Anything the built-in list is missing')),
      h('span', { class: 'chevron', html: CHEVRON })
    ),
    getState().customExercises.length
      ? h('button', {
          class: 'list-item',
          onclick: () => openCustomManager()
        },
          h('div', { class: 'avatar' }, '⚙'),
          h('div', { class: 'list-main' },
            h('div', { class: 'list-title' }, 'Manage custom exercises'),
            h('div', { class: 'list-sub' }, `${getState().customExercises.length} of your own`)),
          h('span', { class: 'chevron', html: CHEVRON })
        )
      : null
  ));

  return {
    title: 'Workouts',
    action: templates.length
      ? h('a', { class: 'link-btn', href: '#/template/new' }, 'New')
      : null,
    el: wrap
  };
}

function openCustomManager() {
  sheet({
    title: 'Custom exercises',
    build: () => h('div', { class: 'card card-flush' },
      getState().customExercises.map((ex) => h('div', { class: 'list-item' },
        h('div', { class: 'list-main' },
          h('div', { class: 'list-title' }, ex.name),
          h('div', { class: 'list-sub' }, `${ex.equipment} · ${ex.muscles[0]}`)),
        h('button', {
          class: 'icon-btn',
          style: { color: 'var(--danger)' },
          onclick: async (e) => {
            if (await confirmSheet({
              title: `Delete ${ex.name}?`,
              message: 'It is removed from your library and from any saved workouts. Logged history keeps the sets but loses the name.',
              confirmLabel: 'Delete',
              danger: true
            })) {
              deleteCustomExercise(ex.id);
              e.target.closest('.list-item')?.remove();
            }
          }
        }, '✕')
      ))
    )
  });
}

// --------------------------------------------------------- builder screen

export function renderTemplateEditor({ id }) {
  const isNew = id === 'new';
  const existing = isNew ? null : templateById(id);

  if (!isNew && !existing) {
    return { title: 'Not found', back: '#/workouts', el: emptyState('🤷', 'That workout is gone', 'It may have been deleted.') };
  }

  // Edit a copy; nothing is written until Save.
  const draft = existing
    ? { ...existing, items: existing.items.map((i) => ({ ...i })) }
    : { id: uid('tpl'), name: '', items: [] };

  const wrap = h('div', {});
  const itemsEl = h('div', { class: 'card card-flush' });

  const nameInput = h('input', {
    class: 'input',
    placeholder: `Workout ${getState().templates.length + 1}`,
    value: draft.name,
    oninput: (e) => { draft.name = e.target.value; }
  });

  const renderItems = () => {
    itemsEl.innerHTML = '';
    if (draft.items.length === 0) {
      itemsEl.appendChild(h('div', { class: 'empty', style: { padding: '30px 20px' } },
        h('p', { style: { margin: 0 } }, 'No exercises yet.')));
      return;
    }
    draft.items.forEach((item, i) => {
      const ex = exerciseById(item.exerciseId);
      itemsEl.appendChild(h('div', { class: 'list-item' },
        h('div', { class: 'avatar' }, String(i + 1)),
        h('div', { class: 'list-main' },
          h('div', { class: 'list-title' }, ex?.name || 'Unknown'),
          h('div', { class: 'list-sub' },
            `${item.targetSets} sets${item.targetReps ? ` × ${item.targetReps} reps` : ''}`)),
        h('div', { class: 'stepper' },
          h('button', {
            'aria-label': 'Fewer sets',
            onclick: () => { item.targetSets = Math.max(1, item.targetSets - 1); renderItems(); }
          }, '−'),
          h('span', { class: 'stepper-val' }, String(item.targetSets)),
          h('button', {
            'aria-label': 'More sets',
            onclick: () => { item.targetSets = Math.min(12, item.targetSets + 1); renderItems(); }
          }, '+')
        ),
        h('button', {
          class: 'icon-btn',
          'aria-label': 'Remove',
          onclick: () => { draft.items.splice(i, 1); renderItems(); }
        }, '✕')
      ));
    });
  };
  renderItems();

  wrap.appendChild(card(
    h('div', { class: 'field', style: { margin: 0 } }, h('label', {}, 'Workout name'), nameInput)
  ));

  wrap.appendChild(h('div', { class: 'section-label' }, 'Exercises'));
  wrap.appendChild(itemsEl);

  wrap.appendChild(h('button', {
    class: 'btn btn-accent-soft btn-block',
    style: { margin: '12px 0' },
    onclick: () => openExercisePicker({
      exclude: draft.items.map((i) => i.exerciseId),
      onPick: (ids) => {
        ids.forEach((exerciseId) => draft.items.push({ exerciseId, targetSets: 3, targetReps: null }));
        renderItems();
      }
    })
  }, '+ Add exercises'));

  const commit = () => {
    if (draft.items.length === 0) { toast('Add at least one exercise'); return false; }
    draft.name = draft.name.trim() || `Workout ${getState().templates.length + 1}`;
    saveTemplate(draft);
    return true;
  };

  wrap.appendChild(h('button', {
    class: 'btn btn-primary btn-block btn-lg',
    onclick: () => {
      if (!commit()) return;
      toast(`Saved “${draft.name}”`, { kind: 'good' });
      location.hash = '#/workouts';
    }
  }, isNew ? 'Create workout' : 'Save changes'));

  wrap.appendChild(h('button', {
    class: 'btn btn-ghost btn-block',
    style: { marginTop: '10px' },
    onclick: () => {
      if (!commit()) return;
      startSession({ templateId: draft.id });
      location.hash = '#/session';
    }
  }, 'Save and start now'));

  if (!isNew) {
    wrap.appendChild(h('button', {
      class: 'btn btn-ghost btn-block',
      style: { marginTop: '10px', color: 'var(--danger)' },
      onclick: async () => {
        if (await confirmSheet({
          title: `Delete “${existing.name}”?`,
          message: 'Workouts you already logged with it stay in your history.',
          confirmLabel: 'Delete',
          danger: true
        })) {
          deleteTemplate(draft.id);
          toast('Workout deleted');
          location.hash = '#/workouts';
        }
      }
    }, 'Delete workout'));
  }

  return {
    title: isNew ? 'New workout' : 'Edit workout',
    back: '#/workouts',
    el: wrap
  };
}
