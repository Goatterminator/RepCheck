// Training: program, active session, log, progress
import { store, uid } from '../store.js';
import { esc, icon, fmt, toast, sheet, confirmSheet, haptic } from '../ui.js';
import { EXERCISES, exName, alternativesFor } from '../data/exercises.js';
import { generateProgram, estMinutes } from '../program.js';
import { lineChart, e1rm } from '../components.js';
import { startRest, stopRest } from '../timer.js';
import { go } from '../router.js';

let tab = 'program';
let elapsedTimer = null;
let progressEx = null;
let appRoot = null; // outer view container (session re-renders mount a fresh child)

// ---------- helpers ----------
function findPrev(exId, before = Infinity) {
  const ss = store.get().sessions;
  for (let i = ss.length - 1; i >= 0; i--) {
    if (ss[i].start >= before) continue;
    const e = ss[i].exercises.find((x) => x.exId === exId && x.sets.some((st) => st.done));
    if (e) return { session: ss[i], ex: e };
  }
  return null;
}
const bestSet = (sets) => sets.filter((s) => s.done).reduce((a, s) => (e1rm(s.w, s.r) > e1rm(a?.w, a?.r) || !a ? s : a), null);
const volume = (ex) => ex.sets.filter((s) => s.done).reduce((a, s) => a + (+s.w || 0) * (+s.r || 0), 0);
const sessionVolume = (ss) => ss.exercises.reduce((a, e) => a + volume(e), 0);
const doneSets = (ss) => ss.exercises.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0);
const firstReps = (reps) => parseInt(String(reps), 10) || 8;

export function sessionBanner() {
  const a = store.get().active;
  if (!a) return '';
  return `<a class="session-banner" href="#/train/session">${icon.timer}<span class="grow">Edzés folyamatban · ${esc(a.dayName)}</span><span class="num" data-elapsed>${fmt.dur((Date.now() - a.start) / 1000)}</span>${icon.chev}</a>`;
}

export function startSession(dayIdx) {
  const s = store.get();
  if (s.active) { go('#/train/session'); return; }
  const day = s.program.days[dayIdx];
  const exercises = day.items.map((it) => {
    const prev = findPrev(it.exId);
    const n = it.sets;
    return {
      exId: it.exId,
      target: { sets: it.sets, reps: it.reps, rest: it.rest },
      sets: Array.from({ length: n }, (_, i) => {
        const ps = prev?.ex.sets[i] || prev?.ex.sets[prev.ex.sets.length - 1];
        return { w: '', r: '', pw: ps?.w ?? '', pr: ps?.r ?? '', done: false };
      }),
    };
  });
  store.update((st) => { st.active = { id: uid(), dayId: day.id, dayIdx, dayName: day.name, start: Date.now(), exercises }; });
  haptic(15);
  go('#/train/session');
}

// ---------- router entry ----------
export function render(root, parts = [], query = {}) {
  appRoot = root;
  clearInterval(elapsedTimer);
  if (parts[1] === 'session') return renderSession(root);
  if (parts[1] === 'log' && parts[2]) return renderLogDetail(root, parts[2], query);
  if (query.tab) tab = query.tab;
  const s = store.get();
  root.innerHTML = `<div class="view">
    <div class="topbar"><h1 class="h-lg">Edzés</h1>
      ${s.program ? `<button class="icon-btn" data-addday aria-label="Program beállítások">${icon.more}</button>` : ''}</div>
    ${sessionBanner()}
    <div class="seg" style="margin-bottom:18px">${[['program', 'Program'], ['log', 'Napló'], ['progress', 'Haladás']].map(([k, v]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${v}</button>`).join('')}</div>
    <div data-body>${tab === 'program' ? programTab(s) : tab === 'log' ? logTab(s) : progressTab(s)}</div>
  </div>`;
  tickElapsed(root);
  root.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; history.replaceState(null, '', `#/train?tab=${tab}`); render(root, ['train'], {}); }));
  root.querySelector('[data-addday]')?.addEventListener('click', () => programMenu(root));
  if (tab === 'program') bindProgram(root);
  if (tab === 'progress') bindProgress(root);
}

