// Training: program, active session, log, progress
import { store, uid } from '../store.js';
import { esc, icon, fmt, toast, sheet, confirmSheet, haptic } from '../ui.js';
import { EXERCISES, exName, alternativesFor, CATS, exStep } from '../data/exercises.js';
import { generateProgram, estMinutes, schemeFor, shiftDiff, applyGoal, GOAL_LABEL, DIFF_LABEL } from '../program.js';
import { ranked } from '../cookbook.js';
import { recipeRow } from '../components.js';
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
const durOf = (ss) => Math.max(0, (ss.end - ss.start - (ss.paused || 0)) / 1000);

export function sessionBanner() {
  const a = store.get().active;
  if (!a) return '';
  return `<a class="session-banner" href="#/train/session">${icon.timer}<span class="grow">Edzés folyamatban · ${esc(a.dayName)}</span><span class="num" data-elapsed>${fmt.dur(activeElapsed(a))}</span>${icon.chev}</a>`;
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
  sessionView = 'focus';
  store.update((st) => { st.active = { id: uid(), dayId: day.id, dayIdx, dayName: day.name, start: Date.now(), exercises, cur: { e: 0, s: 0 }, pausedMs: 0, pausedAt: null }; });
  haptic(15);
  go('#/train/session');
}

// ---------- router entry ----------
export function render(root, parts = [], query = {}) {
  appRoot = root;
  clearInterval(elapsedTimer);
  clearInterval(sessionTick);
  if (parts[1] === 'session') return renderSession(root);
  if (parts[1] === 'day') return renderOverview(root, +parts[2] || 0);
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
    const cur = store.get().active; if (!cur) return clearInterval(elapsedTimer);
    el.textContent = fmt.dur(activeElapsed(cur));
  }, 1000);
}

// ---------- program ----------
function programTab(s) {
  const prog = s.program;
  if (!prog) return `<div class="empty"><div class="em">🏋️</div>Még nincs programod.<br><button class="btn primary mt-16" data-regen>Program generálása</button></div>`;
  return `<div class="row between" style="margin-bottom:12px"><div><div class="eyebrow">Aktuális program</div><div class="h-md mt-8">${esc(prog.name)}</div></div></div>
    <div class="stack">${prog.days.map((d, i) => `<div class="card day-card">
      <a class="day-open" href="#/train/day/${i}">
        <div class="row between"><div class="grow"><div class="h-sm">${esc(d.name)} ${i === prog.next % prog.days.length ? '<span class="badge lime" style="margin-left:6px">Következő</span>' : ''}</div>
          <div class="small muted">${esc(d.focus)} · ~${estMinutes(d)} perc${d.diff && d.diff !== 'mid' ? ` · ${DIFF_LABEL[d.diff]}` : ''}</div></div><span class="chev">${icon.chev}</span></div>
        <div class="mt-12">${d.items.map((it) => `<div class="ex-line"><span>${esc(exName(it.exId))}</span><span class="num">${it.sets} × ${esc(it.reps)}</span></div>`).join('')}</div>
      </a>
      <div class="row mt-12"><a class="btn sm ghost grow" href="#/train/day/${i}">${icon.edit} Áttekintés</a><button class="btn sm lime grow" data-go="${i}">${icon.play} Indítás</button></div>
    </div>`).join('')}</div>`;
}

function bindProgram(root) {
  root.querySelector('[data-regen]')?.addEventListener('click', () => { store.update((s) => { s.program = generateProgram(s.profile); }); });
  root.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => startSession(+b.dataset.go)));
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

// ---------- Edzés Áttekintő ----------
const TILE_IC = {
  time: icon.clock,
  diff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 19v-4M12 19V10M19 19V5"/></svg>',
  load: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M7.5 9h9l2.5 11H5z"/><path d="M9.5 9a2.5 2.5 0 0 1 5 0"/></svg>',
  goal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>',
};
const GRIP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 8h14M5 12h14M5 16h14"/></svg>';

function lastVolume(day) {
  const ss = store.get().sessions;
  for (let i = ss.length - 1; i >= 0; i--) if (ss[i].dayId === day.id) return sessionVolume(ss[i]);
  return null;
}

