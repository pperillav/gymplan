/* Movimientos de pierna, cadera, core y cardio (poses de inicio y final; el motor interpola) */
import {add, dir, GROUND, L, EL} from './rig.js';
import * as E from './props.js';

const AT = [115, 176];
export const ST = o => ({anchor: 'ankle', at: AT, sk: 0, th: 0, tl: 180, ua: 6, fa: 10, ...o});
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
/* Almohadilla a lo largo de un segmento, desplazada hacia la espalda */
export const backPad = (J, off = 11, len = 56) => E.padAt(add(mid(J.H, J.S), J.nf, -off), len, 8, ang(J.H, J.S));
export const hipOf = (S, tl) => add(S, dir(tl), -(L.tl + L.tu));
const bar = J => E.plate(J.Wr);
const dbs = J => E.db(J.Wr2) + E.db(J.Wr);

/* ---------- Sentadillas y prensas ---------- */
export function squat(load = 'bar') {
  const onBack = load === 'bar' || load === 'smith';
  const arms = onBack ? {rel: true, ua: -35, fa: 165} : load === 'goblet' ? {rel: true, ua: 12, fa: 168} : null;
  const a = ST(arms || {ua: 8, fa: 12});
  const b = ST({sk: load === 'smith' ? -18 : -33, th: 82, tl: load === 'bar' ? 143 : load === 'smith' ? 162 : 154, ...(arms || {ua: 96, fa: 92})});
  return {a, b, props: J => ({back: load === 'smith' ? E.smith(106) : '', front: onBack ? bar(J) : load === 'goblet' ? E.db(J.Wr, 6.5) : ''})};
}
export function hackSquat() {
  const A = [158, 166], r = [-0.55, -0.83];
  const a = {anchor: 'ankle', at: A, hip: add(A, r, 79), tl: -146.5, ft: 78, rel: true, ua: 16, fa: 160};
  const b = {...a, hip: add(add(A, r, 44), [5, 4])};
  return {a, b, props: J => ({
    back: E.beam([196, GROUND - 2], [70, 8], 5) + E.base(190, 34) + backPad(J, 12, 60) + E.roller(add(J.S, J.uT, 2), 6),
    front: E.padAt(add(add(A, dir(78), 6), dir(-12), 9), 40, 6, 90 - 78) + E.post(178, 150, GROUND, 5)
  })};
}
export function legPress(kind = '45', calf = false) {
  const flat = kind === 'h', H = flat ? [92, 130] : [90, 126], r = flat ? [1, -0.05] : [0.62, -0.78];
  const ft = flat ? 182 : -142, tl = flat ? 198 : -130;
  const near = calf ? 77 : 47, far = 77;
  const a = {anchor: 'hip', at: H, tl, ankle: add(H, r, near), ft, hand: [H[0] + 12, H[1] + 4]};
  const b = {...a, ankle: add(H, r, far)};
  if (calf) { a.ft = ft + 22; b.ft = ft - 18; }
  return {a, b, props: (J, k) => {
    const plateC = add(add(J.A, dir(J.ft), 5), dir(J.ft - 90), 9);
    const pr = [-r[1], r[0]], sled = add(plateC, r, 7);
    const rail = flat ? E.beam([150, GROUND - 3], [222, GROUND - 3], 6) + E.post(214, 100, GROUND, 6)
      : E.beam(add(add(H, r, 26), pr, -22), add(add(H, r, 132), pr, -22), 6) + E.post(add(H, r, 26)[0] + 18, add(H, r, 26)[1] + 20, GROUND, 6) + E.base(add(H, r, 26)[0] + 18, 34);
    return {back: rail + backPad(J, 11, flat ? 52 : 60) + E.pad(H[0] - 16, H[1] + 7, 32, 7) + E.post(H[0], H[1] + 14, GROUND, 6) + E.base(H[0], 36),
      front: E.padAt(sled, 46, 10, 90 - J.ft) + E.padAt(plateC, 44, 6, 90 - J.ft) + (flat ? '' : E.plate(add(add(sled, r, 10), pr, -8), 12))};
  }};
}

