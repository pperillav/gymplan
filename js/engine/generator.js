/* Generador de planes: objetivo + nivel + días + duración + equipo + músculos prioritarios */
import {allExercises, getEx, EQUIP_SETS, MACHINE_EQ, PATTERN_FALLBACK, MUSCLES} from '../data/exercises.js';
import {uid, todayISO} from './util.js';

/* Plantillas de día: [patrón, rol] — rol: main (básico), acc (accesorio), iso (aislamiento) */
const T = {
  fbA: ['Cuerpo completo A', 'full', [['squat', 'main'], ['hpush', 'main'], ['hpull', 'main'], ['hinge', 'acc'], ['lateral', 'iso'], ['triceps', 'iso'], ['core', 'iso']]],
  fbB: ['Cuerpo completo B', 'full', [['hipthrust', 'main'], ['vpull', 'main'], ['ipush', 'main'], ['kneeFlex', 'iso'], ['rear', 'iso'], ['biceps', 'iso'], ['coreStab', 'iso']]],
  fbC: ['Cuerpo completo C', 'full', [['lunge', 'main'], ['hpush', 'acc'], ['hpull', 'acc'], ['kneeFlex', 'iso'], ['biceps', 'iso'], ['triceps', 'iso'], ['calf', 'iso'], ['core', 'iso']]],
  upA: ['Torso A', 'upper', [['hpush', 'main'], ['hpull', 'main'], ['vpush', 'acc'], ['vpull', 'acc'], ['lateral', 'iso'], ['biceps', 'iso'], ['triceps', 'iso']]],
  loA: ['Pierna A', 'lower', [['squat', 'main'], ['hinge', 'acc'], ['kneeExt', 'iso'], ['kneeFlex', 'iso'], ['calf', 'iso'], ['core', 'iso']]],
  upB: ['Torso B', 'upper', [['ipush', 'main'], ['vpull', 'main'], ['hpull', 'acc'], ['fly', 'iso'], ['rear', 'iso'], ['triceps', 'iso'], ['biceps', 'iso']]],
  loB: ['Pierna B', 'lower', [['hipthrust', 'main'], ['squat', 'acc'], ['lunge', 'acc'], ['kneeFlex', 'iso'], ['abduct', 'iso'], ['calf', 'iso'], ['coreStab', 'iso']]],
  push: ['Empuje', 'upper', [['hpush', 'main'], ['vpush', 'main'], ['ipush', 'acc'], ['fly', 'iso'], ['lateral', 'iso'], ['triceps', 'iso'], ['triceps', 'iso']]],
  pull: ['Tirón', 'upper', [['vpull', 'main'], ['hpull', 'main'], ['hpull', 'acc'], ['rear', 'iso'], ['biceps', 'iso'], ['biceps', 'iso'], ['lowback', 'iso']]],
  legs: ['Pierna', 'lower', [['squat', 'main'], ['hinge', 'main'], ['squat', 'acc'], ['kneeExt', 'iso'], ['kneeFlex', 'iso'], ['calf', 'iso'], ['core', 'iso']]],
  pushB: ['Empuje B', 'upper', [['ipush', 'main'], ['hpush', 'acc'], ['vpush', 'acc'], ['fly', 'iso'], ['lateral', 'iso'], ['triceps', 'iso']]],
  pullB: ['Tirón B', 'upper', [['hpull', 'main'], ['vpull', 'main'], ['vpull', 'acc'], ['rear', 'iso'], ['biceps', 'iso'], ['biceps', 'iso']]],
  legsB: ['Pierna B', 'lower', [['hipthrust', 'main'], ['lunge', 'main'], ['squat', 'acc'], ['kneeFlex', 'iso'], ['abduct', 'iso'], ['adduct', 'iso'], ['calf', 'iso'], ['coreStab', 'iso']]]
};

export function splitFor(days, level) {
  if (days <= 2) return {name: 'Cuerpo completo', keys: ['fbA', 'fbB']};
  if (days === 3) return level === 'adv' ? {name: 'Empuje · Tirón · Pierna', keys: ['push', 'pull', 'legs']} : {name: 'Cuerpo completo', keys: ['fbA', 'fbB', 'fbC']};
  if (days === 4) return {name: 'Torso · Pierna', keys: ['upA', 'loA', 'upB', 'loB']};
  if (days === 5) return {name: 'Torso · Pierna · Empuje · Tirón', keys: ['upA', 'loA', 'push', 'pull', 'legsB']};
  return {name: 'Empuje · Tirón · Pierna ×2', keys: ['push', 'pull', 'legs', 'pushB', 'pullB', 'legsB']};
}