function renderOverview(root, idx) {
  const s = store.get();
  const prog = s.program;
  const day = prog?.days[idx];
  if (!day) { go('#/train'); return; }
  const isNext = idx === prog.next % prog.days.length;
  const vol = lastVolume(day);
  const running = s.active;
  const goal = day.goal || s.profile?.goal || 'fit';
  const diff = day.diff || 'mid';
  root.innerHTML = `<div class="view overview">
    <div class="topbar"><a class="icon-btn" href="#/train" aria-label="Vissza">${icon.back}</a>
      <div class="h-sm">Edzés áttekintő</div>
      <button class="icon-btn" data-dmenu aria-label="Nap beállításai">${icon.more}</button></div>
    <div class="eyebrow">${isNext ? 'Mai edzés' : `Edzésnap ${idx + 1}/${prog.days.length}`}</div>
    <h1 class="h-xl ov-title">${esc(day.name)}</h1>
    <div class="small muted">${esc(day.focus || '')}</div>
    <div class="ov-tiles mt-16">
      <div class="ov-tile">${TILE_IC.time}<div class="k">Időtartam</div><div class="v num">~${estMinutes(day)} perc</div></div>
      <button class="ov-tile" data-diff>${TILE_IC.diff}<div class="k">Nehézség</div><div class="v">${DIFF_LABEL[diff]}</div><div class="hint">Módosítható</div></button>
      <div class="ov-tile">${TILE_IC.load}<div class="k">Előző volumen</div><div class="v num">${vol ? `${fmt.n(vol)} kg` : '–'}</div><div class="hint">${vol ? 'össztömeg' : 'még nincs adat'}</div></div>
      <button class="ov-tile" data-goal>${TILE_IC.goal}<div class="k">Cél</div><div class="v">${GOAL_LABEL[goal] || '–'}</div><div class="hint">Módosítható</div></button>
    </div>
    <div class="section"><div class="section-head"><h2 class="h-md">Gyakorlatok <span class="muted num">(${day.items.length})</span></h2>
      <button class="icon-btn sm" data-add aria-label="Gyakorlat hozzáadása">${icon.plus}</button></div>
      <div class="ov-list" data-list>${day.items.map((it, i) => ovRow(it, i)).join('')}</div>
      ${day.items.length ? '<p class="tiny faint mt-8">A ≡ fogóval átrendezheted, koppintással szerkesztheted.</p>' : '<div class="empty small">Adj hozzá gyakorlatot a + gombbal.</div>'}
    </div>
    <div class="ov-pad"></div>
  </div>
  <div class="ov-cta"><button class="btn lime block cta" data-start ${day.items.length ? '' : 'disabled'}>${icon.play} ${running ? (running.dayId === day.id ? 'Edzés folytatása' : 'Futó edzés folytatása') : 'Edzés indítása'}</button></div>`;
  bindOverview(root, idx);
}

function ovRow(it, i) {
  const e = EXERCISES[it.exId] || {};
  return `<div class="ov-row" data-i="${i}">
    <span class="grip" data-grip aria-label="Húzd az átrendezéshez">${GRIP}</span>
    <button class="ov-main" data-open="${i}"><span class="ov-n num">${i + 1}.</span>
      <span class="grow"><span class="ov-name">${esc(exName(it.exId))}</span>
      <span class="ov-sub num">${it.sets} × ${esc(it.reps)} · ${it.rest} mp pihenő${e.cat ? ` · ${CATS[e.cat]}` : ''}</span></span></button>
    <button class="ov-edit" data-open="${i}" aria-label="Szerkesztés">${icon.edit}</button>
  </div>`;
}

function bindOverview(root, idx) {
  const upd = (fn) => store.update((s) => fn(s.program.days[idx]), { silent: true });
  const rerender = () => { const y = window.scrollY; renderOverview(root, idx); window.scrollTo(0, y); };
  root.querySelector('[data-start]').addEventListener('click', () => {
    const a = store.get().active;
    if (a) { go('#/train/session'); return; }
    startSession(idx);
  });
  root.querySelector('[data-add]').addEventListener('click', () => pickExercise(null, (id) => {
    const goal = store.get().program.days[idx].goal || store.get().profile?.goal;
    upd((d) => { d.items.push({ exId: id, role: EXERCISES[id]?.pattern === 'power' ? 'power' : EXERCISES[id]?.cat === 'finisher' ? 'finisher' : 'acc', ...schemeFor({ exId: id, role: EXERCISES[id]?.cat === 'finisher' ? 'finisher' : EXERCISES[id]?.pattern === 'power' ? 'power' : 'acc' }, goal, d.diff) }); });
    haptic(10); rerender();
  }));
  root.querySelector('[data-diff]').addEventListener('click', () => choiceSheet('Nehézség', DIFF_LABEL, store.get().program.days[idx].diff || 'mid',
    'Könnyű: 1 szettel kevesebb · Nehéz: 1 szettel több és hosszabb pihenő a fő gyakorlatoknál. A saját módosításaid megmaradnak.', (v) => {
      upd((d) => shiftDiff(d, d.diff || 'mid', v)); rerender();
    }));
  root.querySelector('[data-goal]').addEventListener('click', () => choiceSheet('Cél', GOAL_LABEL, store.get().program.days[idx].goal || store.get().profile?.goal,
    'A cél átírja ennek a napnak az ismétlésszámait és pihenőit (erő: kevés ismétlés, hosszú pihenő · szálkásítás: több ismétlés, rövid pihenő).', (v) => {
      upd((d) => applyGoal(d, v)); rerender();
    }));
  root.querySelector('[data-dmenu]').addEventListener('click', () => {
    const { el, close } = sheet(`<div class="field"><label>Nap neve</label><input class="input" data-name value="${esc(store.get().program.days[idx].name)}"></div>
      <button class="btn primary block mt-12" data-save>Mentés</button>`, { title: 'Nap beállításai' });
    el.querySelector('[data-save]').onclick = () => { const v = el.querySelector('[data-name]').value.trim(); upd((d) => { d.name = v || 'Edzésnap'; }); close(); rerender(); };
  });
  const list = root.querySelector('[data-list]');
  list.addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (b) itemSheet(idx, +b.dataset.open, rerender); });
  dragSort(list, (from, to) => { upd((d) => { const [x] = d.items.splice(from, 1); d.items.splice(to, 0, x); }); rerender(); });
}