function tickElapsed(root) {
  const a = store.get().active;
  if (!a) return;
  elapsedTimer = setInterval(() => {
    const el = root.querySelector('[data-elapsed]');
    if (!el) return clearInterval(elapsedTimer);
    el.textContent = fmt.dur((Date.now() - store.get().active?.start) / 1000);
  }, 1000);
}

// ---------- program ----------
function programTab(s) {
  const prog = s.program;
  if (!prog) return `<div class="empty"><div class="em">🏋️</div>Még nincs programod.<br><button class="btn primary mt-16" data-regen>Program generálása</button></div>`;
  return `<div class="row between" style="margin-bottom:12px"><div><div class="eyebrow">Aktuális program</div><div class="h-md mt-8">${esc(prog.name)}</div></div></div>
    <div class="stack">${prog.days.map((d, i) => `<div class="card day-card">
      <div class="row between"><div><div class="h-sm">${esc(d.name)} ${i === prog.next % prog.days.length ? '<span class="badge lime" style="margin-left:6px">Következő</span>' : ''}</div>
        <div class="small muted">${esc(d.focus)} · ~${estMinutes(d)} perc</div></div></div>
      <div class="mt-12">${d.items.map((it) => `<div class="ex-line"><span>${esc(exName(it.exId))}</span><span class="num">${it.sets} × ${esc(it.reps)}</span></div>`).join('')}</div>
      <div class="row mt-12"><button class="btn sm ghost grow" data-edit="${i}">${icon.edit} Szerkesztés</button><button class="btn sm lime grow" data-go="${i}">${icon.play} Indítás</button></div>
    </div>`).join('')}</div>`;
}

function bindProgram(root) {
  root.querySelector('[data-regen]')?.addEventListener('click', () => { store.update((s) => { s.program = generateProgram(s.profile); }); });
  root.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => startSession(+b.dataset.go)));
  root.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => editDay(+b.dataset.edit)));
}

function programMenu() {
  const { el, close } = sheet(`<div class="list">
      <button class="list-item" data-a="regen">${icon.refresh}<span class="grow">Program újragenerálása a profilból</span></button>
      <button class="list-item" data-a="next">${icon.chev}<span class="grow">Következő nap kihagyása</span></button>
    </div><p class="small muted mt-12">A program a profilod (cél, helyszín, szint, napok) alapján készül. A naplód megmarad.</p>`, { title: 'Program' });
  el.querySelector('[data-a="regen"]').onclick = async () => {
    close();
    if (await confirmSheet('Felülírod a jelenlegi programot (a saját módosításaidat is)?', { ok: 'Újragenerálás' })) {
      store.update((s) => { s.program = generateProgram(s.profile); }); toast('Új program kész');
    }
  };
  el.querySelector('[data-a="next"]').onclick = () => { store.update((s) => { s.program.next++; }); close(); };
}