/* ---------- Zancadas y subidas ---------- */
export function lunge(kind = 'db') {
  const F = [148, 176], bench = kind === 'bulgara', smithBar = kind === 'smith';
  const rear = bench ? {ankle2: [62, 140], ft2: -98} : {ankle2: [84, 170], ft2: 42};
  const arms = smithBar ? {rel: true, ua: -35, fa: 165} : kind === 'bw' ? {ua: -30, fa: 160} : {ua: 3, fa: 3};
  const a = {anchor: 'ankle', at: F, hip: [bench ? 120 : 117, 98], tl: 182, ...rear, ...arms};
  const b = {...a, hip: [bench ? 114 : 113, 132], tl: 176};
  return {a, b, props: J => ({
    back: (bench ? E.bench(30, 76, 140) : '') + (smithBar ? E.smith(104) : ''),
    front: smithBar ? bar(J) : kind === 'bw' ? '' : dbs(J)
  })};
}
export function stepUp() {
  const top = 146, A = [152, top - 6];
  const a = {anchor: 'ankle', at: A, hip: [123, 106], ankle2: [104, 176], ft2: 90, tl: 172, ua: 3, fa: 3};
  const b = {...a, hip: [148, 66], ankle2: [150, 122], ft2: 115, tl: 180};
  return {a, b, props: J => ({back: E.box(128, top, 56, GROUND - top), front: dbs(J)})};
}

/* ---------- Extensión y curl de rodilla ---------- */
export function legExtension() {
  const H = [96, 126];
  const a = {anchor: 'hip', at: H, tl: 194, th: 88, sk: 4, hand: [H[0] + 12, H[1] + 8]};
  const b = {...a, sk: 84};
  return {a, b, props: (J, k) => {
    const u = dir(a.sk + (b.sk - a.sk) * k), padC = add(add(J.K, u, 33), [u[1], -u[0]], 10);
    return {back: backPad(J, 11, 50) + E.seat(H[0] - 14, H[1] + 7, 40) + E.stack(44, k), front: E.lever(J.K, padC, 3.5) + E.roller(padC, 6)};
  }};
}
export function legCurl(kind = 'seated') {
  if (kind === 'seated') {
    const H = [96, 120];
    const a = {anchor: 'hip', at: H, tl: 196, th: 88, sk: 84, hand: [H[0] + 14, H[1] + 8]};
    const b = {...a, sk: -14};
    return {a, b, props: (J, k) => {
      const u = dir(a.sk + (b.sk - a.sk) * k), padC = add(add(J.K, u, 33), [-u[1], u[0]], 10);
      const thu = dir(88), thP = add(add(H, thu, 33), [thu[1], -thu[0]], 12);
      return {back: backPad(J, 11, 50) + E.seat(H[0] - 14, H[1] + 7, 40) + E.stack(40, k), front: E.lever(J.K, padC, 3.5) + E.roller(padC, 6) + E.padAt(thP, 22, 7, -2)};
    }};
  }
  if (kind === 'slide') {
    const S = [66, 168];
    const a = {anchor: 'shoulder', at: S, tl: -70, ankle: [186, 172], ft: 182, ua: 92, fa: 92};
    const b = {...a, tl: -62, ankle: [140, 172]};
    return {a, b, props: J => ({back: E.mat(30, 210), front: EL([J.A[0] + 2, J.A[1] + 6], 6, 2.4, 0, 'var(--a-band)')})};
  }
  const H = [116, 124];
  const a = {anchor: 'hip', at: H, tl: 90, th: -90, sk: -90, hd: 104, hand: [178, 140], eb: -1};
  const b = {...a, sk: 150};
  return {a, b, props: (J, k) => {
    const u = dir(a.sk + (b.sk - a.sk) * k), padC = add(add(J.K, u, 33), [-u[1], u[0]], 10);
    return {back: E.bench(44, 194, 133), front: kind === 'db' ? E.db(add(J.A, [-u[1], u[0]], 7), 6) : E.lever(J.K, padC, 3.5) + E.roller(padC, 6)};
  }};
}

