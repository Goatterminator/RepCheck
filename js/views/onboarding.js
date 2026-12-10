// Onboarding questionnaire → profile, targets, program
import { store } from '../store.js';
import { esc, icon, fmt, haptic } from '../ui.js';
import { GOALS, ACTIVITY, calcTargets } from '../nutrition.js';
import { CUISINES, LIKES, RESTRICTIONS } from '../data/recipes.js';
import { generateProgram } from '../program.js';
import { go } from '../router.js';

const ENVS = {
  gym: { label: 'Konditerem', em: '🏟️', desc: 'Rúd, gépek, csigák, kézisúlyzók' },
  home: { label: 'Otthon, súlyzókkal', em: '🏠', desc: 'Kézi súlyzó / kettlebell, pad, húzódzkodó rúd' },
  bw: { label: 'Saját testsúly', em: '🤸', desc: 'Eszköz nélkül vagy minimális eszközzel' },
};
const LEVELS = {
  beg: { label: 'Kezdő', em: '🌱', desc: 'Kevesebb mint 6 hónapja edzek rendszeresen' },
  mid: { label: 'Középhaladó', em: '📈', desc: '6 hónap – 2 év folyamatos edzés' },
  adv: { label: 'Haladó', em: '🏆', desc: '2+ év, ismerem az alapgyakorlatokat' },
};
const COOK = {
  fast: { label: 'Gyorsan', em: '⏱️', desc: 'Hétköznap max. 20 perc' },
  normal: { label: 'Rendesen', em: '🍳', desc: '30–45 perc belefér' },
  prep: { label: 'Meal prep', em: '📦', desc: 'Hétvégén főzök előre több napra' },
};
const BUDGET = {
  low: { label: 'Spórolós', em: '🪙', desc: 'Olcsó, tartós alapanyagok' },
  mid: { label: 'Átlagos', em: '🛒', desc: 'Néha belefér a lazac és a hátszín' },
  high: { label: 'Nem számít', em: '💎', desc: 'Az íz és a makrók az elsők' },
};

const draft = () => store.get().profile ? { ...store.get().profile } : {
  name: '', sex: 'm', age: 28, height: 178, weight: 78, goal: '', activity: '', env: '', level: '', days: 3,
  cuisines: [], likes: [], restrictions: [], avoid: '', cookTime: '', budget: '',
};

let d = null, step = 0;

const STEPS = [
  { key: 'name', title: 'Kezdjük. Hogy szólíthatlak?', hint: 'Csak itt, a telefonodon tárolódik', ok: () => d.name.trim().length > 0 },
  { key: 'body', title: 'Pár alapadat a kalóriacélodhoz', hint: 'Ebből számolom a napi energiát és makrókat', ok: () => d.age > 12 && d.height > 120 && d.weight > 35 },
  { key: 'goal', title: 'Mi a fő célod?', ok: () => !!d.goal },
  { key: 'activity', title: 'Milyen aktív vagy edzésen kívül?', ok: () => !!d.activity },
  { key: 'env', title: 'Hol edzel főleg?', ok: () => !!d.env },
  { key: 'level', title: 'Milyen szinten vagy, és heti hány nap fér bele?', ok: () => !!d.level },
  { key: 'cuisines', title: 'Milyen ízvilág áll hozzád közel?', hint: 'Többet is választhatsz', ok: () => d.cuisines.length > 0 },
  { key: 'likes', title: 'Milyen alapanyagokat szeretsz a legjobban?', hint: 'Többet is választhatsz', ok: () => d.likes.length > 0 },
  { key: 'restrictions', title: 'Van, amit kerülnöd kell?', hint: 'Ha nincs, csak lépj tovább', ok: () => true },
  { key: 'cook', title: 'Mennyi időd és kereted van főzni?', ok: () => !!d.cookTime && !!d.budget },
  { key: 'summary', title: 'Kész a terved', ok: () => true },
];

export function render(root) {
  if (!d) { d = draft(); step = 0; }
  document.body.classList.add('no-nav');
  const s = STEPS[step];
  root.innerHTML = `<div class="ob">
    <div class="ob-top">
      ${step > 0 ? `<button data-back aria-label="Vissza" style="padding-left:0">${icon.back.replace('<svg', '<svg style="width:22px;height:22px"')}</button>` : store.get().profile ? '<button data-cancel style="padding-left:0">Mégse</button>' : '<span>RepCheck</span>'}
      ${step < STEPS.length - 1 ? '<button data-skip>Kihagyás</button>' : '<span></span>'}
    </div>
    <div class="progress">${STEPS.map((_, i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div>
    <h1>${esc(s.title)}</h1>
    ${s.hint ? `<div class="hint">${esc(s.hint)}</div>` : ''}
    <div class="ob-body">${body(s.key)}</div>
    <div class="ob-foot">
      <button class="btn primary block" data-next ${s.ok() ? '' : 'disabled'}>${step === STEPS.length - 1 ? 'Kezdjük' : 'Tovább'}</button>
    </div>
  </div>`;
  bind(root);
}

