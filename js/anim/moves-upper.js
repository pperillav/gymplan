/* Movimientos de tren superior: presses, aperturas, hombro, jalones, remos, bíceps y tríceps */
import {add, dir, GROUND, solveSide} from './rig.js';
import * as E from './props.js';
import {ST, backPad} from './moves-lower.js';

const plate = J => E.plate(J.Wr);
const dbs = J => E.db(J.Wr2) + E.db(J.Wr);
const handAt = p => solveSide(p).Wr;

/* ---------- Press horizontal e inclinado ---------- */
const SUP = {anchor: 'shoulder', at: [96, 122], tl: -90, ankle: [182, 176]};
export function benchPress(load = 'bar', incline = false) {
  const base = incline ? {anchor: 'hip', at: [140, 142], tl: -124, ankle: [180, 176]} : SUP;
  const top = incline ? [104, 58] : [100, 68], low = incline ? [114, 98] : [108, 104];
  const a = {...base, hand: top}, b = {...base, hand: low};
  return {a, b, props: J => ({
    back: (incline ? backPad(J, 10, 58) + E.pad(J.H[0] - 18, J.H[1] + 9, 34, 7) + E.post(J.H[0], J.H[1] + 16, GROUND, 5) + E.base(J.H[0], 40) : E.bench(56, 164, 131))
      + (load === 'smith' ? E.smith(top[0] + 2) : load === 'bar' ? E.rack(incline ? 84 : 70) : ''),
    front: load === 'db' ? dbs(J) : plate(J)
  })};
}
export function chestPress(plates = false, incline = false) {
  const H = [92, 128];
  const a = {anchor: 'hip', at: H, tl: 188, th: 84, sk: 6, hand: incline ? [118, 72] : [122, 84]};
  const b = {...a, hand: incline ? [150, 44] : [160, 86]};
  return {a, b, props: (J, k) => {
    const pivot = incline ? [190, 100] : [122, 4];
    return {back: backPad(J, 11, 54) + E.seat(H[0] - 16, H[1] + 7, 40) + (plates ? '' : E.stack(40, k)),
      front: E.lever(pivot, J.Wr, 4) + E.handle(J.Wr) + (plates ? E.plate(add(pivot, [J.Wr[0] - pivot[0], J.Wr[1] - pivot[1]], 0.62), 12) : '')};
  }};
}
export function pushUp(kind = 'floor') {
  const dec = kind === 'decline';
  const toe = dec ? [46, 147] : [52, 181];
  const body = (beta, hand) => ({anchor: 'toe', at: toe, ft: dec ? -10 : 8, th: -90 + beta, sk: -90 + beta, tl: 90 + beta, hd: 96 + beta, hand, eb: -1});
  const a = body(dec ? -12 : 21, [176, 177]), b = body(dec ? -24 : 7, [176, 177]);
  return {a, b, props: () => ({back: dec ? E.box(20, 150, 46, GROUND - 150) : E.mat(30, 226)})};
}
export function dips(bench = false) {
  if (bench) {
    const a = {anchor: 'wrist', at: [100, 138], ua: 2, fa: 0, tl: 182, ankle: [200, 176], ft: 180};
    const b = {...a, ua: -80, fa: 18, tl: 180};
    return {a, b, props: () => ({back: E.bench(54, 104, 141)})};
  }
  const a = {anchor: 'wrist', at: [124, 76], ua: 2, fa: 2, tl: 176, th: 18, sk: -60, ft: 30};
  const b = {...a, ua: -96, fa: 28, tl: 160, th: 30, sk: -56};
  return {a, b, props: () => ({back: E.beam([78, 80], [176, 80], 5) + E.post(86, 80, GROUND, 6) + E.post(168, 80, GROUND, 6) + E.base(86, 26) + E.base(168, 26)})};
}

