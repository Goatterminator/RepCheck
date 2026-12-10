// UI helpers: escaping, icons, toast, bottom sheet, formatting
import { nativeHaptic } from './native.js';
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const P = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
export const icon = {
  home: P('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>'),
  dumbbell: P('<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>'),
  bowl: P('<path d="M3 11h18a9 9 0 0 1-18 0Z"/><path d="M8 7c0-1.5 1-2 1-3.5M12 7c0-1.5 1-2 1-3.5M16 7c0-1.5 1-2 1-3.5"/>'),
  chat: P('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A2.5 2.5 0 0 1 4 13.5Z"/><path d="M8.5 9.5h7M8.5 12.5h4"/>'),
  user: P('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4 4.4-6 8-6s6.8 2 8 6"/>'),
  gear: P('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>'),
  back: P('<path d="M15 5l-7 7 7 7"/>'),
  chev: P('<path d="M9 5l7 7-7 7"/>'),
  close: P('<path d="M6 6l12 12M18 6 6 18"/>'),
  check: P('<path d="M4.5 12.5l5 5 10-11"/>', 'stroke-width="2.6"'),
  plus: P('<path d="M12 5v14M5 12h14"/>'),
  minus: P('<path d="M5 12h14"/>'),
  more: P('<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>'),
  flame: P('<path d="M12 21c-3.9 0-7-2.8-7-6.6 0-3 1.8-5 3.3-6.6.4 1.6 1.3 2.6 2.4 3C10.3 7.7 11.8 5 14.5 3c-.2 2.8 1 4.8 2.5 6.4 1.2 1.3 2 2.9 2 5C19 18.2 15.9 21 12 21Z"/>'),
  drop: P('<path d="M12 3.5S5.5 10.3 5.5 14.6a6.5 6.5 0 0 0 13 0C18.5 10.3 12 3.5 12 3.5Z"/>'),
  bolt: P('<path d="M13 3 5 14h6l-1 7 8-11h-6l1-7Z"/>'),
  clock: P('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  timer: P('<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 1.5M9.5 2.5h5"/>'),
  heart: P('<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20Z"/>'),
  heartFill: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20Z"/></svg>',
  send: P('<path d="M5 12h13M13 6l6 6-6 6"/>', 'stroke-width="2.3"'),
  swap: P('<path d="M7 4 3.5 7.5 7 11M3.5 7.5H17M17 13l3.5 3.5L17 20M20.5 16.5H7"/>'),
  trash: P('<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>'),
  edit: P('<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>'),
  download: P('<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>'),
  upload: P('<path d="M12 20V9M7 13.5l5-5 5 5M5 4h14"/>'),
  eye: P('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>'),
  eyeOff: P('<path d="M3 3l18 18M10.6 6.1A9.6 9.6 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3 3.6M6.5 7.6A16.6 16.6 0 0 0 2.5 12S6 18 12 18a9 9 0 0 0 4.2-1M9.9 9.9a3 3 0 0 0 4.2 4.2"/>'),
  key: P('<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16.5 6.5l2.5 2.5M14 9l2 2"/>'),
  info: P('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>'),
  trend: P('<path d="M3.5 17 9 11.5l4 4L20.5 8"/><path d="M15 8h5.5v5.5"/>'),
  scale: P('<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8.5 9a5 5 0 0 1 7 0l-2 2.5h-3Z"/>'),
  play: P('<path d="M7 4.5v15l12-7.5-12-7.5Z"/>'),
  phone: P('<rect x="6.5" y="2.5" width="11" height="19" rx="3"/><path d="M11 18.5h2"/>'),
  refresh: P('<path d="M20 11a8 8 0 0 0-14.6-4.5L3.5 9M4 13a8 8 0 0 0 14.6 4.5l1.9-2.5"/><path d="M3.5 4v5h5M20.5 20v-5h-5"/>'),
  spark: P('<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>'),
  list: P('<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>'),
  search: P('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>'),
};

// ---------- formatting ----------
export const fmt = {
  n(v, d = 0) {
    if (v == null || Number.isNaN(v)) return '–';
    return Number(v).toLocaleString('hu-HU', { maximumFractionDigits: d, minimumFractionDigits: 0 });
  },
  kg(v) { return v == null || v === '' ? '–' : `${fmt.n(v, 2)} kg`; },
  date(ts) { return new Date(ts).toLocaleDateString('hu-HU', { month: 'short', day: 'numeric' }); },
  dateLong(ts) { return new Date(ts).toLocaleDateString('hu-HU', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }); },
  dur(sec) {
    sec = Math.max(0, Math.round(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
  },
  mins(min) { return min >= 60 ? `${Math.floor(min / 60)} ó ${min % 60 ? (min % 60) + ' p' : ''}`.trim() : `${min} perc`; },
  pct(v) { return `${v > 0 ? '+' : ''}${fmt.n(v, 1)}%`; },
};

// ---------- toast ----------
let toastWrap;
export function toast(text, { action, onAction, ms = 2600 } = {}) {
  if (!toastWrap) { toastWrap = document.createElement('div'); toastWrap.className = 'toast-wrap'; document.body.appendChild(toastWrap); }
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.innerHTML = `<span>${esc(text)}</span>${action ? `<button>${esc(action)}</button>` : ''}`;
  if (action) el.querySelector('button').onclick = () => { onAction?.(); el.remove(); };
  toastWrap.appendChild(el);
  setTimeout(() => { el.style.transition = 'opacity .25s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 260); }, action ? Math.max(ms, 8000) : ms);
}

// ---------- bottom sheet ----------
export function sheet(html, { title = '', onMount } = {}) {
  const bd = document.createElement('div'); bd.className = 'sheet-backdrop';
  const sh = document.createElement('div'); sh.className = 'sheet'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true');
  sh.innerHTML = `<div class="grabber"></div>${title ? `<div class="sheet-title"><h2 class="h-md">${esc(title)}</h2><button class="icon-btn" data-close aria-label="Bezárás">${icon.close}</button></div>` : ''}<div class="sheet-body">${html}</div>`;
  const close = () => {
    sh.style.transition = 'transform .22s ease'; sh.style.transform = 'translateY(100%)';
    bd.style.transition = 'opacity .22s'; bd.style.opacity = '0';
    setTimeout(() => { bd.remove(); sh.remove(); }, 220);
    document.removeEventListener('keydown', onKey);
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  bd.onclick = close;
  sh.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', onKey);
  // swipe down to close
  let y0 = null;
  sh.addEventListener('touchstart', (e) => { if (sh.scrollTop <= 0) y0 = e.touches[0].clientY; }, { passive: true });
  sh.addEventListener('touchmove', (e) => { if (y0 == null) return; const dy = e.touches[0].clientY - y0; if (dy > 0) sh.style.transform = `translateY(${dy}px)`; }, { passive: true });
  sh.addEventListener('touchend', (e) => {
    if (y0 == null) return; const dy = e.changedTouches[0].clientY - y0; y0 = null;
    if (dy > 110) close(); else { sh.style.transition = 'transform .2s ease'; sh.style.transform = ''; setTimeout(() => (sh.style.transition = ''), 200); }
  });
  document.body.append(bd, sh);
  onMount?.(sh, close);
  return { el: sh, close };
}

export function confirmSheet(text, { ok = 'Rendben', danger = false } = {}) {
  return new Promise((resolve) => {
    let done = false;
    const { el, close } = sheet(`<p style="margin:4px 0 18px;font-size:16px">${esc(text)}</p>
      <div class="row"><button class="btn ghost grow" data-no>Mégse</button><button class="btn ${danger ? 'danger' : 'primary'} grow" data-yes>${esc(ok)}</button></div>`);
    el.querySelector('[data-yes]').onclick = () => { done = true; resolve(true); close(); };
    el.querySelector('[data-no]').onclick = () => { done = true; resolve(false); close(); };
    const obs = new MutationObserver(() => { if (!document.body.contains(el)) { obs.disconnect(); if (!done) resolve(false); } });
    obs.observe(document.body, { childList: true });
  });
}

export function haptic(ms = 10) {
  if (nativeHaptic(ms)) return;
  try { navigator.vibrate?.(ms); } catch { /* noop */ }
}

// tiny markdown (bold, italics, lists, code, paragraphs) — escaped first
export function md(text) {
  const lines = esc(text).split(/\r?\n/);
  let out = '', list = null;
  const inline = (s) => s.replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<i>$2</i>');
  const flush = () => { if (list) { out += `</${list}>`; list = null; } };
  for (const raw of lines) {
    const l = raw.trim();
    let m;
    if ((m = l.match(/^[-*•]\s+(.*)/))) { if (list !== 'ul') { flush(); out += '<ul>'; list = 'ul'; } out += `<li>${inline(m[1])}</li>`; }
    else if ((m = l.match(/^\d+[.)]\s+(.*)/))) { if (list !== 'ol') { flush(); out += '<ol>'; list = 'ol'; } out += `<li>${inline(m[1])}</li>`; }
    else if (!l) { flush(); }
    else if ((m = l.match(/^#{1,4}\s+(.*)/))) { flush(); out += `<p><b>${inline(m[1])}</b></p>`; }
    else { flush(); out += `<p>${inline(l)}</p>`; }
  }
  flush();
  return out;
}