function opts(map, field, multi = false) {
  return `<div class="stack">${Object.entries(map).map(([k, o]) => {
    const on = multi ? d[field].includes(k) : d[field] === k;
    return `<button class="opt ${on ? 'on' : ''}" data-pick="${field}" data-val="${k}" ${multi ? 'data-multi' : ''}>
      <span class="em">${o.em}</span><span><div class="t">${esc(o.label)}</div>${o.desc ? `<div class="d">${esc(o.desc)}</div>` : ''}</span>
      <span class="check">${icon.check}</span></button>`;
  }).join('')}</div>`;
}

function tiles(map, field, cols = '') {
  return `<div class="tiles ${cols}">${Object.entries(map).map(([k, o]) => `<button class="tile ${d[field].includes(k) ? 'on' : ''}" data-pick="${field}" data-val="${k}" data-multi><span class="em">${o.em}</span>${esc(o.label)}</button>`).join('')}</div>`;
}

const numRow = (field, label, unit, step) => `<div class="big-num"><span class="lbl">${label}</span><span class="ctl">
  <button class="pm" data-pm="${field}" data-step="-${step}" aria-label="csökkent">−</button>
  <input class="num" type="number" inputmode="decimal" data-num="${field}" value="${esc(d[field])}" aria-label="${label}">
  <button class="pm" data-pm="${field}" data-step="${step}" aria-label="növel">+</button><span class="unit">${unit}</span></span></div>`;

function body(key) {
  switch (key) {
    case 'name': return `<input class="input" style="height:58px;font-size:20px" data-text="name" placeholder="Keresztnév" value="${esc(d.name)}" autocomplete="given-name" enterkeyhint="next">`;
    case 'body': return `<div class="seg" style="margin-bottom:12px">
        <button data-sex="m" class="${d.sex !== 'f' ? 'on' : ''}">Férfi</button><button data-sex="f" class="${d.sex === 'f' ? 'on' : ''}">Nő</button></div>
      <div class="stack">${numRow('age', 'Életkor', 'év', 1)}${numRow('height', 'Magasság', 'cm', 1)}${numRow('weight', 'Testsúly', 'kg', 0.5)}</div>`;
    case 'goal': return opts(Object.fromEntries(Object.entries(GOALS).map(([k, g]) => [k, { label: g.label, em: g.em, desc: g.desc }])), 'goal');
    case 'activity': return opts(Object.fromEntries(Object.entries(ACTIVITY).map(([k, a]) => [k, { label: a.label, em: a.em, desc: a.desc }])), 'activity');
    case 'env': return opts(ENVS, 'env');
    case 'level': return `${opts(LEVELS, 'level')}
      <div class="label mt-24" style="margin-bottom:10px">Edzésnapok hetente</div>
      <div class="seg">${[2, 3, 4, 5, 6].map((n) => `<button data-days="${n}" class="${+d.days === n ? 'on' : ''}">${n}</button>`).join('')}</div>
      <p class="small muted mt-12">${{ 2: 'Full body 2×', 3: 'Full body 3× — kezdőknek a legjobb', 4: 'Felső/alsó felosztás', 5: 'Felső/alsó + push/pull/láb', 6: 'Push/pull/láb kétszer' }[d.days]}</p>`;
    case 'cuisines': return tiles(Object.fromEntries(Object.entries(CUISINES)), 'cuisines', 'two');
    case 'likes': return tiles(LIKES, 'likes');
    case 'restrictions': return `${tiles(RESTRICTIONS, 'restrictions')}
      <div class="field mt-16"><label for="avoid">Egyéb, amit nem eszel (vesszővel)</label>
      <input id="avoid" class="input" data-text="avoid" placeholder="pl. koriander, gomba" value="${esc(d.avoid)}"></div>`;
    case 'cook': return `${opts(COOK, 'cookTime')}<div class="label mt-24" style="margin-bottom:10px">Költségkeret</div>${opts(BUDGET, 'budget')}`;
    case 'summary': {
      const t = calcTargets(d);
      const prog = generateProgram(d);
      return `<div class="card accent"><div class="eyebrow" style="color:var(--accent-text)">Napi cél</div>
          <div class="row between mt-8"><div><span class="num" style="font-size:38px;font-weight:750;letter-spacing:-.03em">${fmt.n(t.kcal)}</span> <span class="muted">kcal</span></div>
          <div class="small muted num" style="text-align:right">Alapanyagcsere ${fmt.n(t.bmr)}<br>Fenntartó ${fmt.n(t.tdee)}</div></div>
          <div class="kv mt-12">
            <div><div class="v num">${t.p}<small class="muted"> g</small></div><div class="k"><span class="dot" style="background:var(--p)"></span> Fehérje</div></div>
            <div><div class="v num">${t.c}<small class="muted"> g</small></div><div class="k"><span class="dot" style="background:var(--c)"></span> Szénhidrát</div></div>
            <div><div class="v num">${t.f}<small class="muted"> g</small></div><div class="k"><span class="dot" style="background:var(--f)"></span> Zsír</div></div>
          </div>
          <div class="small muted mt-12">Víz: <b class="num" style="color:var(--text)">${fmt.n(t.water / 1000, 2)} l</b> naponta</div></div>
        <div class="card mt-12"><div class="eyebrow">Edzésprogram</div>
          <div class="h-md mt-8">${esc(prog.name)} · ${prog.days.length} nap</div>
          <div class="small muted mt-8">${prog.days.map((x) => esc(x.name)).join(' · ')}</div></div>
        <div class="notice mt-12">${icon.info}<span>Minden később módosítható a Profilban. Ha megadod a Gemini kulcsodat, a Saját AI további kérdéseket tesz fel, és neked írt recepteket generál.</span></div>`;
    }
  }
  return '';
}

