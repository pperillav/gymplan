/* Progresión, récords, discos e historial por ejercicio */
import {getEx, PLATE_EQ} from '../data/exercises.js';
import {fmtW, LB} from './util.js';

export const e1rm = (w, reps) => (w > 0 && reps > 0 && reps <= 20) ? w * (1 + reps / 30) : null;   // Epley
const workSets = sets => (sets || []).filter(s => s && s.done && s.type !== 'w');
export const setVolume = s => (s.w > 0 && s.reps > 0) ? s.w * s.reps : 0;

/* Incremento de carga en kg (por ejercicio o general; en lb usa 5 lb) */
export function incrementFor(exId, st) {
  const own = st.exNotes && st.exNotes[exId] && st.exNotes[exId].inc;
  if (own) return own;
  if (st.settings.unit === 'lb') return 5 / LB;
  return st.settings.increment || 2.5;
}
const roundTo = (kg, inc) => Math.max(0, Math.round(kg / inc) * inc);
const floorTo = (kg, inc) => Math.max(inc, Math.floor(kg / inc) * inc);

/* Sesiones de un ejercicio (más reciente primero). Con reps: solo las del mismo rango. */
export function exerciseSessions(st, exId, {before = null, reps = null} = {}) {
  const out = [];
  for (let i = st.workouts.length - 1; i >= 0; i--) {
    const w = st.workouts[i];
    if (before && (w.end || w.start) >= before) continue;
    (w.items || []).forEach(it => {
      if (it.ex !== exId) return;
      if (reps && it.reps && (it.reps[0] !== reps[0] || it.reps[1] !== reps[1])) return;
      const sets = workSets(it.sets);
      if (sets.length) out.push({id: w.id, date: w.date, sets, item: it});
    });
  }
  return out;
}

const bestE1 = sets => sets.reduce((b, s) => { const v = e1rm(s.w, s.reps); return v && (!b || v > b) ? v : b; }, null);
const maxW = sets => sets.reduce((b, s) => (s.w > 0 && (b === null || s.w > b)) ? s.w : b, null);

/* Sugerencia para la próxima sesión (progresión doble) */
export function suggest(st, item, {deload = false} = {}) {
  const ex = getEx(item.ex);
  if (!ex) return {type: 'new', w: null, prev: [], text: ''};
  const [lo, hi] = item.reps || [8, 12];
  const unit = st.settings.unit;
  const inc = incrementFor(ex.id, st);
  const same = exerciseSessions(st, ex.id, {reps: item.reps, before: item.before});
  const any = same.length ? same : exerciseSessions(st, ex.id, {before: item.before});
  const last = any[0];
  const prev = last ? last.sets.map(s => ({w: s.w, reps: s.reps, sec: s.sec, min: s.min})) : [];

  if (ex.t === 'c') return {type: 'cardio', prev, text: last ? `Última vez: ${last.sets[0].min || '—'} min.` : 'Ritmo cómodo: deberías poder conversar.'};
  if (ex.t === 't') {
    if (!last) return {type: 'new', prev, text: `Mantén la posición ${lo}–${hi} s con buena técnica.`};
    const top = last.sets.every(s => (s.sec || 0) >= hi);
    return {type: top ? 'up' : 'hold', prev, text: top ? 'Llegaste al tope: suma 10 s o pasa a una variante más difícil.' : 'Suma 5–10 s en cada serie.'};
  }
  if (ex.t === 'bw') {
    if (!last) return {type: 'new', prev, text: `Haz ${lo}–${hi} repeticiones con técnica limpia.`};
    const top = last.sets.every(s => (s.reps || 0) >= hi);
    return {type: top ? 'up' : 'hold', prev, text: top ? 'Llegaste al tope: añade peso, baja más lento o usa una variante más difícil.' : 'Suma 1 repetición por serie hasta llegar al tope.'};
  }
  if (!last) return {type: 'new', w: null, prev, text: `Primera vez: elige una carga para ${lo}–${hi} repeticiones dejando ${item.rir ?? 2} en reserva.`};

  if (!same.length) {
    const e1 = bestE1(last.sets);
    if (e1) {
      const w = floorTo(e1 / (1 + ((lo + hi) / 2 + (item.rir ?? 2)) / 30), inc);
      return {type: 'new', w, prev, text: `Estimado de tu fuerza en otro rango: empieza con ${fmtW(w, unit)} y ajusta.`};
    }
  }
  const ref = maxW(last.sets);
  if (ref === null) return {type: 'hold', w: null, prev, text: 'Registra carga y repeticiones para recibir sugerencias.'};
  if (deload) return {type: 'deload', w: ref, prev, text: `Semana de descarga: ${fmtW(ref, unit)}, la mitad de las series y lejos del fallo.`};
  const atRef = last.sets.filter(s => s.w === ref && s.reps > 0);
  const planned = Array.isArray(item.sets) ? (item.sets.filter(x => x.type !== 'w').length || atRef.length) : (item.sets || atRef.length);
  const allTop = atRef.length >= Math.ceil(planned * 0.75) && atRef.every(s => s.reps >= hi);
  if (allTop) {
    const w = ex.a ? Math.max(0, ref - inc) : ref + inc;
    return {type: 'up', w, prev, text: ex.a ? `¡Toca bajar la ayuda! Prueba ${fmtW(w, unit)}.` : `¡Toca subir! Hiciste ${hi}+ repeticiones en todas las series. Hoy: ${fmtW(w, unit)}.`};
  }
  const short = atRef.some(s => s.reps < lo);
  if (short) {
    const before = any[1];
    const repeated = before && before.sets.some(s => s.reps > 0 && s.reps < lo) && (maxW(before.sets) || 0) >= ref;
    if (repeated) {
      const w = ex.a ? ref + inc : roundTo(ref * 0.9, inc);
      return {type: 'down', w, prev, text: `Dos sesiones por debajo de ${lo} repeticiones: usa ${fmtW(w, unit)} y vuelve a construir.`};
    }
    return {type: 'hold', w: ref, prev, text: `Repite ${fmtW(ref, unit)} y busca ${lo} repeticiones en todas las series.`};
  }
  return {type: 'hold', w: ref, prev, text: `Mantén ${fmtW(ref, unit)} y suma 1 repetición donde puedas (meta: ${hi}).`};
}

