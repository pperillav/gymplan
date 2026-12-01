/* Estado de la app, guardado local, acciones e importación de la versión anterior */
import {setCustom, LEGACY_MAP, getEx} from './data/exercises.js';
import {generatePlan, newItemFor} from './engine/generator.js';
import {workoutPRs} from './engine/progression.js';
import {isDeload} from './engine/stats.js';
import {uid, todayISO, parseIso, num} from './engine/util.js';

const KEY = 'gymplan';
const listeners = new Set();
export const store = {state: null};
export const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export const emit = () => listeners.forEach(f => f());
let saveTimer = null;
export function save() {
  clearTimeout(saveTimer);
  try { localStorage.setItem(KEY, JSON.stringify(store.state)); return true; } catch (e) { return false; }
}
export function commit(fn) { fn(store.state); clearTimeout(saveTimer); saveTimer = setTimeout(save, 120); emit(); }

export function defaults() {
  return {
    v: 6, profile: null, program: null, rotation: 0, workouts: [], active: null, body: [], habits: {}, exNotes: {}, custom: [], draft: null,
    settings: {theme: 'system', unit: 'kg', sound: true, vibrate: true, keepAwake: true, deload: true, increment: 2.5, barWeight: 20, lastBackup: null},
    meta: {created: todayISO(), imported: null}
  };
}
function normalize(j) {
  const d = defaults();
  const s = {...d, ...j, settings: {...d.settings, ...(j.settings || {})}, meta: {...d.meta, ...(j.meta || {})}};
  ['workouts', 'body', 'custom'].forEach(k => { if (!Array.isArray(s[k])) s[k] = []; });
  ['habits', 'exNotes'].forEach(k => { if (!s[k] || typeof s[k] !== 'object') s[k] = {}; });
  s.workouts.sort((a, b) => a.start - b.start);
  s.body.sort((a, b) => a.date.localeCompare(b.date));
  return s;
}

/* ---------- Importación desde la versión 5 (clave sfv4) ---------- */
const V5_NAMES = {d1: 'Pierna A', d2: 'Empuje', d3: 'Tirón', d4: 'Pierna B', d5: 'Torso completo', d6: 'Cardio y core', d7: 'Descanso activo'};
export function migrateV5(old) {
  const s = defaults();
  const days = old.days || {};
  Object.keys(days).sort().forEach(date => {
    const d = days[date] || {};
    const items = [];
    Object.values(d.log || {}).forEach(l => {
      const exId = LEGACY_MAP[l && l.m]; const ex = getEx(exId);
      if (!ex || !Array.isArray(l.sets)) return;
      const sets = l.sets.filter(x => x && x.ok).map(x => ex.t === 'c' ? {type: 'n', min: x.min ?? null, done: true} : {type: 'n', w: x.kg ?? null, reps: x.reps ?? null, done: true});
      if (sets.length) items.push({key: uid(), ex: exId, reps: null, rest: 90, role: ex.t === 'c' ? 'cardio' : 'acc', sets});
    });
    if (d.hab) s.habits[date] = {protein: !!d.hab.prot, sleep: !!d.hab.sueno, steps: !!d.hab.pasos, water: !!d.hab.agua};
    if (!items.length) return;
    const wd = (parseIso(date).getDay() + 6) % 7;
    const start = d.inicio || parseIso(date).getTime() - 3 * 3600e3;
    s.workouts.push({id: uid(), date, start, end: d.fin || start + 3600e3, name: V5_NAMES[d.rutina] || V5_NAMES['d' + (wd + 1)] || 'Entrenamiento',
      items, note: d.nota || '', effort: {facil: 1, bien: 2, duro: 3}[d.esfuerzo] || null, imported: true});
  });
  s.body = (old.body || []).filter(b => b && b.f).map(b => ({date: b.f, weight: b.peso ?? null, waist: b.cintura ?? null, neck: b.cuello ?? null, hip: b.cadera ?? null, chest: b.pecho ?? null, fat: b.grasa ?? null}));
  Object.entries(old.maq || {}).forEach(([m, c]) => { const id = LEGACY_MAP[m]; if (id && c) s.exNotes[id] = {note: c.nota || '', inc: c.inc || null}; });
  const st = old.settings || {};
  Object.assign(s.settings, {sound: st.feedback !== false, vibrate: st.feedback !== false, keepAwake: st.pantalla !== false, deload: st.descarga !== false, increment: st.incremento || 2.5, lastBackup: st.ultimoRespaldo || null});
  const n = old.nutri || {};
  s.draft = {sex: n.sexo === 'm' ? 'm' : 'h', age: num(n.edad), height: num(n.altura), weight: num(n.peso), activity: {sed: 'sed', lig: 'lig', mod: 'mod', act: 'alta'}[n.act] || 'lig',
    goal: {perder: 'fat', mantener: 'health', ganar: 'muscle'}[n.obj] || 'recomp', equipment: 'gym', preferMachines: true};
  s.meta.imported = {from: 'v5', workouts: s.workouts.length, body: s.body.length};
  return normalize(s);
}

