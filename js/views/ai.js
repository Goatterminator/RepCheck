// Saját AI: chat + recipe generation / transformation
import { store } from '../store.js';
import { esc, icon, md, sheet, toast, confirmSheet, haptic } from '../ui.js';
import { hasKey, chat, generateRecipes, transformRecipe, currentModel } from '../gemini.js';
import { getRecipe, recipeToText, allowed } from '../cookbook.js';
import { diffBadge } from '../components.js';
import { DIFF, MEALS } from '../data/recipes.js';
import { go } from '../router.js';

let busy = false;
let ctxRecipe = null;
let abortCtl = null;
let prefill = '';

const QUICK = [
  ['recipe', 'Új recept'],
  ['pantry', 'Otthoni alapanyagokból'],
  ['interview', 'Kérdezz ki'],
  ['today', 'Mit egyek még ma?'],
  ['training', 'Elemezd az edzéseim'],
];
const TRANSFORMS = [
  ['Több fehérje', 'Emeld meg jelentősen a fehérjetartalmat (legalább +15 g/adag), a kalória maradjon közel azonos.'],
  ['Olcsóbb', 'Tedd olcsóbbá, hétköznapi, akciós magyar bolti alapanyagokkal.'],
  ['Gyorsabb', 'Legyen kész max. 20 perc alatt, kevesebb lépéssel.'],
  ['Kevesebb kalória', 'Csökkentsd a kalóriát kb. 25%-kal, a fehérje maradjon.'],
  ['Vegetáriánus', 'Készíts belőle vegetáriánus verziót hasonló fehérjetartalommal.'],
  ['Más alapanyaggal…', null],
];

export function render(root, parts, query) {
  if (query.recipe) ctxRecipe = getRecipe(query.recipe) || null;
  if (query.q) { prefill = query.q; history.replaceState(null, '', '#/ai'); }
  const s = store.get();
  const key = hasKey();
  root.innerHTML = `<div class="view">
    <div class="topbar"><div><h1 class="h-lg">Saját AI</h1><div class="tiny faint">${key ? esc(currentModel()) : 'nincs kulcs'}</div></div>
      <div class="row" style="gap:8px">${s.chat.length ? `<button class="icon-btn" data-clear aria-label="Beszélgetés törlése">${icon.trash}</button>` : ''}<a class="icon-btn" href="#/profile?ai=1" aria-label="AI beállítások">${icon.key}</a></div></div>
    ${!key ? `<div class="card accent"><div class="h-sm">Kapcsold be a saját Gemini kulcsoddal</div>
        <p class="small muted" style="margin:8px 0 14px">A kulcs csak a telefonod böngészőjében tárolódik, nem kerül a kódba vagy a repóba. Ingyenes kulcsot a Google AI Studióban tudsz létrehozni.</p>
        <a class="btn primary block" href="#/profile?ai=1">${icon.key} Kulcs megadása</a></div>` : ''}
    ${ctxRecipe ? `<div class="card mt-12" data-ctx>
        <div class="row"><div class="plate" style="width:52px;height:52px;font-size:26px">${ctxRecipe.em}</div>
          <div class="grow"><div class="eyebrow">Átalakítás</div><div style="font-weight:650">${esc(ctxRecipe.t)}</div></div>
          <button class="icon-btn" style="width:38px;height:38px" data-ctxclose aria-label="Recept elengedése">${icon.close}</button></div>
        <div class="chips wrap-chips mt-12">${TRANSFORMS.map(([l], i) => `<button class="chip" data-tf="${i}">${l}</button>`).join('')}</div>
        <p class="tiny faint mt-8">Vagy írd le lent, mit változtassak rajta.</p></div>` : ''}
    <div class="chips mt-12">${QUICK.map(([k, l]) => `<button class="chip" data-q="${k}">${l}</button>`).join('')}</div>
    <div class="chat mt-16" data-chat>${s.chat.length ? s.chat.map(msgHtml).join('') : `<div class="empty small"><div class="em">💬</div>Kérdezz bármit az edzésedről, étrendedről — látom a céljaidat, makróidat és az utolsó edzéseidet.</div>`}</div>
    ${retryRow(s)}
    <div class="ai-pad"></div>
  </div>
  <div class="composer"><div class="composer-inner">
    <textarea data-input rows="1" placeholder="${ctxRecipe ? 'Mit változtassak a recepten?' : 'Írj a Saját AI-nak…'}" enterkeyhint="send" aria-label="Üzenet"></textarea>
    <button class="send" data-send aria-label="Küldés">${icon.send}</button></div></div>`;
  scrollBottom();
  bind(root);
}

