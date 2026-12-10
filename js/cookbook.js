// Recipe logic: merge, restriction filter, personal ranking, scaling
import { RECIPES } from './data/recipes.js';
import { store } from './store.js';
import { kcalOf } from './nutrition.js';

export function allRecipes() {
  const s = store.get();
  return [...s.customRecipes, ...RECIPES].map((r) => ({ ...r, kcal: r.kcal || kcalOf(r.p, r.c, r.f) }));
}
export const getRecipe = (id) => allRecipes().find((r) => r.id === id);

export function allowed(r, profile) {
  const rs = profile?.restrictions || [];
  if (rs.includes('vegan') && !r.vegan) return false;
  if (rs.includes('veg') && !r.veg) return false;
  for (const flag of ['lactose', 'gluten', 'fish', 'pork', 'nuts', 'egg', 'soy']) {
    if (rs.includes(flag) && (r.no || []).includes(flag)) return false;
  }
  const avoid = (profile?.avoid || '').toLowerCase().split(/[,;\n]/).map((x) => x.trim()).filter((x) => x.length > 2);
  if (avoid.length) {
    const text = (r.t + ' ' + r.ing.map((i) => i[2]).join(' ')).toLowerCase();
    if (avoid.some((a) => text.includes(a))) return false;
  }
  return true;
}

// Higher = better fit for the user
export function score(r, profile, targets) {
  if (!profile) return 0;
  let s = 0;
  if (r.source === 'ai') s += 2;
  if ((profile.cuisines || []).includes(r.cui)) s += 3;
  const likes = profile.likes || [];
  s += (r.keys || []).filter((k) => likes.includes(k)).length * 1.6;
  const kcal = r.kcal || kcalOf(r.p, r.c, r.f);
  const pDensity = (r.p * 4) / kcal; // share of energy from protein
  if (profile.goal === 'cut') s += pDensity * 8 - (kcal > 650 ? 2 : 0);
  else if (profile.goal === 'muscle') s += pDensity * 4 + (kcal > 550 ? 1.5 : 0);
  else s += pDensity * 5;
  if (profile.cookTime === 'fast' && r.time > 25) s -= r.d === 'hard' ? 3 : 1.5;
  if (profile.cookTime === 'prep' && r.serv >= 3) s += 1.5;
  if (profile.budget === 'low') s -= (r.price - 1) * 1.2;
  if (targets && r.p >= targets.p * 0.3) s += 1;
  if (store.get().favorites.includes(r.id)) s += 1.5;
  return s;
}

export function ranked(profile, targets, { meal, diff, cui } = {}) {
  return allRecipes()
    .filter((r) => allowed(r, profile))
    .filter((r) => !meal || r.meal.includes(meal))
    .filter((r) => !diff || r.d === diff)
    .filter((r) => !cui || r.cui === cui)
    .map((r) => ({ r, s: score(r, profile, targets) }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.r);
}

export function scaleQty(q, unit, factor) {
  if (q == null) return '';
  const v = q * factor;
  let out;
  if (['g', 'ml'].includes(unit)) out = v >= 100 ? Math.round(v / 5) * 5 : Math.round(v);
  else if (['db', 'gerezd', 'szál', 'ek', 'tk', 'csokor', 'cm'].includes(unit)) out = Math.round(v * 4) / 4;
  else out = Math.round(v * 10) / 10;
  const frac = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
  const whole = Math.floor(out), rest = +(out - whole).toFixed(2);
  if (frac[rest] && !['g', 'ml'].includes(unit)) return `${whole || ''}${frac[rest]} ${unit}`.trim();
  return `${out.toLocaleString('hu-HU')} ${unit}`.trim();
}

export const recipeToText = (r) =>
  `${r.t} (${r.serv} adag, ${r.time} perc, nehézség: ${r.d})\nAdagonként: ${r.kcal} kcal, P ${r.p} g, Sz ${r.c} g, Zs ${r.f} g\nAlapanyagok:\n${r.ing.map((i) => `- ${i[0] ?? ''} ${i[1]} ${i[2]}`.replace(/\s+/g, ' ')).join('\n')}\nLépések:\n${r.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`;
