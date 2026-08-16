import { exerciseById } from './store.js';

export const DAY = 86400000;

// ------------------------------------------------------------------- dates

export function startOfDay(ts) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Weeks run Monday to Sunday. */
export function startOfWeek(ts) {
  const d = new Date(startOfDay(ts));
  const shift = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - shift);
  return d.getTime();
}

export function dayKey(ts) {
  const d = new Date(ts);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function relativeDay(ts) {
  const diff = Math.round((startOfDay(Date.now()) - startOfDay(ts)) / DAY);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7) return `${diff} days ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatDuration(ms) {
  const mins = Math.round(ms / 60000);
  if (mins < 1) return '<1m';
  if (mins < 60) return `${mins}m`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// -------------------------------------------------------------- set math

/** Epley estimate of a one-rep max. Comparable across different rep ranges. */
export function e1rm(weight, reps) {
  if (!weight || !reps) return 0;
  return reps === 1 ? weight : weight * (1 + reps / 30);
}

/** Weight moved by one set. Bodyweight moves count the lifter, if they set it. */
export function setVolume(set, kind, bodyweight = 0) {
  if (kind === 'time') return 0;
  const reps = set.reps || 0;
  if (!reps) return 0;
  if (kind === 'bodyweight_reps') return (bodyweight + (set.weight || 0)) * reps;
  return (set.weight || 0) * reps;
}

export function sessionVolume(session, bodyweight = 0) {
  return session.entries.reduce((total, entry) => {
    const kind = (exerciseById(entry.exerciseId) || {}).kind || 'weight_reps';
    return total + entry.sets.reduce((sum, s) => sum + setVolume(s, kind, bodyweight), 0);
  }, 0);
}

export function sessionSetCount(session) {
  return session.entries.reduce((n, e) => n + e.sets.length, 0);
}

// ------------------------------------------------------- personal records

const EMPTY_BESTS = { weight: 0, e1rm: 0, volume: 0, reps: 0, seconds: 0 };

/** Best marks for one exercise across saved history, optionally up to a cutoff. */
export function bestsFor(sessions, exerciseId, beforeTs = Infinity) {
  const best = { ...EMPTY_BESTS };
  for (const ses of sessions) {
    if (ses.startedAt >= beforeTs) continue;
    for (const entry of ses.entries) {
      if (entry.exerciseId !== exerciseId) continue;
      for (const s of entry.sets) foldSet(best, s);
    }
  }
  return best;
}

export function foldSet(best, s) {
  if (s.seconds) best.seconds = Math.max(best.seconds, s.seconds);
  if (s.reps) best.reps = Math.max(best.reps, s.reps);
  if (s.weight) best.weight = Math.max(best.weight, s.weight);
  if (s.weight && s.reps) {
    best.e1rm = Math.max(best.e1rm, e1rm(s.weight, s.reps));
    best.volume = Math.max(best.volume, s.weight * s.reps);
  }
  return best;
}

/**
 * Which records a set breaks, given the marks to beat. Returns [] for none.
 * A heavier top single and a better estimated max are worth calling out
 * separately, so both can fire on the same set.
 */
export function prsForSet(set, best, kind) {
  const hits = [];
  if (kind === 'time') {
    if (set.seconds && set.seconds > best.seconds) hits.push('Longest hold');
    return hits;
  }
  if (kind === 'bodyweight_reps' && !set.weight) {
    if (set.reps && set.reps > best.reps) hits.push('Most reps');
    return hits;
  }
  if (set.weight && set.weight > best.weight) hits.push('Heaviest');
  if (set.weight && set.reps && e1rm(set.weight, set.reps) > best.e1rm + 0.01) hits.push('Best est. 1RM');
  return hits;
}

// ------------------------------------------------------------ aggregations

/** One row per week, oldest first, including weeks with no training. */
export function weeklyVolume(sessions, weeks, bodyweight = 0) {
  const thisWeek = startOfWeek(Date.now());
  const buckets = new Map();
  for (let i = weeks - 1; i >= 0; i--) {
    const d = new Date(thisWeek);
    d.setDate(d.getDate() - i * 7);
    buckets.set(startOfWeek(d.getTime()), { volume: 0, sessions: 0 });
  }
  for (const ses of sessions) {
    const wk = startOfWeek(ses.startedAt);
    const b = buckets.get(wk);
    if (!b) continue;
    b.volume += sessionVolume(ses, bodyweight);
    b.sessions += 1;
  }
  return [...buckets.entries()].map(([week, v]) => ({ week, ...v }));
}

export function sessionsThisWeek(sessions) {
  const wk = startOfWeek(Date.now());
  return sessions.filter((s) => startOfWeek(s.startedAt) === wk).length;
}

/** Consecutive weeks that met the goal. The current week counts once met. */
export function weekStreak(sessions, goal) {
  if (!sessions.length || goal < 1) return 0;
  const counts = new Map();
  for (const s of sessions) {
    const wk = startOfWeek(s.startedAt);
    counts.set(wk, (counts.get(wk) || 0) + 1);
  }

  let cursor = startOfWeek(Date.now());
  let streak = 0;
  if ((counts.get(cursor) || 0) < goal) {
    // This week is still in progress, so it can't break a streak yet.
    cursor = startOfWeek(cursor - DAY);
  }
  while ((counts.get(cursor) || 0) >= goal) {
    streak += 1;
    cursor = startOfWeek(cursor - DAY);
  }
  return streak;
}

export function daysSinceLast(sessions) {
  if (!sessions.length) return null;
  const latest = Math.max(...sessions.map((s) => s.startedAt));
  return Math.round((startOfDay(Date.now()) - startOfDay(latest)) / DAY);
}

/** Set counts per muscle. The primary mover gets full credit, helpers half. */
export function muscleDistribution(sessions, days) {
  const cutoff = startOfDay(Date.now()) - (days - 1) * DAY;
  const tally = new Map();
  for (const ses of sessions) {
    if (ses.startedAt < cutoff) continue;
    for (const entry of ses.entries) {
      const ex = exerciseById(entry.exerciseId);
      if (!ex) continue;
      ex.muscles.forEach((m, i) => {
        tally.set(m, (tally.get(m) || 0) + entry.sets.length * (i === 0 ? 1 : 0.5));
      });
    }
  }
  return [...tally.entries()]
    .map(([muscle, sets]) => ({ muscle, sets: Math.round(sets * 10) / 10 }))
    .sort((a, b) => b.sets - a.sets);
}

/** Trained-or-not per day for the last N weeks, aligned to Monday columns. */
export function trainingCalendar(sessions, weeks) {
  const counts = new Map();
  for (const s of sessions) {
    const k = dayKey(s.startedAt);
    counts.set(k, (counts.get(k) || 0) + 1);
  }
  const end = startOfWeek(Date.now()) + 6 * DAY;
  const start = startOfWeek(Date.now()) - (weeks - 1) * 7 * DAY;
  const days = [];
  for (let t = start; t <= end; t += DAY) {
    days.push({ ts: t, count: counts.get(dayKey(t)) || 0, future: t > Date.now() });
  }
  return days;
}

/** Estimated-1RM progression for one exercise: best set per training day. */
export function exerciseProgression(sessions, exerciseId) {
  const byDay = new Map();
  for (const ses of sessions) {
    for (const entry of ses.entries) {
      if (entry.exerciseId !== exerciseId) continue;
      const key = startOfDay(ses.startedAt);
      const row = byDay.get(key) || { ts: key, e1rm: 0, weight: 0, reps: 0, sets: 0, volume: 0 };
      for (const s of entry.sets) {
        row.sets += 1;
        row.volume += (s.weight || 0) * (s.reps || 0);
        const est = e1rm(s.weight, s.reps);
        if (est > row.e1rm) {
          row.e1rm = est;
          row.weight = s.weight;
          row.reps = s.reps;
        }
      }
      byDay.set(key, row);
    }
  }
  return [...byDay.values()].sort((a, b) => a.ts - b.ts);
}

export function lifetimeTotals(sessions, bodyweight = 0) {
  let volume = 0;
  let sets = 0;
  let reps = 0;
  let ms = 0;
  for (const s of sessions) {
    volume += sessionVolume(s, bodyweight);
    ms += Math.max(0, (s.endedAt || s.startedAt) - s.startedAt);
    for (const e of s.entries) {
      sets += e.sets.length;
      reps += e.sets.reduce((n, x) => n + (x.reps || 0), 0);
    }
  }
  return { workouts: sessions.length, volume, sets, reps, ms };
}

/** The most recent saved sets for an exercise, used to prefill the next session. */
export function lastPerformance(sessions, exerciseId) {
  for (const ses of sessions) {
    const entry = ses.entries.find((e) => e.exerciseId === exerciseId);
    if (entry && entry.sets.length) return { ts: ses.startedAt, sets: entry.sets };
  }
  return null;
}