export function warmup(kg, st, exId) {
  if (!kg) return null;
  const inc = incrementFor(exId, st);
  return [{w: roundTo(kg * 0.5, inc), reps: 10}, {w: roundTo(kg * 0.75, inc), reps: 4}];
}

/* Discos por lado */
export function plates(totalKg, exId, st) {
  const ex = getEx(exId);
  if (!ex || !(ex.eq in PLATE_EQ) || !(totalKg > 0)) return null;
  const lb = st.settings.unit === 'lb';
  const bar = PLATE_EQ[ex.eq] === 'bar' ? (st.settings.barWeight ?? 20) : 0;
  const avail = lb ? [45, 35, 25, 10, 5, 2.5] : [25, 20, 15, 10, 5, 2.5, 1.25];
  let side = ((lb ? totalKg * LB : totalKg) - (lb ? bar * LB : bar)) / 2;
  if (side < 0) return {bar, list: [], rest: 0};
  const list = [];
  avail.forEach(p => { while (side >= p - 1e-6) { list.push(p); side -= p; } });
  return {bar, list, rest: Math.round(side * 100) / 100};
}

/* Récords de un entrenamiento frente al historial anterior */
export function workoutPRs(st, workout) {
  const out = [];
  const seen = new Set();
  (workout.items || []).forEach(it => {
    const ex = getEx(it.ex);
    if (!ex || ex.t !== 'w' || ex.a || seen.has(ex.id)) return;
    seen.add(ex.id);
    const today = workout.items.filter(x => x.ex === ex.id).flatMap(x => workSets(x.sets));
    const prev = exerciseSessions(st, ex.id, {before: workout.start}).filter(s => s.id !== workout.id).flatMap(s => s.sets);
    if (!today.length || !prev.length) return;
    const e1T = bestE1(today), e1P = bestE1(prev), wT = maxW(today), wP = maxW(prev);
    if (wT && wP && wT > wP) out.push({ex: ex.id, type: 'weight', value: wT, prev: wP});
    else if (e1T && e1P && e1T > e1P * 1.005) out.push({ex: ex.id, type: 'e1rm', value: e1T, prev: e1P});
  });
  return out;
}

/* Récords históricos y series de gráficas de un ejercicio */
export function exerciseStats(st, exId) {
  const sessions = exerciseSessions(st, exId);
  const chron = [...sessions].reverse();
  const best = {e1: null, w: null, vol: null, reps: null, set: null};
  chron.forEach(s => {
    const e1 = bestE1(s.sets), w = maxW(s.sets), vol = s.sets.reduce((a, x) => a + setVolume(x), 0);
    const reps = s.sets.reduce((b, x) => Math.max(b, x.reps || 0), 0);
    if (e1 && (!best.e1 || e1 > best.e1.v)) best.e1 = {v: e1, date: s.date};
    if (w && (!best.w || w > best.w.v)) best.w = {v: w, date: s.date};
    if (vol && (!best.vol || vol > best.vol.v)) best.vol = {v: vol, date: s.date};
    if (reps && (!best.reps || reps > best.reps.v)) best.reps = {v: reps, date: s.date};
  });
  const series = {
    e1: chron.map(s => ({d: s.date, v: bestE1(s.sets)})).filter(p => p.v),
    w: chron.map(s => ({d: s.date, v: maxW(s.sets)})).filter(p => p.v),
    vol: chron.map(s => ({d: s.date, v: s.sets.reduce((a, x) => a + setVolume(x), 0)})).filter(p => p.v),
    reps: chron.map(s => ({d: s.date, v: s.sets.reduce((b, x) => Math.max(b, x.reps || x.sec || x.min || 0), 0)})).filter(p => p.v)
  };
  return {sessions, best, series};
}
