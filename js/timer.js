// Rest timer. Driven off an end timestamp rather than a countdown variable so
// that backgrounding the app (very likely, mid-set) doesn't drift the clock.

import { formatClock } from './stats.js';

let endsAt = 0;
let tick = null;
let audio = null;

function bar() {
  return document.getElementById('restBar');
}

/** iOS only allows audio created during a gesture, so prime it on set completion. */
export function primeAudio() {
  if (audio) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  try {
    audio = new Ctx();
  } catch {
    audio = null;
  }
}

function beep() {
  if (!audio) return;
  if (audio.state === 'suspended') audio.resume();
  const now = audio.currentTime;
  [880, 1174].forEach((freq, i) => {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = freq;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.0001, now + i * 0.16);
    gain.gain.exponentialRampToValueAtTime(0.22, now + i * 0.16 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.16 + 0.15);
    osc.connect(gain).connect(audio.destination);
    osc.start(now + i * 0.16);
    osc.stop(now + i * 0.16 + 0.18);
  });
}

function render() {
  const el = bar();
  if (!el) return;
  const left = (endsAt - Date.now()) / 1000;

  if (left <= -3) return stopRest();

  el.hidden = false;
  el.classList.toggle('ding', left <= 0);
  el.innerHTML = '';

  const time = document.createElement('div');
  time.className = 'rest-time';
  time.textContent = left > 0 ? formatClock(left) : "Go";

  const label = document.createElement('div');
  label.className = 'rest-label';
  label.textContent = left > 0 ? 'Rest' : 'Rest complete';

  const add = document.createElement('button');
  add.textContent = '+30s';
  add.onclick = () => { endsAt += 30000; render(); };

  const skip = document.createElement('button');
  skip.textContent = left > 0 ? 'Skip' : 'Done';
  skip.onclick = stopRest;

  el.append(time, label, add, skip);

  if (left <= 0 && !el.dataset.dinged) {
    el.dataset.dinged = '1';
    beep();
  }
}

export function startRest(seconds) {
  if (!seconds || seconds <= 0) return;
  endsAt = Date.now() + seconds * 1000;
  const el = bar();
  if (el) delete el.dataset.dinged;
  clearInterval(tick);
  tick = setInterval(render, 250);
  render();
}

export function stopRest() {
  clearInterval(tick);
  tick = null;
  endsAt = 0;
  const el = bar();
  if (el) {
    el.hidden = true;
    el.innerHTML = '';
    delete el.dataset.dinged;
  }
}

export function restActive() {
  return tick !== null;
}
