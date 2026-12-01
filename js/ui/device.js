/* Funciones del teléfono: sonido, vibración, pantalla encendida, instalación, actualizaciones y archivos */
import {store} from '../store.js';
import {refresh, toast} from './nav.js';

export const VERSION = '6.0.0';

let actx = null;
export function primeAudio() {
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
  } catch (e) { /* sin audio */ }
}
export function beep(times = 3) {
  if (!store.state.settings.sound) return;
  try {
    primeAudio();
    const t0 = actx.currentTime + 0.02;
    for (let i = 0; i < times; i++) {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine'; o.frequency.value = i === times - 1 ? 1175 : 880;
      g.gain.setValueAtTime(0.0001, t0 + i * 0.28);
      g.gain.exponentialRampToValueAtTime(0.35, t0 + i * 0.28 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.28 + 0.2);
      o.connect(g).connect(actx.destination);
      o.start(t0 + i * 0.28); o.stop(t0 + i * 0.28 + 0.22);
    }
  } catch (e) { /* sin audio */ }
}
export function buzz(pattern = 30) {
  if (store.state.settings.vibrate && navigator.vibrate) { try { navigator.vibrate(pattern); } catch (e) { /* sin vibración */ } }
}

/* Pantalla encendida durante el entrenamiento */
let lock = null, wantLock = false;
async function acquire() {
  if (!('wakeLock' in navigator) || lock || document.visibilityState !== 'visible') return;
  try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch (e) { lock = null; }
}
export function keepAwake(on) {
  wantLock = on;
  if (on) acquire(); else if (lock) { lock.release().catch(() => {}); lock = null; }
}
document.addEventListener('visibilitychange', () => { if (wantLock && document.visibilityState === 'visible') acquire(); });

/* Instalación */
let deferred = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; refresh(); });
window.addEventListener('appinstalled', () => { deferred = null; refresh(); toast('GymPlan quedó instalada', {icon: 'check'}); });
export const canInstall = () => !!deferred;
export const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export async function install() {
  if (!deferred) return null;
  deferred.prompt();
  const r = await deferred.userChoice.catch(() => ({outcome: 'dismissed'}));
  deferred = null; refresh();
  return r.outcome;
}

/* Actualizaciones del service worker */
let waiting = null, wantReload = false, reloading = false;
export const updateReady = () => !!waiting;
export function applyUpdate() {
  if (!waiting) { location.reload(); return; }
  wantReload = true;
  waiting.postMessage({type: 'SKIP_WAITING'});
  setTimeout(() => { if (!reloading) location.reload(); }, 3000);
}
function askVersion(w) {
  return new Promise(res => {
    try {
      const ch = new MessageChannel();
      const t = setTimeout(() => res(null), 1500);
      ch.port1.onmessage = e => { clearTimeout(t); res(e.data && e.data.version); };
      w.postMessage({type: 'GET_VERSION'}, [ch.port2]);
    } catch (e) { res(null); }
  });
}
export function initUpdates() {
  if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (wantReload && !reloading) { reloading = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js').then(reg => {
    const offer = async w => {
      const v = await askVersion(w);
      if (v === VERSION) { w.postMessage({type: 'SKIP_WAITING'}); return; }
      waiting = w; refresh();
      toast('Hay una versión nueva de GymPlan', {action: 'Actualizar', onAction: applyUpdate, ms: 12000, icon: 'sparkle'});
    };
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing;
      if (nw) nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) offer(nw); });
    });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
}

/* Archivos y compartir */
export function downloadFile(name, text, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], {type}));
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
}
export function pickFile(accept = '.json,application/json') {
  return new Promise(res => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = accept;
    i.onchange = () => { const f = i.files && i.files[0]; if (!f) return res(null); const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => res(null); r.readAsText(f); };
    i.click();
  });
}
export async function shareText(title, text, url) {
  if (navigator.share) { try { await navigator.share({title, text, url}); return true; } catch (e) { return false; } }
  try { await navigator.clipboard.writeText(url ? text + '\n' + url : text); toast('Copiado al portapapeles', {icon: 'copy'}); return true; } catch (e) { return false; }
}