function msgHtml(m, idx) {
  if (m.role === 'model' && m.recipes?.length) {
    return `<div class="msg model" style="max-width:96%">${m.text ? md(m.text) : ''}<div class="stack mt-8">${m.recipes.map((r) => {
      const saved = store.get().customRecipes.some((x) => x.id === r.id);
      return `<div class="card tight" style="background:var(--surface-2);border:0">
        <div class="row"><div class="plate" style="width:48px;height:48px;font-size:24px">${r.em}</div>
          <div class="grow"><div style="font-weight:650;line-height:1.25">${esc(r.t)}</div>
          <div class="small muted num mt-8">${diffBadge(r.d)} ${r.time} p · ${r.kcal} kcal · F ${r.p} · Sz ${r.c} · Zs ${r.f}</div></div></div>
        ${r.note ? `<div class="small muted mt-8">${esc(r.note)}</div>` : ''}
        <details class="mt-8"><summary class="small" style="color:var(--accent-text);font-weight:600">Részletek</summary>
          <div class="small mt-8"><b>Alapanyagok (${r.serv} adag):</b><br>${r.ing.map((i) => `${esc(i[0] ?? '')} ${esc(i[1])} ${esc(i[2])}`).join('<br>')}</div>
          <ol class="small" style="padding-left:18px">${r.steps.map((st) => `<li>${esc(st)}</li>`).join('')}</ol></details>
        <div class="row mt-8">${saved ? `<a class="btn sm ghost grow" href="#/recipe/${r.id}">Megnyitás</a>` : `<button class="btn sm lime grow" data-save="${idx}:${r.id}">Mentés a receptek közé</button>`}</div>
      </div>`;
    }).join('')}</div></div>`;
  }
  return `<div class="msg ${m.role}${m.err ? ' err' : ''}">${m.role === 'user' ? esc(m.text).replace(/\n/g, '<br>') : md(m.text)}</div>`;
}

// last real message is the user's and nothing answered it (app killed, timeout, error)
function unanswered(chat) {
  const real = chat.filter((m) => !m.err);
  return real.length && real[real.length - 1].role === 'user' && !real[real.length - 1].task;
}
function retryRow(s) {
  return !busy && unanswered(s.chat) ? `<div class="retry-row" data-retryrow><span class="small muted">Erre nem jött válasz.</span><button class="btn sm ghost" data-retry>${icon.refresh} Újraküldés</button></div>` : '';
}

function scrollBottom() { requestAnimationFrame(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })); }

function append(m) {
  store.update((s) => { s.chat.push(m); if (s.chat.length > 80) s.chat.splice(0, s.chat.length - 80); }, { silent: true });
  const host = document.querySelector('[data-chat]');
  if (!host) return;
  host.querySelector('.empty')?.remove();
  host.insertAdjacentHTML('beforeend', msgHtml(m, store.get().chat.length - 1));
  scrollBottom();
}

let typingTick = null;
function typing(on) {
  clearInterval(typingTick);
  const host = document.querySelector('[data-chat]');
  document.querySelectorAll('[data-typing]').forEach((x) => x.remove());
  if (!on || !host) return;
  host.insertAdjacentHTML('beforeend', `<div class="msg model typing-msg" data-typing><span class="typing"><i></i><i></i><i></i></span><span class="tiny faint num" data-sec></span><button class="typing-cancel" data-cancel>Mégse</button></div>`);
  const t0 = Date.now();
  typingTick = setInterval(() => {
    const el = document.querySelector('[data-typing] [data-sec]');
    if (!el) return;
    const sec = Math.round((Date.now() - t0) / 1000);
    el.textContent = sec >= 3 ? `gondolkodik… ${sec} mp` : '';
  }, 500);
  scrollBottom();
}

