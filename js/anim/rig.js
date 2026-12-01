/* Maniquí animado: muestra la técnica de cada ejercicio de perfil, de frente o de espalda.
   Todo se dibuja con vectores propios (sin imágenes externas). Ángulos en grados:
   0 = hacia abajo, 90 = hacia delante (derecha), 180 = hacia arriba, -90 = hacia atrás. */
const RAD = Math.PI / 180;
export const dir = a => [Math.sin(a * RAD), Math.cos(a * RAD)];
export const add = (p, d, k = 1) => [p[0] + d[0] * k, p[1] + d[1] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const lerp = (a, b, t) => a + (b - a) * t;
const hyp = v => Math.hypot(v[0], v[1]) || 1e-6;
const r1 = v => Math.round(v * 10) / 10;
export const pt = p => r1(p[0]) + ',' + r1(p[1]);
export const GROUND = 182;
export const L = {sk: 40, th: 42, tl: 22, tu: 28, ua: 29, fa: 25};

/* ---------- Primitivas SVG ---------- */
export const P = (d, fill, x = '') => `<path d="${d}" fill="${fill}"${x}/>`;
export const C = (c, r, fill, x = '') => `<circle cx="${r1(c[0])}" cy="${r1(c[1])}" r="${r1(r)}" fill="${fill}"${x}/>`;
export const LN = (a, b, stroke, w, x = '') => `<line x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"${x}/>`;
export const RC = (x, y, w, h, rx, fill, extra = '') => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${rx}" fill="${fill}"${extra}/>`;
export const PL = (pts, fill, x = '') => `<path d="M${pts.map(pt).join('L')}Z" fill="${fill}"${x}/>`;
export const EL = (c, rx, ry, ang, fill, x = '') => `<ellipse cx="${r1(c[0])}" cy="${r1(c[1])}" rx="${r1(rx)}" ry="${r1(ry)}" transform="rotate(${r1(ang)} ${r1(c[0])} ${r1(c[1])})" fill="${fill}"${x}/>`;

/* Cápsula con extremos redondeados y grosor variable (segmentos del cuerpo) */
export function capsule(A, B, wa, wb) {
  const d = sub(B, A), l = hyp(d), u = [d[0] / l, d[1] / l], n = [-u[1], u[0]];
  const ra = wa / 2, rb = wb / 2;
  return `M${pt(add(A, n, ra))}L${pt(add(B, n, rb))}A${r1(rb)},${r1(rb)} 0 0 0 ${pt(add(B, n, -rb))}L${pt(add(A, n, -ra))}A${r1(ra)},${r1(ra)} 0 0 0 ${pt(add(A, n, ra))}Z`;
}
/* Curva suave cerrada que pasa por los puntos (Catmull-Rom) */
export function smooth(pts) {
  const n = pts.length;
  let d = `M${pt(pts[0])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d += `C${pt([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${pt([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${pt(p2)}`;
  }
  return d + 'Z';
}
/* Cinemática inversa de dos segmentos: devuelve la articulación intermedia (rodilla o codo) */
export function ik(P0, T, a, b, bend) {
  const d = sub(T, P0), l = Math.min(hyp(d), a + b - 0.05);
  const cosA = Math.max(-1, Math.min(1, (a * a + l * l - b * b) / (2 * a * l)));
  const ang = Math.atan2(d[1], d[0]) + bend * Math.acos(cosA);
  return [P0[0] + a * Math.cos(ang), P0[1] + a * Math.sin(ang)];
}
const reach = (P0, T, total) => { const d = sub(T, P0), l = hyp(d); return l > total ? add(P0, d, total / l) : T; };

/* Segmento con volumen: base, brillo y sombra */
function limb(A, B, wa, wb, fill) {
  const d = sub(B, A), l = hyp(d), n = [-d[1] / l, d[0] / l];
  return P(capsule(A, B, wa, wb), fill)
    + P(capsule(add(A, n, -wa * 0.17), add(B, n, -wb * 0.17), wa * 0.34, wb * 0.34), '#fff', ' opacity=".13"');
}
/* Vientre muscular resaltado sobre un segmento; side: -1 cara anterior de brazos y piernas, +1 posterior */
function belly(A, B, wa, wb, side, t0, t1, op) {
  const d = sub(B, A), l = hyp(d), u = [d[0] / l, d[1] / l], n = [-u[1] * side, u[0] * side];
  const tm = (t0 + t1) / 2, w = lerp(wa, wb, tm);
  const c = add(add(A, d, tm), n, w * 0.2);
  return EL(c, l * (t1 - t0) / 2, w * 0.33, Math.atan2(u[1], u[0]) / RAD, 'var(--a-mus)', ` opacity="${r1(op * 100) / 100}"`);
}

/* ---------- Pose de perfil ---------- */
export function solveSide(p) {
  const J = {}, D = dir;
  const tl = p.tl ?? 180, tu = p.tu ?? tl, rot = p.rel ? tu - 180 : 0;
  const ua = (p.ua ?? 8) + rot, fa = (p.fa ?? 12) + rot;
  const uT = D(tu), nf = [-uT[1], uT[0]];
  const toSJ = S => add(add(S, nf, -1.5), uT, -3.5);
  if (p.anchor === 'toe') {
    const ft = p.ft ?? 90;
    J.A = add(add(p.at, D(ft), -13), D(ft - 90), -6.5);
  }
  if (p.anchor === 'ankle' || p.anchor === 'toe' || !p.anchor) {
    J.A = J.A || p.at;
    J.K = p.hip ? ik(J.A, p.hip, L.sk, L.th, p.kb ?? 1) : add(J.A, D(p.sk ?? 0), -L.sk);
    J.H = p.hip || add(J.K, D(p.th ?? 0), -L.th);
  } else if (p.anchor === 'knee') { J.K = p.at; J.H = add(J.K, D(p.th ?? 0), -L.th); }
  else if (p.anchor === 'hip') J.H = p.at;
  else if (p.anchor === 'shoulder') { J.S = p.at; J.W = add(J.S, D(tu), -L.tu); J.H = add(J.W, D(tl), -L.tl); }
  else if (p.anchor === 'wrist') {
    J.Wr = p.at; J.E = add(J.Wr, D(fa), -L.fa); J.SJ = add(J.E, D(ua), -L.ua);
    J.S = add(add(J.SJ, uT, 3.5), nf, 1.5); J.W = add(J.S, D(tu), -L.tu); J.H = add(J.W, D(tl), -L.tl);
  }
  J.W = J.W || add(J.H, D(tl), L.tl);
  J.S = J.S || add(J.W, D(tu), L.tu);
  J.SJ = J.SJ || toSJ(J.S);
  J.uT = uT; J.nf = nf;
  /* Pierna cercana */
  if (!J.K) J.K = p.ankle ? ik(J.H, p.ankle, L.th, L.sk, -(p.kb ?? 1)) : add(J.H, D(p.th ?? 0), L.th);
  if (!J.A) J.A = p.ankle ? reach(J.K, p.ankle, L.sk) : add(J.K, D(p.sk ?? 0), L.sk);
  J.ft = p.ft ?? (p.anchor === 'ankle' || p.anchor === 'toe' || !p.anchor ? 90 : Math.atan2(J.A[0] - J.K[0], J.A[1] - J.K[1]) / RAD + 90);
  /* Brazo cercano */
  const ul = p.ul ?? 1, fl = p.fl ?? 1;
  if (!J.E) J.E = p.hand ? ik(J.SJ, p.hand, L.ua * ul, L.fa * fl, p.eb ?? 1) : add(J.SJ, D(ua), L.ua * ul);
  if (!J.Wr) J.Wr = p.hand ? reach(J.E, p.hand, L.fa * fl) : add(J.E, D(fa), L.fa * fl);
  /* Lado lejano: mismo movimiento salvo que se indique otro */
  const o = p.off || [-3.5, -1.5];
  J.H2 = add(J.H, o); J.SJ2 = add(J.SJ, o);
  const th2 = p.th2, sk2 = p.sk2;
  if (p.ankle2) { J.K2 = ik(J.H2, p.ankle2, L.th, L.sk, -(p.kb2 ?? p.kb ?? 1)); J.A2 = reach(J.K2, p.ankle2, L.sk); }
  else if (th2 != null) { J.K2 = add(J.H2, D(th2), L.th); J.A2 = add(J.K2, D(sk2 ?? th2), L.sk); }
  else { J.K2 = add(J.K, o); J.A2 = add(J.A, o); }
  J.ft2 = p.ft2 ?? (th2 != null || p.ankle2 ? Math.atan2(J.A2[0] - J.K2[0], J.A2[1] - J.K2[1]) / RAD + 90 : J.ft);
  if (p.hand2) { J.E2 = ik(J.SJ2, p.hand2, L.ua, L.fa, p.eb2 ?? p.eb ?? 1); J.Wr2 = reach(J.E2, p.hand2, L.fa); }
  else if (p.ua2 != null) { J.E2 = add(J.SJ2, D(p.ua2 + rot), L.ua * (p.ul2 ?? 1)); J.Wr2 = add(J.E2, D((p.fa2 ?? p.ua2) + rot), L.fa * (p.fl2 ?? 1)); }
  else { J.E2 = add(J.E, o); J.Wr2 = add(J.Wr, o); }
  J.hd = p.hd ?? tu;
  return J;
}

function foot(A, ft, fill) {
  const f = dir(ft), dn = dir(ft - 90), q = (x, y) => add(add(A, f, x), dn, y);
  return P(smooth([q(-6, 2), q(-5, 6.5), q(6, 6.8), q(17, 6.6), q(19.5, 4.5), q(16, 2), q(6, -0.5), q(-1, -3)]), fill);
}
const hand = (E, Wr, fill) => { const d = sub(Wr, E), l = hyp(d); return EL(add(Wr, d, 3.6 / l), 4.6, 3.4, Math.atan2(d[1], d[0]) / RAD, fill); };

/* Dibuja la figura de perfil. m: músculos {pecho: 1, triceps: .5, ...}; k: contracción 0–1 */
export function drawSide(J, m = {}, k = 0, opt = {}) {
  const near = 'var(--a-fig)', far = 'var(--a-fig2)';
  const op = f => (f >= 1 ? 0.78 : 0.42) * (0.72 + 0.28 * k);
  const H = J.H, W = J.W, S = J.S, nf = J.nf, uT = J.uT;
  /* Torso: abdomen, pecho, espalda y glúteos */
  const lo = sub(W, H), up = sub(S, W);
  const nl = [-lo[1] / hyp(lo), lo[0] / hyp(lo)], nu = [-up[1] / hyp(up), up[0] / hyp(up)];
  const mid = add(W, up, 0.55);
  const torso = smooth([add(add(H, nl, 10), lo, -0.15), add(W, nf, 10), add(mid, nu, 14), add(S, nu, 10.5), add(S, uT, 5),
    add(add(S, nu, -10.5), uT, 1), add(mid, nu, -11.5), add(W, nf, -9.2), add(H, nl, -13), add(add(H, nl, -7.5), lo, -0.42)]);
  const glute = add(add(H, nl, -6.5), lo, -0.12);
  const head = add(add(S, dir(J.hd), 15.5), nf, 2.5);
  const hu = dir(J.hd), hn = [-hu[1], hu[0]];
  let s = '';
  const legFar = limb(J.H2, J.K2, 16, 11.5, far) + limb(J.K2, J.A2, 11.5, 7.5, far) + foot(J.A2, J.ft2, far);
  const armFar = limb(J.SJ2, J.E2, 10.5, 8.5, far) + limb(J.E2, J.Wr2, 8.5, 6.5, far) + hand(J.E2, J.Wr2, far);
  s += opt.farArmFront ? legFar : armFar + legFar;
  s += limb(S, head, 9, 9, near);
  s += P(torso, near) + EL(glute, 11, 9.5, Math.atan2(lo[1], lo[0]) / RAD, near);
  s += C(head, 10.2, 'var(--a-hair)') + C(add(add(head, hn, 2.2), hu, -1.5), 9.2, near) + C(add(add(head, hn, 10.4), hu, -2.2), 1.8, near);
  if (m.pecho) s += EL(add(add(W, up, 0.72), nu, 7), 9, 4.6, Math.atan2(up[1], up[0]) / RAD, 'var(--a-mus)', ` opacity="${op(m.pecho)}"`);
  if (m.abdomen) s += EL(add(add(H, lo, 0.9), nl, 6.2), 12, 3.6, Math.atan2(lo[1], lo[0]) / RAD, 'var(--a-mus)', ` opacity="${op(m.abdomen)}"`);
  if (m.espalda) s += EL(add(add(W, up, 0.55), nu, -6.5), 13, 4.8, Math.atan2(up[1], up[0]) / RAD, 'var(--a-mus)', ` opacity="${op(m.espalda)}"`);
  if (m.lumbar) s += EL(add(add(H, lo, 0.55), nl, -6.4), 10, 3.6, Math.atan2(lo[1], lo[0]) / RAD, 'var(--a-mus)', ` opacity="${op(m.lumbar)}"`);
  if (m.gluteos) s += EL(glute, 8.5, 7, Math.atan2(lo[1], lo[0]) / RAD, 'var(--a-mus)', ` opacity="${op(m.gluteos)}"`);
  /* Pierna cercana */
  s += limb(H, J.K, 18, 12.5, near) + limb(J.K, J.A, 12.5, 8, near) + foot(J.A, J.ft, near);
  if (m.cuadriceps) s += belly(H, J.K, 17, 12, -1, 0.12, 0.88, op(m.cuadriceps));
  if (m.isquios) s += belly(H, J.K, 17, 12, 1, 0.18, 0.9, op(m.isquios));
  if (m.aductores) s += belly(H, J.K, 17, 12, 0, 0.12, 0.6, op(m.aductores) * 0.8);
  if (m.gemelos) s += belly(J.K, J.A, 12, 8, 1, 0.08, 0.6, op(m.gemelos));
  if (opt.farArmFront) s += armFar;
  /* Brazo cercano */
  s += limb(J.SJ, J.E, 11.5, 9, near) + limb(J.E, J.Wr, 9, 6.8, near) + hand(J.E, J.Wr, near) + C(J.SJ, 6.8, near);
  if (m.biceps) s += belly(J.SJ, J.E, 11, 9, -1, 0.2, 0.85, op(m.biceps));
  if (m.triceps) s += belly(J.SJ, J.E, 11, 9, 1, 0.15, 0.85, op(m.triceps));
  if (m.hombros) s += C(J.SJ, 5.6, 'var(--a-mus)', ` opacity="${op(m.hombros)}"`);
  return s;
}

/* ---------- Vista de frente o de espalda (abducciones, elevaciones laterales, aperturas) ---------- */
const v3 = (a, f, s) => [s * Math.sin(a * RAD) * Math.cos(f * RAD), Math.cos(a * RAD), Math.sin(a * RAD) * Math.sin(f * RAD)];
export function solveFront(p) {
  const cx = p.cx ?? 120, py = p.py ?? 94, J = {cx, py, back: p.view === 'back'};
  J.sh = [[cx - 19, py - 45], [cx + 19, py - 45]];
  J.hp = [[cx - 9, py], [cx + 9, py]];
  const arm = (i, s) => {
    const a = p['abd' + i] ?? p.abd ?? 8, f = p['fwd' + i] ?? p.fwd ?? 0;
    const ea = p['eabd' + i] ?? p.eabd ?? a, ef = p['efwd' + i] ?? p.efwd ?? f;
    const u = v3(a, f, s), w = v3(ea, ef, s), S0 = J.sh[i];
    const E = [S0[0] + u[0] * L.ua, S0[1] + u[1] * L.ua], Wr = [E[0] + w[0] * L.fa, E[1] + w[1] * L.fa];
    return {S: S0, E, Wr, z: u[2] + w[2]};
  };
  const leg = (i, s) => {
    const a = p['labd' + i] ?? p.labd ?? 3, f = p['lfwd' + i] ?? p.lfwd ?? 0;
    const sa = p['sabd' + i] ?? p.sabd ?? (f > 45 ? 0 : a), sf = p['sfwd' + i] ?? p.sfwd ?? 0;
    const u = v3(a, f, s), w = v3(sa, sf, s), H0 = J.hp[i];
    const K = [H0[0] + u[0] * L.th, H0[1] + u[1] * L.th], A = [K[0] + w[0] * L.sk, K[1] + w[1] * L.sk];
    return {H: H0, K, A, z: u[2]};
  };
  J.arms = [arm(0, -1), arm(1, 1)];
  J.legs = [leg(0, -1), leg(1, 1)];
  return J;
}
export function drawFront(J, m = {}, k = 0) {
  const fig = 'var(--a-fig)', cx = J.cx, py = J.py, back = J.back;
  const op = f => (f >= 1 ? 0.78 : 0.42) * (0.72 + 0.28 * k);
  const mus = (shape, f) => f ? shape.replace('/>', ` opacity="${op(f)}"/>`) : '';
  const mb = (A, B, wa, wb, side, t0, t1, f) => f ? belly(A, B, wa, wb, side, t0, t1, op(f)) : '';
  let s = '';
  const armSvg = a => limb(a.S, a.E, 10.5, 8.5, fig) + limb(a.E, a.Wr, 8.5, 6.5, fig) + C(a.Wr, 4.2, fig);
  J.arms.filter(a => a.z < -0.2).forEach(a => { s += armSvg(a); });
  J.legs.forEach((g, i) => {
    s += limb(g.H, g.K, 17, 12.5, fig) + limb(g.K, g.A, 12, 8, fig) + EL([g.A[0] + (i ? 2.5 : -2.5), g.A[1] + 5], 6, 3.6, 0, fig);
    const sd = i ? 1 : -1;
    if (!back) s += mb(g.H, g.K, 17, 12.5, 0, 0.1, 0.85, m.cuadriceps) + mb(g.H, g.K, 17, 12.5, sd * (g.K[1] > g.H[1] ? 1 : -1), 0.08, 0.5, m.aductores);
    else s += mb(g.H, g.K, 17, 12.5, 0, 0.2, 0.9, m.isquios) + mb(g.K, g.A, 12, 8, 0, 0.08, 0.55, m.gemelos);
  });
  const torso = smooth([[cx - 21, py - 44], [cx - 15, py - 32], [cx - 13, py - 18], [cx - 17, py - 4], [cx - 15, py + 7], [cx, py + 9],
    [cx + 15, py + 7], [cx + 17, py - 4], [cx + 13, py - 18], [cx + 15, py - 32], [cx + 21, py - 44], [cx, py - 50]]);
  s += P(torso, fig) + RC(cx - 4.5, py - 58, 9, 10, 3, fig);
  if (!back) {
    s += mus(EL([cx - 8, py - 37], 8, 5.5, 8, 'var(--a-mus)'), m.pecho) + mus(EL([cx + 8, py - 37], 8, 5.5, -8, 'var(--a-mus)'), m.pecho);
    s += mus(RC(cx - 6.5, py - 30, 13, 28, 5, 'var(--a-mus)'), m.abdomen);
    s += mus(EL([cx - 15, py + 1], 4, 7, 0, 'var(--a-mus)'), m.gluteos) + mus(EL([cx + 15, py + 1], 4, 7, 0, 'var(--a-mus)'), m.gluteos);
  } else {
    s += mus(PL([[cx - 18, py - 40], [cx - 6, py - 38], [cx - 4, py - 16], [cx - 13, py - 14]], 'var(--a-mus)'), m.espalda)
      + mus(PL([[cx + 18, py - 40], [cx + 6, py - 38], [cx + 4, py - 16], [cx + 13, py - 14]], 'var(--a-mus)'), m.espalda)
      + mus(PL([[cx, py - 52], [cx - 12, py - 44], [cx, py - 30], [cx + 12, py - 44]], 'var(--a-mus)'), m.espalda);
    s += mus(RC(cx - 6, py - 16, 12, 13, 4, 'var(--a-mus)'), m.lumbar);
    s += mus(EL([cx - 8, py + 2], 8, 7, 0, 'var(--a-mus)'), m.gluteos) + mus(EL([cx + 8, py + 2], 8, 7, 0, 'var(--a-mus)'), m.gluteos);
  }
  const hc = [cx, py - 66];
  s += back ? C(hc, 10.2, 'var(--a-hair)') : C(hc, 10, fig) + P(`M${cx - 10},${py - 68}a10,10 0 0 1 20,0c-4,-4 -16,-4 -20,0z`, 'var(--a-hair)');
  J.arms.filter(a => a.z >= -0.2).forEach(a => { s += armSvg(a); });
  J.arms.forEach(a => {
    s += C(a.S, 6.6, fig);
    if (m.hombros) s += mus(C(a.S, 5.8, 'var(--a-mus)'), m.hombros);
    s += back ? mb(a.S, a.E, 10.5, 8.5, 0, 0.15, 0.85, m.triceps) : mb(a.S, a.E, 10.5, 8.5, 0, 0.2, 0.85, m.biceps);
  });
  return s;
}
