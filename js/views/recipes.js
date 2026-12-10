import { store, todayKey, uid } from '../store.js';
import { esc, icon, fmt, toast, haptic, confirmSheet, sheet } from '../ui.js';
import { ranked, getRecipe, scaleQty, allowed } from '../cookbook.js';
import { recipeRow, macroSplit, diffBadge } from '../components.js';
import { CUISINES, MEALS, DIFF } from '../data/recipes.js';
import { hasKey, generateRecipes } from '../gemini.js';
import { go, back } from '../router.js';

const f = { diff: '', cui: '', q: '', special: '' };
const servings = {};

export function render(root, parts) {
  if (parts[0] === 'recipe' && parts[1]) return renderDetail(root, parts[1]);
  const s = store.get();
  root.innerHTML = `<div class="view">
    <div class="topbar"><h1 class="h-lg">Receptek</h1><button class="icon-btn" data-gen aria-label="Saját AI receptcsomag">${icon.plus}</button></div>
    <div class="input-wrap"><input class="input" data-q placeholder="Keresés: csirke, curry, zab…" value="${esc(f.q)}" style="padding-left:44px" enterkeyhint="search"><span style="position:absolute;left:14px;top:15px;width:20px;color:var(--muted)">${icon.search}</span></div>
    <div class="seg mt-12">${[['', 'Mind'], ...Object.entries(DIFF)].map(([k, v]) => `<button data-diff="${k}" class="${f.diff === k ? 'on' : ''}">${v}</button>`).join('')}</div>
    <div class="chips mt-12">
      <button class="chip ${f.special === 'fav' ? 'on' : ''}" data-special="fav">${icon.heart.replace('<svg', '<svg style="width:16px;height:16px"')} Kedvencek</button>
      <button class="chip ${f.special === 'ai' ? 'on' : ''}" data-special="ai">Saját AI (${s.customRecipes.length})</button>
      ${Object.entries(CUISINES).map(([k, c]) => `<button class="chip ${f.cui === k ? 'on' : ''}" data-cui="${k}">${c.em} ${c.label}</button>`).join('')}
    </div>
    <div data-results class="stack mt-16"></div>
  </div>`;
  const results = root.querySelector('[data-results]');
  const paint = () => {
    let list = ranked(s.profile, s.targets, { diff: f.diff, cui: f.cui });
    if (f.special === 'fav') list = list.filter((r) => s.favorites.includes(r.id));
    if (f.special === 'ai') list = list.filter((r) => r.source === 'ai');
    if (f.q) { const q = f.q.toLowerCase(); list = list.filter((r) => (r.t + ' ' + r.ing.map((i) => i[2]).join(' ')).toLowerCase().includes(q)); }
    const hidden = ranked(null, null, {}).length - ranked(s.profile, null, {}).length;
    results.innerHTML = (list.length ? list.map(recipeRow).join('') : `<div class="empty"><div class="em">🍽️</div>Nincs találat.${f.special === 'ai' ? '<br>Generálj receptcsomagot a + gombbal.' : ''}</div>`)
      + (hidden > 0 && !f.special ? `<p class="tiny faint center mt-8">${hidden} recept rejtve a korlátozásaid miatt.</p>` : '');
  };
  paint();
  root.querySelector('[data-q]').addEventListener('input', (e) => { f.q = e.target.value.trim(); paint(); });
  root.querySelectorAll('[data-diff]').forEach((b) => b.addEventListener('click', () => { f.diff = b.dataset.diff; root.querySelectorAll('[data-diff]').forEach((x) => x.classList.toggle('on', x === b)); paint(); }));
  root.querySelectorAll('[data-cui]').forEach((b) => b.addEventListener('click', () => { f.cui = f.cui === b.dataset.cui ? '' : b.dataset.cui; root.querySelectorAll('[data-cui]').forEach((x) => x.classList.toggle('on', x.dataset.cui === f.cui)); paint(); }));
  root.querySelectorAll('[data-special]').forEach((b) => b.addEventListener('click', () => { f.special = f.special === b.dataset.special ? '' : b.dataset.special; root.querySelectorAll('[data-special]').forEach((x) => x.classList.toggle('on', x.dataset.special === f.special)); paint(); }));
  root.querySelector('[data-gen]').addEventListener('click', () => aiPackSheet(() => render(root, parts)));
}