// live bubble while the answer streams in (re-created if the view re-rendered)
let streamRaf = 0;
function streamTo(text) {
  cancelAnimationFrame(streamRaf);
  streamRaf = requestAnimationFrame(() => {
    const host = document.querySelector('[data-chat]');
    if (!host) return;
    let el = host.querySelector('[data-stream]');
    if (!el) {
      typing(false);
      host.querySelector('.empty')?.remove();
      host.insertAdjacentHTML('beforeend', '<div class="msg model" data-stream></div>');
      el = host.querySelector('[data-stream]');
    }
    el.innerHTML = md(text);
    if (window.innerHeight + window.scrollY > document.body.scrollHeight - 160) window.scrollTo(0, document.body.scrollHeight);
  });
}
function clearStream() { cancelAnimationFrame(streamRaf); document.querySelectorAll('[data-stream]').forEach((x) => x.remove()); }

async function run(userText, task, isTask = true) {
  if (busy) return;
  if (!hasKey()) { toast('Előbb add meg a Gemini kulcsot'); go('#/profile?ai=1'); return; }
  busy = true;
  document.querySelector('[data-retryrow]')?.remove();
  if (userText) append(isTask ? { role: 'user', text: userText, task: true } : { role: 'user', text: userText });
  abortCtl = new AbortController();
  typing(true);
  let partial = '';
  try {
    const res = await task(abortCtl.signal, (t) => { partial = t; streamTo(t); });
    typing(false); clearStream();
    append(res);
  } catch (e) {
    typing(false); clearStream();
    if (partial) append({ role: 'model', text: partial + '\n\n_(a válasz megszakadt)_' });
    if (e.name !== 'AbortError') append({ role: 'model', text: e.message || 'Hiba történt.', err: true });
    else toast('Megszakítva');
  } finally {
    busy = false; abortCtl = null;
    const host = document.querySelector('[data-chat]');
    if (host && unanswered(store.get().chat)) host.insertAdjacentHTML('afterend', retryRow(store.get()));
  }
}

function sendChat(text) {
  run(text, async (signal, onText) => {
    const hist = store.get().chat.filter((m) => !m.err).map((m) => ({ role: m.role, text: m.recipes?.length ? `${m.text || ''}\n[Generált recept(ek): ${m.recipes.map((r) => r.t).join(', ')}]` : m.text }));
    return { role: 'model', text: await chat(hist, { signal, onText }) };
  }, false);
}

function sendTransform(instruction, label) {
  const r = ctxRecipe;
  run(`${label || instruction} → ${r.t}`, async (signal) => {
    const list = await transformRecipe(recipeToText(r), instruction, { signal });
    if (!list.length) throw new Error('Nem jött használható recept.');
    return { role: 'model', text: '', recipes: list };
  });
}

function recipeSheet(focusPantry) {
  let diff = '';
  let meal = '';
  const { el, close } = sheet(`
    <div class="label">Nehézség</div><div class="seg mt-8">${[['', 'Mindegy'], ...Object.entries(DIFF)].map(([k, v]) => `<button data-d="${k}" class="${k === diff ? 'on' : ''}">${v}</button>`).join('')}</div>
    <div class="label mt-16">Étkezés</div><div class="chips wrap-chips mt-8">${[['', 'Bármi'], ...Object.entries(MEALS)].map(([k, v]) => `<button class="chip ${k === meal ? 'on' : ''}" data-m="${k}">${v}</button>`).join('')}</div>
    <div class="field mt-16"><label>${focusPantry ? 'Mi van otthon?' : 'Otthon lévő alapanyagok (opcionális)'}</label><textarea class="input" data-pantry placeholder="pl. darált pulyka, krumpli, paprika, tojás, joghurt"></textarea></div>
    <div class="field mt-12"><label>Egyéb kérés (opcionális)</label><input class="input" data-extra placeholder="pl. legyen csípős, 2 adag"></div>
    <button class="btn lime block mt-16" data-go>Recept írása</button>`, { title: focusPantry ? 'Recept otthoni alapanyagokból' : 'Új recept' });
  if (focusPantry) setTimeout(() => el.querySelector('[data-pantry]').focus(), 300);
  el.addEventListener('click', (e) => {
    const d = e.target.closest('[data-d]'); if (d) { diff = d.dataset.d; el.querySelectorAll('[data-d]').forEach((x) => x.classList.toggle('on', x === d)); }
    const m = e.target.closest('[data-m]'); if (m) { meal = m.dataset.m; el.querySelectorAll('[data-m]').forEach((x) => x.classList.toggle('on', x === m)); }
  });
  el.querySelector('[data-go]').addEventListener('click', () => {
    const pantry = el.querySelector('[data-pantry]').value.trim();
    const extra = el.querySelector('[data-extra]').value.trim();
    if (focusPantry && !pantry) { toast('Írd be, mi van otthon'); return; }
    close();
    const label = `Új ${diff ? DIFF[diff].toLowerCase() + ' ' : ''}recept${meal ? ` (${MEALS[meal].toLowerCase()})` : ''}${pantry ? ` ebből: ${pantry}` : ''}${extra ? ` — ${extra}` : ''}`;
    run(label, async (signal) => {
      const list = await generateRecipes({ count: 1, difficulty: diff && DIFF[diff], meal: meal && MEALS[meal], pantry, extra, signal });
      if (!list.length) throw new Error('Nem jött használható recept.');
      return { role: 'model', text: '', recipes: list };
    });
  });
}

