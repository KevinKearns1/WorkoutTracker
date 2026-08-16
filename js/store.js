import { PRESET_EXERCISES, slugify } from './exercises.js';

const KEY = 'ironlog.state.v1';
const LB_PER_KG = 2.2046226218;

function blank() {
  return {
    version: 1,
    settings: { units: 'lb', weeklyGoal: 4, restDefaultSec: 90, bodyweight: 0 },
    customExercises: [],
    templates: [],
    sessions: [],
    active: null
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return blank();
    const parsed = JSON.parse(raw);
    return { ...blank(), ...parsed, settings: { ...blank().settings, ...(parsed.settings || {}) } };
  } catch {
    return blank();
  }
}

let state = load();
const listeners = new Set();
let saveTimer = null;

function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Could not save — storage may be full.', err);
    }
  }, 120);
}

export function getState() {
  return state;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Mutate state, save, and re-render. Pass silent:true to skip the re-render. */
export function update(mutator, opts = {}) {
  mutator(state);
  persist();
  if (!opts.silent) listeners.forEach((fn) => fn(state));
  return state;
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

// ---------------------------------------------------------------- exercises

export function allExercises() {
  return PRESET_EXERCISES.concat(state.customExercises);
}

export function exerciseById(id) {
  return allExercises().find((e) => e.id === id) || null;
}

export function exerciseName(id) {
  const ex = exerciseById(id);
  return ex ? ex.name : 'Unknown exercise';
}

export function addCustomExercise({ name, equipment, muscles, kind }) {
  const trimmed = name.trim();
  let id = slugify(trimmed);
  if (allExercises().some((e) => e.id === id)) id = `${id}-${Math.random().toString(36).slice(2, 5)}`;
  const ex = { id, name: trimmed, equipment, muscles, kind, custom: true };
  update((s) => s.customExercises.push(ex));
  return ex;
}

export function deleteCustomExercise(id) {
  update((s) => {
    s.customExercises = s.customExercises.filter((e) => e.id !== id);
    s.templates.forEach((t) => {
      t.items = t.items.filter((i) => i.exerciseId !== id);
    });
  });
}

// ---------------------------------------------------------------- templates

export function saveTemplate(tpl) {
  update((s) => {
    const i = s.templates.findIndex((t) => t.id === tpl.id);
    if (i >= 0) s.templates[i] = tpl;
    else s.templates.push(tpl);
  });
}

export function deleteTemplate(id) {
  update((s) => {
    s.templates = s.templates.filter((t) => t.id !== id);
  });
}

export function templateById(id) {
  return state.templates.find((t) => t.id === id) || null;
}

// ----------------------------------------------------------------- sessions

function emptySet(kind) {
  return kind === 'time'
    ? { seconds: null, done: false }
    : { weight: null, reps: null, done: false };
}

export function newEntry(exerciseId, setCount = 1) {
  const kind = (exerciseById(exerciseId) || {}).kind || 'weight_reps';
  return {
    exerciseId,
    sets: Array.from({ length: Math.max(1, setCount) }, () => emptySet(kind))
  };
}

export function startSession({ templateId = null, name = '', exerciseIds = [] } = {}) {
  const tpl = templateId ? templateById(templateId) : null;
  const entries = tpl
    ? tpl.items.map((i) => newEntry(i.exerciseId, i.targetSets))
    : exerciseIds.map((id) => newEntry(id, 3));

  update((s) => {
    s.active = {
      id: uid('ses'),
      startedAt: Date.now(),
      templateId,
      name: name || (tpl ? tpl.name : 'Quick Workout'),
      entries,
      notes: ''
    };
  });
  return state.active;
}

export function updateActive(mutator, opts) {
  if (!state.active) return;
  update((s) => mutator(s.active), opts);
}

export function addSetToEntry(entryIndex) {
  updateActive((a) => {
    const entry = a.entries[entryIndex];
    const kind = (exerciseById(entry.exerciseId) || {}).kind || 'weight_reps';
    const last = entry.sets[entry.sets.length - 1];
    // Carry the previous set's numbers forward — usually the next set matches.
    entry.sets.push(last ? { ...last, done: false } : emptySet(kind));
  });
}

export function finishSession() {
  const a = state.active;
  if (!a) return null;

  // Only completed sets become history; half-filled rows are noise.
  const entries = a.entries
    .map((e) => ({ exerciseId: e.exerciseId, sets: e.sets.filter((s) => s.done) }))
    .filter((e) => e.sets.length > 0);

  if (entries.length === 0) {
    update((s) => { s.active = null; });
    return null;
  }

  const session = {
    id: a.id,
    startedAt: a.startedAt,
    endedAt: Date.now(),
    templateId: a.templateId,
    name: a.name,
    entries,
    notes: a.notes || ''
  };

  update((s) => {
    s.sessions.push(session);
    s.sessions.sort((x, y) => y.startedAt - x.startedAt);
    s.active = null;
  });
  return session;
}

export function discardSession() {
  update((s) => { s.active = null; });
}

export function deleteSession(id) {
  update((s) => {
    s.sessions = s.sessions.filter((x) => x.id !== id);
  });
}

// ----------------------------------------------------------------- settings

export function setSetting(key, value) {
  if (key === 'units' && value !== state.settings.units) {
    convertAllWeights(state.settings.units, value);
    return;
  }
  update((s) => { s.settings[key] = value; });
}

/** Weights are stored in whatever unit is active, so switching converts history. */
function convertAllWeights(from, to) {
  const f = from === 'lb' && to === 'kg' ? 1 / LB_PER_KG : LB_PER_KG;
  // Two decimals so toggling units back and forth doesn't slowly drift the
  // numbers; the UI only ever displays one.
  const conv = (w) => (w == null ? w : Math.round(w * f * 100) / 100);

  update((s) => {
    s.settings.units = to;
    s.settings.bodyweight = conv(s.settings.bodyweight) || 0;
    const walk = (entries) => entries.forEach((e) => e.sets.forEach((set) => {
      if ('weight' in set) set.weight = conv(set.weight);
    }));
    s.sessions.forEach((ses) => walk(ses.entries));
    if (s.active) walk(s.active.entries);
  });
}

// ------------------------------------------------------------ backup/restore

export function exportJSON() {
  return JSON.stringify({ ...state, active: null, exportedAt: new Date().toISOString() }, null, 2);
}

export function importJSON(text) {
  const parsed = JSON.parse(text);
  if (!parsed || !Array.isArray(parsed.sessions)) throw new Error('Not an Ironlog backup file.');
  update((s) => {
    Object.assign(s, blank(), parsed, {
      settings: { ...blank().settings, ...(parsed.settings || {}) },
      active: null
    });
  });
}

export function resetAll() {
  state = blank();
  persist();
  listeners.forEach((fn) => fn(state));
}