export function aiPackSheet(onDone) {
  if (!hasKey()) {
    const { el, close } = sheet(`<p class="muted" style="margin-top:0">A receptgeneráláshoz add meg a saját Gemini API kulcsodat. Csak ezen az eszközön tárolódik.</p><button class="btn primary block" data-go>${icon.key} Kulcs megadása</button>`, { title: 'Saját AI receptek' });
    el.querySelector('[data-go]').onclick = () => { close(); go('#/profile?ai=1'); };
    return;
  }
  let diff = '', count = 4, meal = '';
  const { el, close } = sheet(`
    <p class="muted small" style="margin-top:0">A profilod (cél, makrók, ízlés, korlátozások) alapján írja meg a Saját AI.</p>
    <div class="label">Nehézség</div><div class="seg mt-8" data-sd>${[['', 'Vegyes'], ...Object.entries(DIFF)].map(([k, v]) => `<button data-d="${k}" class="${k === diff ? 'on' : ''}">${v}</button>`).join('')}</div>
    <div class="label mt-16">Étkezés</div><div class="chips wrap-chips mt-8" data-sm>${[['', 'Bármi'], ...Object.entries(MEALS)].map(([k, v]) => `<button class="chip ${k === meal ? 'on' : ''}" data-m="${k}">${v}</button>`).join('')}</div>
    <div class="row between mt-16"><span class="label">Darab</span><span class="stepper"><button data-c="-1">−</button><span class="val num" data-cv>${count}</span><button data-c="1">+</button></span></div>
    <div class="field mt-16"><label>Otthon lévő alapanyagok (opcionális)</label><textarea class="input" data-pantry placeholder="pl. 2 csirkemell, rizs, brokkoli, tojás, joghurt"></textarea></div>
    <button class="btn lime block mt-16" data-run>Receptek generálása</button>
    <div class="small muted center mt-12" data-status></div>`, { title: 'Saját AI receptcsomag' });
  el.querySelector('[data-sd]').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (!b) return; diff = b.dataset.d; el.querySelectorAll('[data-d]').forEach((x) => x.classList.toggle('on', x === b)); });
  el.querySelector('[data-sm]').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (!b) return; meal = b.dataset.m; el.querySelectorAll('[data-m]').forEach((x) => x.classList.toggle('on', x === b)); });
  el.querySelectorAll('[data-c]').forEach((b) => b.addEventListener('click', () => { count = Math.max(1, Math.min(8, count + +b.dataset.c)); el.querySelector('[data-cv]').textContent = count; }));
  el.querySelector('[data-run]').addEventListener('click', async (e) => {
    const btn = e.currentTarget, status = el.querySelector('[data-status]');
    btn.disabled = true; status.textContent = 'Generálás… ez 10–40 mp is lehet.';
    try {
      const list = await generateRecipes({ count, difficulty: diff && DIFF[diff], meal: meal && MEALS[meal], pantry: el.querySelector('[data-pantry]').value.trim() });
      if (!list.length) throw new Error('Nem jött használható recept.');
      const profile = store.get().profile;
      const ok = list.filter((r) => allowed(r, profile));
      store.update((s) => { s.customRecipes.unshift(...ok); });
      close();
      toast(`${ok.length} új recept mentve a „Saját AI” közé${ok.length < list.length ? ` (${list.length - ok.length} kiszűrve a korlátozásaid miatt)` : ''}`);
      f.special = 'ai'; f.diff = ''; f.cui = '';
      onDone?.();
    } catch (err) {
      status.textContent = err.message; btn.disabled = false;
    }
  });
}