/* ---------- Bisagra de cadera ---------- */
export function hinge(kind = 'rdl') {
  const standing = ST({ua: 2, fa: 2});
  const deep = {sk: -6, th: 20, tl: 104, ua: 2, fa: 2};
  let a = standing, b = ST(deep);
  if (kind === 'deadlift') { a = ST({sk: -15, th: 58, tl: 112, ua: 2, fa: 2}); b = standing; }
  if (kind === 'single') b = ST({...deep, sk: -4, th: 12, tl: 96, th2: -78, sk2: -82, ft2: 8});
  if (kind === 'single') a = {...a, th2: -4, sk2: -2, ft2: 90};
  if (kind === 'pull') { a = ST({sk: -10, th: 30, tl: 112, ua: 3, fa: 3}); b = ST({ua: 22, fa: 30}); }
  return {a, b, props: J => {
    if (kind === 'pull') return {back: E.tower(34, 166), front: E.cable([34, 166], J.Wr) + E.handle(J.Wr)};
    return {back: kind === 'smith' ? E.smith(J.Wr[0] - 2) : '', front: kind === 'db' || kind === 'single' ? dbs(J) : bar(J)};
  }};
}

/* ---------- Empuje de cadera ---------- */
export function hipThrust(load = 'bar') {
  const bridge = load === 'bridge', S = bridge ? [70, 168] : [86, 134];
  const tA = bridge ? -86 : -121, tB = bridge ? -64 : -89, ank = bridge ? [172, 176] : [182, 176];
  const barAt = tl => { const H = hipOf(S, tl), u = dir(tl); return add(H, [-u[1], u[0]], 13); };
  const arms = t => bridge ? {ua: 94, fa: 92} : {hand: barAt(t)};
  const a = {anchor: 'shoulder', at: S, tl: tA, ankle: ank, ...arms(tA)};
  const b = {...a, tl: tB, ...arms(tB)};
  return {a, b, props: J => {
    const at = add(J.H, J.nf, load === 'machine' ? 11 : 13);
    return {back: bridge ? E.mat(30, 210) : E.bench(36, 92, 141) + (load === 'machine' ? E.post(206, 150, GROUND, 6) + E.base(206, 30) : ''),
      front: load === 'bar' ? E.plate(at) : load === 'db' ? E.db(at, 7) : load === 'machine' ? E.lever([206, 150], at, 4) + E.roller(at, 7) : ''};
  }};
}

/* ---------- Abducción y aducción (vista frontal, sentado) ---------- */
export function hipMachine(adduct = false, band = false) {
  const out = 56, inn = 86, py = 128;
  const a = {view: 'front', py, labd: 90, lfwd: adduct ? out : inn, abd: 22, fwd: 40};
  const b = {...a, lfwd: adduct ? inn : out};
  return {a, b, props: (J, k) => {
    const [l, r] = J.legs;
    if (band) return {back: E.pad(J.cx - 34, py + 4, 68, 8) + E.post(J.cx - 26, py + 12, GROUND, 4) + E.post(J.cx + 26, py + 12, GROUND, 4), front: E.band([l.K[0] - 1, l.K[1] - 6], [r.K[0] + 1, r.K[1] - 6], 0)};
    const off = adduct ? 7 : -7;
    return {back: E.pad(J.cx - 30, py - 62, 60, 58) + E.pad(J.cx - 28, py + 4, 56, 8) + E.post(J.cx, py + 12, GROUND, 8) + E.base(J.cx, 60),
      front: E.padAt([l.K[0] + off, l.K[1] + 4], 7, 22, 0) + E.padAt([r.K[0] - off, r.K[1] + 4], 7, 22, 0)};
  }};
}

