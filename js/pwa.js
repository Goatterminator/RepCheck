// Theme, service worker registration/update and install prompt
import { store } from './store.js';
import { toast } from './ui.js';
import { isNative, setSystemBars } from './native.js';

export const APP_VERSION = '1.2.0';

// ---------- theme ----------
const mq = window.matchMedia('(prefers-color-scheme: light)');
export function applyTheme() {
  const pref = store.get().settings.theme;
  const theme = pref === 'system' ? (mq.matches ? 'light' : 'dark') : pref;
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#F2F2EE' : '#0D0E0C');
  setSystemBars(theme);
}
mq.addEventListener?.('change', applyTheme);

// ---------- install ----------
let deferred = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; });
window.addEventListener('appinstalled', () => { deferred = null; toast('RepCheck telepítve'); });

export function installState() {
  const installed = isNative || window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return { installed, ios, canPrompt: !!deferred, native: isNative };
}
export async function promptInstall() {
  if (deferred) {
    deferred.prompt();
    const { outcome } = await deferred.userChoice;
    deferred = null;
    return outcome === 'accepted' ? 'accepted' : 'dismissed';
  }
  return installState().ios ? 'ios' : 'manual';
}

// ---------- service worker ----------
let reg = null;
function offerUpdate(worker) {
  toast('Új verzió érhető el', {
    action: 'Frissítés',
    onAction: () => worker.postMessage({ type: 'SKIP_WAITING' }),
  });
}

export async function registerSW() {
  // the Android app ships its files inside the APK and updates via a new APK
  if (isNative || !('serviceWorker' in navigator)) return;
  try {
    reg = await navigator.serviceWorker.register('./service-worker.js', { scope: './' });
    if (reg.waiting && navigator.serviceWorker.controller) offerUpdate(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing;
      nw?.addEventListener('statechange', () => {
        if (nw.state === 'installed' && navigator.serviceWorker.controller) offerUpdate(nw);
      });
    });
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloading) return; reloading = true; location.reload();
    });
    // check for updates when the app comes back to the foreground
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  } catch (e) {
    console.warn('SW regisztráció sikertelen', e);
  }
}

export async function checkForUpdate() {
  if (!reg) return 'nosw';
  try {
    await reg.update();
    if (reg.installing || reg.waiting) { if (reg.waiting) offerUpdate(reg.waiting); return 'found'; }
    return 'none';
  } catch { return 'nosw'; }
}
