/* Navegación: pestañas, pantallas apiladas, hojas y diálogos.
   Cada pantalla u hoja abierta ocupa una entrada del historial, así el botón Atrás de Android
   cierra primero lo que está encima y, en Inicio, sale de la app. */
const listeners = new Set();
export const ui = {tab: 'home', screens: [], overlays: [], toast: null};
export const onUI = fn => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = () => listeners.forEach(f => f());

const depth = () => (ui.tab !== 'home' ? 1 : 0) + ui.screens.length + ui.overlays.length;
let waiters = [];
let rewinding = false;
let fallback = null;

function popOne() {
  if (ui.overlays.length) {
    const o = ui.overlays.pop();
    if (o.onClose) o.onClose(o.result);
    return true;
  }
  if (ui.screens.length) { ui.screens.pop(); ui.restore = ui.scroll[ui.screens.length] || 0; return true; }
  if (ui.tab !== 'home') { ui.tab = 'home'; ui.restore = 0; return true; }
  return false;
}
ui.scroll = {};

function settle() {
  clearTimeout(fallback); fallback = null;
  const w = waiters; waiters = [];
  w.forEach(f => f());
}

export function initNav() {
  if (history.state && history.state.gp > 0) { rewinding = true; history.go(-history.state.gp); }
  else history.replaceState({gp: 0}, '');
  window.addEventListener('popstate', e => {
    if (rewinding) { rewinding = false; history.replaceState({gp: 0}, ''); return; }
    const target = (e.state && typeof e.state.gp === 'number') ? e.state.gp : 0;
    let changed = false;
    while (depth() > target) { if (!popOne()) break; changed = true; }
    if (changed) emit();
    settle();
  });
}
const record = () => history.pushState({gp: depth()}, '');

/* Atrás programático: espera a que el historial confirme el cambio */
export function back(n = 1) {
  return new Promise(res => {
    if (depth() < n || n < 1) { res(); return; }
    waiters.push(res);
    history.go(-n);
    clearTimeout(fallback);
    fallback = setTimeout(() => { for (let i = 0; i < n; i++) popOne(); emit(); settle(); }, 700);
  });
}

export function go(tab) {
  if (tab === ui.tab) { window.scrollTo({top: 0, behavior: 'smooth'}); return; }
  if (ui.screens.length || ui.overlays.length) return;
  if (tab === 'home') { back(); return; }
  const wasHome = ui.tab === 'home';
  ui.tab = tab; window.scrollTo(0, 0);
  if (wasHome) record();
  emit();
}
export function push(name, params = {}) {
  ui.scroll[ui.screens.length] = window.scrollY;
  ui.screens.push({name, params, key: Date.now() + Math.random()});
  window.scrollTo(0, 0);
  record(); emit();
}
export function replace(name, params = {}) {
  if (!ui.screens.length) { push(name, params); return; }
  ui.screens[ui.screens.length - 1] = {name, params, key: Date.now() + Math.random()};
  window.scrollTo(0, 0); emit();
}
export const backToRoot = () => back(ui.screens.length + ui.overlays.length);
export const top = () => ui.screens[ui.screens.length - 1] || null;

/* Capas: hojas inferiores, menús y diálogos */
export function openOverlay(o) {
  const entry = {id: Date.now() + Math.random(), ...o};
  ui.overlays.push(entry); record(); emit();
  return entry;
}
/* Cierra la capa superior; result llega a onClose */
export function closeOverlay(result) {
  const o = ui.overlays[ui.overlays.length - 1];
  if (o) o.result = result;
  return back();
}
export const openSheet = (title, render, opts = {}) => openOverlay({kind: 'sheet', title, render, ...opts});
export function openMenu(title, items) {
  return openOverlay({kind: 'menu', title, items});
}
export function confirm({title, text = '', ok = 'Aceptar', cancel = 'Cancelar', danger = false}) {
  return new Promise(res => openOverlay({kind: 'dialog', title, text, ok, cancel, danger, onClose: r => res(!!r)}));
}
/* Paso local (por ejemplo, el registro inicial): Atrás llama a onPop */
export function pushStep(onPop) { openOverlay({kind: 'step', onClose: onPop}); }
export function clearSteps() {
  const steps = ui.overlays.filter(o => o.kind === 'step');
  steps.forEach(o => { o.onClose = null; });
  return back(steps.length);
}

let toastTimer = null;
export function toast(text, opts = {}) {
  clearTimeout(toastTimer);
  ui.toast = {text, ...opts, id: Date.now()};
  emit();
  toastTimer = setTimeout(() => { ui.toast = null; emit(); }, opts.ms || (opts.action ? 5000 : 2600));
}
export function hideToast() { clearTimeout(toastTimer); ui.toast = null; emit(); }
export const refresh = emit;
