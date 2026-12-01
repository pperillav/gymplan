/* Equipos para las animaciones: suelo, bancos, barras, mancuernas, poleas, máquinas y cardio */
import {GROUND, P, C, LN, RC, PL, EL, add, dir, pt} from './rig.js';

const EQ = 'var(--a-eq)', PAD = 'var(--a-pad)', PLATE = 'var(--a-plate)', RIM = 'var(--a-plate2)';
const r1 = v => Math.round(v * 10) / 10;
const rot = (c, ang, inner) => `<g transform="rotate(${r1(ang)} ${r1(c[0])} ${r1(c[1])})">${inner}</g>`;

export const floor = () => RC(-20, GROUND, 290, 40, 0, 'var(--a-floor)') + LN([-20, GROUND], [270, GROUND], 'var(--a-line)', 1);
export const shadow = (x, w = 64) => EL([x, GROUND + 1.6], w / 2, 3.4, 0, '#000', ' opacity=".2"');
export const pad = (x, y, w, h = 7) => RC(x, y, w, h, Math.min(3.5, h / 2), PAD) + RC(x + 2, y + 1.2, Math.max(0, w - 4), 1.8, 0.9, '#fff', ' opacity=".09"');
/* Almohadilla girada alrededor de su centro */
export const padAt = (c, w, h, ang) => rot(c, ang, pad(c[0] - w / 2, c[1] - h / 2, w, h));
export const post = (x, y1, y2, w = 4) => RC(x - w / 2, Math.min(y1, y2), w, Math.abs(y2 - y1), 1.5, EQ);
export const beam = (a, b, w = 4) => LN(a, b, EQ, w);
export const base = (x, w = 26) => RC(x - w / 2, GROUND - 4, w, 4, 2, EQ);

export const bench = (x1, x2, top) => post(x1 + 9, top + 6, GROUND) + post(x2 - 9, top + 6, GROUND) + base(x1 + 9, 18) + base(x2 - 9, 18) + pad(x1, top, x2 - x1, 7);
/* Banco inclinado: asiento y respaldo con el ángulo del torso */
export function inclineBench(seat, ang, len = 58) {
  const back = add(seat, dir(ang), len / 2 + 3);
  return post(seat[0] + 4, seat[1] + 6, GROUND) + base(seat[0] + 4, 30) + beam([seat[0] + 4, GROUND - 6], add(seat, dir(ang), len * 0.7), 3)
    + pad(seat[0] - 2, seat[1], 30, 7) + padAt(back, len, 7, 90 - ang);
}
export const plate = (c, r = 15) => C(c, r, PLATE) + C(c, r - 2.4, 'none', ` stroke="${RIM}" stroke-width="1.3"`) + C(c, 2.6, EQ);
export const db = (c, r = 6.5) => C(c, r, PLATE) + C(c, r - 1.7, 'none', ` stroke="${RIM}" stroke-width="1"`) + C(c, 1.6, EQ);
export const kb = c => C(add(c, [0, 6]), 7, PLATE) + P(`M${pt(add(c, [-4.5, 3]))}a4.5,5 0 0 1 9,0`, 'none', ` stroke="${PLATE}" stroke-width="2.2"`);
export const handle = (c, w = 7) => RC(c[0] - w / 2, c[1] - 2, w, 4, 2, EQ);
export const cable = (a, b) => LN(a, b, 'var(--a-cable)', 1.2) + C(a, 4.2, EQ) + C(a, 1.6, PAD);
export const band = (a, b, sag = 0) => P(`M${pt(a)}Q${pt([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag])} ${pt(b)}`, 'none', ' stroke="var(--a-band)" stroke-width="2.6" stroke-linecap="round"');
export const roller = (c, r = 5.5) => C(c, r, PAD) + C(c, r * 0.45, EQ);
export const box = (x, y, w, h) => RC(x, y, w, h, 3, PAD) + RC(x + 3, y + 2, w - 6, 2, 1, '#fff', ' opacity=".08"');
export const mat = (x1, x2) => RC(x1, GROUND - 2.4, x2 - x1, 2.4, 1.2, 'var(--a-mat)');
export const step = (x, w = 40, h = 10) => RC(x, GROUND - h, w, h, 2, PAD);
/* Pila de discos de máquina: k (0–1) levanta los discos seleccionados */
export function stack(x, k, top = 22) {
  let s = post(x - 11, top, GROUND, 3) + post(x + 11, top, GROUND, 3) + beam([x - 13, top], [x + 13, top], 4) + base(x, 34);
  const lift = k * 16;
  for (let i = 0; i < 8; i++) {
    const y = GROUND - 6 - i * 5.2 - (i >= 3 ? lift : 0);
    s += RC(x - 9, y, 18, 4.6, 1, i >= 3 ? PLATE : EQ);
  }
  s += LN([x, GROUND - 6 - 7 * 5.2 - lift], [x, top + 4], 'var(--a-cable)', 1.2);
  return s;
}
/* Torre de polea con la carrucha a la altura indicada */
export const tower = (x, y) => post(x, 16, GROUND, 6) + base(x, 30) + C([x, y], 4.5, EQ) + C([x, y], 1.6, PAD);
export const smith = (x) => post(x - 3, 2, GROUND, 3) + post(x + 3, 2, GROUND, 3) + base(x, 30);
export const rack = (x) => post(x, 10, GROUND, 5) + base(x, 28) + RC(x - 2, 40, 10, 3, 1, EQ);
export const pullbar = (c, x2 = 200) => post(x2, c[1] - 6, GROUND, 6) + base(x2, 30) + beam([c[0] - 10, c[1]], [x2, c[1]], 3) + C(c, 3.4, EQ);
/* Palanca de máquina: brazo desde el eje hasta el agarre */
export const lever = (axis, end, w = 4) => LN(axis, end, EQ, w) + C(axis, 4, EQ) + C(axis, 1.6, PAD);
export const seat = (x, y, w = 30) => post(x + w / 2, y + 6, GROUND, 5) + base(x + w / 2, 30) + pad(x, y, w, 7);