function editDay(idx) {
  const day = () => store.get().program.days[idx];
  const html = () => `<div class="field"><label>Nap neve</label><input class="input" data-name value="${esc(day().name)}"></div>
    <div class="stack mt-16">${day().items.map((it, i) => `<div class="card tight">
      <div class="row"><div class="grow"><div style="font-weight:650">${esc(exName(it.exId))}</div><div class="small muted">${esc(EXERCISES[it.exId]?.muscle || '')}</div></div>
        <button class="icon-btn" style="width:38px;height:38px" data-swap="${i}" aria-label="Csere">${icon.swap}</button>
        <button class="icon-btn" style="width:38px;height:38px" data-rm="${i}" aria-label="Törlés">${icon.trash}</button></div>
      <div class="row mt-12 wrap" style="gap:8px">
        <span class="small muted">Szett</span><span class="stepper"><button data-sets="${i}" data-d="-1">−</button><span class="val num">${it.sets}</span><button data-sets="${i}" data-d="1">+</button></span>
        <span class="small muted" style="margin-left:6px">Ism.</span><input class="input num" style="width:76px;height:40px;text-align:center;padding:0 6px" data-reps="${i}" value="${esc(it.reps)}">
        <span class="small muted" style="margin-left:6px">Pihenő</span><span class="stepper"><button data-rest="${i}" data-d="-15">−</button><span class="val num">${it.rest}</span><button data-rest="${i}" data-d="15">+</button></span>
      </div></div>`).join('')}</div>
    <button class="btn ghost block mt-12" data-add>${icon.plus} Gyakorlat hozzáadása</button>`;
  const { el } = sheet(`<div data-ed>${html()}</div>`, { title: 'Nap szerkesztése' });
  const host = el.querySelector('[data-ed]');
  const upd = (fn) => { store.update((s) => fn(s.program.days[idx])); host.innerHTML = html(); };
  host.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.sets) upd((d) => { const it = d.items[+b.dataset.sets]; it.sets = Math.max(1, Math.min(10, it.sets + +b.dataset.d)); });
    else if (b.dataset.rest) upd((d) => { const it = d.items[+b.dataset.rest]; it.rest = Math.max(15, Math.min(600, it.rest + +b.dataset.d)); });
    else if (b.dataset.rm) upd((d) => { d.items.splice(+b.dataset.rm, 1); });
    else if (b.dataset.swap) { const i = +b.dataset.swap; pickExercise(day().items[i].exId, (id) => upd((d) => { d.items[i].exId = id; })); }
    else if (b.dataset.add != null) pickExercise(null, (id) => upd((d) => { d.items.push({ exId: id, sets: 3, reps: '10–12', rest: 75, role: 'acc' }); }));
  });
  host.addEventListener('change', (e) => {
    if (e.target.dataset.name != null) store.update((s) => { s.program.days[idx].name = e.target.value.trim() || 'Edzésnap'; });
    if (e.target.dataset.reps) store.update((s) => { s.program.days[idx].items[+e.target.dataset.reps].reps = e.target.value.trim() || '8'; });
  });
}

function pickExercise(currentId, onPick) {
  const alts = currentId ? alternativesFor(currentId) : [];
  const list = (q = '') => {
    const ql = q.toLowerCase();
    const ids = Object.keys(EXERCISES).filter((id) => !ql || EXERCISES[id].name.toLowerCase().includes(ql) || EXERCISES[id].muscle.toLowerCase().includes(ql));
    const ordered = [...alts.filter((a) => ids.includes(a)), ...ids.filter((i) => !alts.includes(i) && i !== currentId)];
    return ordered.map((id, n) => `${n === 0 && alts.length && !ql ? '<div class="eyebrow" style="padding:12px 16px 4px">Alternatívák</div>' : ''}${n === alts.length && alts.length && !ql ? '<div class="eyebrow" style="padding:12px 16px 4px">Összes</div>' : ''}
      <button class="list-item" data-pick="${id}"><div class="grow"><div style="font-weight:600">${esc(EXERCISES[id].name)}</div><div class="small muted">${esc(EXERCISES[id].muscle)}${EXERCISES[id].bw ? ' · testsúlyos' : ''}</div></div></button>`).join('');
  };
  const { el, close } = sheet(`<div class="input-wrap"><input class="input" data-q placeholder="Keresés: pl. evezés, váll" style="padding-left:44px"><span style="position:absolute;left:14px;top:15px;width:20px;color:var(--muted)">${icon.search}</span></div>
    <div class="list mt-12" data-list>${list()}</div>`, { title: currentId ? 'Gyakorlat cseréje' : 'Gyakorlat hozzáadása' });
  el.querySelector('[data-q]').addEventListener('input', (e) => { el.querySelector('[data-list]').innerHTML = list(e.target.value); });
  el.querySelector('[data-list]').addEventListener('click', (e) => { const b = e.target.closest('[data-pick]'); if (b) { onPick(b.dataset.pick); close(); } });
}