function bind(root) {
  const input = root.querySelector('[data-input]');
  const grow = () => { input.style.height = '40px'; input.style.height = Math.min(120, input.scrollHeight) + 'px'; };
  input.addEventListener('input', grow);
  const submit = () => {
    const text = input.value.trim(); if (!text || busy) return;
    input.value = ''; grow(); haptic(6);
    if (ctxRecipe) sendTransform(text); else sendChat(text);
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submit(); } });
  root.querySelector('[data-send]').addEventListener('click', submit);

  root.querySelector('[data-clear]')?.addEventListener('click', async () => {
    if (await confirmSheet('Törlöd a beszélgetést? (A mentett receptek megmaradnak.)', { ok: 'Törlés', danger: true })) {
      store.update((s) => { s.chat = []; });
    }
  });
  root.querySelector('[data-ctxclose]')?.addEventListener('click', () => { ctxRecipe = null; history.replaceState(null, '', '#/ai'); render(root, [], {}); });
  root.querySelectorAll('[data-tf]').forEach((b) => b.addEventListener('click', () => {
    const [label, instr] = TRANSFORMS[+b.dataset.tf];
    if (!instr) { input.placeholder = 'pl. csirke helyett pulykával, rizs helyett krumplival'; input.focus(); return; }
    sendTransform(instr, label);
  }));
  root.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.q;
    if (k === 'recipe') return recipeSheet(false);
    if (k === 'pantry') return recipeSheet(true);
    if (k === 'interview') return sendChat('Kérdezz ki röviden (egyszerre max. 4 célzott kérdés), hogy pontosabban személyre tudd szabni az edzéstervemet és az étrendemet. Ne magyarázz, csak kérdezz.');
    if (k === 'today') return sendChat('A mai bevitelem és a céljaim alapján mit egyek még ma? Adj 2 konkrét opciót grammokkal.');
    if (k === 'training') return sendChat('Elemezd röviden az utolsó edzéseimet: hol fejlődöm, hol stagnálok, és mit változtassak a következő héten? Max. 6 pont.');
  }));
  if (prefill) { input.value = prefill; prefill = ''; grow(); setTimeout(() => input.focus(), 250); }
  if (!root.dataset.aiBound) root.dataset.aiBound = '1', root.addEventListener('click', (e) => {
    if (e.target.closest('[data-cancel]')) { abortCtl?.abort(); return; }
    if (e.target.closest('[data-retry]')) {
      // drop the error bubbles after the unanswered question, then ask again
      store.update((s) => { while (s.chat.length && s.chat[s.chat.length - 1].err) s.chat.pop(); }, { silent: true });
      render(root, [], {});
      sendChat(null);
    }
  });
  root.querySelector('[data-chat]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-save]'); if (!b) return;
    const [idx, rid] = b.dataset.save.split(':');
    const r = store.get().chat[+idx]?.recipes?.find((x) => x.id === rid); if (!r) return;
    if (!allowed(r, store.get().profile)) toast('Figyelem: ez ütközik a korlátozásaiddal, ezért a listában rejtve marad.');
    store.update((s) => { if (!s.customRecipes.some((x) => x.id === r.id)) s.customRecipes.unshift(r); }, { silent: true });
    b.outerHTML = `<a class="btn sm ghost grow" href="#/recipe/${r.id}">Megnyitás</a>`;
    toast('Mentve a „Saját AI” receptek közé');
  });
}