// pointer-driven reorder on the ≡ handle
function dragSort(list, onDrop) {
  list.addEventListener('pointerdown', (e) => {
    const grip = e.target.closest('[data-grip]'); if (!grip) return;
    const row = grip.closest('.ov-row');
    const rows = [...list.children];
    const from = rows.indexOf(row);
    const h = row.offsetHeight + 8;
    let to = from;
    const y0 = e.clientY;
    row.classList.add('dragging');
    grip.setPointerCapture(e.pointerId);
    haptic(8);
    const move = (ev) => {
      const dy = ev.clientY - y0;
      row.style.transform = `translateY(${dy}px)`;
      const n = Math.max(0, Math.min(rows.length - 1, from + Math.round(dy / h)));
      if (n !== to) { to = n; haptic(4); }
      rows.forEach((r, i) => {
        if (r === row) return;
        let shift = 0;
        if (from < to && i > from && i <= to) shift = -h;
        if (from > to && i < from && i >= to) shift = h;
        r.style.transform = shift ? `translateY(${shift}px)` : '';
      });
    };
    const up = () => {
      grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up);
      rows.forEach((r) => { r.style.transform = ''; });
      row.classList.remove('dragging');
      if (to !== from) onDrop(from, to);
    };
    grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
  });
}

function choiceSheet(title, options, cur, note, onPick) {
  const { el, close } = sheet(`<div class="list">${Object.entries(options).map(([k, v]) => `<button class="list-item" data-v="${k}"><span class="grow" style="font-weight:600">${v}</span>${k === cur ? `<span style="color:var(--accent-text)">${icon.check}</span>` : ''}</button>`).join('')}</div>
    ${note ? `<p class="small muted mt-12">${note}</p>` : ''}`, { title });
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; haptic(8); close(); if (b.dataset.v !== cur) onPick(b.dataset.v); });
}

// exercise detail: 3D preview + targets + swap/move/remove
function itemSheet(idx, i, after) {
  const day = () => store.get().program.days[idx];
  const it = () => day().items[i];
  const e = () => EXERCISES[it().exId] || {};
  const body = () => `<div class="stage stage-sheet" data-stage></div>
    <div class="row wrap mt-12" style="gap:6px"><span class="badge lime">${esc(e().muscle || '')}</span>${e().cat ? `<span class="badge">${CATS[e().cat]}</span>` : ''}${e().bw ? '<span class="badge">testsúlyos</span>' : ''}</div>
    <div class="trio mt-16">
      <div><div class="k">Szett</div><span class="stepper"><button data-sets="-1">−</button><span class="val num">${it().sets}</span><button data-sets="1">+</button></span></div>
      <div><div class="k">${e().timed ? 'Mp' : 'Ismétlés'}</div><input class="input num reps-in" data-reps value="${esc(it().reps)}" inputmode="text"></div>
      <div><div class="k">Pihenő</div><span class="stepper"><button data-rest="-15">−</button><span class="val num">${it().rest}</span><button data-rest="15">+</button></span></div>
    </div>
    <div class="list mt-16">
      <button class="list-item" data-a="swap">${icon.swap}<span class="grow">Csere másik gyakorlatra</span></button>
      ${i > 0 ? `<button class="list-item" data-a="up">${icon.chev.replace('<svg', '<svg style="transform:rotate(-90deg)"')}<span class="grow">Feljebb</span></button>` : ''}
      ${i < day().items.length - 1 ? `<button class="list-item" data-a="down">${icon.chev.replace('<svg', '<svg style="transform:rotate(90deg)"')}<span class="grow">Lejjebb</span></button>` : ''}
      <button class="list-item" data-a="ai">${icon.chat}<span class="grow">Technika tipp az AI-tól</span></button>
      <button class="list-item" data-a="rm" style="color:var(--danger)">${icon.trash}<span class="grow">Törlés a napból</span></button>
    </div>`;
  const { el, close } = sheet(`<div data-ib>${body()}</div>`, { title: exName(it().exId) });
  const host = el.querySelector('[data-ib]');
  const paint = () => { host.innerHTML = body(); el.querySelector('.sheet-title h2').textContent = exName(it().exId); mountStage(host.querySelector('[data-stage]'), it().exId); };
  paint();
  const upd = (fn) => store.update((s) => fn(s.program.days[idx]), { silent: true });
  host.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.sets) { upd((d) => { const x = d.items[i]; x.sets = Math.max(1, Math.min(10, x.sets + +b.dataset.sets)); }); haptic(5); b.parentElement.querySelector('.val').textContent = it().sets; after(); return; }
    if (b.dataset.rest) { upd((d) => { const x = d.items[i]; x.rest = Math.max(15, Math.min(600, x.rest + +b.dataset.rest)); }); haptic(5); b.parentElement.querySelector('.val').textContent = it().rest; after(); return; }
    const a = b.dataset.a; if (!a) return;
    if (a === 'swap') return pickExercise(it().exId, (id) => { upd((d) => { d.items[i].exId = id; }); paint(); after(); });
    if (a === 'up' || a === 'down') { const j = a === 'up' ? i - 1 : i + 1; upd((d) => { [d.items[i], d.items[j]] = [d.items[j], d.items[i]]; }); close(); after(); return; }
    if (a === 'ai') { const n = exName(it().exId); close(); go(`#/ai?q=${encodeURIComponent(`Adj rövid technikai tippeket ehhez: ${n}. Mire figyeljek, mik a leggyakoribb hibák, és hogyan érzem jól a célizmot?`)}`); return; }
    if (a === 'rm') { upd((d) => { d.items.splice(i, 1); }); close(); after(); toast('Gyakorlat törölve'); }
  });
  host.addEventListener('change', (ev) => { if (ev.target.dataset.reps != null) { upd((d) => { d.items[i].reps = ev.target.value.trim() || '8'; }); after(); } });
}

