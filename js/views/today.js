import { store, foodDay, todayKey } from '../store.js';
import { esc, icon, fmt, toast, haptic } from '../ui.js';
import { ranked } from '../cookbook.js';
import { recipeFeature } from '../components.js';
import { estMinutes } from '../program.js';
import { exName } from '../data/exercises.js';
import { MEALS } from '../data/recipes.js';
import { startSession, sessionBanner } from './train.js';

let meal = null;
const defaultMeal = () => { const h = new Date().getHours(); return h < 10 ? 'breakfast' : h < 15 ? 'lunch' : h < 21 ? 'dinner' : 'snack'; };

export function render(root) {
  const s = store.get();
  const p = s.profile, t = s.targets;
  meal ||= defaultMeal();
  const day = foodDay();
  const prog = s.program;
  const next = prog?.days[prog.next % prog.days.length];
  const recs = ranked(p, t, { meal }).slice(0, 8);
  const hour = new Date().getHours();
  const greet = hour < 10 ? 'Jó reggelt' : hour < 18 ? 'Szia' : 'Jó estét';

  root.innerHTML = `<div class="view">
    <div class="topbar">
      <div class="who"><div class="avatar">${esc((p.name || 'R')[0].toUpperCase())}</div>
        <div class="hello">${greet}, <b>${esc(p.name)}</b></div></div>
      <a class="icon-btn" href="#/profile" aria-label="Beállítások">${icon.gear}</a>
    </div>
    ${sessionBanner()}
    <h1 class="h-xl">Teljesítsd a<br>mai napod</h1>

    <div class="hscroll mt-16" role="list">
      ${stat('kcal', 'Kalória', icon.flame, day.tot.kcal, t.kcal, 'kcal', 'var(--kcal)')}
      ${stat('lime', 'Fehérje', icon.bolt, day.tot.p, t.p, 'g', 'var(--p)')}
      ${stat('water', 'Víz', icon.drop, day.water, t.water, 'ml', 'var(--water)', 'data-water')}
      ${stat('', 'Szénhidrát', '', day.tot.c, t.c, 'g', 'var(--c)')}
      ${stat('', 'Zsír', '', day.tot.f, t.f, 'g', 'var(--f)')}
    </div>
    <p class="tiny faint mt-8">Koppints a Víz kártyára: +250 ml. Ételt a receptnél tudsz hozzáadni.</p>

    ${next && !s.active ? `<div class="section">
      <div class="section-head"><h2 class="h-md">Mai edzés</h2><a href="#/train/day/${prog.next % prog.days.length}">Áttekintés</a></div>
      <div class="card">
        <div class="row between"><div><div class="eyebrow">${esc(prog.name)} · ${prog.next % prog.days.length + 1}/${prog.days.length}</div>
          <div class="h-lg mt-8">${esc(next.name)}</div><div class="small muted">${esc(next.focus)}</div></div>
          <span class="badge num">~${estMinutes(next)} p</span></div>
        <div class="small muted mt-12" style="line-height:1.7">${next.items.slice(0, 4).map((i) => esc(exName(i.exId))).join(' · ')}${next.items.length > 4 ? ` · +${next.items.length - 4}` : ''}</div>
        <div class="row mt-16"><a class="btn ghost grow" href="#/train/day/${prog.next % prog.days.length}">${icon.edit} Szerkesztés</a><button class="btn lime grow" data-start>${icon.play} Indítás</button></div>
      </div></div>` : ''}

    <div class="section">
      <div class="section-head"><h2 class="h-md">Neked ajánlott</h2><a href="#/recipes">Összes</a></div>
      <div class="chips">${Object.entries(MEALS).map(([k, v]) => `<button class="chip ${k === meal ? 'on' : ''}" data-meal="${k}">${v}</button>`).join('')}</div>
      <div class="hscroll mt-12">${recs.map(recipeFeature).join('') || '<div class="empty">Nincs a szűrésnek megfelelő recept.</div>'}</div>
    </div>

    ${day.items.length ? `<div class="section"><div class="section-head"><h2 class="h-md">Ma ettem</h2><span class="small muted num">${fmt.n(day.tot.kcal)} / ${fmt.n(t.kcal)} kcal</span></div>
      <div class="list">${day.items.map((i) => `<div class="list-item"><div class="grow"><div style="font-weight:600">${esc(i.title)}</div>
        <div class="small muted num">${i.kcal} kcal · F ${i.p} · Sz ${i.c} · Zs ${i.f}</div></div>
        <button class="icon-btn" style="width:38px;height:38px" data-del-food="${i.id}" aria-label="Törlés">${icon.trash}</button></div>`).join('')}</div></div>` : ''}

    <div class="section">
      <div class="section-head"><h2 class="h-md">Ez a hét</h2><span class="small muted num">${weekDone(s)} / ${p.days} edzés</span></div>
      <div class="card">${weekStrip(s)}</div>
    </div>
  </div>`;

  root.querySelector('[data-start]')?.addEventListener('click', () => startSession(prog.next % prog.days.length));
  root.querySelectorAll('[data-meal]').forEach((b) => b.addEventListener('click', () => { meal = b.dataset.meal; render(root); }));
  root.querySelector('[data-water]')?.addEventListener('click', () => {
    haptic();
    store.update((st) => { const k = todayKey(); st.food[k] ||= { items: [], water: 0 }; st.food[k].water += 250; });
    toast('+250 ml víz', { action: 'Vissza', onAction: () => store.update((st) => { const k = todayKey(); st.food[k].water = Math.max(0, st.food[k].water - 250); }) });
  });
  root.querySelectorAll('[data-del-food]').forEach((b) => b.addEventListener('click', () => {
    store.update((st) => { const k = todayKey(); st.food[k].items = st.food[k].items.filter((i) => i.id !== b.dataset.delFood); });
  }));
}

function stat(cls, label, ic, val, target, unit, color, attr = '') {
  const pct = Math.min(100, target ? (val / target) * 100 : 0);
  return `<button class="stat ${cls}" ${attr} role="listitem" style="${cls ? '' : ''}">
    <div class="stat-top"><span>${label}</span><span style="color:${color}">${ic}</span></div>
    <div><div class="stat-val num">${fmt.n(val)}<small>${unit}</small></div>
    <div class="stat-sub num">cél ${fmt.n(target)} ${unit}</div>
    <div class="bar" style="color:${color}"><i style="width:${pct}%"></i></div></div>
  </button>`;
}

function weekBounds() {
  const now = new Date();
  const mon = new Date(now); mon.setHours(0, 0, 0, 0); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  return mon;
}
function weekDone(s) { const mon = weekBounds().getTime(); return s.sessions.filter((x) => x.start >= mon).length; }
function weekStrip(s) {
  const mon = weekBounds();
  const names = ['H', 'K', 'Sze', 'Cs', 'P', 'Szo', 'V'];
  const todayIdx = (new Date().getDay() + 6) % 7;
  return `<div class="week">${names.map((n, i) => {
    const d0 = new Date(mon); d0.setDate(mon.getDate() + i);
    const d1 = new Date(d0); d1.setDate(d0.getDate() + 1);
    const done = s.sessions.some((x) => x.start >= d0.getTime() && x.start < d1.getTime());
    return `<div class="d ${done ? 'done' : ''} ${i === todayIdx ? 'today' : ''}"><i>${done ? '✓' : d0.getDate()}</i>${n}</div>`;
  }).join('')}</div>`;
}