export function load() {
  let s = null;
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch (e) { /* sin almacenamiento */ }
  try {
    if (raw) s = normalize(JSON.parse(raw));
    else if (localStorage.getItem('sfv4')) s = migrateV5(JSON.parse(localStorage.getItem('sfv4')));
  } catch (e) {
    console.error(e);
    /* Nunca se sobrescriben datos ilegibles: se guarda una copia aparte */
    if (raw) { try { localStorage.setItem(KEY + '-respaldo-' + Date.now(), raw); } catch (e2) { /* sin espacio */ } }
  }
  store.state = s || defaults();
  setCustom(store.state.custom);
  if (!s || store.state.meta.imported) save();
  return store.state;
}

/* ---------- Perfil y plan ---------- */
export function completeOnboarding(profile) {
  commit(s => {
    s.profile = {...profile, created: todayISO()};
    s.program = generatePlan(s.profile);
    s.rotation = 0; s.draft = null;
    if (profile.weight && !s.body.some(b => b.date === todayISO())) s.body.push({date: todayISO(), weight: profile.weight});
    if (profile.unit) s.settings.unit = profile.unit;
  });
}
export function updateProfile(patch, regenerate) {
  commit(s => {
    s.profile = {...s.profile, ...patch};
    if (regenerate) { s.program = generatePlan(s.profile); s.rotation = 0; }
  });
}
export const regeneratePlan = () => commit(s => { s.program = generatePlan(s.profile); s.rotation = 0; });
export const nextDayIndex = s => s.program ? (s.rotation || 0) % s.program.days.length : 0;

/* ---------- Editor de días ---------- */
const findDay = (s, dayId) => s.program.days.find(d => d.id === dayId);
export const renameDay = (dayId, name) => commit(s => { findDay(s, dayId).name = name.trim() || findDay(s, dayId).name; });
export const updateItem = (dayId, itemId, patch) => commit(s => { Object.assign(findDay(s, dayId).items.find(i => i.id === itemId), patch); });
export const removeItem = (dayId, itemId) => commit(s => { const d = findDay(s, dayId); d.items = d.items.filter(i => i.id !== itemId); });
export const moveItem = (dayId, itemId, dir) => commit(s => {
  const d = findDay(s, dayId); const i = d.items.findIndex(x => x.id === itemId); const j = i + dir;
  if (i < 0 || j < 0 || j >= d.items.length) return;
  [d.items[i], d.items[j]] = [d.items[j], d.items[i]];
});
export const addItems = (dayId, exIds) => commit(s => { const d = findDay(s, dayId); exIds.forEach(id => { const it = newItemFor(id, s.profile); if (it) d.items.push(it); }); });
export const swapItem = (dayId, itemId, exId) => commit(s => { const it = findDay(s, dayId).items.find(i => i.id === itemId); it.ex = exId; });

