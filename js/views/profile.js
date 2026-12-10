// Profile & settings: targets, Gemini key/model, theme, data, install
import { store, flush } from '../store.js';
import { esc, icon, fmt, toast, confirmSheet, sheet } from '../ui.js';
import { GOALS, calcTargets } from '../nutrition.js';
import { listModels, pickDefault, currentModel, ping } from '../gemini.js';
import { restart as restartOnboarding } from './onboarding.js';
import { applyTheme, installState, promptInstall, checkForUpdate, APP_VERSION } from '../pwa.js';
import { go } from '../router.js';
import { shareJsonFile, isNative } from '../native.js';

let showKey = false;
let models = null;
let pingNote = '';

export function render(root, parts, query) {
  const s = store.get();
  const p = s.profile, t = s.targets;
  const key = store.geminiKey.get();
  const inst = installState();
  root.innerHTML = `<div class="view">
    <div class="topbar"><h1 class="h-lg">Profil</h1></div>

    <div class="card">
      <div class="row"><div class="avatar">${esc((p.name || 'R')[0].toUpperCase())}</div>
        <div class="grow"><div class="h-sm">${esc(p.name)}</div><div class="small muted num">${p.age} év · ${p.height} cm · ${fmt.n(p.weight, 1)} kg · ${GOALS[p.goal]?.label}</div></div></div>
      <div class="kv mt-16">
        <div><div class="v num">${fmt.n(t.kcal)}</div><div class="k">kcal / nap</div></div>
        <div><div class="v num">${t.p} g</div><div class="k">Fehérje</div></div>
        <div><div class="v num">${fmt.n(t.water / 1000, 2)} l</div><div class="k">Víz</div></div>
      </div>
      <div class="row mt-12"><button class="btn sm ghost grow" data-redo>${icon.edit} Kérdőív újra</button><button class="btn sm ghost grow" data-targets>Célok kézzel</button></div>
    </div>

    <div class="section" id="ai"><div class="section-head"><h2 class="h-md">Saját AI (Gemini)</h2>${key ? '<span class="badge lime">Aktív</span>' : '<span class="badge">Nincs kulcs</span>'}</div>
      <div class="card">
        <div class="field"><label for="gkey">Gemini API kulcs</label>
          <div class="input-wrap"><input id="gkey" class="input" data-key type="${showKey ? 'text' : 'password'}" value="${esc(key)}" placeholder="AQ.… vagy AIza…" autocomplete="off" autocapitalize="off" spellcheck="false" style="padding-right:52px">
          <button class="suffix-btn" data-eye aria-label="${showKey ? 'Kulcs elrejtése' : 'Kulcs megjelenítése'}">${showKey ? icon.eyeOff : icon.eye}</button></div></div>
        <div class="row mt-12"><button class="btn sm primary grow" data-savekey>Mentés</button><button class="btn sm ghost grow" data-test ${key ? '' : 'disabled'}>Teszt</button>${key ? `<button class="btn sm danger" data-delkey aria-label="Kulcs törlése">${icon.trash}</button>` : ''}</div>
        <div class="field mt-16"><label for="gmodel">Modell</label>
          <select id="gmodel" class="input" data-model>${(models || [{ id: currentModel(), label: currentModel() }]).map((m) => `<option value="${esc(m.id)}" ${m.id === currentModel() ? 'selected' : ''}>${esc(m.label)} (${esc(m.id)})</option>`).join('')}</select></div>
        <div class="tiny faint mt-8">Ingyenes kulcshoz a <b>Flash-Lite</b> ajánlott: ennek a legnagyobb a napi kerete, és ez a leggyorsabb.</div>
        <div class="small muted mt-8" data-aistatus>${models ? `${models.length} elérhető modell betöltve.${pingNote ? ' ' + esc(pingNote) : ''}` : 'A „Teszt” betölti a modelleket, és kipróbálja, hogy a kiválasztott modell tényleg válaszol-e.'}</div>
        ${key ? '' : `<div class="card flat mt-16" style="background:var(--surface-2);border:0">
          <div class="h-sm">Így szerzel kulcsot (ingyenes, 1 perc)</div>
          <ol class="small" style="padding-left:20px;margin:10px 0 12px;line-height:1.7">
            <li>Nyisd meg a Google AI Studiót, és jelentkezz be a Google-fiókoddal.</li>
            <li>Koppints a <b>Create API key</b> gombra, majd másold ki a kulcsot.</li>
            <li>Illeszd be fent, koppints a <b>Mentés</b>, majd a <b>Teszt</b> gombra.</li>
          </ol>
          <a class="btn sm ghost block" href="https://aistudio.google.com/apikey" ${isNative ? '' : 'target="_blank" rel="noopener"'}>${icon.key} Google AI Studio megnyitása</a></div>`}
        <div class="notice mt-12">${icon.info}<span>A kulcs csak ezen a telefonon tárolódik, kizárólag a Google Gemini API-nak megy el, és nem része az exportnak. Kulcs nélkül is minden működik, csak a Saját AI nem.</span></div>
      </div></div>

    <div class="section"><div class="section-head"><h2 class="h-md">Megjelenés és edzés</h2></div>
      <div class="list">
        <div class="list-item" style="flex-wrap:wrap"><span>Téma</span><div class="seg" style="flex:1 1 200px">${[['dark', 'Sötét'], ['light', 'Világos'], ['system', 'Auto']].map(([k, v]) => `<button data-theme-set="${k}" class="${s.settings.theme === k ? 'on' : ''}">${v}</button>`).join('')}</div></div>
        <div class="list-item"><span class="grow">Pihenőidő<div class="small muted">${s.settings.restSec ? 'Fix érték minden gyakorlatnál' : 'Gyakorlatonként a programból'}</div></span>
          <span class="stepper"><button data-rest="-15">−</button><span class="val num" style="min-width:52px">${s.settings.restSec ? s.settings.restSec + ' mp' : 'auto'}</span><button data-rest="15">+</button></span></div>
        <label class="list-item"><span class="grow">Hangjelzés a pihenő végén</span><span class="switch"><input type="checkbox" data-sound ${s.settings.sound ? 'checked' : ''}><span></span></span></label>
      </div></div>

    <div class="section"><div class="section-head"><h2 class="h-md">Adatok</h2></div>
      <div class="list">
        <button class="list-item" data-export>${icon.download}<span class="grow">Mentés JSON fájlba<div class="small muted">${s.sessions.length} edzés · ${s.customRecipes.length} saját recept</div></span></button>
        <label class="list-item" style="cursor:pointer">${icon.upload}<span class="grow">Visszaállítás JSON-ból</span><input type="file" accept="application/json,.json" data-import hidden></label>
        <button class="list-item" data-wipe style="color:var(--danger)">${icon.trash}<span class="grow">Minden adat törlése</span></button>
      </div></div>

    <div class="section"><div class="section-head"><h2 class="h-md">Alkalmazás</h2><span class="tiny faint num">v${APP_VERSION}</span></div>
      <div class="list">
        ${inst.native ? `<div class="list-item">${icon.phone}<span class="grow">Android alkalmazás<div class="small muted">Új verzió: töltsd le a legfrissebb APK-t a GitHub Releases oldalról, és telepítsd rá a régire. Az adataid megmaradnak.</div></span></div>`
          : inst.installed ? `<div class="list-item">${icon.phone}<span class="grow">Telepítve a kezdőképernyőre</span>${icon.check.replace('<svg', '<svg style="width:20px;height:20px;color:var(--accent-text)"')}</div>`
          : `<button class="list-item" data-install>${icon.phone}<span class="grow">Telepítés a kezdőképernyőre<div class="small muted">${inst.canPrompt ? 'Egy koppintás' : inst.ios ? 'Safari: Megosztás → Főképernyőhöz adás' : 'Böngésző menü → Alkalmazás telepítése'}</div></span><span class="chev">${icon.chev}</span></button>`}
        ${inst.native ? '' : `<button class="list-item" data-update>${icon.refresh}<span class="grow">Frissítés keresése</span></button>`}
      </div>
      <p class="tiny faint center mt-16">RepCheck · minden adat a készüléken marad</p>
    </div>
  </div>`;
  if (query.ai) requestAnimationFrame(() => root.querySelector('#ai')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  bind(root);
}

function bind(root) {
  const rerender = () => { const y = window.scrollY; render(root, [], {}); window.scrollTo(0, y); };
  root.querySelector('[data-redo]').addEventListener('click', () => { restartOnboarding(); go('#/onboarding'); });
  root.querySelector('[data-targets]').addEventListener('click', () => targetsSheet(rerender));

  root.querySelector('[data-key]').addEventListener('input', (e) => { const t = root.querySelector('[data-test]'); if (t) t.disabled = !e.target.value.trim(); });
  root.querySelector('[data-eye]').addEventListener('click', () => {
    showKey = !showKey;
    const inp = root.querySelector('[data-key]');
    inp.type = showKey ? 'text' : 'password';
    root.querySelector('[data-eye]').innerHTML = showKey ? icon.eyeOff : icon.eye;
  });
  root.querySelector('[data-savekey]').addEventListener('click', async () => {
    // format is not guessed here: Google's "Teszt" call is the real check
    const v = store.geminiKey.set(root.querySelector('[data-key]').value);
    toast(v ? 'Kulcs mentve ezen az eszközön' : 'Kulcs törölve');
    if (v) await testKey(root); else rerender();
  });
  root.querySelector('[data-test]')?.addEventListener('click', () => {
    const typed = root.querySelector('[data-key]').value;
    if (typed && typed !== store.geminiKey.get()) store.geminiKey.set(typed);
    testKey(root);
  });
  root.querySelector('[data-delkey]')?.addEventListener('click', async () => {
    if (await confirmSheet('Törlöd a Gemini kulcsot erről az eszközről?', { ok: 'Törlés', danger: true })) { store.geminiKey.set(''); models = null; rerender(); }
  });
  root.querySelector('[data-model]').addEventListener('change', (e) => { store.update((s) => { s.settings.model = e.target.value; }, { silent: true }); toast(`Modell: ${e.target.value}`); });

  root.querySelectorAll('[data-theme-set]').forEach((b) => b.addEventListener('click', () => {
    store.update((s) => { s.settings.theme = b.dataset.themeSet; }, { silent: true }); applyTheme(); rerender();
  }));
  root.querySelectorAll('[data-rest]').forEach((b) => b.addEventListener('click', () => {
    store.update((s) => { const v = (s.settings.restSec || (+b.dataset.rest > 0 ? 45 : 0)) + +b.dataset.rest; s.settings.restSec = v < 30 ? 0 : Math.min(600, v); }, { silent: true });
    rerender();
  }));
  root.querySelector('[data-sound]').addEventListener('change', (e) => store.update((s) => { s.settings.sound = e.target.checked; }, { silent: true }));

  root.querySelector('[data-export]').addEventListener('click', exportData);
  root.querySelector('[data-import]').addEventListener('change', async (e) => {
    const file = e.target.files[0]; if (!file) return;
    try {
      const obj = JSON.parse(await file.text());
      if (!(await confirmSheet('A visszaállítás felülírja a jelenlegi adataidat ezen az eszközön. Folytatod?', { ok: 'Visszaállítás' }))) return;
      store.import(obj); toast('Adatok visszaállítva'); go('#/today');
    } catch (err) { toast(err.message || 'Hibás fájl'); }
    e.target.value = '';
  });
  root.querySelector('[data-wipe]').addEventListener('click', async () => {
    if (await confirmSheet('Minden edzés, recept és beállítás törlődik erről az eszközről. Előtte érdemes exportálni. Biztos?', { ok: 'Mindent törlök', danger: true })) {
      store.reset(); restartOnboarding(); go('#/onboarding');
    }
  });
  root.querySelector('[data-install]')?.addEventListener('click', async () => {
    const r = await promptInstall();
    if (r === 'ios') sheet(`<ol style="padding-left:20px;line-height:1.8;margin-top:0"><li>Nyisd meg az oldalt <b>Safariban</b>.</li><li>Koppints a <b>Megosztás</b> ikonra (négyzet felfelé nyíllal).</li><li>Válaszd a <b>Főképernyőhöz adás</b> lehetőséget.</li></ol>`, { title: 'Telepítés iPhone-ra' });
    else if (r === 'manual') sheet(`<p style="margin-top:0;line-height:1.6">Chrome / Samsung Internet: nyisd meg a böngésző menüjét (⋮ vagy ☰), és válaszd a <b>Hozzáadás a kezdőképernyőhöz</b> / <b>Alkalmazás telepítése</b> lehetőséget.</p>`, { title: 'Telepítés' });
    else if (r === 'accepted') rerender();
  });
  root.querySelector('[data-update]')?.addEventListener('click', async () => {
    const r = await checkForUpdate();
    toast(r === 'none' ? 'A legfrissebb verziót használod' : r === 'found' ? 'Új verzió töltődik…' : 'Offline vagy nincs service worker');
  });
}

async function testKey(root) {
  const st = root.querySelector('[data-aistatus]');
  st.textContent = 'Kapcsolódás…';
  pingNote = '';
  try {
    models = await listModels();
    if (!models.length) throw new Error('A kulcs működik, de nem találtam szöveges Gemini modellt.');
    const cur = store.get().settings.model;
    if (!cur || !models.some((m) => m.id === cur)) store.update((s) => { s.settings.model = pickDefault(models); }, { silent: true });
  } catch (e) {
    models = null;
    st.textContent = e.message;
    toast(e.message);
    return;
  }
  // the model list only proves the key; a tiny real answer proves the model
  st.textContent = `${models.length} modell betöltve. ${currentModel()} kipróbálása…`;
  try {
    const ms = await ping();
    pingNote = `A ${currentModel()} válaszol (${(ms / 1000).toFixed(1)} mp).${ms > 8000 ? ' Lassú: a Flash-Lite gyorsabb.' : ''}`;
    toast('Kapcsolat rendben ✓');
  } catch (e) {
    pingNote = `A ${currentModel()} nem válaszolt: ${e.message} Válassz másik modellt, és nyomd meg újra a Tesztet.`;
    toast('A kulcs jó, de a modell nem válaszolt');
  }
  const y = window.scrollY; render(root, [], {}); window.scrollTo(0, y);
}

async function exportData() {
  flush();
  const text = JSON.stringify(store.export(), null, 2);
  const name = `repcheck-mentes-${new Date().toISOString().slice(0, 10)}.json`;
  try { if (await shareJsonFile(name, text)) return; } catch (e) { toast('Megosztás sikertelen: ' + (e.message || e)); return; }
  const blob = new Blob([text], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] }) && /Android|iPhone|iPad/i.test(navigator.userAgent)) {
    navigator.share({ files: [file], title: 'RepCheck mentés' }).catch(() => download(blob, name));
  } else download(blob, name);
}
function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  toast('Mentés letöltve');
}