/* ---------- Gemelos ---------- */
export function calfRaise(kind = 'machine') {
  const a = {anchor: 'toe', at: [131, 171], ft: 106, sk: 0, th: 0, tl: 180, ua: kind === 'machine' ? -20 : 4, fa: kind === 'machine' ? 160 : 6, rel: kind === 'machine'};
  const b = {...a, ft: 60};
  return {a, b, props: J => ({
    back: E.step(112, 44, 11) + (kind === 'machine' ? E.post(86, 8, GROUND, 7) + E.base(86, 30) + E.beam([86, J.S[1] - 6], [J.S[0] + 4, J.S[1] - 6], 4) : ''),
    front: kind === 'machine' ? E.roller(add(J.S, [3, -4]), 5.5) : kind === 'db' ? dbs(J) : ''
  })};
}

/* ---------- Core ---------- */
export function crunch(kind = 'floor') {
  if (kind === 'machine') {
    const H = [100, 128];
    const a = {anchor: 'hip', at: H, tl: 180, tu: 182, th: 88, sk: 6, rel: true, ua: 168, fa: 140};
    const b = {...a, tl: 158, tu: 120};
    return {a, b, props: (J, k) => ({back: E.seat(H[0] - 14, H[1] + 7, 38) + E.stack(44, k), front: E.handle(J.Wr) + E.lever([J.Wr[0] - 20, J.Wr[1] + 30], J.Wr, 3)})};
  }
  if (kind === 'cable') {
    const K = [118, 174];
    const a = {anchor: 'knee', at: K, th: 0, sk: -90, ft: -100, tl: 172, tu: 170, rel: true, ua: 172, fa: -12};
    const b = {...a, tl: 138, tu: 78};
    return {a, b, props: J => ({back: E.tower(178, 10), front: E.cable([178, 10], J.Wr) + E.mat(60, 140)})};
  }
  if (kind === 'legs') {
    const S = [80, 172];
    const a = {anchor: 'shoulder', at: S, tl: -90, th: 92, sk: 92, ft: 182, ua: 92, fa: 96};
    const b = {...a, th: 178, sk: 176, ft: 92};
    return {a, b, props: () => ({back: E.mat(40, 210)})};
  }
  const Hh = [124, 168];
  const a = {anchor: 'hip', at: Hh, tl: -90, tu: -92, ankle: [174, 176], ft: 90, rel: true, ua: 40, fa: 150};
  const b = {...a, tu: -124};
  return {a, b, props: () => ({back: E.mat(56, 196)})};
}
export function plank() {
  const a = {anchor: 'toe', at: [48, 181], ft: 8, th: -81.5, sk: -81.5, tl: 98.5, ua: 2, fa: 90, hd: 112};
  const b = {...a, th: -80.5, sk: -80.5, tl: 99.5};
  return {a, b, props: () => ({back: E.mat(30, 226)})};
}
export function pallof() {
  const a = ST({tl: 180, hand: [138, 74], ua: 0});
  const b = {...a, hand: [170, 74]};
  return {a, b, props: J => ({back: E.tower(76, 74) + E.cable([76, 74], J.Wr), front: E.handle(J.Wr, 6)})};
}
export function deadBug() {
  const S = [82, 172];
  const a = {anchor: 'shoulder', at: S, tl: -90, th: 180, sk: 90, ft: 180, ua: 180, fa: 180, ua2: 180, fa2: 180, th2: 180, sk2: 90, ft2: 180};
  const b = {...a, th: 96, sk: 93, ua2: -84, fa2: -86};
  return {a, b, props: () => ({back: E.mat(40, 210)})};
}
export function backExt(floor = false) {
  if (floor) {
    const H = [118, 170];
    const a = {anchor: 'hip', at: H, tl: 92, th: -92, sk: -92, ft: 0, ua: 96, fa: 96, hd: 100};
    const b = {...a, tl: 106, th: -103, sk: -103, ua: 116, fa: 116, hd: 118};
    return {a, b, props: () => ({back: E.mat(30, 226)})};
  }
  const A = [62, 166];
  const a = {anchor: 'ankle', at: A, sk: -45, th: -45, ft: 45, tl: 18, rel: true, ua: 20, fa: 150};
  const b = {...a, tl: 132};
  return {a, b, props: J => ({
    back: E.beam([40, GROUND], [150, 96], 6) + E.base(48, 30),
    front: E.padAt(add(J.H, dir(45), 10), 24, 8, -45) + E.roller(add(A, [8, 7]), 5)
  })};
}