function pickExercise(currentId, onPick) {
  const alts = currentId ? alternativesFor(currentId) : [];
  let cat = '';
  const list = (q = '') => {
    const ql = q.toLowerCase();
    const ids = Object.keys(EXERCISES).filter((id) => (!cat || EXERCISES[id].cat === cat) && (!ql || EXERCISES[id].name.toLowerCase().includes(ql) || EXERCISES[id].muscle.toLowerCase().includes(ql)));
    const showAlts = alts.length && !ql && !cat;
    const ordered = showAlts ? [...alts.filter((a) => ids.includes(a)), ...ids.filter((i) => !alts.includes(i) && i !== currentId)] : ids.filter((i) => i !== currentId);
    return ordered.map((id, n) => `${n === 0 && showAlts ? '<div class="eyebrow" style="padding:12px 16px 4px">Alternatívák</div>' : ''}${n === alts.length && showAlts ? '<div class="eyebrow" style="padding:12px 16px 4px">Összes</div>' : ''}
      <button class="list-item" data-pick="${id}"><div class="grow"><div style="font-weight:600">${esc(EXERCISES[id].name)}</div><div class="small muted">${esc(EXERCISES[id].muscle)}</div></div><span class="badge">${CATS[EXERCISES[id].cat] || ''}</span></button>`).join('') || '<div class="empty small">Nincs találat.</div>';
  };
  const { el, close } = sheet(`<div class="input-wrap"><input class="input" data-q placeholder="Keresés: pl. evezés, váll" style="padding-left:44px"><span style="position:absolute;left:14px;top:15px;width:20px;color:var(--muted)">${icon.search}</span></div>
    <div class="chips mt-12" data-cats><button class="chip on" data-cat="">Mind</button>${Object.entries(CATS).map(([k, v]) => `<button class="chip" data-cat="${k}">${v}</button>`).join('')}</div>
    <div class="list mt-12" data-list>${list()}</div>`, { title: currentId ? 'Gyakorlat cseréje' : 'Gyakorlat hozzáadása' });
  const q = el.querySelector('[data-q]');
  q.addEventListener('input', () => { el.querySelector('[data-list]').innerHTML = list(q.value); });
  el.querySelector('[data-cats]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    cat = b.dataset.cat; el.querySelectorAll('[data-cat]').forEach((x) => x.classList.toggle('on', x === b));
    el.querySelector('[data-list]').innerHTML = list(q.value);
  });
  el.querySelector('[data-list]').addEventListener('click', (e) => { const b = e.target.closest('[data-pick]'); if (b) { onPick(b.dataset.pick); close(); } });
}

// ---------- 3D stage ----------
let viewerMod = null;
function mountStage(host, exId, state = 'play') {
  if (!host) return;
  host.classList.add('loading');
  const run = (m) => { host.classList.remove('loading'); if (host.isConnected) m.mountFigure(host, exId, { state }); };
  if (viewerMod) return run(viewerMod);
  import('../figure/viewer.js').then((m) => { viewerMod = m; run(m); }).catch(() => { host.classList.remove('loading'); host.classList.add('stage-fallback'); });
}

// ---------- active session ----------
let sessionView = 'focus';
let sessionTick = null;