/* ---------- Aperturas (vista frontal o cenital) ---------- */
export function fly(kind = 'pecdeck') {
  if (kind === 'pecdeck') {
    const a = {view: 'front', py: 128, labd: 90, lfwd: 86, abd: 90, fwd: 0, eabd: 180, efwd: 0};
    const b = {...a, fwd: 76};
    return {a, b, props: J => ({back: E.pad(J.cx - 26, J.py - 64, 52, 60) + E.pad(J.cx - 28, J.py + 4, 56, 8) + E.post(J.cx, J.py + 12, GROUND, 8) + E.base(J.cx, 60),
      front: J.arms.map(x => E.padAt([(x.E[0] + x.Wr[0]) / 2, (x.E[1] + x.Wr[1]) / 2], 7, 24, 0)).join('')})};
  }
  if (kind === 'db') {
    const a = {view: 'front', top: true, py: 112, abd: 92, fwd: 2, eabd: 98, efwd: 2};
    const b = {...a, fwd: 82, efwd: 88};
    return {a, b, props: J => ({back: E.pad(J.cx - 15, J.py - 74, 30, 92), front: J.arms.map(x => E.db(x.Wr, 6.5)).join('')})};
  }
  const high = kind === 'cable';
  const a = {view: 'front', abd: high ? 112 : 90, fwd: 4, eabd: high ? 100 : 86, efwd: 6};
  const b = {...a, abd: high ? 62 : 84, fwd: 78, eabd: high ? 58 : 84, efwd: 84};
  return {a, b, props: J => {
    if (!high) return {back: J.arms.map(x => E.band(x.S, x.Wr, 2)).join('')};
    return {back: E.tower(22, 24) + E.tower(218, 24), front: E.cable([22, 24], J.arms[0].Wr) + E.cable([218, 24], J.arms[1].Wr)};
  }};
}

/* ---------- Press de hombro ---------- */
export function shoulderPress(kind = 'db') {
  const standing = kind === 'bar' || kind === 'band';
  const pose = standing ? ST({tl: 180}) : {anchor: 'hip', at: [110, 132], tl: 182, th: 86, sk: 4};
  const lo = standing ? [126, 46] : [124, 76], hi = standing ? [117, -6] : [115, 24];
  const a = {...pose, hand: lo}, b = {...pose, hand: hi};
  if (kind === 'pike') {
    const p = {anchor: 'hip', at: [104, 96], th: -36, sk: -36, ft: 0, tl: 42, hd: 50, hand: [156, 177], eb: -1};
    return {a: p, b: {...p, tl: 22, hd: 26}, props: () => ({back: E.mat(30, 226)})};
  }
  return {a, b, props: (J, k) => ({
    back: (standing ? '' : backPad(J, 11, 52) + E.seat(96, 139, 30)) + (kind === 'smith' ? E.smith(J.Wr[0]) : '') + (kind === 'machine' ? E.stack(44, k) : ''),
    front: kind === 'db' ? dbs(J) : kind === 'machine' ? E.handle(J.Wr) + E.lever([J.Wr[0] + 26, J.Wr[1] + 34], J.Wr, 3) : kind === 'band' ? E.band(add(J.A, [8, 6]), J.Wr) : plate(J)
  })};
}

/* ---------- Hombro lateral y posterior ---------- */
export function lateralRaise(kind = 'db') {
  const seated = kind === 'machine';
  const a = {view: 'front', py: seated ? 128 : 94, abd: 14, fwd: 16, eabd: seated ? 14 : 18, efwd: seated ? 90 : 16, ...(seated ? {labd: 90, lfwd: 86} : {})};
  const b = {...a, abd: 88, eabd: seated ? 88 : 94};
  if (kind === 'cable') { a.abd0 = 24; a.eabd0 = 30; a.fwd0 = 30; b.abd0 = 24; b.eabd0 = 30; b.fwd0 = 30; }
  return {a, b, props: J => {
    const [l, r] = J.arms;
    if (kind === 'cable') return {back: E.tower(40, 172), front: E.cable([40, 172], r.Wr) + E.handle(r.Wr, 6)};
    if (kind === 'band') return {front: E.band([J.cx - 10, GROUND - 2], l.Wr, -4) + E.band([J.cx + 10, GROUND - 2], r.Wr, -4)};
    if (seated) return {back: E.pad(J.cx - 26, J.py - 64, 52, 60) + E.pad(J.cx - 28, J.py + 4, 56, 8) + E.post(J.cx, J.py + 12, GROUND, 8) + E.base(J.cx, 60),
      front: J.arms.map(x => E.padAt([x.E[0], x.E[1] - 2], 9, 9, 0)).join('')};
    return {front: E.db(l.Wr, 6) + E.db(r.Wr, 6)};
  }};
}
export function rearDelt(kind = 'machine') {
  if (kind === 'facepull') {
    const a = ST({tl: 182, hand: [170, 50], eb: -1});
    const b = {...a, hand: [126, 34]};
    return {a, b, props: J => ({back: E.tower(200, 46), front: E.cable([200, 46], J.Wr) + E.handle(J.Wr, 6)})};
  }
  if (kind === 'db') {
    const p = ST({sk: -10, th: 26, tl: 104, ua: 0, fa: 2, ua2: 0, fa2: 2});
    return {a: p, b: {...p, ul: 0.34, fl: 0.34, ul2: 0.34, fl2: 0.34, ua: -8, fa: -8, ua2: -8, fa2: -8}, props: J => ({front: dbs(J)})};
  }
  const seated = kind === 'machine';
  const a = {view: 'back', py: seated ? 128 : 94, abd: 90, fwd: -76, eabd: 90, efwd: -80, ...(seated ? {labd: 90, lfwd: 86} : {})};
  const b = {...a, fwd: -4, efwd: -2};
  return {a, b, props: J => {
    const [l, r] = J.arms;
    if (!seated) return {front: E.band(l.Wr, r.Wr, 0)};
    return {back: E.post(J.cx, 30, GROUND, 8) + E.base(J.cx, 60) + E.pad(J.cx - 28, J.py + 4, 56, 8), front: E.handle(l.Wr, 5) + E.handle(r.Wr, 5)};
  }};
}