// ---------- active session ----------
function renderSession(root) {
  clearInterval(elapsedTimer);
  const a = store.get().active;
  if (!a) { go('#/train'); return; }
  const host = document.createElement('div');
  root.replaceChildren(host);
  root = host;
  root.innerHTML = `<div class="view">
    <div class="topbar">
      <a class="icon-btn" href="#/train" aria-label="Vissza">${icon.back}</a>
      <div class="center"><div class="h-sm">${esc(a.dayName)}</div><div class="small muted num" data-elapsed>${fmt.dur((Date.now() - a.start) / 1000)}</div></div>
      <button class="icon-btn" data-smenu aria-label="Edzés menü">${icon.more}</button>
    </div>
    <div class="stack" data-exs>${a.exercises.map(exCard).join('')}</div>
    <button class="btn ghost block mt-12" data-addex>${icon.plus} Gyakorlat hozzáadása</button>
    <button class="btn lime block mt-12" data-finish>${icon.check} Edzés befejezése</button>
  </div>`;
  tickElapsed(root);
  bindSession(root);
}

function exCard(ex, i) {
  const e = EXERCISES[ex.exId] || {};
  const prev = findPrev(ex.exId);
  const pb = prev ? bestSet(prev.ex.sets) : null;
  return `<div class="card ex-card" data-ex="${i}">
    <div class="ex-head"><div class="grow"><div class="name">${esc(exName(ex.exId))}</div>
      <div class="sub">${ex.target ? `${ex.target.sets} × ${esc(ex.target.reps)} · pihenő ${ex.target.rest} mp` : esc(e.muscle || '')}${pb ? ` · előző legjobb <span class="num">${fmt.n(+pb.w || 0, 1)}×${pb.r}</span>` : ''}</div></div>
      <button class="ex-menu" data-exmenu="${i}" aria-label="Gyakorlat menü">${icon.more}</button></div>
    <div class="set-grid">
      <div class="hd">#</div><div class="hd">Előző</div><div class="hd">${e.bw ? '+kg' : 'kg'}</div><div class="hd">${e.timed ? 'mp' : 'Ism.'}</div><div class="hd"></div>
      ${ex.sets.map((st, j) => setRow(st, i, j, ex)).join('')}
    </div>
    <div class="ex-foot"><button data-addset="${i}">${icon.plus.replace('<svg', '<svg style="width:16px;height:16px;display:inline;vertical-align:-3px"')} Szett</button><button data-rest="${i}">${icon.timer.replace('<svg', '<svg style="width:16px;height:16px;display:inline;vertical-align:-3px"')} Pihenő</button></div>
  </div>`;
}

function setRow(st, i, j, ex) {
  const ph = (v, f) => (v !== '' && v != null ? v : f);
  return `<div class="idx" data-row="${i}:${j}">${j + 1}</div>
    <div class="prev">${st.pw !== '' || st.pr !== '' ? `${fmt.n(+st.pw || 0, 1)}×${st.pr || '–'}` : '–'}</div>
    <input class="num" type="text" inputmode="decimal" data-w="${i}:${j}" value="${esc(st.w)}" placeholder="${esc(ph(st.pw, st.hw || (EXERCISES[ex.exId]?.bw ? '0' : '–')))}" aria-label="Súly, ${j + 1}. szett">
    <input class="num" type="text" inputmode="numeric" data-r="${i}:${j}" value="${esc(st.r)}" placeholder="${esc(ph(st.pr, st.hr || firstReps(ex.target?.reps)))}" aria-label="Ismétlés, ${j + 1}. szett">
    <button class="set-check" data-check="${i}:${j}" aria-label="Szett kész" aria-pressed="${st.done}">${icon.check}</button>`;
}