function renderDetail(root, id) {
  const r = getRecipe(id);
  if (!r) { root.innerHTML = `<div class="empty"><div class="em">🤷</div>Ez a recept nem található.<br><a class="btn primary mt-16" href="#/recipes">Receptek</a></div>`; return; }
  const s = store.get();
  const n = servings[id] || r.serv;
  const factor = n / r.serv;
  const fav = s.favorites.includes(id);
  root.innerHTML = `<div class="view">
    <div class="rd-hero">
      <div class="plate" aria-hidden="true">${r.em}</div>
      <div class="row" style="position:relative"><button class="icon-btn" data-back aria-label="Vissza">${icon.back}</button></div>
      <h1 style="position:relative">${esc(r.t)}</h1>
      <div class="rd-stats" style="position:relative">
        <div class="rd-stat" style="border-color:var(--kcal)"><div class="v num">${r.kcal}</div><div class="k">Kalória / adag</div></div>
        <div class="rd-stat" style="border-color:var(--p)"><div class="v num">${r.p}<small>g</small></div><div class="k">Fehérje</div></div>
        <div class="rd-stat" style="border-color:var(--c)"><div class="v num">${r.c}<small>g</small></div><div class="k">Szénhidrát</div></div>
      </div>
    </div>
    <div class="row wrap mt-16" style="gap:8px">${diffBadge(r.d)}<span class="badge num">${icon.clock.replace('<svg', '<svg style="width:13px;height:13px"')} ${fmt.mins(r.time)}</span><span class="badge">${CUISINES[r.cui]?.em || ''} ${CUISINES[r.cui]?.label || ''}</span>${r.source === 'ai' ? '<span class="badge lime">Saját AI</span>' : ''}</div>
    ${r.note ? `<div class="notice mt-12">${icon.info}<span>${esc(r.note)}</span></div>` : ''}
    <div class="card mt-16"><div class="eyebrow">Makrók adagonként (becsült)</div>${macroSplit(r.p, r.c, r.f)}</div>

    <div class="row mt-16" style="gap:8px">
      <button class="btn lime grow" data-eat>${icon.plus} Megettem 1 adagot</button>
      <button class="icon-btn" data-fav aria-label="${fav ? 'Kedvencekből ki' : 'Kedvencekhez'}" aria-pressed="${fav}" style="width:52px;height:52px;color:${fav ? 'var(--kcal)' : 'inherit'}">${fav ? icon.heartFill : icon.heart}</button>
    </div>
    <button class="btn ghost block mt-8" data-ai>${icon.chat} Személyre szabás a Saját AI-val</button>

    <div class="section"><div class="section-head"><h2 class="h-md">Alapanyagok</h2>
      <span class="stepper"><button data-sv="-1" aria-label="Kevesebb adag">−</button><span class="val num">${n} adag</span><button data-sv="1" aria-label="Több adag">+</button></span></div>
      <div class="card" style="padding:4px 16px">${r.ing.map((i, k) => `<div class="ing" data-ing="${k}"><span class="n">${esc(i[2])}</span><span class="q num">${esc(scaleQty(i[0], i[1], factor))}</span></div>`).join('')}</div>
      <p class="tiny faint mt-8">Koppints egy sorra, ha már előkészítetted.</p></div>

    <div class="section"><div class="section-head"><h2 class="h-md">Elkészítés</h2></div>
      <div class="steps">${r.steps.map((st) => `<div class="step"><p>${esc(st)}</p></div>`).join('')}</div></div>
    ${r.source === 'ai' ? `<button class="btn danger block mt-24" data-del>${icon.trash} Recept törlése</button>` : ''}
  </div>`;
  window.scrollTo(0, 0);
  root.querySelector('[data-back]').addEventListener('click', () => back('#/recipes'));
  root.querySelectorAll('[data-sv]').forEach((b) => b.addEventListener('click', () => { servings[id] = Math.max(1, Math.min(20, n + +b.dataset.sv)); haptic(5); const y = window.scrollY; renderDetail(root, id); window.scrollTo(0, y); }));
  root.querySelectorAll('[data-ing]').forEach((row) => row.addEventListener('click', () => row.classList.toggle('done')));
  root.querySelector('[data-fav]').addEventListener('click', () => {
    store.update((st) => { st.favorites = fav ? st.favorites.filter((x) => x !== id) : [...st.favorites, id]; }, { silent: true });
    haptic(); const y = window.scrollY; renderDetail(root, id); window.scrollTo(0, y);
  });
  root.querySelector('[data-eat]').addEventListener('click', () => {
    const itemId = uid();
    store.update((st) => { const k = todayKey(); st.food[k] ||= { items: [], water: 0 }; st.food[k].items.push({ id: itemId, recipeId: id, title: r.t, kcal: r.kcal, p: r.p, c: r.c, f: r.f, ts: Date.now() }); }, { silent: true });
    haptic(12);
    toast(`+${r.kcal} kcal hozzáadva a mai naphoz`, { action: 'Vissza', onAction: () => store.update((st) => { const k = todayKey(); st.food[k].items = st.food[k].items.filter((i) => i.id !== itemId); }, { silent: true }) });
  });
  root.querySelector('[data-ai]').addEventListener('click', () => go(`#/ai?recipe=${encodeURIComponent(id)}`));
  root.querySelector('[data-del]')?.addEventListener('click', async () => {
    if (await confirmSheet('Törlöd ezt a Saját AI receptet?', { ok: 'Törlés', danger: true })) {
      store.update((st) => { st.customRecipes = st.customRecipes.filter((x) => x.id !== id); st.favorites = st.favorites.filter((x) => x !== id); }, { silent: true });
      go('#/recipes');
    }
  });
}
