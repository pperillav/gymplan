/* Estadísticas: semanas, rachas, recuperación, composición corporal, tendencias y nutrición */
import {getEx, MUSCLES, MUSCLE_KEYS} from '../data/exercises.js';
import {ACTIVITY} from '../data/content.js';
import {e1rm, setVolume} from './progression.js';
import {iso, parseIso, mondayOf, addDays, todayISO, daysBetween, num} from './util.js';

const done = it => (it.sets || []).filter(s => s && s.done && s.type !== 'w');
export const workoutVolume = w => (w.items || []).reduce((a, it) => a + done(it).reduce((b, s) => b + setVolume(s), 0), 0);
export const workoutSets = w => (w.items || []).reduce((a, it) => a + done(it).length, 0);
export const workoutMinutes = w => Math.max(1, Math.round(((w.end || w.start) - w.start) / 60000));

export function weekInfo(st, ref = new Date()) {
  const mon = mondayOf(ref);
  const keys = Array.from({length: 7}, (_, i) => iso(addDays(mon, i)));
  const trained = keys.map(k => st.workouts.some(w => w.date === k));
  const count = st.workouts.filter(w => keys.includes(w.date)).length;
  return {keys, trained, count, target: (st.profile && st.profile.days) || 3, monday: keys[0]};
}

export function weeklySeries(st, weeks = 8) {
  const mon = mondayOf(new Date());
  return Array.from({length: weeks}, (_, i) => {
    const start = addDays(mon, -7 * (weeks - 1 - i));
    const keys = Array.from({length: 7}, (_, d) => iso(addDays(start, d)));
    const ws = st.workouts.filter(w => keys.includes(w.date));
    return {wk: keys[0], count: ws.length, volume: ws.reduce((a, w) => a + workoutVolume(w), 0)};
  });
}

/* Racha: semanas seguidas con al menos un entrenamiento (la semana actual suma cuando ya entrenaste) */
export function weekStreak(st) {
  const series = weeklySeries(st, 104).reverse();
  let n = 0;
  for (let i = 0; i < series.length; i++) {
    if (series[i].count >= 1) n++;
    else if (i === 0) continue;
    else break;
  }
  return n;
}

export function muscleSetsWeek(st, ref = new Date()) {
  const keys = weekInfo(st, ref).keys;
  const c = {};
  st.workouts.filter(w => keys.includes(w.date)).forEach(w => (w.items || []).forEach(it => {
    const ex = getEx(it.ex); if (!ex || ex.t === 'c') return;
    const n = done(it).length;
    Object.entries(ex.m).forEach(([m, f]) => { c[m] = (c[m] || 0) + n * f; });
  }));
  return c;
}

/* Recuperación por músculo: horas desde la última sesión frente a las horas que necesita */
export function recovery(st, now = Date.now()) {
  return MUSCLE_KEYS.map(m => {
    let pct = 100, last = null;
    for (let i = st.workouts.length - 1; i >= 0; i--) {
      const w = st.workouts[i];
      const hours = (now - (w.end || w.start)) / 36e5;
      if (hours > 120) break;
      const sets = (w.items || []).reduce((a, it) => { const ex = getEx(it.ex); return a + (ex && ex.m[m] ? done(it).length * ex.m[m] : 0); }, 0);
      if (sets >= 1) {
        const need = 24 + 6 * Math.min(sets, 10);
        pct = Math.min(pct, Math.max(0, Math.round(hours / need * 100)));
        if (!last) last = w.date;
      }
    }
    return {m, n: MUSCLES[m].n, pct: Math.min(100, pct), last};
  }).sort((a, b) => a.pct - b.pct);
}

/* % de grasa por perímetros (Marina de EE. UU.) */
export function navyFat(entry, profile) {
  const h = num(profile && profile.height);
  if (!(h > 0) || !entry || !(entry.waist > 0) || !(entry.neck > 0)) return null;
  let v;
  if (profile.sex === 'm') {
    if (!(entry.hip > 0) || entry.waist + entry.hip - entry.neck <= 0) return null;
    v = 495 / (1.29579 - 0.35004 * Math.log10(entry.waist + entry.hip - entry.neck) + 0.22100 * Math.log10(h)) - 450;
  } else {
    if (entry.waist - entry.neck <= 0) return null;
    v = 495 / (1.0324 - 0.19077 * Math.log10(entry.waist - entry.neck) + 0.15456 * Math.log10(h)) - 450;
  }
  return v > 2 && v < 60 ? v : null;
}
export function composition(entry, profile) {
  const fat = (entry && entry.fat) || navyFat(entry, profile);
  if (!fat || !entry.weight) return null;
  return {fat, lean: entry.weight * (1 - fat / 100), fatKg: entry.weight * fat / 100, estimated: !entry.fat};
}