function bindSession(root) {
  const markRows = () => {
    const a = store.get().active;
    root.querySelectorAll('[data-check]').forEach((b) => {
      const [i, j] = b.dataset.check.split(':').map(Number);
      const done = a.exercises[i]?.sets[j]?.done;
      b.setAttribute('aria-pressed', !!done);
      const w = root.querySelector(`[data-w="${i}:${j}"]`), r = root.querySelector(`[data-r="${i}:${j}"]`);
      [w, r].forEach((x) => { x.style.background = done ? 'var(--accent-soft)' : ''; });
      b.style.background = done ? 'var(--accent)' : ''; b.style.color = done ? 'var(--accent-ink)' : '';
    });
  };
  markRows();

  root.addEventListener('input', (e) => {
    const t = e.target;
    const key = t.dataset.w || t.dataset.r; if (!key) return;
    const [i, j] = key.split(':').map(Number);
    const field = t.dataset.w ? 'w' : 'r';
    store.update((s) => { s.active.exercises[i].sets[j][field] = t.value.replace(',', '.').replace(/[^\d.]/g, ''); }, { silent: true });
  });

  root.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.check) {
      const [i, j] = b.dataset.check.split(':').map(Number);
      let nowDone = false, rest = 90;
      store.update((s) => {
        const ex = s.active.exercises[i], st = ex.sets[j];
        st.done = !st.done; nowDone = st.done;
        if (st.done) {
          const before = ex.sets[j - 1];
          if (st.w === '') st.w = st.pw !== '' ? String(st.pw) : st.hw ? st.hw : before?.w ? before.w : (EXERCISES[ex.exId]?.bw ? '0' : '');
          if (st.r === '') st.r = st.pr !== '' ? String(st.pr) : st.hr ? st.hr : before?.r ? before.r : String(firstReps(ex.target?.reps));
          // carry this set forward as the hint for the next empty set
          const nx = ex.sets[j + 1];
          if (nx && !nx.done && nx.pw === '' && nx.w === '') { nx.hw = st.w; nx.hr = st.r; }
        }
        rest = s.settings.restSec || ex.target?.rest || 90;
      }, { silent: true });
      const a = store.get().active;
      root.querySelector(`[data-w="${i}:${j}"]`).value = a.exercises[i].sets[j].w;
      root.querySelector(`[data-r="${i}:${j}"]`).value = a.exercises[i].sets[j].r;
      const nx = a.exercises[i].sets[j + 1];
      if (nx?.hw) { const nw = root.querySelector(`[data-w="${i}:${j + 1}"]`), nr = root.querySelector(`[data-r="${i}:${j + 1}"]`); if (nw) nw.placeholder = nx.hw; if (nr) nr.placeholder = nx.hr; }
      haptic(nowDone ? 18 : 6);
      markRows();
      if (nowDone) startRest(rest); else stopRest();
      return;
    }
    if (b.dataset.addset) {
      const i = +b.dataset.addset;
      store.update((s) => { const sets = s.active.exercises[i].sets; const l = sets[sets.length - 1] || {}; sets.push({ w: '', r: '', pw: l.w || l.pw || '', pr: l.r || l.pr || '', done: false }); }, { silent: true });
      rerenderEx(root, i); return;
    }
    if (b.dataset.rest) { const ex = store.get().active.exercises[+b.dataset.rest]; startRest(store.get().settings.restSec || ex.target?.rest || 90); return; }
    if (b.dataset.exmenu) return exMenu(root, +b.dataset.exmenu);
    if (b.dataset.addex != null) return pickExercise(null, (id) => {
      store.update((s) => {
        const prev = findPrev(id);
        s.active.exercises.push({ exId: id, target: { sets: 3, reps: '10–12', rest: 75 }, sets: Array.from({ length: 3 }, (_, k) => { const ps = prev?.ex.sets[k]; return { w: '', r: '', pw: ps?.w ?? '', pr: ps?.r ?? '', done: false }; }) });
      }, { silent: true });
      renderSession(appRoot);
    });
    if (b.dataset.finish != null) return finishSession();
    if (b.dataset.smenu != null) {
      const { el, close } = sheet(`<div class="list"><button class="list-item" data-a="discard" style="color:var(--danger)">${icon.trash}<span class="grow">Edzés elvetése (nem mentődik)</span></button></div>`, { title: 'Edzés' });
      el.querySelector('[data-a="discard"]').onclick = async () => {
        close();
        if (await confirmSheet('Biztosan elveted ezt az edzést? A beírt szettek elvesznek.', { ok: 'Elvetés', danger: true })) {
          stopRest(); store.update((s) => { s.active = null; }); go('#/train');
        }
      };
    }
  });
}