/* Músculos prioritarios: slots extra y tipo de día donde encajan */
const FOCUS_SLOTS = {
  gluteos: {types: ['lower', 'full'], slots: [['abduct', 'iso'], ['hipthrust', 'iso']]},
  piernas: {types: ['lower', 'full'], slots: [['kneeExt', 'iso'], ['kneeFlex', 'iso']]},
  pecho: {types: ['upper', 'full'], slots: [['fly', 'iso'], ['ipush', 'acc']]},
  espalda: {types: ['upper', 'full'], slots: [['hpull', 'acc'], ['vpull', 'acc']]},
  hombros: {types: ['upper', 'full'], slots: [['lateral', 'iso'], ['rear', 'iso']]},
  brazos: {types: ['upper', 'full'], slots: [['biceps', 'iso'], ['triceps', 'iso']]},
  abdomen: {types: ['upper', 'lower', 'full'], slots: [['core', 'iso'], ['coreStab', 'iso']]}
};

const SETS = {beg: {main: 3, acc: 3, iso: 2}, int: {main: 4, acc: 3, iso: 3}, adv: {main: 4, acc: 4, iso: 3}};
const REPS = {
  strength: {main: [4, 6, 180], acc: [6, 10, 120], iso: [10, 15, 75]},
  muscle: {main: [6, 10, 150], acc: [8, 12, 120], iso: [10, 15, 75]},
  fat: {main: [8, 12, 120], acc: [10, 15, 90], iso: [12, 15, 60]},
  recomp: {main: [6, 10, 150], acc: [8, 12, 105], iso: [10, 15, 75]},
  health: {main: [8, 12, 120], acc: [10, 15, 90], iso: [12, 15, 60]}
};
const CARDIO = {fat: {min: 20, every: 1}, recomp: {min: 15, every: 2}, health: {min: 15, every: 2}, muscle: {min: 0}, strength: {min: 0}};
const CARDIO_TEXT = {
  fat: 'Cada sesión cierra con 20 min de cardio suave. Suma 8.000–10.000 pasos al día.',
  recomp: 'Cardio suave al final de algunos días. Suma 7.000–9.000 pasos al día.',
  health: 'Cardio suave al final de algunos días y 150 min de actividad a la semana.',
  muscle: 'Cardio opcional: 10–20 min suaves 1–2 veces por semana ayudan a tu salud y recuperación.',
  strength: 'Cardio opcional: 10–20 min suaves 1–2 veces por semana, lejos de los días de pierna pesada.'
};
export const VOLUME_TARGET = {beg: [8, 12], int: [10, 16], adv: [12, 20]};

function context(p) {
  return {
    eq: EQUIP_SETS[p.equipment] || EQUIP_SETS.gym, place: p.equipment, level: p.level || 'beg', goal: p.goal || 'health',
    preferMachines: p.equipment === 'machines' || !!p.preferMachines, used: {}, excluded: new Set(p.excluded || [])
  };
}

function score(e, role, ctx) {
  let s = e.r;
  if (ctx.preferMachines && MACHINE_EQ.includes(e.eq)) s -= 3;
  if (ctx.preferMachines && (e.eq === 'mancuernas' || e.eq === 'barra')) s += 2;
  if (ctx.level === 'beg' && e.l > 0) s += 6;
  if (ctx.level === 'beg' && e.eq === 'barra') s += 3;
  if (role === 'main' && !e.c) s += 4;
  if (e.id === 'hi_muerto' && role !== 'main') s += 6;
  if (role === 'iso' && e.c) s += 1;
  if (e.t === 'bw' && (ctx.place === 'gym' || ctx.place === 'machines')) s += 2;
  if (e.eq === 'banda' && ctx.place === 'dumbbells') s += 1;
  s += (ctx.used[e.id] || 0) * (role === 'main' && ctx.goal === 'strength' ? 0.5 : 3);
  return s;
}

export function candidates(pat, ctx, role = 'acc', exclude = new Set()) {
  const pats = [pat, ...(PATTERN_FALLBACK[pat] || [])];
  for (const p of pats) {
    const list = allExercises()
      .filter(e => e.pat === p && !e.custom && ctx.eq.includes(e.eq) && !exclude.has(e.id) && !ctx.excluded.has(e.id) && !(ctx.level === 'beg' && e.l > 1))
      .map(e => ({e, s: score(e, role, ctx)}))
      .sort((a, b) => a.s - b.s)
      .map(x => x.e);
    if (list.length) return list;
  }
  return [];
}

