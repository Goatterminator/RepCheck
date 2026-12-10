// Gemini client. The key is read from localStorage at call time and only ever
// sent to generativelanguage.googleapis.com.
import { store, foodDay, uid } from './store.js';
import { GOALS, ACTIVITY, kcalOf } from './nutrition.js';
import { exName } from './data/exercises.js';
import { LIKES, RESTRICTIONS, CUISINES } from './data/recipes.js';

const BASE = 'https://generativelanguage.googleapis.com/v1beta';
export const FALLBACK_MODEL = 'gemini-2.5-flash';

export const hasKey = () => !!store.geminiKey.get();
export const currentModel = () => store.get().settings.model || FALLBACK_MODEL;

const FIRST_BYTE_MS = 30000; // no sign of life → give up
const TOTAL_MS = 90000;

function timeoutError(ms) {
  return new Error(`Nem jött válasz ${Math.round(ms / 1000)} mp alatt. Próbáld újra, vagy válassz gyorsabb modellt (pl. Flash-Lite) a Profilban.`);
}

// AbortController that fires on the caller's signal or on a timer
function controller(signal, ms) {
  const ac = new AbortController();
  let why = null;
  const onAbort = () => { why = 'cancel'; ac.abort(); };
  if (signal) { if (signal.aborted) onAbort(); else signal.addEventListener('abort', onAbort, { once: true }); }
  let t = null;
  const arm = (d) => { clearTimeout(t); t = setTimeout(() => { why = why || `timeout:${d}`; ac.abort(); }, d); };
  if (ms) arm(ms);
  return {
    signal: ac.signal,
    arm,
    done() { clearTimeout(t); signal?.removeEventListener('abort', onAbort); },
    error(e) {
      if (why === 'cancel') { const x = new Error('Megszakítva.'); x.name = 'AbortError'; return x; }
      if (why?.startsWith('timeout:')) return timeoutError(+why.slice(8));
      return e;
    },
  };
}

function httpError(status, data) {
  const msg = data?.error?.message || `HTTP ${status}`;
  let text = msg;
  if ((status === 400 && /API key/i.test(msg)) || status === 401) text = 'A Google nem fogadta el a kulcsot. Másold ki újra az AI Studióból (Create API key), és ellenőrizd, hogy teljes-e.';
  else if (status === 403) text = 'A kulcs nem jogosult erre (403). Ellenőrizd a Google AI Studióban.';
  else if (status === 404) text = `A „${currentModel()}” modell nem elérhető. Válassz másikat a Profilban.`;
  else if (status === 429) text = 'Túl sok kérés / elfogyott az ingyenes keret (429). Próbáld kicsit később, vagy válts Flash-Lite modellre.';
  else if (status >= 500) text = `A Google szervere most hibát adott (${status}). Próbáld újra pár másodperc múlva.`;
  const err = new Error(text);
  err.status = status; err.raw = msg;
  return err;
}