function rerenderEx(root, i) {
  const card = root.querySelector(`[data-ex="${i}"]`);
  const tmp = document.createElement('div'); tmp.innerHTML = exCard(store.get().active.exercises[i], i);
  card.replaceWith(tmp.firstElementChild);
  // restore done styling
  store.get().active.exercises[i].sets.forEach((st, j) => {
    if (!st.done) return;
    const b = root.querySelector(`[data-check="${i}:${j}"]`);
    b.style.background = 'var(--accent)'; b.style.color = 'var(--accent-ink)';
    root.querySelector(`[data-w="${i}:${j}"]`).style.background = 'var(--accent-soft)';
    root.querySelector(`[data-r="${i}:${j}"]`).style.background = 'var(--accent-soft)';
  });
}

function exMenu(root, i) {
  const ex = store.get().active.exercises[i];
  const { el, close } = sheet(`<div class="list">
    <button class="list-item" data-a="swap">${icon.swap}<span class="grow">Csere másik gyakorlatra</span></button>
    <button class="list-item" data-a="popset">${icon.minus}<span class="grow">Utolsó szett törlése</span></button>
    <button class="list-item" data-a="up">${icon.chev.replace('<svg', '<svg style="transform:rotate(-90deg)"')}<span class="grow">Feljebb</span></button>
    <button class="list-item" data-a="rm" style="color:var(--danger)">${icon.trash}<span class="grow">Gyakorlat törlése</span></button>
  </div>`, { title: exName(ex.exId) });
  el.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    close();
    if (a === 'swap') return pickExercise(ex.exId, (id) => {
      store.update((s) => { const x = s.active.exercises[i]; const prev = findPrev(id); x.exId = id; x.sets.forEach((st, k) => { const ps = prev?.ex.sets[k]; st.pw = ps?.w ?? ''; st.pr = ps?.r ?? ''; }); }, { silent: true });
      renderSession(appRoot);
    });
    store.update((s) => {
      const list = s.active.exercises;
      if (a === 'popset' && list[i].sets.length > 1) list[i].sets.pop();
      if (a === 'rm') list.splice(i, 1);
      if (a === 'up' && i > 0) [list[i - 1], list[i]] = [list[i], list[i - 1]];
    }, { silent: true });
    renderSession(appRoot);
  });
}

async function finishSession() {
  const a = store.get().active;
  const total = doneSets(a);
  if (!total) {
    if (await confirmSheet('Egy szettet sem jelöltél késznek. Elveted az edzést?', { ok: 'Elvetés', danger: true })) { stopRest(); store.update((s) => { s.active = null; }); go('#/train'); }
    return;
  }
  if (!(await confirmSheet(`Befejezed az edzést? ${total} kész szett lesz mentve.`, { ok: 'Befejezés' }))) return;
  stopRest();
  const id = a.id;
  store.update((s) => {
    const session = {
      id: a.id, dayId: a.dayId, dayName: a.dayName, start: a.start, end: Date.now(),
      exercises: a.exercises.map((e) => ({ exId: e.exId, sets: e.sets.filter((st) => st.done).map((st) => ({ w: +st.w || 0, r: +st.r || 0, done: true })) })).filter((e) => e.sets.length),
    };
    s.sessions.push(session);
    s.active = null;
    if (s.program && a.dayIdx === s.program.next % s.program.days.length) s.program.next++;
  });
  haptic([20, 60, 20]);
  go(`#/train/log/${id}?fresh=1`);
}