function makeItem(ex, role, ctx, focus = false) {
  const lvl = ctx.level;
  let [lo, hi, rest] = REPS[ctx.goal][role];
  if (ctx.goal === 'strength' && lvl === 'beg' && role === 'main') { lo = 5; hi = 8; }
  if (ex.t === 'bw') {
    const bw = {main: [6, 12], acc: [8, 15], iso: [10, 20]}[role];
    [lo, hi] = bw; rest = Math.min(rest, 90);
  }
  if (ex.t === 't') { lo = 30; hi = 60; rest = 60; }
  if (ex.pat === 'core' && ex.t !== 't') { lo = Math.max(lo, 10); hi = Math.max(hi, 15); rest = 60; }
  let rir = role === 'iso' ? 1 : 2;
  if (lvl === 'beg') rir += 1;
  if (ctx.goal === 'health') rir = Math.min(3, rir + 1);
  return {id: uid(), ex: ex.id, role, sets: SETS[lvl][role], reps: [lo, hi], rir, rest, focus};
}

export function itemSeconds(item) {
  const ex = getEx(item.ex);
  if (!ex) return 0;
  if (ex.t === 'c') return (item.min || 15) * 60;
  const work = ex.t === 't' ? item.reps[1] : 35;
  return item.sets * (work + item.rest) + (item.role === 'main' ? 120 : 30);
}
export const dayMinutes = day => Math.max(5, Math.round(day.items.reduce((a, it) => a + itemSeconds(it), 0) / 60 / 5) * 5);

function fitDuration(items, minutes) {
  const target = minutes * 60 * 1.08;
  const total = () => items.reduce((a, it) => a + itemSeconds(it), 0);
  const strength = () => items.filter(i => i.role !== 'cardio').length;
  const lastIdx = fn => { for (let i = items.length - 1; i >= 0; i--) if (fn(items[i])) return i; return -1; };
  const steps = [
    () => { const c = items.find(i => i.role === 'cardio' && i.min > 10); if (c) { c.min -= 5; c.reps = [c.min, c.min]; return true; } },
    () => { const i = lastIdx(x => x.role === 'iso' && x.sets > 2); if (i >= 0) { items[i].sets--; return true; } },
    () => { const i = lastIdx(x => x.role === 'iso' && !x.focus); if (i >= 0 && strength() > 4) { items.splice(i, 1); return true; } },
    () => { const x = items.find(i => i.role === 'main' && i.sets > 3); if (x) { x.sets--; return true; } },
    () => { const x = items.find(i => i.role === 'acc' && i.sets > 2); if (x) { x.sets--; return true; } },
    () => { const i = lastIdx(x => x.role === 'iso'); if (i >= 0 && strength() > 4) { items.splice(i, 1); return true; } },
    () => { const i = lastIdx(x => x.role === 'acc'); if (i >= 0 && strength() > 3) { items.splice(i, 1); return true; } },
    () => { const i = lastIdx(x => x.role === 'cardio'); if (i >= 0) { items.splice(i, 1); return true; } },
    () => { const i = lastIdx(x => x.role === 'iso'); if (i >= 0 && strength() > 3) { items.splice(i, 1); return true; } }
  ];
  let guard = 0;
  while (total() > target && guard++ < 60) { if (!steps.some(f => f())) break; }
  if (total() < minutes * 60 * 0.75) items.filter(i => i.role === 'acc' || i.role === 'iso').forEach(i => { if (i.sets < 4) i.sets++; });
  return items;
}