/* ---------- Jalones y dominadas ---------- */
export function pulldown(kind = 'wide') {
  if (kind === 'pullup' || kind === 'assist') {
    const a = {anchor: 'wrist', at: [122, 2], ua: 180, fa: 180, tl: 178, th: kind === 'assist' ? 4 : 10, sk: kind === 'assist' ? -88 : -40, ft: kind === 'assist' ? -90 : 40};
    const b = {...a, ua: -28, fa: 158, tl: 172};
    return {a, b, props: J => ({back: E.pullbar([122, 2]) + (kind === 'assist' ? E.post(200, 2, GROUND, 6) + E.beam(add(J.K, [-30, 12]), [200, J.K[1] + 12], 4) + E.padAt(add(J.K, [-14, 8]), 36, 7, 0) : '')})};
  }
  if (kind === 'band') {
    const a = {anchor: 'knee', at: [116, 174], th: 0, sk: -90, ft: -100, tl: 182, hand: [126, 26]};
    const b = {...a, hand: [130, 84], tl: 176};
    return {a, b, props: J => ({back: E.mat(60, 150), front: E.band([126, -6], J.Wr)})};
  }
  const H = [110, 132];
  const a = {anchor: 'hip', at: H, tl: 186, th: 86, sk: 4, hand: [126, 4]};
  const b = {...a, tl: 196, hand: [132, 64]};
  return {a, b, props: (J, k) => ({
    back: E.stack(52, k, 0) + E.post(52, -4, 4, 4) + E.seat(H[0] - 16, H[1] + 7, 40) + E.roller(add(J.K, [-8, -9]), 6),
    front: E.cable([126, -10], J.Wr) + (kind === 'close' ? E.handle(J.Wr, 6) : E.beam([J.Wr[0] - 16, J.Wr[1]], [J.Wr[0] + 16, J.Wr[1]], 3))
  })};
}

