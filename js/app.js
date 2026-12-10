// RepCheck — app shell & router
import { store } from './store.js';
import { icon } from './ui.js';
import { parseHash, noteNav, go, back } from './router.js';
import { applyTheme, registerSW } from './pwa.js';
import { render as renderTimer } from './timer.js';
import { initNative } from './native.js';
import * as onboarding from './views/onboarding.js';
import * as today from './views/today.js';
import * as train from './views/train.js';
import * as recipes from './views/recipes.js';
import * as ai from './views/ai.js';
import * as profile from './views/profile.js';

const app = document.getElementById('app');
const nav = document.getElementById('nav');

const TABS = [
  ['today', 'Ma', icon.home],
  ['train', 'Edzés', icon.dumbbell],
  ['recipes', 'Receptek', icon.bowl],
  ['ai', 'Saját AI', icon.chat],
  ['profile', 'Profil', icon.user],
];
nav.innerHTML = `<div class="nav-inner">${TABS.map(([k, l, ic]) => `<a href="#/${k}" data-tab="${k}">${ic}<span>${l}</span></a>`).join('')}</div>`;

const VIEWS = { onboarding, today, train, recipes, recipe: recipes, ai, profile };
let lastKey = '';

function route({ keepScroll = false } = {}) {
  const { parts, query } = parseHash();
  let name = parts[0];
  if (!store.get().profile && name !== 'onboarding') { go('#/onboarding'); return; }
  if (!VIEWS[name]) { go('#/today'); return; }
  document.body.classList.toggle('no-nav', name === 'onboarding');
  document.body.classList.remove('focus-mode'); // the active-workout view sets it again
  const tabName = name === 'recipe' ? 'recipes' : name;
  nav.querySelectorAll('a').forEach((a) => { const on = a.dataset.tab === tabName; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  const key = location.hash;
  const y = window.scrollY;
  const host = document.createElement('div');
  app.replaceChildren(host);
  VIEWS[name].render(host, parts, query);
  if (keepScroll && key === lastKey) window.scrollTo(0, y);
  else if (key !== lastKey) window.scrollTo(0, 0);
  lastKey = key;
  renderTimer();
}

window.addEventListener('hashchange', () => {
  noteNav();
  document.querySelectorAll('.sheet, .sheet-backdrop').forEach((el) => el.remove()); // close open sheets on navigation
  route();
});
store.subscribe(() => route({ keepScroll: true }));

// tapping the active tab scrolls to top
nav.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (a && location.hash === a.getAttribute('href')) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
});

// Android hardware back: close sheet → step back in onboarding → previous screen → minimise on home
initNative({
  onBack(minimize) {
    const sheets = document.querySelectorAll('.sheet-backdrop');
    if (sheets.length) { sheets[sheets.length - 1].click(); return; }
    const { parts } = parseHash();
    if (parts[0] === 'onboarding') { const b = document.querySelector('[data-back]'); if (b) b.click(); else minimize(); return; }
    if (parts[0] === 'today') { minimize(); return; }
    back('#/today');
  },
  onResume() { renderTimer(); },
});

applyTheme();
route();
registerSW();