// ---------- log ----------
function logTab(s) {
  if (!s.sessions.length) return `<div class="empty"><div class="em">📓</div>Még nincs rögzített edzés.<br>Indítsd el az elsőt a Program fülön.</div>`;
  return `<div class="list">${[...s.sessions].reverse().map((ss) => `<a class="list-item" href="#/train/log/${ss.id}">
    <div class="grow"><div style="font-weight:650">${esc(ss.dayName)}</div>
    <div class="small muted num">${fmt.date(ss.start)} · ${fmt.dur((ss.end - ss.start) / 1000)} · ${doneSets(ss)} szett · ${fmt.n(sessionVolume(ss))} kg</div></div>
    <span class="chev">${icon.chev}</span></a>`).join('')}</div>`;
}

function renderLogDetail(root, id, query) {
  const s = store.get();
  const ss = s.sessions.find((x) => x.id === id);
  if (!ss) { go('#/train?tab=log'); return; }
  const rows = ss.exercises.map((e) => {
    const prev = findPrev(e.exId, ss.start);
    const b = bestSet(e.sets), pb = prev ? bestSet(prev.ex.sets) : null;
    const cur = e1rm(b?.w, b?.r), old = e1rm(pb?.w, pb?.r);
    const allBefore = s.sessions.filter((x) => x.start < ss.start).flatMap((x) => x.exercises.filter((y) => y.exId === e.exId).flatMap((y) => y.sets));
    const isPR = cur > 0 && allBefore.length > 0 && cur > Math.max(0, ...allBefore.map((st) => e1rm(st.w, st.r)));
    const dv = pb ? volume(e) - volume(prev.ex) : null;
    let delta = '';
    if (old > 0 && cur > 0) { const pct = ((cur - old) / old) * 100; delta = `<span class="badge ${pct > 0.5 ? 'up' : pct < -0.5 ? 'down' : ''} num">${fmt.pct(pct)} e1RM</span>`; }
    else if (dv != null && dv !== 0) delta = `<span class="badge ${dv > 0 ? 'up' : 'down'} num">${dv > 0 ? '+' : ''}${fmt.n(dv)} kg vol.</span>`;
    return `<div class="card tight"><div class="row between"><div style="font-weight:650">${esc(exName(e.exId))}</div><div class="row" style="gap:6px">${isPR ? '<span class="badge kcal">Új csúcs</span>' : ''}${delta}</div></div>
      <div class="small muted num mt-8" style="line-height:1.7">${e.sets.map((st) => `${fmt.n(st.w, 1)}×${st.r}`).join(' · ')}</div>
      ${pb ? `<div class="tiny faint num mt-8">Előző (${fmt.date(prev.session.start)}): ${prev.ex.sets.filter((x) => x.done).map((st) => `${fmt.n(+st.w, 1)}×${st.r}`).join(' · ')}</div>` : '<div class="tiny faint mt-8">Első alkalom</div>'}</div>`;
  }).join('');
  root.innerHTML = `<div class="view">
    <div class="topbar"><a class="icon-btn" href="#/train?tab=log" aria-label="Vissza">${icon.back}</a><div class="h-sm">${query.fresh ? 'Szép munka!' : 'Edzés'}</div>
      <button class="icon-btn" data-del aria-label="Törlés">${icon.trash}</button></div>
    <h1 class="h-lg">${esc(ss.dayName)}</h1><div class="muted small">${fmt.dateLong(ss.start)}</div>
    <div class="kv mt-16">
      <div><div class="v num">${fmt.dur((ss.end - ss.start) / 1000)}</div><div class="k">Időtartam</div></div>
      <div><div class="v num">${doneSets(ss)}</div><div class="k">Szett</div></div>
      <div><div class="v num">${fmt.n(sessionVolume(ss))}</div><div class="k">Volumen (kg)</div></div>
    </div>
    <div class="section"><div class="section-head"><h2 class="h-md">Gyakorlatok</h2><span class="tiny faint">vs. előző alkalom</span></div><div class="stack">${rows}</div></div>
    ${query.fresh ? '<a class="btn primary block mt-24" href="#/today">Kész</a>' : ''}
  </div>`;
  root.querySelector('[data-del]').addEventListener('click', async () => {
    if (await confirmSheet('Törlöd ezt az edzést a naplóból?', { ok: 'Törlés', danger: true })) {
      store.update((st) => { st.sessions = st.sessions.filter((x) => x.id !== id); }); go('#/train?tab=log');
    }
  });
}

