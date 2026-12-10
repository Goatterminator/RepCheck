// Energy & macro targets (Mifflin–St Jeor + goal adjustment)
export const GOALS = {
  muscle: { label: 'Izomépítés', em: '💪', desc: 'Tömegnövelés kis kalóriatöbblettel', kcalAdj: 1.1, protein: 2.0 },
  cut: { label: 'Szálkásítás', em: '🔥', desc: 'Zsírvesztés izomtartással', kcalAdj: 0.8, protein: 2.3 },
  strength: { label: 'Erőnövelés', em: '🏋️', desc: 'Nagyobb súlyok az alapgyakorlatokban', kcalAdj: 1.05, protein: 1.9 },
  fit: { label: 'Általános forma', em: '⚡', desc: 'Erő + kondi, stabil testsúly', kcalAdj: 1.0, protein: 1.7 },
};

export const ACTIVITY = {
  low: { label: 'Ülőmunka', em: '🪑', desc: 'Iroda, kevés séta (< 5000 lépés)', f: 1.35 },
  mid: { label: 'Mérsékelt', em: '🚶', desc: 'Sok séta, állómunka (5–10 ezer lépés)', f: 1.5 },
  high: { label: 'Aktív', em: '🏃', desc: 'Fizikai munka vagy > 10 ezer lépés', f: 1.68 },
  vhigh: { label: 'Nagyon aktív', em: '⛏️', desc: 'Nehéz fizikai munka + edzés', f: 1.85 },
};

export function calcTargets(p) {
  if (!p) return null;
  const w = +p.weight || 75, h = +p.height || 178, a = +p.age || 28;
  const bmr = 10 * w + 6.25 * h - 5 * a + (p.sex === 'f' ? -161 : 5);
  const act = ACTIVITY[p.activity]?.f ?? 1.5;
  // training days add a little on top of the lifestyle factor
  const train = 1 + Math.min(6, +p.days || 3) * 0.012;
  const goal = GOALS[p.goal] ?? GOALS.fit;
  const tdee = bmr * act * train;
  const kcal = Math.round((tdee * goal.kcalAdj) / 10) * 10;
  const pG = Math.round(w * goal.protein);
  const fG = Math.round(Math.max(w * 0.8, (kcal * 0.25) / 9));
  const cG = Math.max(50, Math.round((kcal - pG * 4 - fG * 9) / 4));
  const water = Math.round((w * 35 + (+p.days || 3) * 60) / 250) * 250;
  return { kcal, p: pG, c: cG, f: fG, water, bmr: Math.round(bmr), tdee: Math.round(tdee) };
}

export const kcalOf = (p, c, f) => Math.round((p * 4 + c * 4 + f * 9) / 5) * 5;
