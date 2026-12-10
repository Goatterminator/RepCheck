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

async function call(path, { method = 'GET', body, signal } = {}) {
  const key = store.geminiKey.get();
  if (!key) throw new Error('Nincs megadva Gemini API kulcs (Profil → Saját AI).');
  let res;
  try {
    res = await fetch(`${BASE}/${path}`, {
      method,
      signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new Error('Nem érem el a Google-t. Van internet? (Hálózati hiba)');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `HTTP ${res.status}`;
    if ((res.status === 400 && /API key/i.test(msg)) || res.status === 401) throw new Error('A Google nem fogadta el a kulcsot. Másold ki újra az AI Studióból (Create API key), és ellenőrizd, hogy teljes-e.');
    if (res.status === 403) throw new Error('A kulcs nem jogosult erre (403). Ellenőrizd a Google AI Studióban.');
    if (res.status === 404) throw new Error(`A „${currentModel()}” modell nem elérhető. Válassz másikat a Profilban.`);
    if (res.status === 429) throw new Error('Túl sok kérés / elfogyott a keret (429). Próbáld kicsit később.');
    throw new Error(msg);
  }
  return data;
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

export function pickDefault(models) {
  return (models.find((m) => /flash/.test(m.id) && !/(lite|exp|preview)/.test(m.id)) || models[0])?.id || FALLBACK_MODEL;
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
    s.program ? `Program: ${s.program.name} (${s.program.days.map((d) => d.name).join(', ')}).` : '',
    last ? `Utolsó edzések:\n${last}` : 'Még nincs rögzített edzés.',
  ].filter(Boolean).join('\n');
}

const SYSTEM = () => `Te a RepCheck edzés- és táplálkozási app beépített segédje vagy.
Stílus: magyarul, tegezve, röviden és lényegretörően. Nincs bevezető, nincs udvariaskodás, nincs "nagyszerű kérdés", nincs záró összefoglaló. Konkrét számok (g, kcal, kg, ismétlés), ha releváns. Ha valami egészségügyileg kockázatos, egy mondatban jelezd.
Formázás: rövid bekezdések, szükség esetén "-" felsorolás, **félkövér** kiemelés. Nincs táblázat, nincs fejléc.
Ha hiányzik egy fontos adat a jó válaszhoz, kérdezz vissza röviden (max 3 kérdés egyszerre).

A felhasználó adatai:
${userContext()}`;

export async function chat(history, { signal } = {}) {
  const contents = history.slice(-14).map((m) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.text }] }));
  const data = await call(`models/${currentModel()}:generateContent`, {
    method: 'POST',
    signal,
    body: { systemInstruction: { parts: [{ text: SYSTEM() }] }, contents, generationConfig: { temperature: 0.7, maxOutputTokens: 2048 } },
  });
  return extractText(data);
}

function extractText(data) {
  const cand = data?.candidates?.[0];
  const text = cand?.content?.parts?.map((p) => p.text || '').join('') || '';
  if (!text) {
    if (cand?.finishReason === 'SAFETY' || data?.promptFeedback?.blockReason) throw new Error('A modell biztonsági okból nem válaszolt.');
    throw new Error('Üres válasz érkezett.');
  }
  return text.trim();
}

// ---------- structured recipe generation ----------
const RECIPE_SHAPE = `{"t": "recept neve", "em": "egyetlen étel-emoji", "cui": "hu|asia|med|mex|sweet", "meal": ["breakfast"|"lunch"|"dinner"|"snack"], "d": "easy|medium|hard", "time": perc (szám), "serv": adagszám (szám), "p": fehérje g/adag, "c": szénhidrát g/adag, "f": zsír g/adag, "keys": [a következőkből, ami illik: ${Object.keys(LIKES).join(', ')}], "no": [a következőkből, amit tartalmaz: lactose, gluten, fish, pork, nuts, egg, soy], "veg": bool, "vegan": bool, "price": 1-3, "ing": [[mennyiség szám vagy null, "mértékegység (g, ml, db, ek, tk, gerezd, szál)", "alapanyag"]], "steps": ["lépés", ...], "note": "1 mondat: miért jó ez neki"}`;

const DIFF_RULES = 'Nehézségek: easy = max 15 perc, max 7 alapanyag, minimális előkészület; medium = hétköznapi laktató főétel 25–50 perc; hard = összetett, több lépéses vagy hosszabb előkészítésű (pác, lassú főzés, házi szósz).';

export async function generateRecipes({ count = 1, difficulty, pantry, meal, extra } = {}) {
  const prompt = `Készíts ${count} ${count > 1 ? 'különböző, változatos' : ''} receptet a felhasználónak, az adatai alapján személyre szabva (cél, makrók, kedvelt konyhák és alapanyagok, korlátozások szigorú betartása, főzési idő, költségkeret).
${difficulty ? `Nehézség: ${difficulty}.` : count > 1 ? 'Vegyesen: egyszerű, közepes és nehéz is legyen köztük.' : ''}
${meal ? `Étkezés: ${meal}.` : ''}
${pantry ? `Elsősorban ezekből az otthon lévő alapanyagokból dolgozz (alap fűszerek, olaj, só feltételezhető): ${pantry}.` : ''}
${extra || ''}
${DIFF_RULES}
A makrók legyenek reálisak, az alapanyagmennyiségekből számolva, adagonként. Magyar boltban kapható alapanyagok, magyar mértékegységek.
Válasz: CSAK egy JSON tömb, elemei pontosan ilyen alakúak: ${RECIPE_SHAPE}`;
  return structured(prompt);
}

export async function transformRecipe(recipeText, instruction) {
  const prompt = `Alakítsd át ezt a receptet a felhasználónak. Kérés: ${instruction}
Tartsd be a korlátozásait. Számold újra a makrókat reálisan, adagonként.
Eredeti recept:
${recipeText}
${DIFF_RULES}
Válasz: CSAK egy 1 elemű JSON tömb, pontosan ilyen alakú elemmel: ${RECIPE_SHAPE}`;
  return structured(prompt);
}

async function structured(prompt) {
  const data = await call(`models/${currentModel()}:generateContent`, {
    method: 'POST',
    body: {
      systemInstruction: { parts: [{ text: SYSTEM() }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.85, responseMimeType: 'application/json', maxOutputTokens: 8192 },
    },
  });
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