// ---------- progress ----------
function progressTab(s) {
  const exIds = [...new Set(s.sessions.flatMap((ss) => ss.exercises.map((e) => e.exId)))];
  if (!progressEx || !exIds.includes(progressEx)) progressEx = exIds[0] || null;
  const since = Date.now() - 28 * 864e5;
  const recent = s.sessions.filter((x) => x.start >= since);
  const pts = progressEx ? s.sessions.map((ss) => {
    const e = ss.exercises.find((x) => x.exId === progressEx); if (!e) return null;
    const b = bestSet(e.sets); const v = e1rm(b?.w, b?.r);
    return v ? { x: ss.start, y: Math.round(v * 10) / 10, label: `${fmt.n(b.w, 1)}×${b.r}` } : null;
  }).filter(Boolean) : [];
  const wpts = s.weights.map((w) => ({ x: w.ts, y: w.kg }));
  return `<div class="kv">
      <div><div class="v num">${s.sessions.length}</div><div class="k">Összes edzés</div></div>
      <div><div class="v num">${recent.length}</div><div class="k">Utolsó 4 hét</div></div>
      <div><div class="v num">${fmt.n(recent.reduce((a, x) => a + sessionVolume(x), 0) / 1000, 1)}</div><div class="k">Volumen (t), 4 hét</div></div>
    </div>
    <div class="section"><div class="section-head"><h2 class="h-md">Becsült 1RM</h2></div>
      ${exIds.length ? `<div class="chips">${exIds.map((id) => `<button class="chip ${id === progressEx ? 'on' : ''}" data-pex="${id}">${esc(exName(id))}</button>`).join('')}</div>
      <div class="card mt-12"><div class="small muted" style="margin-bottom:8px">${esc(exName(progressEx))} · legjobb szett alapján (Epley), kg</div>${lineChart(pts, { unit: 'kg', id: 'ch-1rm' })}
      ${pts.length ? `<details class="mt-12"><summary class="small muted">Táblázat</summary><div class="small num mt-8" style="line-height:1.8">${[...pts].reverse().map((p) => `${fmt.date(p.x)} — ${p.label} → ${fmt.n(p.y, 1)} kg`).join('<br>')}</div></details>` : ''}</div>`
      : '<div class="empty small">Az első edzés után itt látod a fejlődésed.</div>'}
    </div>
    <div class="section"><div class="section-head"><h2 class="h-md">Testsúly</h2></div>
      <div class="card">${lineChart(wpts, { unit: 'kg', id: 'ch-w', color: 'var(--c)' })}
        <div class="row mt-12"><div class="input-wrap grow"><input class="input num" data-wkg inputmode="decimal" placeholder="Mai súly"><span class="suffix">kg</span></div><button class="btn primary sm" style="height:50px" data-wadd>Mentés</button></div>
      </div></div>`;
}

function bindProgress(root) {
  root.querySelectorAll('[data-pex]').forEach((b) => b.addEventListener('click', () => { progressEx = b.dataset.pex; render(root, ['train'], {}); }));
  root.querySelector('[data-wadd]')?.addEventListener('click', () => {
    const v = parseFloat(root.querySelector('[data-wkg]').value.replace(',', '.'));
    if (!(v > 30 && v < 300)) return toast('Adj meg egy valós súlyt');
    store.update((s) => { s.weights.push({ ts: Date.now(), kg: v }); if (s.profile) s.profile.weight = v; });
    toast('Súly mentve — a célokat a Profilban frissítheted');
  });
}
