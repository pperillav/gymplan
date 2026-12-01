/* Animación de cada ejercicio: elige el movimiento y genera cada cuadro en SVG */
import {solveSide, drawSide, solveFront, drawFront} from './rig.js';
import {floor, shadow} from './props.js';
import * as Lo from './moves-lower.js';
import * as Up from './moves-upper.js';
import {getEx, BASE} from '../data/exercises.js';

const MAP = {
  sq_barra: () => Lo.squat('bar'), sq_hack: () => Lo.hackSquat(), sq_prensa45: () => Lo.legPress('45'), sq_prensa_h: () => Lo.legPress('h'),
  sq_smith: () => Lo.squat('smith'), sq_goblet: () => Lo.squat('goblet'), sq_corporal: () => Lo.squat('bw'),
  lu_bulgara: () => Lo.lunge('bulgara'), lu_zancada_m: () => Lo.lunge('db'), lu_smith: () => Lo.lunge('smith'), lu_step: () => Lo.stepUp(), lu_zancada: () => Lo.lunge('bw'),
  ke_maquina: () => Lo.legExtension(),
  kf_sentado: () => Lo.legCurl('seated'), kf_acostado: () => Lo.legCurl('lying'), kf_mancuerna: () => Lo.legCurl('db'), kf_deslizante: () => Lo.legCurl('slide'),
  hi_muerto: () => Lo.hinge('deadlift'), hi_rumano: () => Lo.hinge('rdl'), hi_rumano_m: () => Lo.hinge('db'), hi_pullthrough: () => Lo.hinge('pull'),
  hi_smith_rdl: () => Lo.hinge('smith'), hi_1pierna: () => Lo.hinge('single'),
  ht_maquina: () => Lo.hipThrust('machine'), ht_barra: () => Lo.hipThrust('bar'), ht_mancuerna: () => Lo.hipThrust('db'), ht_puente: () => Lo.hipThrust('bridge'),
  ab_maquina: () => Lo.hipMachine(false), ab_banda: () => Lo.hipMachine(false, true), ad_maquina: () => Lo.hipMachine(true),
  ca_maquina: () => Lo.calfRaise('machine'), ca_prensa: () => Lo.legPress('45', true), ca_mancuerna: () => Lo.calfRaise('db'), ca_corporal: () => Lo.calfRaise('bw'),
  co_maquina: () => Lo.crunch('machine'), co_polea: () => Lo.crunch('cable'), co_piernas: () => Lo.crunch('legs'), co_crunch: () => Lo.crunch('floor'),
  cs_plancha: () => Lo.plank(), cs_pallof: () => Lo.pallof(), cs_deadbug: () => Lo.deadBug(),
  lb_extension: () => Lo.backExt(), lb_superman: () => Lo.backExt(true),
  cd_cinta: () => Lo.walk('treadmill'), cd_bici: () => Lo.bikeMove(), cd_eliptica: () => Lo.elliptical(), cd_remo: () => Lo.rowerMove(),
  cd_escaladora: () => Lo.stairsMove(), cd_caminata: () => Lo.walk('outdoor'), cd_trote: () => Lo.walk('run'), cd_cuerda: () => Lo.jumpRope(),
  hp_banca: () => Up.benchPress('bar'), hp_banca_m: () => Up.benchPress('db'), hp_maquina: () => Up.chestPress(), hp_discos: () => Up.chestPress(true),
  hp_smith: () => Up.benchPress('smith'), hp_flexiones: () => Up.pushUp(), hp_fondos: () => Up.dips(),
  ip_mancuernas: () => Up.benchPress('db', true), ip_maquina: () => Up.chestPress(false, true), ip_barra: () => Up.benchPress('bar', true),
  ip_smith: () => Up.benchPress('smith', true), ip_flexiones: () => Up.pushUp('decline'),
  fl_pecdeck: () => Up.fly('pecdeck'), fl_polea: () => Up.fly('cable'), fl_mancuernas: () => Up.fly('db'), fl_banda: () => Up.fly('band'),
  vp_mancuernas: () => Up.shoulderPress('db'), vp_maquina: () => Up.shoulderPress('machine'), vp_barra: () => Up.shoulderPress('bar'),
  vp_smith: () => Up.shoulderPress('smith'), vp_pica: () => Up.shoulderPress('pike'), vp_banda: () => Up.shoulderPress('band'),
  lr_mancuernas: () => Up.lateralRaise('db'), lr_polea: () => Up.lateralRaise('cable'), lr_maquina: () => Up.lateralRaise('machine'), lr_banda: () => Up.lateralRaise('band'),
  rd_maquina: () => Up.rearDelt('machine'), rd_facepull: () => Up.rearDelt('facepull'), rd_mancuernas: () => Up.rearDelt('db'), rd_banda: () => Up.rearDelt('band'),
  vl_jalon: () => Up.pulldown('wide'), vl_jalon_cerrado: () => Up.pulldown('close'), vl_asistidas: () => Up.pulldown('assist'),
  vl_dominadas: () => Up.pulldown('pullup'), vl_banda: () => Up.pulldown('band'),
  hr_polea: () => Up.row('cable'), hr_mancuerna: () => Up.row('db'), hr_maquina: () => Up.row('machine'), hr_barra: () => Up.row('bar'),
  hr_discos: () => Up.row('plates'), hr_invertido: () => Up.row('inverted'), hr_banda: () => Up.row('band'),
  bi_maquina: () => Up.curl('machine'), bi_mancuernas: () => Up.curl('db'), bi_polea: () => Up.curl('cable'), bi_martillo: () => Up.curl('db'),
  bi_barra: () => Up.curl('bar'), bi_banda: () => Up.curl('band'),
  tr_polea: () => Up.triceps('cable'), tr_maquina: () => Up.triceps('machine'), tr_nuca: () => Up.triceps('overhead'), tr_frances: () => Up.triceps('skull'),
  tr_fondos_banco: () => Up.dips(true), tr_cerradas: () => Up.pushUp('close'), tr_banda: () => Up.triceps('band')
};
export const ANIM_IDS = Object.keys(MAP);