const pausedTotal = (a, now = Date.now()) => (a.pausedMs || 0) + (a.pausedAt ? now - a.pausedAt : 0);
export const activeElapsed = (a, now = Date.now()) => (now - a.start - pausedTotal(a, now)) / 1000;
const clock = (sec) => {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), x = sec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`;
};

function firstOpen(a, fromE = 0, fromS = 0) {
  for (let e = fromE; e < a.exercises.length; e++) {
    const sets = a.exercises[e].sets;
    for (let j = e === fromE ? fromS : 0; j < sets.length; j++) if (!sets[j].done) return { e, s: j };
  }
  for (let e = 0; e < a.exercises.length; e++) { const j = a.exercises[e].sets.findIndex((x) => !x.done); if (j >= 0) return { e, s: j }; }
  return null;
}
function cursor(a) {
  const c = a.cur;
  if (c && a.exercises[c.e]?.sets[c.s] && !a.exercises[c.e].sets[c.s].done) return c;
  return firstOpen(a, c?.e || 0, c?.s || 0);
}
function suggest(ex, j) {
  const st = ex.sets[j], before = ex.sets[j - 1];
  const bw = EXERCISES[ex.exId]?.bw;
  const w = st.w !== '' ? st.w : st.pw !== '' ? st.pw : st.hw ? st.hw : before?.w ? before.w : bw ? '0' : '';
  const r = st.r !== '' ? st.r : st.pr !== '' ? st.pr : st.hr ? st.hr : before?.r ? before.r : String(firstReps(ex.target?.reps));
  return { w: String(w), r: String(r) };
}

function renderSession(root) {
  clearInterval(elapsedTimer); clearInterval(sessionTick);
  const a = store.get().active;
  if (!a) { go('#/train'); return; }
  const host = document.createElement('div');
  root.replaceChildren(host);
  if (sessionView === 'table') return renderTable(host);
  document.body.classList.add('focus-mode');
  const c = cursor(a);
  const totalSets = a.exercises.reduce((n, e) => n + e.sets.length, 0);
  const done = doneSets(a);
  const resting = !!store.get().timer && !a.pausedAt;
  const paused = !!a.pausedAt;
  const ex = c ? a.exercises[c.e] : null;
  const meta = ex ? EXERCISES[ex.exId] || {} : {};
  const sg = ex ? suggest(ex, c.s) : null;
  const prev = ex ? findPrev(ex.exId) : null;
  const pb = prev ? bestSet(prev.ex.sets) : null;
  const status = paused ? ['pause', 'Szünet'] : resting ? ['rest', 'Pihenő'] : ['run', 'Fut'];
  host.innerHTML = `<div class="view focus">
    <div class="topbar"><a class="icon-btn" href="#/train" aria-label="Vissza">${icon.back}</a>
      <div class="eyebrow">Edzés folyamatban</div>
      <button class="icon-btn" data-smenu aria-label="Edzés menü">${icon.more}</button></div>
    <div class="row between"><div class="clock num" data-clock>${clock(activeElapsed(a))}</div>
      <span class="status ${status[0]}" data-status><i></i>${status[1]}</span></div>
    ${ex ? `<div class="f-ex">
      <div class="small muted">${c.e + 1}. gyakorlat · ${esc(meta.muscle || '')}</div>
      <div class="f-name">${esc(exName(ex.exId))} <span class="muted num">(Szett ${c.s + 1}/${ex.sets.length})</span></div>
      <div class="small muted num">${ex.target ? `Cél: ${esc(ex.target.reps)} ${meta.timed ? 'mp' : 'ismétlés'}` : ''}${sg.w !== '' && sg.w !== '0' ? ` · ${fmt.n(+sg.w, 2)} kg` : ''}${pb ? ` · előző legjobb ${fmt.n(+pb.w || 0, 1)}×${pb.r}` : ''}</div>
    </div>
    <div class="f-rest" data-rest>${restLine(a, ex, c)}</div>
    <div class="stage" data-stage></div>
    <div class="f-steps">
      <div class="f-step"><div class="k">${meta.bw ? 'Plusz súly' : 'Súly'}</div>
        <div class="row"><input class="f-val num" data-fw inputmode="decimal" value="${esc(sg.w)}" placeholder="0" aria-label="Súly"><span class="u">kg</span>
        <span class="pm"><button data-dw="-1" aria-label="Kevesebb súly">−</button><button data-dw="1" aria-label="Több súly">+</button></span></div></div>
      <div class="f-step"><div class="k">${meta.timed ? 'Idő' : 'Ismétlés'}</div>
        <div class="row"><input class="f-val num" data-fr inputmode="numeric" value="${esc(sg.r)}" aria-label="Ismétlés"><span class="u">${meta.timed ? 'mp' : ''}</span>
        <span class="pm"><button data-dr="-1" aria-label="Kevesebb">−</button><button data-dr="1" aria-label="Több">+</button></span></div></div>
    </div>
    <div class="f-actions">
      ${paused ? `<button class="btn lime grow" data-resume>${icon.play} Folytatás</button><button class="btn ghost grow" data-finish>${icon.check} Befejezés</button>`
        : `<button class="btn lime grow" data-done>${icon.check} Kész</button><button class="btn grow" data-pause>${PAUSE_IC} Szünet / Stop</button>`}
    </div>` : `<div class="card accent mt-16 center"><div class="h-md">Minden szett kész 💪</div><p class="small muted">${done} szett · ${fmt.n(sessionVolume(a))} kg volumen</p>
      <button class="btn lime block mt-12" data-finish>${icon.check} Edzés befejezése</button></div>
      <div class="stage" data-stage></div>`}
    <div class="progress-line mt-16"><i style="width:${totalSets ? (done / totalSets) * 100 : 0}%"></i></div>
    <div class="small muted num mt-8">${done}/${totalSets} szett kész</div>
    <div class="queue mt-12">${a.exercises.map((x, i) => {
      const n = x.sets.filter((st) => st.done).length;
      const st = n === x.sets.length ? 'done' : c && i === c.e ? 'cur' : '';
      return `<button class="q-item ${st}" data-jump="${i}"><span class="q-ic">${st === 'done' ? icon.check : i + 1}</span><span class="grow">${esc(exName(x.exId))}</span><span class="num small muted">${n}/${x.sets.length}</span></button>`;
    }).join('')}</div>
    <div class="row mt-12" style="gap:8px"><button class="btn sm ghost grow" data-addex>${icon.plus} Gyakorlat</button><button class="btn sm ghost grow" data-table>${icon.list} Táblázat nézet</button></div>
    ${ex ? `<button class="btn ghost block mt-12" data-finish>${icon.check} Edzés befejezése</button>` : ''}
  </div>`;
  mountStage(host.querySelector('[data-stage]'), ex ? ex.exId : a.exercises[a.exercises.length - 1]?.exId, resting || !ex || paused ? 'rest' : 'play');
  bindFocus(host, c);
  // live clock + rest line
  let wasResting = resting;
  sessionTick = setInterval(() => {
    const cur = store.get().active;
    if (!cur || !host.isConnected) { clearInterval(sessionTick); return; }
    const el = host.querySelector('[data-clock]'); if (el) el.textContent = clock(activeElapsed(cur));
    const r = !!store.get().timer && !cur.pausedAt;
    if (r !== wasResting) { wasResting = r; renderSession(appRoot); return; }
    if (r) { const rl = host.querySelector('[data-rest]'); if (rl && ex) rl.innerHTML = restLine(cur, ex, c); }
  }, 250);
}
const PAUSE_IC = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>';

function restLine(a, ex, c) {
  const t = store.get().timer;
  const dots = ex.sets.map((st, j) => `<i class="${st.done ? 'on' : j === c.s ? 'cur' : ''}"></i>`).join('');
  if (t && !a.pausedAt) {
    const left = Math.max(0, (t.endsAt - Date.now()) / 1000);
    const pct = Math.min(100, Math.max(0, (1 - left / t.total) * 100));
    return `<div class="row between"><span class="small">${icon.timer} Pihenőidő: <b class="num">${clock(left).slice(3)}</b></span>
      <span class="row" style="gap:6px"><button class="mini" data-radj="-15">−15</button><button class="mini" data-radj="15">+15</button><button class="mini" data-rskip>Kihagy</button></span></div>
      <div class="row mt-8" style="gap:10px"><div class="bar-track grow"><i style="width:${pct}%"></i></div><span class="dots">${dots}</span></div>`;
  }
  const rest = store.get().settings.restSec || ex.target?.rest || 90;
  return `<div class="row between"><span class="small muted">${icon.timer} Pihenő a szett után: <span class="num">${clock(rest).slice(3)}</span></span><span class="dots">${dots}</span></div>`;
}

function bindFocus(host, c) {
  const a0 = store.get().active;
  const ex0 = c ? a0.exercises[c.e] : null;
  const step = ex0 ? exStep(ex0.exId) : 2.5;
  const w = host.querySelector('[data-fw]'), r = host.querySelector('[data-fr]');
  const num = (v) => parseFloat(String(v).replace(',', '.')) || 0;
  const round = (v) => Math.round(v * 100) / 100;
  host.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.dw) { w.value = String(Math.max(0, round(num(w.value) + step * +b.dataset.dw))); haptic(5); return; }
    if (b.dataset.dr) { const d = EXERCISES[ex0.exId]?.timed ? 5 : 1; r.value = String(Math.max(0, num(r.value) + d * +b.dataset.dr)); haptic(5); return; }
    if (b.dataset.radj) { adjustRest(+b.dataset.radj); return; }
    if (b.dataset.rskip != null) { stopRest(); renderSession(appRoot); return; }
    if (b.dataset.done != null) return completeSet(c, w.value, r.value);
    if (b.dataset.pause != null) {
      stopRest();
      store.update((s) => { s.active.pausedAt = Date.now(); }, { silent: true });
      haptic(12); renderSession(appRoot); return;
    }
    if (b.dataset.resume != null) {
      store.update((s) => { const x = s.active; x.pausedMs = (x.pausedMs || 0) + (Date.now() - x.pausedAt); x.pausedAt = null; }, { silent: true });
      haptic(12); renderSession(appRoot); return;
    }
    if (b.dataset.jump) {
      const i = +b.dataset.jump;
      const ex = store.get().active.exercises[i];
      const j = ex.sets.findIndex((x) => !x.done);
      store.update((s) => { s.active.cur = { e: i, s: j >= 0 ? j : ex.sets.length - 1 }; }, { silent: true });
      haptic(6);
      if (j < 0) { sessionView = 'table'; toast('Kész gyakorlat: a táblázatban javíthatod'); }
      renderSession(appRoot); window.scrollTo({ top: 0, behavior: 'smooth' }); return;
    }
    if (b.dataset.table != null) { sessionView = 'table'; renderSession(appRoot); return; }
    if (b.dataset.addex != null) return addExerciseToSession();
    if (b.dataset.finish != null) return finishSession();
    if (b.dataset.smenu != null) return sessionMenu(c);
  });
}

function adjustRest(d) {
  store.update((s) => { if (s.timer) { s.timer.endsAt += d * 1000; s.timer.total = Math.max(10, s.timer.total + d); } }, { silent: true });
  haptic(5);
  startRest(Math.max(10, (store.get().timer.endsAt - Date.now()) / 1000)); // re-arms the notification
}

function completeSet(c, wv, rv) {
  let rest = 90, next = null;
  store.update((s) => {
    const a = s.active, ex = a.exercises[c.e], st = ex.sets[c.s];
    st.w = String(wv).replace(',', '.').replace(/[^\d.]/g, '');
    st.r = String(rv).replace(/[^\d]/g, '') || String(firstReps(ex.target?.reps));
    if (st.w === '' && EXERCISES[ex.exId]?.bw) st.w = '0';
    st.done = true;
    const nx = ex.sets[c.s + 1];
    if (nx && !nx.done && nx.pw === '' && nx.w === '') { nx.hw = st.w; nx.hr = st.r; }
    next = firstOpen(a, c.e, c.s + 1);
    a.cur = next;
    rest = s.settings.restSec || ex.target?.rest || 90;
  }, { silent: true });
  haptic(next ? 18 : [20, 60, 20]);
  if (next) startRest(rest);
  else toast('Minden szett kész! 💪');
  renderSession(appRoot);
}

function addExerciseToSession() {
  pickExercise(null, (id) => {
    store.update((s) => {
      const prev = findPrev(id);
      s.active.exercises.push({ exId: id, target: { sets: 3, reps: '10–12', rest: 75 }, sets: Array.from({ length: 3 }, (_, k) => { const ps = prev?.ex.sets[k]; return { w: '', r: '', pw: ps?.w ?? '', pr: ps?.r ?? '', done: false }; }) });
    }, { silent: true });
    renderSession(appRoot);
  });
}

function sessionMenu(c) {
  const a = store.get().active;
  const ex = c ? a.exercises[c.e] : null;
  const { el, close } = sheet(`<div class="list">
    ${ex ? `<button class="list-item" data-a="swap">${icon.swap}<span class="grow">Aktuális gyakorlat cseréje</span></button>
    <button class="list-item" data-a="addset">${icon.plus}<span class="grow">Plusz szett ehhez</span></button>
    <button class="list-item" data-a="skip">${icon.chev}<span class="grow">Gyakorlat kihagyása most</span></button>
    <button class="list-item" data-a="ai">${icon.chat}<span class="grow">Technika tipp az AI-tól</span></button>` : ''}
    <button class="list-item" data-a="table">${icon.list}<span class="grow">Táblázat nézet</span></button>
    <button class="list-item" data-a="discard" style="color:var(--danger)">${icon.trash}<span class="grow">Edzés elvetése (nem mentődik)</span></button>
  </div>`, { title: 'Edzés' });
  el.addEventListener('click', async (e) => {
    const k = e.target.closest('[data-a]')?.dataset.a; if (!k) return;
    close();
    if (k === 'swap') return pickExercise(ex.exId, (id) => {
      store.update((s) => { const x = s.active.exercises[c.e]; const prev = findPrev(id); x.exId = id; x.sets.forEach((st, q) => { if (st.done) return; const ps = prev?.ex.sets[q]; st.pw = ps?.w ?? ''; st.pr = ps?.r ?? ''; st.hw = ''; st.hr = ''; }); }, { silent: true });
      renderSession(appRoot);
    });
    if (k === 'addset') { store.update((s) => { const sets = s.active.exercises[c.e].sets; const l = sets[sets.length - 1] || {}; sets.push({ w: '', r: '', pw: l.w || l.pw || '', pr: l.r || l.pr || '', done: false }); }, { silent: true }); renderSession(appRoot); return; }
    if (k === 'skip') { store.update((s) => { s.active.cur = firstOpen(s.active, c.e + 1, 0); }, { silent: true }); renderSession(appRoot); return; }
    if (k === 'ai') { go(`#/ai?q=${encodeURIComponent(`Most csinálom: ${exName(ex.exId)}. Adj 3-4 rövid technikai tippet, és mondd meg, mi a leggyakoribb hiba.`)}`); return; }
    if (k === 'table') { sessionView = 'table'; renderSession(appRoot); return; }
    if (k === 'discard' && await confirmSheet('Biztosan elveted ezt az edzést? A beírt szettek elvesznek.', { ok: 'Elvetés', danger: true })) {
      stopRest(); store.update((s) => { s.active = null; }); go('#/train');
    }
  });
}