/* ---------- Remos ---------- */
export function row(kind = 'cable') {
  if (kind === 'cable' || kind === 'band') {
    const H = [98, 156];
    const a = {anchor: 'hip', at: H, tl: 150, ankle: [162, 160], ft: 150, hand: [164, 130]};
    const b = {...a, tl: 186, hand: [126, 128]};
    if (kind === 'band') { a.hand = [166, 134]; b.hand = [128, 130]; }
    return {a, b, props: J => kind === 'band' ? {back: E.mat(60, 210), front: E.band(add(J.A, [10, 2]), J.Wr, 6)}
      : {back: E.pad(84, 163, 30, 7) + E.post(99, 170, GROUND, 4) + E.beam([60, GROUND - 3], [196, GROUND - 3], 5) + E.post(196, 120, GROUND, 6),
        front: E.padAt([170, 160], 6, 26, 10) + E.cable([196, 150], J.Wr) + E.handle(J.Wr, 8)}};
  }
  if (kind === 'db') {
    const H = [104, 112], p = {anchor: 'hip', at: H, tl: 100, ankle: [112, 176], th2: 4, sk2: -90, ft2: -100, ua2: 0, fa2: 0};
    const hang = handAt({...p, ua: 2, fa: 2});
    return {a: {...p, hand: hang}, b: {...p, hand: [128, 122], eb: -1}, props: J => ({back: E.bench(60, 176, 158), front: E.db(J.Wr, 6.5)})};
  }
  if (kind === 'bar') {
    const p = ST({sk: -14, th: 34, tl: 114});
    const hang = handAt({...p, ua: 4, fa: 4});
    return {a: {...p, hand: hang}, b: {...p, hand: [124, 116], eb: -1}, props: J => ({front: plate(J)})};
  }
  if (kind === 'inverted') {
    const A = [198, 176], body = b => ({anchor: 'ankle', at: A, sk: 90 - b, th: 90 - b, tl: -90 - b, ft: 180, hand: [88, 100], eb: 1});
    return {a: body(14), b: body(27), props: () => ({back: E.post(72, 100, GROUND, 5) + E.base(72, 26) + E.beam([60, 100], [100, 100], 4)})};
  }
  const H = [96, 128];
  const a = {anchor: 'hip', at: H, tl: 174, th: 84, sk: 6, hand: [168, 98]};
  const b = {...a, hand: [124, 102], eb: -1};
  return {a, b, props: (J, k) => ({
    back: E.seat(H[0] - 16, H[1] + 7, 40) + (kind === 'plates' ? '' : E.stack(40, k)) + E.padAt([146, 96], 8, 34, 0) + E.post(146, 112, GROUND, 5),
    front: E.lever([186, 150], J.Wr, 4) + E.handle(J.Wr) + (kind === 'plates' ? E.plate([186, 150], 12) : '')
  })};
}

/* ---------- Bíceps y tríceps ---------- */
export function curl(kind = 'db') {
  if (kind === 'machine') {
    const H = [96, 132];
    const a = {anchor: 'hip', at: H, tl: 176, th: 86, sk: 4, ua: 50, fa: 66};
    const b = {...a, fa: 172};
    return {a, b, props: (J, k) => ({back: E.seat(H[0] - 16, H[1] + 7, 40) + E.stack(36, k), front: E.padAt(add(add(J.SJ, dir(50), 16), dir(-40), 7), 30, 7, 40) + E.handle(J.Wr)})};
  }
  const a = ST({ua: 4, fa: 6}), b = ST({ua: 10, fa: 152});
  return {a, b, props: J => ({
    back: kind === 'cable' ? E.tower(196, 172) : '',
    front: kind === 'bar' ? plate(J) : kind === 'cable' ? E.cable([196, 172], J.Wr) + E.handle(J.Wr) : kind === 'band' ? E.band(add(J.A, [10, 6]), J.Wr) : dbs(J)
  })};
}
export function triceps(kind = 'cable') {
  if (kind === 'overhead') {
    const p = {anchor: 'hip', at: [110, 132], tl: 182, th: 86, sk: 4};
    return {a: {...p, ua: 176, fa: -34}, b: {...p, ua: 178, fa: 178}, props: J => ({back: backPad(J, 11, 52) + E.seat(96, 139, 30), front: E.db(J.Wr, 7)})};
  }
  if (kind === 'skull') {
    return {a: {...SUP, ua: 166, fa: -96}, b: {...SUP, ua: 172, fa: 174}, props: J => ({back: E.bench(56, 164, 131), front: plate(J)})};
  }
  if (kind === 'machine') {
    const H = [96, 132];
    const a = {anchor: 'hip', at: H, tl: 178, th: 86, sk: 4, ua: 62, fa: 172};
    const b = {...a, fa: 66};
    return {a, b, props: (J, k) => ({back: E.seat(H[0] - 16, H[1] + 7, 40) + E.stack(36, k), front: E.padAt(add(add(J.SJ, dir(62), 16), dir(-28), 7), 30, 7, 28) + E.handle(J.Wr)})};
  }
  const a = ST({tl: 172, ua: 14, fa: 152}), b = ST({tl: 172, ua: 10, fa: 4});
  return {a, b, props: J => ({
    back: kind === 'band' ? '' : E.tower(160, 2),
    front: kind === 'band' ? E.band([150, -8], J.Wr) : E.cable([160, 2], J.Wr) + E.handle(J.Wr, 9)
  })};
}
