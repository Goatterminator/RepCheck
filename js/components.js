// Shared render pieces
import { esc, icon, fmt } from './ui.js';
import { DIFF } from './data/recipes.js';
import { store } from './store.js';

export const diffBadge = (d) => `<span class="badge ${d === 'easy' ? 'lime' : d === 'hard' ? 'kcal' : ''}">${DIFF[d]}</span>`;

export function recipeRow(r) {
  const fav = store.get().favorites.includes(r.id);
  return `<a class="rcard" href="#/recipe/${encodeURIComponent(r.id)}">
    <div class="plate" aria-hidden="true">${r.em}</div>
    <div class="grow">
      <div class="title">${esc(r.t)}</div>
      <div class="meta"><span>${diffBadge(r.d)}</span><span class="row" style="gap:4px">${icon.clock.replace('<svg', '<svg style="width:14px;height:14px"')}<b class="num">${r.time}</b> p</span>
        <span><b class="num">${r.kcal}</b> kcal</span><span><b class="num">${r.p}</b> g feh.</span>${r.source === 'ai' ? '<span class="badge">Saját AI</span>' : ''}</div>
    </div>
    ${fav ? `<span class="fav">${icon.heartFill}</span>` : ''}
  </a>`;
}

export function recipeFeature(r) {
  return `<a class="feature" href="#/recipe/${encodeURIComponent(r.id)}">
    <div class="plate" aria-hidden="true">${r.em}</div>
    ${diffBadge(r.d)}
    <div class="title">${esc(r.t)}</div>
    <div class="macro-row">
      ${macroCell(r.kcal, '', 'Kalória', 'var(--kcal)')}${macroCell(r.p, 'g', 'Fehérje', 'var(--p)')}${macroCell(r.c, 'g', 'Szénhidrát', 'var(--c)')}
    </div>
  </a>`;
}
const macroCell = (v, u, k, c) => `<div class="macro-cell"><div class="v num">${v}<small>${u}</small></div><div class="k">${k}</div><div class="ln" style="background:${c}"></div></div>`;

// Proportional macro bar by energy share, with labels (identity never by color alone)
export function macroSplit(p, c, f) {
  const e = p * 4 + c * 4 + f * 9 || 1;
  const pc = (x) => Math.round((x / e) * 100);
  return `<div class="macro-split" role="img" aria-label="Energia: fehérje ${pc(p * 4)}%, szénhidrát ${pc(c * 4)}%, zsír ${pc(f * 9)}%">
      <i style="width:${pc(p * 4)}%;background:var(--p)"></i><i style="width:${pc(c * 4)}%;background:var(--c)"></i><i style="flex:1;background:var(--f)"></i></div>
    <div class="legend"><span><span class="dot" style="background:var(--p)"></span>Fehérje <b class="num">${p} g</b></span><span><span class="dot" style="background:var(--c)"></span>Szénhidrát <b class="num">${c} g</b></span><span><span class="dot" style="background:var(--f)"></span>Zsír <b class="num">${f} g</b></span></div>`;
}

// Single-series line chart with crosshair tooltip. points: [{x: ts, y: number, label?}]
export function lineChart(points, { unit = '', height = 170, color = 'var(--p)', id = 'ch' } = {}) {
  if (points.length < 2) return `<div class="empty small" style="padding:22px">Legalább 2 adatpont kell a grafikonhoz.</div>`;
  const W = 340, H = height, padL = 34, padR = 44, padT = 14, padB = 22;
  const ys = points.map((p) => p.y);
  let min = Math.min(...ys), max = Math.max(...ys);
  const span = max - min || Math.max(1, max * 0.1);
  min -= span * 0.15; max += span * 0.15;
  const step = niceStep((max - min) / 3);
  const t0 = Math.floor(min / step) * step, t1 = Math.ceil(max / step) * step;
  const ticks = []; for (let v = t0; v <= t1 + 1e-9; v += step) ticks.push(+v.toFixed(2));
  const x = (i) => padL + (i / (points.length - 1)) * (W - padL - padR);
  const y = (v) => padT + (1 - (v - t0) / (t1 - t0 || 1)) * (H - padT - padB);
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join('');
  const area = `${path}L${x(points.length - 1).toFixed(1)},${H - padB}L${x(0).toFixed(1)},${H - padB}Z`;
  const last = points[points.length - 1];
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafikon, ${points.length} adatpont, utolsó ${fmt.n(last.y, 1)} ${unit}">
    ${ticks.map((t) => `<line class="grid" x1="${padL}" x2="${W - padR + 6}" y1="${y(t)}" y2="${y(t)}"/><text class="axis" x="${padL - 6}" y="${y(t) + 3.5}" text-anchor="end">${fmt.n(t, 1)}</text>`).join('')}
    <text class="axis" x="${padL}" y="${H - 5}">${fmt.date(points[0].x)}</text>
    <text class="axis" x="${W - padR}" y="${H - 5}" text-anchor="end">${fmt.date(last.x)}</text>
    <path d="${area}" fill="${color}" opacity=".1"/>
    <path d="${path}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${x(points.length - 1)}" cy="${y(last.y)}" r="4" fill="${color}" stroke="var(--surface)" stroke-width="2"/>
    <text x="${x(points.length - 1) + 8}" y="${y(last.y) + 4}" style="fill:var(--text);font-size:12px;font-weight:700;font-variant-numeric:tabular-nums">${fmt.n(last.y, 1)}</text>
    <g data-cross style="display:none"><line y1="${padT}" y2="${H - padB}" stroke="var(--faint)" stroke-width="1"/><circle r="4" fill="${color}" stroke="var(--surface)" stroke-width="2"/></g>
    <rect data-hit x="${padL - 10}" y="0" width="${W - padL - padR + 20}" height="${H}" fill="transparent"/>
  </svg>`;
  // interaction wired after insertion
  queueMicrotask(() => {
    const host = document.getElementById(id); if (!host) return;
    const s = host.querySelector('svg'), cross = s.querySelector('[data-cross]'), tip = host.querySelector('.tip');
    const move = (e) => {
      const r = s.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * W;
      const i = Math.max(0, Math.min(points.length - 1, Math.round(((px - padL) / (W - padL - padR)) * (points.length - 1))));
      const p = points[i];
      cross.style.display = '';
      cross.querySelector('line').setAttribute('x1', x(i)); cross.querySelector('line').setAttribute('x2', x(i));
      cross.querySelector('circle').setAttribute('cx', x(i)); cross.querySelector('circle').setAttribute('cy', y(p.y));
      tip.hidden = false;
      tip.textContent = `${fmt.date(p.x)} · ${fmt.n(p.y, 1)} ${unit}${p.label ? ' · ' + p.label : ''}`;
      tip.style.left = `${(x(i) / W) * 100}%`;
      tip.style.top = `${Math.max(0, (y(p.y) / H) * r.height - 40)}px`;
    };
    const leave = () => { cross.style.display = 'none'; tip.hidden = true; };
    s.addEventListener('pointermove', move); s.addEventListener('pointerdown', move);
    s.addEventListener('pointerleave', leave); s.addEventListener('pointercancel', leave);
  });
  return `<div class="chart" id="${id}">${svg}<div class="tip" hidden></div></div>`;
}

function niceStep(raw) {
  const p = Math.pow(10, Math.floor(Math.log10(raw || 1)));
  const n = raw / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

export const e1rm = (w, r) => (+w > 0 && +r > 0 ? +w * (1 + Math.min(+r, 12) / 30) : 0);