function regression(pts) {
  const n = pts.length; if (n < 2) return null;
  const mx = pts.reduce((a, p) => a + p.x, 0) / n, my = pts.reduce((a, p) => a + p.y, 0) / n;
  let sxy = 0, sxx = 0;
  pts.forEach(p => { sxy += (p.x - mx) * (p.y - my); sxx += (p.x - mx) ** 2; });
  return sxx ? {slope: sxy / sxx, mean: my} : null;
}
export function weightTrend(st) {
  const today = todayISO();
  const pts = st.body.filter(b => b.weight && daysBetween(today, b.date) >= 0 && daysBetween(today, b.date) <= 28).map(b => ({x: -daysBetween(today, b.date), y: b.weight}));
  if (pts.length < 3) return null;
  const xs = pts.map(p => p.x);
  if (Math.max(...xs) - Math.min(...xs) < 7) return null;
  const r = regression(pts); if (!r) return null;
  return {kgWeek: r.slope * 7, pctWeek: r.slope * 7 / r.mean * 100};
}
export function strengthTrend(st) {
  const now = Date.now(), changes = [];
  const byEx = {};
  st.workouts.forEach(w => (w.items || []).forEach(it => {
    if (it.role !== 'main') return;
    const ex = getEx(it.ex); if (!ex || ex.t !== 'w' || ex.a) return;
    const age = (now - w.start) / 864e5;
    const best = done(it).reduce((b, s) => Math.max(b, e1rm(s.w, s.reps) || 0), 0);
    if (!best) return;
    const e = byEx[it.ex] || (byEx[it.ex] = {rec: 0, old: 0});
    if (age <= 14) e.rec = Math.max(e.rec, best); else if (age <= 42) e.old = Math.max(e.old, best);
  }));
  Object.values(byEx).forEach(e => { if (e.rec && e.old) changes.push((e.rec - e.old) / e.old * 100); });
  return changes.length ? {pct: changes.reduce((a, b) => a + b, 0) / changes.length, n: changes.length} : null;
}
export function waistChange(st) {
  const c = st.body.filter(b => b.waist);
  if (c.length < 2) return null;
  const u = c[c.length - 1];
  const ref = [...c].reverse().find(b => daysBetween(u.date, b.date) >= 21) || c[0];
  return ref === u ? null : {cm: u.waist - ref.waist, days: daysBetween(u.date, ref.date)};
}