/* ---------- Entrenamiento en curso ---------- */
const blankSet = () => ({type: 'n', w: null, reps: null, sec: null, min: null, done: false});
function activeItem(it, deload) {
  const n = it.role === 'cardio' ? 1 : (deload ? Math.max(1, Math.ceil(it.sets / 2)) : it.sets);
  return {key: uid(), ex: it.ex, reps: it.reps ? [...it.reps] : null, rir: deload ? 3 : it.rir, rest: it.rest, role: it.role, min: it.min, sets: Array.from({length: n}, blankSet)};
}
export function startWorkout(dayId) {
  commit(s => {
    const day = s.program && s.program.days.find(d => d.id === dayId);
    const deload = isDeload(s);
    s.active = {id: uid(), dayId: day ? day.id : null, name: day ? day.name : 'Entrenamiento libre', start: Date.now(), deload,
      items: day ? day.items.map(it => activeItem(it, deload)) : [], rest: null};
  });
}
export function repeatWorkout(wid) {
  commit(s => {
    const w = s.workouts.find(x => x.id === wid); if (!w) return;
    s.active = {id: uid(), dayId: null, name: w.name, start: Date.now(), deload: false, rest: null,
      items: w.items.map(it => ({...activeItem({...it, sets: Math.max(1, it.sets.length)}, false), reps: it.reps ? [...it.reps] : null}))};
  });
}
const act = (s, key) => s.active.items.find(i => i.key === key);
export const renameActive = name => commit(s => { s.active.name = name; });
export const addActiveExercises = exIds => commit(s => { exIds.forEach(id => { const it = newItemFor(id, s.profile); if (it) s.active.items.push(activeItem(it, false)); }); });
export const removeActive = key => commit(s => { s.active.items = s.active.items.filter(i => i.key !== key); });
export const moveActive = (key, dir) => commit(s => {
  const a = s.active.items; const i = a.findIndex(x => x.key === key); const j = i + dir;
  if (i < 0 || j < 0 || j >= a.length) return;
  [a[i], a[j]] = [a[j], a[i]];
});
/* Cambiar ejercicio: si ya hay series hechas se conservan y el nuevo ejercicio sigue con las que faltan */
export const swapActive = (key, exId) => commit(s => {
  const i = s.active.items.findIndex(x => x.key === key); const it = s.active.items[i]; const ex = getEx(exId);
  if (!it || !ex) return;
  const done = it.sets.filter(x => x.done);
  const left = it.sets.filter(x => !x.done && x.type !== 'w').length;
  const fresh = {...it, key: done.length ? uid() : it.key, ex: exId, sets: Array.from({length: Math.max(1, done.length ? left : it.sets.filter(x => x.type !== 'w').length)}, blankSet)};
  if (ex.t === 'c') { fresh.role = 'cardio'; fresh.sets = [blankSet()]; fresh.min = it.min || 15; }
  if (done.length) { it.sets = done; s.active.items.splice(i + 1, 0, fresh); }
  else s.active.items[i] = fresh;
});
export const addSet = key => commit(s => { const it = act(s, key); const last = it.sets[it.sets.length - 1]; it.sets.push({...blankSet(), w: last ? last.w : null}); });
export const removeSet = (key, idx) => commit(s => { const it = act(s, key); it.sets.splice(idx, 1); });
export const addWarmups = (key, list) => commit(s => { const it = act(s, key); it.sets.unshift(...list.map(x => ({...blankSet(), type: 'w', w: x.w, reps: x.reps}))); });
export const toggleWarmup = (key, idx) => commit(s => { const x = act(s, key).sets[idx]; x.type = x.type === 'w' ? 'n' : 'w'; });
export const updateSet = (key, idx, field, value) => commit(s => { const x = act(s, key).sets[idx]; if (x) x[field] = value; });
export const setActiveRest = (key, sec) => commit(s => { act(s, key).rest = sec; });
export function completeSet(key, idx, values) {
  let started = null;
  commit(s => {
    const it = act(s, key); const x = it && it.sets[idx];
    if (!x) return;
    if (x.done) { x.done = false; return; }
    Object.assign(x, values, {done: true, at: Date.now()});
    const pending = it.sets.findIndex(y => !y.done);
    const ex = getEx(it.ex);
    if (ex && ex.t !== 'c' && it.rest > 0 && x.type !== 'w') {
      const nextKey = pending >= 0 ? key : (s.active.items.find(y => y.sets.some(z => !z.done)) || {}).key || null;
      s.active.rest = {until: Date.now() + it.rest * 1000, total: it.rest, key: nextKey, sameEx: pending >= 0, at: Date.now()};
      started = s.active.rest;
    }
  });
  return started;
}
export const adjustRest = delta => commit(s => { if (s.active && s.active.rest) { s.active.rest.until += delta * 1000; s.active.rest.total = Math.max(1, s.active.rest.total + delta); } });
export const skipRest = () => commit(s => { if (s.active) s.active.rest = null; });
export const discardWorkout = () => commit(s => { s.active = null; });

