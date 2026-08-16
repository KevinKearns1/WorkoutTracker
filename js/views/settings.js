import { getState, setSetting, exportJSON, importJSON, resetAll } from '../store.js';
import { h, card, toast, confirmSheet, sheet } from '../ui.js';

export function renderSettings() {
  const { settings, sessions, templates, customExercises } = getState();
  const wrap = h('div', {});

  // ---- units
  wrap.appendChild(card(
    h('div', { class: 'card-head' },
      h('h2', {}, 'Units'),
      h('span', { class: 'hint' }, 'converts your history')),
    h('div', { class: 'seg' },
      ['lb', 'kg'].map((u) => h('button', {
        class: settings.units === u ? 'active' : '',
        onclick: () => { setSetting('units', u); toast(`Switched to ${u}`); }
      }, u === 'lb' ? 'Pounds' : 'Kilograms')))
  ));

  // ---- goal + rest
  wrap.appendChild(card(
    h('div', { class: 'switch-row' },
      h('div', {},
        h('div', { class: 'sr-label' }, 'Weekly goal'),
        h('div', { class: 'sr-sub' }, 'Workouts per week to keep a streak alive')),
      counter(settings.weeklyGoal, 1, 14, (v) => setSetting('weeklyGoal', v))
    ),
    h('div', { class: 'switch-row' },
      h('div', {},
        h('div', { class: 'sr-label' }, 'Rest timer'),
        h('div', { class: 'sr-sub' }, 'Starts when you check off a set')),
      counter(settings.restDefaultSec, 0, 600, (v) => setSetting('restDefaultSec', v), 15, (v) => v === 0 ? 'Off' : `${v}s`)
    ),
    h('div', { class: 'switch-row' },
      h('div', {},
        h('div', { class: 'sr-label' }, 'Body weight'),
        h('div', { class: 'sr-sub' }, `Optional. Counts pull-ups and dips toward volume (${settings.units})`)),
      h('input', {
        class: 'input',
        style: { width: '96px', textAlign: 'center' },
        type: 'text',
        inputmode: 'decimal',
        value: settings.bodyweight || '',
        placeholder: '0',
        onchange: (e) => {
          const n = Number(e.target.value);
          setSetting('bodyweight', Number.isFinite(n) && n >= 0 ? n : 0);
        }
      })
    )
  ));

  // ---- data
  wrap.appendChild(h('div', { class: 'section-label' }, 'Your data'));
  wrap.appendChild(card(
    h('div', { class: 'kv' }, h('span', {}, 'Workouts logged'), h('span', {}, String(sessions.length))),
    h('div', { class: 'kv' }, h('span', {}, 'Saved templates'), h('span', {}, String(templates.length))),
    h('div', { class: 'kv' }, h('span', {}, 'Custom exercises'), h('span', {}, String(customExercises.length))),
    h('p', { style: { color: 'var(--muted)', fontSize: '12.5px', margin: '12px 0 0' } },
      'Everything lives on this device only — nothing is uploaded anywhere. Back up before clearing Safari data or switching phones.')
  ));

  wrap.appendChild(h('button', {
    class: 'btn btn-ghost btn-block',
    style: { marginBottom: '10px' },
    onclick: () => openBackupSheet()
  }, 'Back up / restore'));

  wrap.appendChild(h('button', {
    class: 'btn btn-ghost btn-block',
    style: { color: 'var(--danger)' },
    onclick: async () => {
      if (await confirmSheet({
        title: 'Erase everything?',
        message: 'All workouts, templates, and custom exercises are permanently deleted from this device.',
        confirmLabel: 'Erase',
        danger: true
      })) {
        resetAll();
        toast('All data erased');
      }
    }
  }, 'Erase all data'));

  wrap.appendChild(h('p', {
    style: { color: 'var(--muted-2)', fontSize: '11.5px', textAlign: 'center', marginTop: '22px' }
  }, 'Ironlog · offline workout tracker'));

  return { title: 'Settings', el: wrap };
}

function counter(value, min, max, onChange, step = 1, format = String) {
  const val = h('span', { class: 'stepper-val' }, format(value));
  let v = value;
  const set = (next) => {
    v = Math.max(min, Math.min(max, next));
    val.textContent = format(v);
    onChange(v);
  };
  return h('div', { class: 'stepper' },
    h('button', { 'aria-label': 'Decrease', onclick: () => set(v - step) }, '−'),
    val,
    h('button', { 'aria-label': 'Increase', onclick: () => set(v + step) }, '+')
  );
}

function openBackupSheet() {
  sheet({
    title: 'Back up / restore',
    build: (self) => {
      const area = h('textarea', {
        class: 'input',
        style: { minHeight: '150px', fontFamily: 'ui-monospace, monospace', fontSize: '11px', resize: 'vertical' },
        spellcheck: 'false'
      });
      area.value = exportJSON();

      return h('div', {},
        h('p', { style: { color: 'var(--muted)', fontSize: '13px', marginTop: 0 } },
          'This is your whole history as text. Copy it somewhere safe — a note, an email to yourself. Paste one back in to restore.'),
        area,
        h('button', {
          class: 'btn btn-ghost btn-block',
          style: { margin: '10px 0' },
          onclick: async () => {
            try {
              await navigator.clipboard.writeText(area.value);
              toast('Copied to clipboard', { kind: 'good' });
            } catch {
              area.select();
              toast('Select all and copy');
            }
          }
        }, 'Copy backup'),
        h('button', {
          class: 'btn btn-outline btn-block',
          onclick: async () => {
            if (!await confirmSheet({
              title: 'Restore from this text?',
              message: 'Your current data on this device is replaced by whatever is in the box.',
              confirmLabel: 'Restore',
              danger: true
            })) return;
            try {
              importJSON(area.value);
              self.close();
              toast('Restored', { kind: 'good' });
            } catch (err) {
              toast(`Could not restore: ${err.message}`);
            }
          }
        }, 'Restore from text')
      );
    }
  });
}