function bind(root) {
  const refreshBtn = () => { root.querySelector('[data-next]').disabled = !STEPS[step].ok(); };
  root.querySelector('[data-back]')?.addEventListener('click', () => { step--; render(root); });
  root.querySelector('[data-cancel]')?.addEventListener('click', () => { d = null; step = 0; go('#/profile'); });
  root.querySelector('[data-skip]')?.addEventListener('click', () => {
    // fill sensible defaults for everything left and jump to summary
    d.name ||= 'Bajnok'; d.goal ||= 'fit'; d.activity ||= 'mid'; d.env ||= 'gym'; d.level ||= 'beg';
    if (!d.cuisines.length) d.cuisines = ['hu', 'med']; if (!d.likes.length) d.likes = ['chicken', 'egg', 'rice'];
    d.cookTime ||= 'normal'; d.budget ||= 'mid';
    step = STEPS.length - 1; render(root);
  });
  root.querySelector('[data-next]').addEventListener('click', () => {
    haptic();
    if (step < STEPS.length - 1) { step++; render(root); window.scrollTo(0, 0); return; }
    finish();
  });
  root.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => {
    haptic(6);
    const f = b.dataset.pick, v = b.dataset.val;
    if (b.dataset.multi != null) {
      const arr = d[f];
      const i = arr.indexOf(v);
      if (i >= 0) arr.splice(i, 1); else arr.push(v);
      if (f === 'restrictions' && v === 'vegan' && arr.includes('vegan') && !arr.includes('veg')) arr.push('veg');
      root.querySelectorAll(`[data-pick="${f}"]`).forEach((x) => x.classList.toggle('on', d[f].includes(x.dataset.val)));
    } else {
      d[f] = v;
      root.querySelectorAll(`[data-pick="${f}"]`).forEach((x) => x.classList.toggle('on', x.dataset.val === v));
    }
    refreshBtn();
  }));
  root.querySelectorAll('[data-text]').forEach((i) => {
    i.addEventListener('input', () => { d[i.dataset.text] = i.value; refreshBtn(); });
    i.addEventListener('keydown', (e) => { if (e.key === 'Enter' && STEPS[step].ok()) root.querySelector('[data-next]').click(); });
  });
  if (STEPS[step].key === 'name') setTimeout(() => root.querySelector('[data-text]')?.focus(), 250);
  root.querySelectorAll('[data-num]').forEach((i) => i.addEventListener('input', () => { d[i.dataset.num] = parseFloat(i.value.replace(',', '.')) || 0; refreshBtn(); }));
  root.querySelectorAll('[data-pm]').forEach((b) => b.addEventListener('click', () => {
    const f = b.dataset.pm; d[f] = Math.round(((+d[f] || 0) + parseFloat(b.dataset.step)) * 10) / 10;
    root.querySelector(`[data-num="${f}"]`).value = d[f]; haptic(5); refreshBtn();
  }));
  root.querySelectorAll('[data-sex]').forEach((b) => b.addEventListener('click', () => { d.sex = b.dataset.sex; root.querySelectorAll('[data-sex]').forEach((x) => x.classList.toggle('on', x === b)); }));
  root.querySelectorAll('[data-days]').forEach((b) => b.addEventListener('click', () => { d.days = +b.dataset.days; render(root); }));
}

function finish() {
  const profile = { ...d, createdAt: d.createdAt || Date.now(), updatedAt: Date.now() };
  const prevProfile = store.get().profile;
  const programChanged = !prevProfile || ['env', 'days', 'goal', 'level'].some((k) => prevProfile[k] !== profile[k]);
  store.update((s) => {
    s.profile = profile;
    s.targets = calcTargets(profile);
    if (!s.program || programChanged) s.program = generateProgram(profile);
    if (!s.weights.length || s.weights[s.weights.length - 1].kg !== +profile.weight) s.weights.push({ ts: Date.now(), kg: +profile.weight });
  }, { silent: true });
  d = null; step = 0;
  document.body.classList.remove('no-nav');
  go('#/today');
}

export function restart() { d = null; step = 0; }