/* ---------- Cardio (ciclos) ---------- */
const TAU = Math.PI * 2;
function gait(t, run = false) {
  const f = t * TAU, A = run ? 30 : 21;
  const leg = ph => { const s = Math.sin(ph), th = A * s, swing = Math.max(0, Math.cos(ph - 0.5)); return {th, sk: th - (run ? 70 : 42) * swing * swing - 4}; };
  const n = leg(f), fr = leg(f + Math.PI);
  return {anchor: 'hip', at: [116, (run ? 98 : 95) + (run ? 3 : 1.5) * Math.cos(2 * f)], tl: run ? 172 : 178, th: n.th, sk: n.sk, th2: fr.th, sk2: fr.sk,
    ft: 90 + n.sk * 0.3, ft2: 90 + fr.sk * 0.3, ua: -18 * Math.sin(f) * (run ? 1.4 : 1), fa: -18 * Math.sin(f) * (run ? 1.4 : 1) + (run ? 95 : 22),
    ua2: 18 * Math.sin(f) * (run ? 1.4 : 1), fa2: 18 * Math.sin(f) * (run ? 1.4 : 1) + (run ? 95 : 22)};
}
export const walk = (kind = 'treadmill') => ({cycle: true, period: kind === 'run' ? 900 : 1300, at: t => gait(t, kind === 'run'),
  props: (J, k, t) => ({back: kind === 'treadmill' ? E.treadmill(t) : E.walkway(t)})});
export const bikeMove = () => ({cycle: true, period: 1100, at: t => {
  const c = [140, 150], an = t * 360;
  return {anchor: 'hip', at: [98, 100], tl: 156, hand: [156, 84], ankle: add(add(c, dir(an), 13), [0, -6]), ankle2: add(add(c, dir(an + 180), 13), [0, -6]), kb: 1, kb2: 1};
}, props: (J, k, t) => ({back: E.bike([140, 150], t * 360)})});
export const elliptical = () => ({cycle: true, period: 1400, at: t => {
  const f = t * TAU;
  return {anchor: 'hip', at: [112, 86 + Math.cos(2 * f)], tl: 176, ankle: [124 + 17 * Math.cos(f), 160 + 5 * Math.sin(f)], ankle2: [124 - 17 * Math.cos(f), 160 - 5 * Math.sin(f)],
    hand: [150 + 9 * Math.sin(f), 82], hand2: [150 - 9 * Math.sin(f), 82]};
}, props: () => ({back: E.beam([84, GROUND - 3], [200, GROUND - 3], 6) + E.beam([190, GROUND], [182, 60], 6) + E.base(190, 30)})});
export function rowerMove() {
  const a = {anchor: 'hip', at: [128, 160], tl: 152, ankle: [176, 158], ft: 150, hand: [178, 138]};
  const b = {...a, at: [88, 160], tl: 200, hand: [124, 130]};
  return {a, b, props: (J, k) => ({back: E.rower(J.H[0]), front: E.cable([196, 152], J.Wr) + E.handle(J.Wr, 9)})};
}
export const stairsMove = () => ({cycle: true, period: 1500, at: t => {
  const f = t * TAU, up = s => Math.max(0, Math.sin(s));
  return {anchor: 'hip', at: [112, 92], tl: 170, th: 20 + 40 * up(f), sk: 10 + 25 * up(f) - 20 * up(f), th2: 20 + 40 * up(f + Math.PI), sk2: -10 + 5 * up(f + Math.PI), hand: [152, 82]};
}, props: (J, k, t) => ({back: E.stairs(t)})});
export const jumpRope = () => ({cycle: true, period: 700, at: t => {
  const f = t * TAU, hop = 5 * Math.abs(Math.sin(f));
  return {anchor: 'toe', at: [131, 182 - hop], ft: 70, sk: -4, th: 4, tl: 180, ua: 14, fa: 80 + 20 * Math.sin(f)};
}, props: (J, k, t) => ({back: E.rope(J.Wr2, J.Wr, t)})});