export function finishWorkout() {
  let result = null;
  commit(s => {
    const a = s.active; if (!a) return;
    const items = a.items.map(it => ({key: it.key, ex: it.ex, reps: it.reps, rest: it.rest, role: it.role,
      sets: it.sets.filter(x => x.done).map(({at, ...x}) => x)})).filter(it => it.sets.length);
    const w = {id: a.id, date: todayISO(), start: a.start, end: Date.now(), dayId: a.dayId, name: a.name, items, effort: null, note: ''};
    const prs = items.length ? workoutPRs(s, w) : [];
    w.prs = prs.length;
    if (items.length) s.workouts.push(w);
    if (a.dayId && s.program) {
      const i = s.program.days.findIndex(d => d.id === a.dayId);
      if (i >= 0 && items.length) s.rotation = i + 1;
    }
    s.active = null;
    result = items.length ? {id: w.id, prs} : null;
  });
  return result;
}
export const updateWorkout = (id, patch) => commit(s => { Object.assign(s.workouts.find(w => w.id === id), patch); });
export const deleteWorkout = id => commit(s => { s.workouts = s.workouts.filter(w => w.id !== id); });

/* ---------- Cuerpo, hábitos, notas, ajustes ---------- */
export const addBody = entry => commit(s => {
  const i = s.body.findIndex(b => b.date === entry.date);
  if (i >= 0) s.body[i] = {...s.body[i], ...entry}; else s.body.push(entry);
  s.body.sort((a, b) => a.date.localeCompare(b.date));
  if (entry.weight && entry.date === s.body[s.body.length - 1].date && s.profile) s.profile.weight = entry.weight;
});
export const deleteBody = date => commit(s => { s.body = s.body.filter(b => b.date !== date); });
export const toggleHabit = (date, id) => commit(s => { const h = s.habits[date] || (s.habits[date] = {}); h[id] = !h[id]; });
export const setExNote = (exId, patch) => commit(s => { s.exNotes[exId] = {...(s.exNotes[exId] || {}), ...patch}; });
export const setSetting = (k, v) => commit(s => { s.settings[k] = v; });
export function addCustomExercise(ex) {
  const id = 'cu_' + uid();
  commit(s => { s.custom.push({...ex, id}); setCustom(s.custom); });
  return id;
}

/* ---------- Respaldo ---------- */
export const exportBackup = () => JSON.stringify({...store.state, active: null, exportedAt: new Date().toISOString()}, null, 1);
export function importBackup(text) {
  const j = JSON.parse(text);
  let s;
  if (j && j.v === 6 && Array.isArray(j.workouts)) s = normalize(j);
  else if (j && j.days && typeof j.days === 'object') s = migrateV5(j);
  else throw new Error('formato');
  store.state = s; setCustom(s.custom); save(); emit();
  return s;
}
export function resetAll() { store.state = defaults(); setCustom([]); save(); emit(); }