/* ---------- Cardio ---------- */
export function treadmill(t, x1 = 40, x2 = 205) {
  let s = RC(x1, GROUND - 9, x2 - x1, 9, 3, EQ) + RC(x1 + 4, GROUND - 11, x2 - x1 - 18, 3, 1.5, PAD);
  for (let i = 0; i < 9; i++) { const x = x1 + 6 + ((i * 18 - t * 18 * 4) % 162 + 162) % 162; if (x < x2 - 16) s += RC(x, GROUND - 10.4, 6, 1.4, 0.7, 'var(--a-line)'); }
  return s + beam([x2 - 8, GROUND - 8], [x2 - 2, 70], 5) + RC(x2 - 18, 62, 22, 9, 3, EQ) + beam([x2 - 8, 92], [x2 - 60, 92], 3);
}
export const walkway = t => { let s = ''; for (let i = 0; i < 8; i++) { const x = ((i * 36 - t * 36 * 2) % 288 + 288) % 288 - 20; s += RC(x, GROUND + 6, 14, 2, 1, 'var(--a-line)'); } return s; };
export function bike(crank, ang) {
  const p1 = add(crank, dir(ang), 13), p2 = add(crank, dir(ang + 180), 13);
  return base(80, 50) + base(170, 40) + beam([82, GROUND - 4], [96, 104], 6) + beam([96, 104], crank, 5) + beam([150, 96], [168, GROUND - 4], 6)
    + beam([150, 96], [158, 82], 4) + RC(152, 78, 16, 5, 2.5, PAD) + C([140, 150], 17, EQ) + C([140, 150], 12, PAD)
    + LN(p1, p2, EQ, 3) + RC(p1[0] - 6, p1[1] - 1.5, 12, 3, 1.5, PAD) + RC(p2[0] - 6, p2[1] - 1.5, 12, 3, 1.5, PAD) + RC(84, 100, 26, 6, 3, PAD);
}
export function rower(seatX) {
  return RC(40, GROUND - 6, 160, 5, 2.5, EQ) + base(48, 20) + C([196, 160], 17, EQ) + C([196, 160], 12, PAD) + RC(166, 150, 8, 26, 3, PAD)
    + pad(seatX - 13, GROUND - 16, 26, 7);
}
export function stairs(t) {
  let s = post(196, 40, GROUND, 6) + base(196, 30) + beam([196, 70], [150, 70], 3);
  for (let i = 0; i < 6; i++) { const y = GROUND - 8 - ((i * 14 + t * 28) % 84); s += RC(70, y, 74, 4, 1.5, EQ); }
  return s;
}
export const rope = (a, b, t) => {
  const ph = (t * 2) % 1, low = ph < 0.5, k = Math.sin(ph * Math.PI);
  const yy = low ? GROUND + 2 - 6 * (1 - k) : 6 + 10 * (1 - k);
  return P(`M${pt(a)}C${pt([a[0] - 8, yy])} ${pt([b[0] + 8, yy])} ${pt(b)}`, 'none', ` stroke="var(--a-cable)" stroke-width="1.6" opacity="${low ? 1 : 0.55}"`);
};