function targetsSheet(done) {
  const t = { ...store.get().targets };
  const row = (k, l, u) => `<div class="big-num"><span class="lbl">${l}</span><span class="ctl"><input class="num" type="number" inputmode="numeric" data-t="${k}" value="${t[k]}"><span class="unit">${u}</span></span></div>`;
  const { el, close } = sheet(`<div class="stack">${row('kcal', 'Kalória', 'kcal')}${row('p', 'Fehérje', 'g')}${row('c', 'Szénhidrát', 'g')}${row('f', 'Zsír', 'g')}${row('water', 'Víz', 'ml')}</div>
    <div class="row mt-16"><button class="btn ghost grow" data-auto>Automatikus</button><button class="btn primary grow" data-save>Mentés</button></div>`, { title: 'Napi célok' });
  el.querySelector('[data-save]').onclick = () => {
    el.querySelectorAll('[data-t]').forEach((i) => { t[i.dataset.t] = Math.max(0, Math.round(+i.value || 0)); });
    store.update((s) => { s.targets = { ...s.targets, ...t }; }, { silent: true }); close(); done();
  };
  el.querySelector('[data-auto]').onclick = () => { store.update((s) => { s.targets = calcTargets(s.profile); }, { silent: true }); close(); done(); toast('Célok újraszámolva'); };
}

