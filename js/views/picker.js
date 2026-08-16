// The exercise picker. Shared by the template builder and the live session,
// so "add an exercise" behaves identically wherever you are.

import { h, sheet, toast, clear } from '../ui.js';
import { MUSCLES, EQUIPMENT, KINDS } from '../exercises.js';
import { allExercises, addCustomExercise } from '../store.js';

const SEARCH_ICON = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5" stroke-linecap="round"/></svg>`;
const CHECK = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M5 13l4 4L19 7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const KIND_LABEL = {
  weight_reps: 'Weight × reps',
  bodyweight_reps: 'Reps (bodyweight)',
  time: 'Time held'
};

/**
 * @param {object} opts
 * @param {boolean} opts.multi   pick several before confirming
 * @param {string[]} opts.exclude ids already in the workout
 * @param {(ids:string[])=>void} opts.onPick
 */
export function openExercisePicker({ multi = true, exclude = [], onPick }) {
  const selected = new Set();
  let query = '';
  let muscle = 'All';

  const api = sheet({
    title: multi ? 'Add exercises' : 'Pick an exercise',
    full: true,
    build: (self) => {
      const listEl = h('div', { class: 'list' });
      const footer = h('div', { class: 'sheet-footer' });

      const renderFooter = () => {
        clear(footer);
        footer.appendChild(
          h('button', {
            class: 'btn btn-primary btn-block btn-lg',
            disabled: multi && selected.size === 0,
            onclick: () => { onPick([...selected]); self.close(); }
          }, multi
            ? (selected.size === 0 ? 'Select exercises' : `Add ${selected.size} exercise${selected.size === 1 ? '' : 's'}`)
            : 'Add')
        );
      };

      const renderList = () => {
        clear(listEl);
        const q = query.trim().toLowerCase();
        const rows = allExercises()
          .filter((e) => !exclude.includes(e.id))
          .filter((e) => muscle === 'All' || e.muscles.includes(muscle))
          .filter((e) => !q || e.name.toLowerCase().includes(q) || e.equipment.toLowerCase().includes(q))
          .sort((a, b) => a.name.localeCompare(b.name));

        if (rows.length === 0) {
          listEl.appendChild(h('div', { class: 'empty' },
            h('p', {}, query ? `Nothing matches “${query}”.` : 'Nothing here yet.'),
            h('button', {
              class: 'btn btn-outline',
              onclick: () => openCustomExerciseSheet(query, (ex) => {
                selected.add(ex.id);
                query = '';
                searchInput.value = '';
                renderList();
                renderFooter();
                if (!multi) { onPick([ex.id]); self.close(); }
              })
            }, 'Create a custom exercise')
          ));
          return;
        }

        rows.forEach((ex) => {
          const on = selected.has(ex.id);
          listEl.appendChild(
            h('button', {
              class: 'list-item',
              onclick: () => {
                if (!multi) { onPick([ex.id]); self.close(); return; }
                if (on) selected.delete(ex.id); else selected.add(ex.id);
                renderList();
                renderFooter();
              }
            },
              h('div', { class: 'avatar', style: on ? { background: 'var(--accent)', color: '#14100c' } : null },
                on ? h('span', { html: CHECK }) : ex.name.slice(0, 1)),
              h('div', { class: 'list-main' },
                h('div', { class: 'list-title' }, ex.name),
                h('div', { class: 'list-sub' },
                  [ex.equipment, ex.muscles[0], ex.custom ? 'custom' : null].filter(Boolean).join(' · '))
              )
            )
          );
        });
      };

      const searchInput = h('input', {
        class: 'input',
        type: 'search',
        placeholder: 'Search 160+ exercises',
        oninput: (e) => { query = e.target.value; renderList(); }
      });

      const chips = h('div', { class: 'chip-row' },
        ['All', ...MUSCLES].map((m) => h('button', {
          class: `chip${m === muscle ? ' active' : ''}`,
          onclick: (e) => {
            muscle = m;
            [...chips.children].forEach((c) => c.classList.remove('active'));
            e.currentTarget.classList.add('active');
            renderList();
          }
        }, m))
      );

      renderList();
      renderFooter();

      return h('div', {},
        h('div', { class: 'search-wrap' }, h('span', { html: SEARCH_ICON }), searchInput),
        chips,
        h('button', {
          class: 'btn btn-accent-soft btn-block',
          style: { marginBottom: '10px' },
          onclick: () => openCustomExerciseSheet(query, (ex) => {
            if (!multi) { onPick([ex.id]); self.close(); return; }
            selected.add(ex.id);
            renderList();
            renderFooter();
          })
        }, '+ New custom exercise'),
        h('div', { class: 'card card-flush' }, listEl),
        footer
      );
    }
  });

  return api;
}

export function openCustomExerciseSheet(prefillName = '', onCreated) {
  sheet({
    title: 'Custom exercise',
    build: (self) => {
      const name = h('input', { class: 'input', placeholder: 'e.g. Cable Y-Raise', value: prefillName });
      const equip = h('select', { class: 'select' }, EQUIPMENT.map((e) => h('option', { value: e }, e)));
      const primary = h('select', { class: 'select' }, MUSCLES.map((m) => h('option', { value: m }, m)));
      const kind = h('select', { class: 'select' }, KINDS.map((k) => h('option', { value: k }, KIND_LABEL[k])));

      return h('div', {},
        h('div', { class: 'field' }, h('label', {}, 'Name'), name),
        h('div', { class: 'field' }, h('label', {}, 'Equipment'), equip),
        h('div', { class: 'field' }, h('label', {}, 'Primary muscle'), primary),
        h('div', { class: 'field' }, h('label', {}, 'How it is measured'), kind),
        h('button', {
          class: 'btn btn-primary btn-block btn-lg',
          onclick: () => {
            if (!name.value.trim()) return toast('Give it a name first');
            const ex = addCustomExercise({
              name: name.value,
              equipment: equip.value,
              muscles: [primary.value],
              kind: kind.value
            });
            self.close();
            toast(`Added ${ex.name}`, { kind: 'good' });
            if (onCreated) onCreated(ex);
          }
        }, 'Create exercise')
      );
    }
  });
}
