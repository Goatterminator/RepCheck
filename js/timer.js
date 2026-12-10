// Rest timer: floating pill, survives reloads (endsAt persisted), beep + vibration
import { store } from './store.js';
import { fmt, haptic } from './ui.js';
import { scheduleRestNotification, cancelRestNotification } from './native.js';

let el, tick, audioCtx, finishedAt = 0;

function ensureAudio() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch { /* noop */ }
}

function beep() {
  if (!store.get().settings.sound || !audioCtx) return;
  const t0 = audioCtx.currentTime;
  [0, 0.22, 0.44].forEach((d, i) => {
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = 'sine'; o.frequency.value = i === 2 ? 1320 : 880;
    g.gain.setValueAtTime(0.0001, t0 + d);
    g.gain.exponentialRampToValueAtTime(0.25, t0 + d + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.18);
    o.connect(g).connect(audioCtx.destination);
    o.start(t0 + d); o.stop(t0 + d + 0.2);
  });
}

export function startRest(seconds) {
  ensureAudio();
  const sec = Math.max(10, Math.round(seconds));
  store.update((s) => { s.timer = { endsAt: Date.now() + sec * 1000, total: sec }; }, { silent: true });
  finishedAt = 0;
  scheduleRestNotification(store.get().timer.endsAt);
  render();
}

export function stopRest() {
  store.update((s) => { s.timer = null; }, { silent: true });
  cancelRestNotification();
  clearInterval(tick); tick = null;
  el?.remove(); el = null;
  document.body.classList.remove('has-timer');
}

function adjust(delta) {
  store.update((s) => { if (s.timer) { s.timer.endsAt += delta * 1000; s.timer.total = Math.max(10, s.timer.total + delta); } }, { silent: true });
  finishedAt = 0;
  el?.classList.remove('done');
  if (store.get().timer) scheduleRestNotification(store.get().timer.endsAt);
  update();
}

function update() {
  const t = store.get().timer;
  if (!t || !el) return;
  const left = (t.endsAt - Date.now()) / 1000;
  const tEl = el.querySelector('.t');
  if (left <= 0) {
    tEl.textContent = 'Mehet!';
    el.querySelector('.lbl').textContent = '';
    if (!finishedAt) {
      finishedAt = Date.now();
      el.classList.add('done');
      haptic([220, 120, 220]);
      beep();
    }
    if (Date.now() - finishedAt > 6000) stopRest();
  } else {
    tEl.textContent = fmt.dur(Math.ceil(left));
  }
}

export function render() {
  const t = store.get().timer;
  if (!t) { el?.remove(); el = null; document.body.classList.remove('has-timer'); return; }
  document.body.classList.add('has-timer');
  if (!el) {
    el = document.createElement('div');
    el.className = 'rest-pill';
    el.setAttribute('role', 'timer');
    el.innerHTML = `<span class="lbl">Pihenő</span><span class="t">0:00</span>
      <button data-d="-15" aria-label="15 mp-cel kevesebb">−15</button>
      <button data-d="15" aria-label="15 mp-cel több">+15</button>
      <button data-skip aria-label="Pihenő vége">✕</button>`;
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      haptic();
      if (b.dataset.skip != null) stopRest(); else adjust(+b.dataset.d);
    });
    document.body.appendChild(el);
  }
  update();
  if (!tick) tick = setInterval(update, 250);
}

// unlock audio on first touch (iOS requires a gesture)
window.addEventListener('pointerdown', ensureAudio, { once: true });