const cache = new Map();
export function moveFor(id) {
  if (cache.has(id)) return cache.get(id);
  let f = MAP[id];
  if (!f) {
    const ex = getEx(id);
    const ref = ex && (BASE.find(e => e.pat === ex.pat && e.eq === ex.eq) || BASE.find(e => e.pat === ex.pat));
    f = ref && MAP[ref.id];
  }
  let mv = null;
  try { mv = f ? f() : null; } catch (e) { console.error(e); }
  cache.set(id, mv);
  return mv;
}
export const periodOf = id => (moveFor(id) && moveFor(id).period) || 3200;

const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * x);
/* 0 → 1 → 0 con pausas en los extremos: fase concéntrica, pausa, excéntrica más lenta */
export function phase(t) {
  if (t < 0.08) return 0;
  if (t < 0.42) return ease((t - 0.08) / 0.34);
  if (t < 0.54) return 1;
  if (t < 0.94) return ease(1 - (t - 0.54) / 0.4);
  return 0;
}
function lerpPose(a, b, k) {
  const o = {};
  for (const key in a) {
    const x = a[key], y = b[key];
    if (typeof x === 'number' && typeof y === 'number') o[key] = x + (y - x) * k;
    else if (Array.isArray(x) && Array.isArray(y)) o[key] = [x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k];
    else o[key] = x;
  }
  for (const key in b) if (!(key in o)) o[key] = b[key];
  return o;
}
/* Cuadro t (0–1) del ciclo; m = músculos del ejercicio {pecho: 1, triceps: .5} */
export function frameSVG(id, t, m = {}, bare = false) {
  const mv = moveFor(id);
  if (!mv) return '';
  const k = mv.cycle ? 0.5 + 0.5 * Math.sin(t * Math.PI * 2) : phase(t);
  const pose = mv.cycle ? mv.at(t) : lerpPose(mv.a, mv.b, k);
  const front = pose.view === 'front' || pose.view === 'back';
  const J = front ? solveFront(pose) : solveSide(pose);
  const body = front ? drawFront(J, m, k) : drawSide(J, m, k, {farArmFront: !!pose.farArmFront});
  const pr = mv.props ? mv.props(J, k, t) : {};
  const inner = (pr.back || '') + body + (pr.front || '');
  if (pose.top) return `<g transform="rotate(-90 120 92)">${inner}</g>`;
  return bare ? inner : floor() + shadow(front ? J.cx : J.H[0], front ? 56 : 74) + inner;
}
export const VIEWBOX = '0 -14 240 214';