async function call(path, { method = 'GET', body, signal, timeout = TOTAL_MS } = {}) {
  const key = store.geminiKey.get();
  if (!key) throw new Error('Nincs megadva Gemini API kulcs (Profil → Saját AI).');
  const c = controller(signal, timeout);
  try {
    let res;
    try {
      res = await fetch(`${BASE}/${path}`, {
        method,
        signal: c.signal,
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch (e) {
      if (e.name === 'AbortError') throw c.error(e);
      throw new Error('Nem érem el a Google-t. Van internet? (Hálózati hiba)');
    }
    const data = await res.json().catch((e) => { if (e.name === 'AbortError') throw c.error(e); return {}; });
    if (!res.ok) throw httpError(res.status, data);
    return data;
  } finally { c.done(); }
}

// Thinking eats the output budget and time on 2.5/3.x models: keep it low for a chat helper
function thinkingFor(model) {
  const v = parseFloat((model.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);
  if (v >= 3) return { thinkingLevel: 'low' };
  if (v >= 2.5) return /pro/.test(model) ? { thinkingBudget: 128 } : { thinkingBudget: 0 };
  return null;
}
const noThinking = new Set(); // models that rejected thinkingConfig
function withThinking(model, generationConfig) {
  const t = noThinking.has(model) ? null : thinkingFor(model);
  return t ? { ...generationConfig, thinkingConfig: t } : generationConfig;
}
const thinkingRejected = (e) => e.status === 400 && /thinking/i.test(e.raw || '');

// generateContent with the thinking fallback
async function generate(body, opts = {}) {
  const model = currentModel();
  const send = () => call(`models/${model}:generateContent`, { ...opts, method: 'POST', body: { ...body, generationConfig: withThinking(model, body.generationConfig) } });
  try { return await send(); } catch (e) {
    if (!thinkingRejected(e)) throw e;
    noThinking.add(model);
    return send();
  }
}

// Streaming generateContent (SSE). onText gets the full text so far.
async function stream(body, { signal, onText } = {}) {
  const key = store.geminiKey.get();
  if (!key) throw new Error('Nincs megadva Gemini API kulcs (Profil → Saját AI).');
  const model = currentModel();
  const c = controller(signal, FIRST_BYTE_MS);
  const started = Date.now();
  let text = '', finish = '', blocked = '';
  const eat = (chunk) => {
    let d; try { d = JSON.parse(chunk); } catch { return; }
    if (d.error) throw httpError(d.error.code || 500, d);
    if (d.promptFeedback?.blockReason) blocked = d.promptFeedback.blockReason;
    const cand = d.candidates?.[0];
    if (cand?.finishReason) finish = cand.finishReason;
    const add = (cand?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
    if (add) { text += add; onText?.(text); }
  };
  try {
    let res;
    try {
      res = await fetch(`${BASE}/models/${model}:streamGenerateContent?alt=sse`, {
        method: 'POST',
        signal: c.signal,
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ ...body, generationConfig: withThinking(model, body.generationConfig) }),
      });
    } catch (e) {
      if (e.name === 'AbortError') throw c.error(e);
      throw new Error('Nem érem el a Google-t. Van internet? (Hálózati hiba)');
    }
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      const err = httpError(res.status, data);
      if (thinkingRejected(err) && !noThinking.has(model)) { noThinking.add(model); c.done(); return stream(body, { signal, onText }); }
      throw err;
    }
    const lines = (buf) => buf.split(/\r?\n/).filter((l) => l.startsWith('data:')).forEach((l) => eat(l.slice(5).trim()));
    if (!res.body?.getReader) {
      lines(await res.text());
    } else {
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      for (;;) {
        let r;
        try { r = await reader.read(); } catch (e) { throw c.error(e); }
        if (r.done) break;
        // alive: from now on only a stall (no bytes for 30 s) or the total limit stops it
        c.arm(Math.min(FIRST_BYTE_MS, Math.max(1000, TOTAL_MS - (Date.now() - started))));
        buf += dec.decode(r.value, { stream: true });
        const cut = buf.lastIndexOf('\n');
        if (cut >= 0) { lines(buf.slice(0, cut)); buf = buf.slice(cut + 1); }
      }
      lines(buf + dec.decode());
    }
  } finally { c.done(); }
  if (!text.trim()) throw emptyError(finish, blocked);
  return text.trim();
}

function emptyError(finish, blocked) {
  if (finish === 'SAFETY' || blocked) return new Error('A modell biztonsági okból nem válaszolt.');
  if (finish === 'MAX_TOKENS') return new Error('A modell elfogyasztotta a keretet gondolkodásra, mielőtt válaszolt volna. Válassz Flash-Lite modellt a Profilban, vagy kérdezz rövidebben.');
  return new Error('Üres válasz érkezett. Próbáld újra.');
}

// Returns usable text models, best guess first
export async function listModels() {
  const data = await call('models?pageSize=200');
  const models = (data.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map((m) => ({ id: m.name.replace(/^models\//, ''), label: m.displayName || m.name }))
    .filter((m) => /gemini/i.test(m.id) && !/(embed|image|tts|audio|live|vision|aqa|learnlm|robotics|computer)/i.test(m.id));
  const ver = (id) => parseFloat((id.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);
  const rank = (id) => (/flash/.test(id) && !/lite/.test(id) ? 3 : /pro/.test(id) ? 2 : /lite/.test(id) ? 1 : 0) - (/(exp|preview)/.test(id) ? 0.5 : 0);
  return models.sort((a, b) => ver(b.id) - ver(a.id) || rank(b.id) - rank(a.id));
}

// Flash-Lite first: the largest free-tier quota and the fastest answers
export function pickDefault(models) {
  const stable = (m) => !/(exp|preview)/.test(m.id);
  return (models.find((m) => /flash-lite/.test(m.id) && stable(m)) || models.find((m) => /flash/.test(m.id) && stable(m)) || models[0])?.id || FALLBACK_MODEL;
}

// Tiny real generation, used by the key test: proves the chosen model answers
export async function ping() {
  const t0 = Date.now();
  await generate({ contents: [{ role: 'user', parts: [{ text: 'Válaszolj egyetlen szóval: ok' }] }], generationConfig: { maxOutputTokens: 256 } }, { timeout: 25000 });
  return Date.now() - t0;
}

// ---------- context ----------
export function userContext() {
  const s = store.get();
  const p = s.profile;
  if (!p) return 'A felhasználó még nem adta meg a profilját.';
  const t = s.targets || {};
  const env = { gym: 'konditerem', home: 'otthon, kézisúlyzókkal', bw: 'saját testsúly' }[p.env];
  const lvl = { beg: 'kezdő', mid: 'középhaladó', adv: 'haladó' }[p.level];
  const today = foodDay();
  const last = s.sessions.slice(-5).map((ss) => {
    const ex = ss.exercises.map((e) => {
      const done = e.sets.filter((x) => x.done);
      if (!done.length) return null;
      const best = done.reduce((a, b) => ((+b.w || 0) * (+b.r || 0) > (+a.w || 0) * (+a.r || 0) ? b : a));
      return `${exName(e.exId)} ${done.length} szett, legjobb ${best.w || 0} kg × ${best.r}`;
    }).filter(Boolean).join('; ');
    return `- ${new Date(ss.start).toLocaleDateString('hu-HU')} ${ss.dayName}: ${ex}`;
  }).join('\n');
  const w = s.weights.slice(-3).map((x) => `${x.kg} kg (${new Date(x.ts).toLocaleDateString('hu-HU')})`).join(', ');
  return [
    `Név: ${p.name || '–'}; nem: ${p.sex === 'f' ? 'nő' : 'férfi'}; ${p.age} éves; ${p.height} cm; ${p.weight} kg.`,
    `Cél: ${GOALS[p.goal]?.label}. Aktivitás: ${ACTIVITY[p.activity]?.label}. Edzés: ${env}, ${lvl}, heti ${p.days} nap.`,
    `Napi célok: ${t.kcal} kcal, fehérje ${t.p} g, szénhidrát ${t.c} g, zsír ${t.f} g, víz ${t.water} ml.`,
    `Ma eddig: ${today.tot.kcal} kcal, P ${today.tot.p} g, Sz ${today.tot.c} g, Zs ${today.tot.f} g, víz ${today.water} ml.`,
    `Kedvelt konyhák: ${(p.cuisines || []).map((c) => CUISINES[c]?.label).join(', ') || '–'}.`,
    `Kedvelt alapanyagok: ${(p.likes || []).map((k) => LIKES[k]?.label).join(', ') || '–'}.`,
    `Korlátozások: ${(p.restrictions || []).map((k) => RESTRICTIONS[k]?.label).join(', ') || 'nincs'}${p.avoid ? `; kerülendő: ${p.avoid}` : ''}.`,
    `Főzési idő: ${{ fast: 'max 20 perc hétköznap', normal: 'kb. 30–45 perc', prep: 'meal prep, hétvégén főz előre' }[p.cookTime] || '–'}; költségkeret: ${{ low: 'spórolós', mid: 'átlagos', high: 'nem számít' }[p.budget] || '–'}.`,
    w ? `Testsúly-napló: ${w}.` : '',
    s.program ? `Program: ${s.program.name} (${s.program.days.map((d) => `${d.name}${d.diff && d.diff !== 'mid' ? ` [${d.diff === 'hard' ? 'nehéz' : 'könnyű'}]` : ''}`).join(', ')}). Következő nap: ${s.program.days[s.program.next % s.program.days.length]?.name}: ${s.program.days[s.program.next % s.program.days.length]?.items.map((i) => `${exName(i.exId)} ${i.sets}×${i.reps}`).join(', ')}.` : '',
    s.active ? `Épp edz: ${s.active.dayName} (${s.active.exercises.map((e) => exName(e.exId)).join(', ')}).` : '',
    last ? `Utolsó edzések:\n${last}` : 'Még nincs rögzített edzés.',
  ].filter(Boolean).join('\n');
}

const SYSTEM = () => `Te a RepCheck edzés- és táplálkozási app beépített segédje vagy.
Stílus: magyarul, tegezve, röviden és lényegretörően. Nincs bevezető, nincs udvariaskodás, nincs "nagyszerű kérdés", nincs záró összefoglaló. Konkrét számok (g, kcal, kg, ismétlés), ha releváns. Ha valami egészségügyileg kockázatos, egy mondatban jelezd.
Formázás: rövid bekezdések, szükség esetén "-" felsorolás, **félkövér** kiemelés. Nincs táblázat, nincs fejléc.
Ha hiányzik egy fontos adat a jó válaszhoz, kérdezz vissza röviden (max 3 kérdés egyszerre).

A felhasználó adatai:
${userContext()}`;

export async function chat(history, { signal, onText } = {}) {
  const contents = history.slice(-14).map((m) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.text }] }));
  const body = { systemInstruction: { parts: [{ text: SYSTEM() }] }, contents, generationConfig: { temperature: 0.7, maxOutputTokens: 8192 } };
  try {
    return await stream(body, { signal, onText });
  } catch (e) {
    // some WebViews/proxies break SSE: one plain retry, unless it was the user or a real API error
    if (e.name === 'AbortError' || e.status || !/Hálózati hiba/.test(e.message)) throw e;
    return extractText(await generate(body, { signal }));
  }
}

function extractText(data) {
  const cand = data?.candidates?.[0];
  const text = (cand?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
  if (!text.trim()) throw emptyError(cand?.finishReason, data?.promptFeedback?.blockReason);
  return text.trim();
}

// ---------- structured recipe generation ----------
const RECIPE_SHAPE = `{"t": "recept neve", "em": "egyetlen étel-emoji", "cui": "hu|asia|med|mex|sweet", "meal": ["breakfast"|"lunch"|"dinner"|"snack"], "d": "easy|medium|hard", "time": perc (szám), "serv": adagszám (szám), "p": fehérje g/adag, "c": szénhidrát g/adag, "f": zsír g/adag, "keys": [a következőkből, ami illik: ${Object.keys(LIKES).join(', ')}], "no": [a következőkből, amit tartalmaz: lactose, gluten, fish, pork, nuts, egg, soy], "veg": bool, "vegan": bool, "price": 1-3, "ing": [[mennyiség szám vagy null, "mértékegység (g, ml, db, ek, tk, gerezd, szál)", "alapanyag"]], "steps": ["lépés", ...], "note": "1 mondat: miért jó ez neki"}`;

const DIFF_RULES = 'Nehézségek: easy = max 15 perc, max 7 alapanyag, minimális előkészület; medium = hétköznapi laktató főétel 25–50 perc; hard = összetett, több lépéses vagy hosszabb előkészítésű (pác, lassú főzés, házi szósz).';

export async function generateRecipes({ count = 1, difficulty, pantry, meal, extra, signal } = {}) {
  const prompt = `Készíts ${count} ${count > 1 ? 'különböző, változatos' : ''} receptet a felhasználónak, az adatai alapján személyre szabva (cél, makrók, kedvelt konyhák és alapanyagok, korlátozások szigorú betartása, főzési idő, költségkeret).
${difficulty ? `Nehézség: ${difficulty}.` : count > 1 ? 'Vegyesen: egyszerű, közepes és nehéz is legyen köztük.' : ''}
${meal ? `Étkezés: ${meal}.` : ''}
${pantry ? `Elsősorban ezekből az otthon lévő alapanyagokból dolgozz (alap fűszerek, olaj, só feltételezhető): ${pantry}.` : ''}
${extra || ''}
${DIFF_RULES}
A makrók legyenek reálisak, az alapanyagmennyiségekből számolva, adagonként. Magyar boltban kapható alapanyagok, magyar mértékegységek.
Válasz: CSAK egy JSON tömb, elemei pontosan ilyen alakúak: ${RECIPE_SHAPE}`;
  return structured(prompt, { signal });
}

export async function transformRecipe(recipeText, instruction, { signal } = {}) {
  const prompt = `Alakítsd át ezt a receptet a felhasználónak. Kérés: ${instruction}
Tartsd be a korlátozásait. Számold újra a makrókat reálisan, adagonként.
Eredeti recept:
${recipeText}
${DIFF_RULES}
Válasz: CSAK egy 1 elemű JSON tömb, pontosan ilyen alakú elemmel: ${RECIPE_SHAPE}`;
  return structured(prompt, { signal });
}

async function structured(prompt, { signal } = {}) {
  const data = await generate({
    systemInstruction: { parts: [{ text: SYSTEM() }] },
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.85, responseMimeType: 'application/json', maxOutputTokens: 8192 },
  }, { signal, timeout: 120000 });
  const text = extractText(data);
  let parsed;
  try { parsed = JSON.parse(text); }
  catch {
    const m = text.match(/\[[\s\S]*\]|\{[\s\S]*\}/);
    if (!m) throw new Error('Nem sikerült értelmezni a választ.');
    parsed = JSON.parse(m[0]);
  }
  const arr = Array.isArray(parsed) ? parsed : parsed.recipes || [parsed];
  return arr.map(normalizeRecipe).filter(Boolean);
}

export function normalizeRecipe(r) {
  if (!r || !r.t || !Array.isArray(r.ing) || !Array.isArray(r.steps)) return null;
  const num = (v, d = 0) => (Number.isFinite(+v) ? Math.max(0, Math.round(+v)) : d);
  const p = num(r.p), c = num(r.c), f = num(r.f);
  let meal = (Array.isArray(r.meal) ? r.meal : [r.meal]).filter((m) => ['breakfast', 'lunch', 'dinner', 'snack'].includes(m)).slice(0, 3);
  if (!meal.length) meal = ['lunch', 'dinner'];
  return {
    id: 'ai-' + uid(),
    source: 'ai',
    t: String(r.t).slice(0, 90),
    em: typeof r.em === 'string' && r.em.length <= 8 ? r.em : '🍽️',
    cui: ['hu', 'asia', 'med', 'mex', 'sweet'].includes(r.cui) ? r.cui : 'med',
    meal,
    d: ['easy', 'medium', 'hard'].includes(r.d) ? r.d : 'medium',
    time: num(r.time, 30) || 30,
    serv: Math.max(1, num(r.serv, 1)),
    p, c, f, kcal: kcalOf(p, c, f),
    keys: (r.keys || []).filter((k) => k in LIKES),
    no: (r.no || []).filter((k) => ['lactose', 'gluten', 'fish', 'pork', 'nuts', 'egg', 'soy'].includes(k)),
    veg: !!r.veg, vegan: !!r.vegan,
    price: Math.min(3, Math.max(1, num(r.price, 2))),
    ing: r.ing.map((i) => (Array.isArray(i) ? [i[0] == null || i[0] === '' ? null : +i[0] || null, String(i[1] ?? ''), String(i[2] ?? '')] : [null, '', String(i)])).filter((i) => i[2]),
    steps: r.steps.map(String).filter(Boolean),
    note: r.note ? String(r.note) : '',
    createdAt: Date.now(),
  };
}
