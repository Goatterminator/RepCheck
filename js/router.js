// Minimal hash router helpers (kept separate to avoid circular imports)
let depth = 0;
export const noteNav = () => { depth++; };

export function go(hash) {
  if (location.hash === hash) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = hash;
}

// In-app back: use history when we navigated inside the app, otherwise a fallback route
export function back(fallback = '#/today') {
  if (depth >= 1) { depth -= 2; history.back(); }
  else go(fallback);
}

export function parseHash() {
  const h = location.hash.replace(/^#\/?/, '') || 'today';
  const [path, query = ''] = h.split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  return { parts, query: Object.fromEntries(new URLSearchParams(query)) };
}