// ---------- table view (all sets, editable) ----------
function renderTable(root) {
  document.body.classList.remove('focus-mode');
  const a = store.get().active;
  root.innerHTML = `<div class="view">
    <div class="topbar">
      <button class="icon-btn" data-focus aria-label="Vissza a fókusz nézetre">${icon.back}</button>
      <div class="center"><div class="h-sm">${esc(a.dayName)}</div><div class="small muted num" data-elapsed>${clock(activeElapsed(a))}</div></div>
      <button class="icon-btn" data-smenu aria-label="Edzés menü">${icon.more}</button>
    </div>
    <div class="stack" data-exs>${a.exercises.map(exCard).join('')}</div>
    <button class="btn ghost block mt-12" data-addex>${icon.plus} Gyakorlat hozzáadása</button>
    <button class="btn lime block mt-12" data-focus>${icon.play} Fókusz nézet</button>
    <button class="btn ghost block mt-12" data-finish>${icon.check} Edzés befejezése</button>
  </div>`;
  elapsedTimer = setInterval(() => {
    const el = root.querySelector('[data-elapsed]'); const cur = store.get().active;
    if (!el || !cur) return clearInterval(elapsedTimer);
    el.textContent = clock(activeElapsed(cur));
  }, 1000);
  bindTable(root);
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

function bindTable(root) {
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
    if (b.dataset.addex != null) return addExerciseToSession();
    if (b.dataset.finish != null) return finishSession();
    if (b.dataset.focus != null) { sessionView = 'focus'; renderSession(appRoot); return; }
    if (b.dataset.smenu != null) return sessionMenu(null);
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
  document.body.classList.remove('focus-mode');
  sessionView = 'focus';
  const id = a.id;
  store.update((s) => {
    const session = {
      id: a.id, dayId: a.dayId, dayName: a.dayName, start: a.start, end: Date.now(), paused: Math.round(pausedTotal(a)),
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
    <div class="small muted num">${fmt.date(ss.start)} · ${fmt.dur(durOf(ss))} · ${doneSets(ss)} szett · ${fmt.n(sessionVolume(ss))} kg</div></div>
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
      <div><div class="v num">${fmt.dur(durOf(ss))}</div><div class="k">Időtartam</div></div>
      <div><div class="v num">${doneSets(ss)}</div><div class="k">Szett</div></div>
      <div><div class="v num">${fmt.n(sessionVolume(ss))}</div><div class="k">Volumen (kg)</div></div>
    </div>
    <div class="section"><div class="section-head"><h2 class="h-md">Gyakorlatok</h2><span class="tiny faint">vs. előző alkalom</span></div><div class="stack">${rows}</div></div>
    ${query.fresh ? postWorkout(s) : ''}
    ${query.fresh ? '<a class="btn primary block mt-24" href="#/today">Kész</a>' : ''}
  </div>`;
  root.querySelector('[data-del]').addEventListener('click', async () => {
    if (await confirmSheet('Törlöd ezt az edzést a naplóból?', { ok: 'Törlés', danger: true })) {
      store.update((st) => { st.sessions = st.sessions.filter((x) => x.id !== id); }); go('#/train?tab=log');
    }
  });
}

// high-protein picks that fit the profile, right after training
function postWorkout(s) {
  if (!s.profile) return '';
  const recs = ranked(s.profile, s.targets, {})
    .slice(0, 24)
    .sort((a, b) => b.p / Math.max(1, b.kcal) - a.p / Math.max(1, a.kcal))
    .slice(0, 3);
  if (!recs.length) return '';
  return `<div class="section"><div class="section-head"><h2 class="h-md">Edzés utáni kaja</h2><a href="#/recipes">Összes</a></div>
    <p class="small muted" style="margin:-4px 0 10px">Fehérjedús, a célodhoz és az ízlésedhez illő receptek.</p>
    <div class="stack">${recs.map(recipeRow).join('')}</div></div>`;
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
