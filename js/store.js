// Persistent app state in localStorage. The Gemini API key lives under its own key
// and is never part of the state object, exports or the repository.
const KEY = 'repcheck.v1';
const KEY_GEMINI = 'repcheck.geminiKey';

const defaults = () => ({
  v: 1,
  profile: null,
  targets: null,
  settings: { theme: 'dark', model: '', restSec: 0, sound: true },
  program: null,
  sessions: [],
  active: null,
  food: {},
  weights: [],
  customRecipes: [],
  favorites: [],
  chat: [],
  timer: null,
});

let state = load();
const listeners = new Set();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults();
    const parsed = JSON.parse(raw);
    return { ...defaults(), ...parsed, settings: { ...defaults().settings, ...(parsed.settings || {}) } };
  } catch {
    return defaults();
  }
}

let saveTimer;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 120);
}
export function flush() {
  clearTimeout(saveTimer);
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch (e) { console.error('Mentés sikertelen', e); }
}
window.addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });

export const store = {
  get: () => state,
  // mutate(fn) — fn mutates the draft; set silent to skip re-render
  update(fn, { silent = false } = {}) {
    fn(state);
    persist();
    if (!silent) listeners.forEach((l) => l(state));
  },
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  reset() { state = defaults(); flush(); listeners.forEach((l) => l(state)); },

  export() {
    const data = JSON.parse(JSON.stringify(state));
    delete data.timer;
    return { app: 'RepCheck', exportedAt: new Date().toISOString(), data };
  },
  import(obj) {
    const data = obj?.app === 'RepCheck' ? obj.data : obj;
    if (!data || typeof data !== 'object' || !('sessions' in data || 'profile' in data)) throw new Error('Ez nem RepCheck mentésnek tűnik.');
    state = { ...defaults(), ...data, settings: { ...defaults().settings, ...(data.settings || {}) }, timer: null };
    flush();
    listeners.forEach((l) => l(state));
  },

  geminiKey: {
    get: () => localStorage.getItem(KEY_GEMINI) || '',
    set: (k) => { const v = cleanKey(k); v ? localStorage.setItem(KEY_GEMINI, v) : localStorage.removeItem(KEY_GEMINI); return v; },
  },
};

// Pasted keys often carry spaces, line breaks, quotes or invisible characters (copy from a chat/notes app).
// Keep only printable ASCII without whitespace; if a classic "AIza…" key is inside the text, take just that.
export function cleanKey(raw) {
  const s = String(raw ?? '').normalize('NFKC').replace(/[^\x21-\x7E]/g, '').replace(/^["'`]+|["'`]+$/g, '');
  const m = s.match(/AIza[0-9A-Za-z_-]{30,}/);
  return m ? m[0] : s;
}

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
export const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function foodDay(key = todayKey()) {
  const s = store.get();
  const day = s.food[key] || { items: [], water: 0 };
  const tot = day.items.reduce((a, i) => ({ kcal: a.kcal + (i.kcal || 0), p: a.p + (i.p || 0), c: a.c + (i.c || 0), f: a.f + (i.f || 0) }), { kcal: 0, p: 0, c: 0, f: 0 });
  return { ...day, tot };
}
