// Native (Capacitor / Android) bridge. Everything here is a no-op in the browser/PWA.
const Cap = window.Capacitor;
export const isNative = !!Cap?.isNativePlatform?.();
const P = (name) => (isNative ? Cap.Plugins?.[name] : null);

export function setSystemBars(theme) {
  P('SystemBars')?.setStyle({ style: theme === 'light' ? 'LIGHT' : 'DARK' }).catch(() => {});
}

export function nativeHaptic(ms) {
  const H = P('Haptics');
  if (!H) return false;
  const d = Array.isArray(ms) ? ms.reduce((a, b) => a + b, 0) : ms;
  (d <= 12 ? H.impact({ style: 'LIGHT' }) : H.vibrate({ duration: Math.min(600, d) })).catch(() => {});
  return true;
}

// ---- rest-timer notification (fires even if the app is in the background) ----
const REST_ID = 4711;
let permAsked = false;
export async function scheduleRestNotification(endsAt) {
  const LN = P('LocalNotifications'); if (!LN) return;
  try {
    let perm = await LN.checkPermissions();
    if (perm.display !== 'granted' && !permAsked) { permAsked = true; perm = await LN.requestPermissions(); }
    if (perm.display !== 'granted') return;
    await LN.cancel({ notifications: [{ id: REST_ID }] });
    await LN.schedule({ notifications: [{ id: REST_ID, title: 'Pihenő vége', body: 'Mehet a következő szett.', schedule: { at: new Date(endsAt), allowWhileIdle: true } }] });
  } catch { /* notifications are a bonus */ }
}
export function cancelRestNotification() {
  P('LocalNotifications')?.cancel({ notifications: [{ id: REST_ID }] }).catch(() => {});
}

// ---- export: write to cache and open the Android share sheet (Drive, Fájlok, e-mail…) ----
export async function shareJsonFile(name, text) {
  const FS = P('Filesystem'), Share = P('Share');
  if (!FS || !Share) return false;
  const { uri } = await FS.writeFile({ path: name, data: text, directory: 'CACHE', encoding: 'utf8' });
  await Share.share({ title: 'RepCheck mentés', text: 'RepCheck adatmentés', files: [uri], dialogTitle: 'Mentés helye' });
  return true;
}

// ---- hardware back button & lifecycle ----
export function initNative({ onBack, onResume }) {
  if (!isNative) return;
  document.documentElement.classList.add('native');
  const App = P('App');
  App?.addListener('backButton', () => onBack(() => App.minimizeApp()));
  App?.addListener('resume', () => onResume?.());
}
