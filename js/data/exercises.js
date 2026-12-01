/* Biblioteca de ejercicios: índice, músculos, equipo y patrones */
import {INFERIOR} from './ex-inferior.js';
import {SUPERIOR} from './ex-superior.js';

export const BASE = [...SUPERIOR, ...INFERIOR];

export const MUSCLES = {
  pecho: {n: 'Pecho', g: 'push'}, espalda: {n: 'Espalda', g: 'pull'}, hombros: {n: 'Hombros', g: 'push'},
  biceps: {n: 'Bíceps', g: 'pull'}, triceps: {n: 'Tríceps', g: 'push'}, cuadriceps: {n: 'Cuádriceps', g: 'legs'},
  isquios: {n: 'Isquiotibiales', g: 'legs'}, gluteos: {n: 'Glúteos', g: 'legs'}, gemelos: {n: 'Gemelos', g: 'legs'},
  aductores: {n: 'Aductores', g: 'legs'}, abdomen: {n: 'Abdomen', g: 'core'}, lumbar: {n: 'Lumbar', g: 'core'}
};
export const MUSCLE_KEYS = Object.keys(MUSCLES);
/* Músculos grandes: se les exige volumen semanal objetivo */
export const MAJOR = ['pecho', 'espalda', 'hombros', 'cuadriceps', 'isquios', 'gluteos', 'biceps', 'triceps'];

export const GROUP_COLOR = {legs: '#4C8DFF', push: '#FF8A3D', pull: '#14B8A6', core: '#F43F5E', cardio: '#A78BFA'};

export const EQUIP = {
  maquina: 'Máquina', discos: 'Máquina de discos', polea: 'Polea', smith: 'Smith', barra: 'Barra',
  mancuernas: 'Mancuernas', corporal: 'Peso corporal', banda: 'Banda elástica', cardio: 'Cardio'
};
/* Equipo disponible según dónde entrena la persona */
export const EQUIP_SETS = {
  gym: ['maquina', 'discos', 'polea', 'smith', 'barra', 'mancuernas', 'corporal', 'cardio'],
  machines: ['maquina', 'discos', 'polea', 'smith', 'corporal', 'cardio'],
  dumbbells: ['mancuernas', 'corporal', 'banda', 'cardio'],
  home: ['corporal', 'banda', 'cardio']
};
export const MACHINE_EQ = ['maquina', 'discos', 'polea', 'smith'];
/* Equipos que se cargan con discos (calculadora de discos): peso de la barra o del carro */
export const PLATE_EQ = {barra: 'bar', discos: 0, smith: 0};

export const PATTERNS = {
  squat: 'Sentadilla y prensa', lunge: 'Zancadas', kneeExt: 'Extensión de rodilla', kneeFlex: 'Curl femoral',
  hinge: 'Bisagra de cadera', hipthrust: 'Empuje de cadera', abduct: 'Abducción', adduct: 'Aducción', calf: 'Gemelos',
  hpush: 'Press horizontal', ipush: 'Press inclinado', fly: 'Aperturas', vpush: 'Press vertical', lateral: 'Hombro lateral',
  rear: 'Hombro posterior', vpull: 'Tirón vertical', hpull: 'Remo', biceps: 'Bíceps', triceps: 'Tríceps',
  core: 'Abdomen', coreStab: 'Estabilidad del core', lowback: 'Lumbar', cardio: 'Cardio'
};
/* Si no hay ejercicio disponible para un patrón (por el equipo), se usa uno equivalente */
export const PATTERN_FALLBACK = {
  kneeExt: ['lunge', 'squat'], kneeFlex: ['hinge'], abduct: ['hipthrust'], adduct: ['lunge'], ipush: ['hpush'],
  fly: ['hpush'], rear: ['hpull'], lateral: ['vpush'], lowback: ['coreStab'], coreStab: ['core'], core: ['coreStab'],
  hipthrust: ['hinge'], lunge: ['squat'], vpull: ['hpull'], hpull: ['vpull']
};

/* Ejercicios personalizados (los registra el almacén al cargar) */
let CUSTOM = [];
let INDEX = {};
const reindex = () => { INDEX = {}; [...BASE, ...CUSTOM].forEach(e => { INDEX[e.id] = e; }); };
reindex();
export const setCustom = list => { CUSTOM = (list || []).map(c => ({c: false, l: 0, p: 'caminata', r: 9, t: 'w', a: false, s: [], e: '', f: '', ...c, custom: true})); reindex(); };
export const allExercises = () => [...BASE, ...CUSTOM];
export const getEx = id => INDEX[id] || null;
export const exName = id => (INDEX[id] ? INDEX[id].n : 'Ejercicio');

export const primaryMuscle = ex => {
  if (!ex || ex.eq === 'cardio') return null;
  const keys = Object.keys(ex.m || {});
  return keys.find(k => ex.m[k] >= 1) || keys[0] || null;
};
export const exGroup = ex => { const m = primaryMuscle(ex); return m ? MUSCLES[m].g : 'cardio'; };
export const exColor = ex => GROUP_COLOR[exGroup(ex)];
export const exMuscleText = ex => {
  if (!ex) return '';
  if (ex.eq === 'cardio') return 'Cardio';
  const ks = Object.keys(ex.m).sort((a, b) => ex.m[b] - ex.m[a]);
  return ks.slice(0, 2).map(k => MUSCLES[k].n).join(', ');
};
export const isTimed = ex => ex && (ex.t === 't' || ex.t === 'c');

/* Máquinas de la versión anterior → ejercicios de la biblioteca (migración del historial) */
export const LEGACY_MAP = {
  m01: 'sq_prensa_h', m02: 'ke_maquina', m03: 'kf_acostado', m04: 'kf_sentado', m05: 'ab_maquina', m06: 'ad_maquina',
  m07: 'ht_maquina', m08: 'ca_maquina', m09: 'sq_prensa45', m10: 'sq_hack', mBooty: 'lu_step',
  m20: 'hp_maquina', mArtPress: 'hp_discos', m21: 'rd_maquina', m22: 'vl_jalon', m23: 'hr_maquina', mArtRow: 'hr_discos', m24: 'fl_pecdeck',
  m40: 'co_maquina', m41: 'co_maquina', m42: 'lb_extension', m50: 'vp_maquina', m51: 'tr_maquina', mBic: 'bi_maquina',
  pLat: 'lr_polea', pTri: 'tr_polea', pFace: 'rd_facepull', pCrunch: 'co_polea',
  dGoblet: 'sq_goblet', dRDL: 'hi_rumano_m', dPress: 'hp_banca_m', dRow: 'hr_mancuerna', dShoulder: 'vp_mancuernas',
  dLateral: 'lr_mancuernas', dCurl: 'bi_mancuernas', dTri: 'tr_nuca', dCalf: 'ca_mancuerna', dLunge: 'lu_zancada_m', dHipThrust: 'ht_mancuerna',
  cBici: 'cd_bici', cEliptica: 'cd_eliptica', cCinta: 'cd_cinta', cCaminata: 'cd_caminata'
};