/* Evaluación según el objetivo: ¿el progreso va en la dirección correcta? */
export function assessment(st) {
  const goal = (st.profile && st.profile.goal) || 'health';
  const p = weightTrend(st), fz = strengthTrend(st), cz = waistChange(st);
  const lines = [];
  if (p) lines.push(`Peso: ${p.kgWeek >= 0 ? '+' : ''}${p.kgWeek.toFixed(2).replace('.', ',')} kg por semana`);
  if (fz) lines.push(`Fuerza en básicos: ${fz.pct >= 0 ? '+' : ''}${fz.pct.toFixed(1).replace('.', ',')} % (2 semanas vs. antes)`);
  if (cz) lines.push(`Cintura: ${cz.cm >= 0 ? '+' : ''}${cz.cm.toFixed(1).replace('.', ',')} cm en ${cz.days} días`);
  const R = (color, title, text) => ({color, title, text, lines});
  const fzDown = fz && fz.pct < -3, fzUp = fz && fz.pct > 1;
  if (goal === 'strength') {
    if (!fz) return R('gray', 'Sigue registrando', 'Con 3 semanas de registros de tus ejercicios principales verás tu tendencia de fuerza.');
    return fzUp ? R('green', 'Tu fuerza sube', 'Vas por buen camino: mantén la técnica y los descansos largos.')
      : fzDown ? R('red', 'Tu fuerza cae', 'Revisa sueño y comida; si sigue cayendo, haz una semana de descarga.')
        : R('amber', 'Fuerza estable', 'Asegúrate de llegar al tope del rango antes de subir y de comer suficiente.');
  }
  if (goal === 'health') {
    const ws = weeklySeries(st, 4), target = (st.profile && st.profile.days) || 3;
    const ok = ws.filter(w => w.count >= target).length;
    return ok >= 3 ? R('green', 'Muy constante', 'Cumpliste tu meta en la mayoría de las últimas semanas.')
      : R('amber', 'Busca constancia', `Meta: ${target} sesiones por semana. Elige días fijos y protégelos en tu agenda.`);
  }
  if (!p) return R('gray', 'Faltan datos de peso', 'Pésate 3 veces por semana, en ayunas, para ver tu tendencia.');
  const r = p.pctWeek;
  if (goal === 'fat') {
    if (r < -1) return fzDown ? R('red', 'Riesgo de perder músculo', 'Bajas rápido y tu fuerza cae. Sube 150–250 kcal y prioriza el sueño.') : R('amber', 'Ritmo de pérdida alto', 'Bajas más de 1 % por semana. Vigila tu fuerza.');
    if (r <= -0.25) return fzDown ? R('amber', 'Buen ritmo, fuerza a la baja', 'Revisa proteína y descansos entre series.') : R('green', 'Vas muy bien', 'Pierdes peso a un ritmo que protege tu músculo.');
    return R('amber', 'Pérdida lenta', 'Reduce unas 150–200 kcal al día o suma 2.000 pasos diarios.');
  }
  if (goal === 'muscle') {
    if (r > 0.6) return R('amber', 'Subes rápido', 'Probablemente ganas grasa de más: baja unas 150 kcal al día.');
    if (r >= 0.1) return fzDown ? R('amber', 'Peso arriba, fuerza abajo', 'Revisa tu técnica, el sueño y la recuperación.') : R('green', 'Vas muy bien', 'Ganas peso a buen ritmo para construir músculo.');
    return R('amber', 'Peso estable', 'Para ganar músculo come unas 200 kcal más al día.');
  }
  /* recomposición */
  if (r < -1) return R('amber', 'Bajas muy rápido', 'Para recomposición basta un déficit pequeño: sube unas 200 kcal.');
  if (r <= 0.25) {
    if ((cz && cz.cm < 0) || fzUp) return R('green', 'Recomposición en marcha', 'Peso estable o bajando, con cintura menor o fuerza en aumento.');
    return R('amber', 'Peso estable', 'Revisa la cintura y la fuerza: si no cambian en 3 semanas, ajusta calorías.');
  }
  return R('amber', 'Estás subiendo de peso', 'Si tu objetivo es perder grasa, reduce unas 200 kcal al día.');
}

/* Calorías y macros (Mifflin-St Jeor) */
export function nutrition(profile) {
  if (!profile) return null;
  const w = num(profile.weight), h = num(profile.height), a = num(profile.age);
  if (!(w > 0 && h > 0 && a > 0)) return null;
  const bmr = 10 * w + 6.25 * h - 5 * a + (profile.sex === 'm' ? -161 : 5);
  const tdee = bmr * ((ACTIVITY[profile.activity] || ACTIVITY.lig).f);
  const adj = {fat: -Math.min(500, Math.max(300, Math.round(w * 0.005 * 7700 / 7 / 10) * 10)), recomp: -200, muscle: 250, strength: 150, health: 0}[profile.goal] || 0;
  const kcal = Math.round((tdee + adj) / 10) * 10;
  const pk = {fat: 2.0, recomp: 2.0, muscle: 1.8, strength: 1.8, health: 1.6}[profile.goal] || 1.8;
  const protein = Math.round(pk * w), fat = Math.round(0.8 * w);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  const min = profile.sex === 'm' ? 1200 : 1500;
  return {bmr: Math.round(bmr), tdee: Math.round(tdee), adj, kcal, protein, fat, carbs, low: kcal < min, min, perMeal: Math.round(protein / 4)};
}

/* Semana del programa y descarga cada 6 semanas */
export function programWeek(st) {
  if (!st.program) return null;
  const n = Math.floor(daysBetween(todayISO(), iso(mondayOf(parseIso(st.program.created)))) / 7) + 1;
  return n >= 1 ? n : 1;
}
export const isDeload = st => !!(st.settings.deload && programWeek(st) && programWeek(st) % 6 === 0);

export function totals(st) {
  return {
    workouts: st.workouts.length,
    minutes: st.workouts.reduce((a, w) => a + workoutMinutes(w), 0),
    volume: st.workouts.reduce((a, w) => a + workoutVolume(w), 0),
    month: st.workouts.filter(w => w.date.slice(0, 7) === todayISO().slice(0, 7)).length
  };
}