export function generatePlan(p) {
  const days = Math.max(2, Math.min(6, p.days || 3));
  const split = splitFor(days, p.level);
  const ctx = context(p);
  const templates = split.keys.map(k => ({key: k, name: T[k][0], type: T[k][1], slots: T[k][2].map(s => ({pat: s[0], role: s[1], focus: false}))}));
  /* Músculos prioritarios: un ejercicio extra en hasta dos días compatibles */
  (p.focus || []).forEach(f => {
    const cfg = FOCUS_SLOTS[f]; if (!cfg) return;
    const fit = templates.filter(t => cfg.types.includes(t.type));
    cfg.slots.forEach((slot, i) => {
      if (!fit.length) return;
      for (let k = 0; k < fit.length; k++) {
        const t = fit[(i + k) % fit.length];
        if (t.slots.some(x => x.pat === slot[0])) continue;
        const coreAt = t.slots.findIndex(x => ['core', 'coreStab', 'lowback'].includes(x.pat));
        t.slots.splice(coreAt >= 0 ? coreAt : t.slots.length, 0, {pat: slot[0], role: slot[1], focus: true});
        return;
      }
    });
  });
  const cardioCfg = CARDIO[ctx.goal] || {min: 0};
  const cardioPool = (ctx.place === 'gym' || ctx.place === 'machines') ? ['cd_cinta', 'cd_bici', 'cd_eliptica'] : (ctx.level === 'beg' ? ['cd_caminata'] : ['cd_caminata', 'cd_cuerda', 'cd_trote']);
  const outDays = templates.map((t, di) => {
    const used = new Set();
    const items = [];
    t.slots.forEach(s => {
      const list = candidates(s.pat, ctx, s.role, used);
      const ex = list[0];
      if (!ex) return;
      used.add(ex.id);
      ctx.used[ex.id] = (ctx.used[ex.id] || 0) + 1;
      items.push(makeItem(ex, s.role, ctx, s.focus));
    });
    /* Ordenar: básicos, accesorios, aislamiento, core */
    const order = {main: 0, acc: 1, iso: 2};
    const isCore = it => ['core', 'coreStab', 'lowback'].includes(getEx(it.ex).pat);
    items.sort((a, b) => (isCore(a) - isCore(b)) || (order[a.role] - order[b.role]));
    if (cardioCfg.min && di % cardioCfg.every === 0) {
      items.push({id: uid(), ex: cardioPool[di % cardioPool.length], role: 'cardio', sets: 1, reps: [cardioCfg.min, cardioCfg.min], rir: 0, rest: 0, min: cardioCfg.min});
    }
    fitDuration(items, p.duration || 60);
    return {id: 'd' + (di + 1), key: t.key, name: t.name, items};
  });
  return {
    id: uid(), created: todayISO(), name: split.name, goal: ctx.goal, level: ctx.level,
    daysPerWeek: days, duration: p.duration || 60, days: outDays, cardio: CARDIO_TEXT[ctx.goal]
  };
}

/* Series semanales por músculo (directo = 1, indirecto = 0,5) */
export function weeklySets(program) {
  const c = {};
  (program ? program.days : []).forEach(d => d.items.forEach(it => {
    const ex = getEx(it.ex); if (!ex || ex.t === 'c') return;
    Object.entries(ex.m).forEach(([m, f]) => { c[m] = (c[m] || 0) + it.sets * f; });
  }));
  return c;
}

export function dayMuscles(day) {
  const c = {};
  day.items.forEach(it => {
    const ex = getEx(it.ex); if (!ex || ex.t === 'c') return;
    Object.entries(ex.m).forEach(([m, f]) => { if (f >= 1) c[m] = (c[m] || 0) + it.sets * f; });
  });
  return Object.keys(c).sort((a, b) => c[b] - c[a]).slice(0, 3).map(m => MUSCLES[m].n);
}

/* Alternativas para cambiar un ejercicio: mismo patrón primero, luego mismo músculo principal */
export function alternatives(exId, profile, {all = false} = {}) {
  const ex = getEx(exId); if (!ex) return [];
  const ctx = context(profile || {});
  if (all) ctx.eq = Object.keys({maquina: 1, discos: 1, polea: 1, smith: 1, barra: 1, mancuernas: 1, corporal: 1, banda: 1, cardio: 1});
  const same = candidates(ex.pat, ctx, 'acc', new Set([ex.id]));
  const prim = Object.keys(ex.m).find(k => ex.m[k] >= 1);
  const extra = allExercises().filter(e => e.id !== ex.id && !same.includes(e) && ctx.eq.includes(e.eq) && prim && e.m[prim] >= 1);
  return [...same, ...extra];
}

export function newItemFor(exId, profile, role = 'acc') {
  const ex = getEx(exId);
  const ctx = context(profile || {level: 'int', goal: 'health'});
  if (!ex) return null;
  if (ex.t === 'c') return {id: uid(), ex: exId, role: 'cardio', sets: 1, reps: [15, 15], rir: 0, rest: 0, min: 15};
  const r = role === 'main' || ex.c ? (role === 'iso' ? 'iso' : role) : 'iso';
  return makeItem(ex, r, ctx);
}
