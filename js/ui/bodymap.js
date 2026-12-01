/* Mapa de músculos de frente y de espalda (dibujo propio). levels: {pecho: 1, triceps: .5, ...} con valores 0–1 */
import {smooth} from '../anim/rig.js';

/* Mitad izquierda de cada figura (x de 0 a 50); la derecha se obtiene en espejo */
const OUTLINE = [[45, 29], [36, 34], [28, 37.5], [23, 45], [21.5, 58], [19.5, 76], [16.5, 94], [15, 106], [13.5, 116], [16.5, 125], [21, 119], [22.5, 107],
  [25.5, 93], [27.5, 79], [29.5, 63], [32, 65], [34, 84], [31.5, 100], [30.5, 121], [33, 149], [32, 168], [35.5, 195], [33.5, 203], [40.5, 206], [45, 196],
  [46.5, 170], [46.5, 150], [48, 124], [50, 113]];
const FRONT = {
  espalda: [[[45.5, 30.5], [38, 34.5], [41.5, 37], [47, 34]]],
  hombros: [[[36.5, 36], [28.5, 38.5], [23.8, 45.5], [24.3, 54], [29, 52], [33.5, 44]]],
  pecho: [[[48.8, 38.5], [38, 38], [32.5, 44], [32.5, 53], [38.5, 57.5], [49, 56.5]]],
  biceps: [[[29.2, 56], [24.3, 58], [22.5, 68], [24.2, 76.5], [27.4, 76], [29.3, 66]]],
  abdomen: [[[49, 59.5], [42.5, 59.5], [41.2, 72], [42, 90], [45, 100.5], [49, 102.5]], [[40.2, 60.5], [34.6, 64.5], [34.4, 82], [39.2, 94], [41, 88], [40.3, 72]]],
  cuadriceps: [[[32.4, 102], [31.4, 120], [33.2, 140], [37.4, 150], [43.2, 148], [46.2, 128], [45.2, 112], [38.5, 104]]],
  aductores: [[[47.3, 113], [45.6, 121], [44.6, 133], [46.2, 139], [48.6, 125], [49.3, 115]]],
  gemelos: [[[33.4, 156], [31.6, 168], [33.6, 184], [36.2, 186.5], [36.3, 170], [35.4, 158]]]
};
const FRONT_OFF = [[[26.3, 80], [20.4, 82], [17.4, 96], [18.2, 104.5], [22.2, 104.5], [25.4, 92]], [[37.4, 156], [37.4, 186], [44, 186], [45.2, 158]]];
const BACK = {
  espalda: [[[50, 30.5], [44, 31.5], [34.6, 36.5], [40, 44.5], [46, 54], [50, 62]], [[40.2, 46.5], [33.4, 50.5], [33.2, 64.5], [36.2, 78], [42.4, 86], [46.2, 74], [46.2, 60]]],
  hombros: [[[34.2, 36.5], [27.4, 39.4], [23.4, 47], [25, 54.5], [30, 50.5], [34, 44]]],
  triceps: [[[29.4, 54], [24.4, 57], [22.4, 68], [24.2, 78], [28.2, 76.5], [30.2, 64]]],
  lumbar: [[[49.3, 66], [45.6, 70], [44.4, 86], [45.4, 96], [49.3, 98]]],
  gluteos: [[[49.3, 99], [40.2, 98.5], [33.4, 104.5], [32.4, 114], [36.2, 122.5], [44.2, 124], [49.3, 118]]],
  isquios: [[[34.2, 125], [32.4, 138], [35.4, 150], [42.2, 152], [46.2, 140], [46.2, 126.5], [40.2, 124.5]]],
  aductores: [[[47.4, 125], [46.2, 136], [48.2, 140.5], [49.3, 127]]],
  gemelos: [[[34.4, 156], [32.4, 166], [34.4, 178.5], [38.4, 182.5], [43.4, 176.5], [45.4, 164], [43.4, 156]]]
};
const BACK_OFF = [[[26.3, 80], [20.4, 82], [17.4, 96], [18.2, 104.5], [22.2, 104.5], [25.4, 92]], [[36, 185], [44, 185], [44, 192], [37, 192]]];

const mirror = pts => pts.map(([x, y]) => [100 - x, y]);
const shift = (pts, dx) => pts.map(([x, y]) => [x + dx, y]);
const both = (pts, dx) => [shift(pts, dx), shift(mirror(pts), dx)];
function silhouette(dx) {
  const full = [...OUTLINE, ...mirror(OUTLINE).reverse()];
  return `<path d="${smooth(shift(full, dx))}" fill="var(--bm-base)"/><ellipse cx="${50 + dx}" cy="16" rx="9.5" ry="11.5" fill="var(--bm-base)"/>`
    + `<rect x="${45 + dx}" y="24" width="10" height="9" rx="3" fill="var(--bm-base)"/>`;
}
function regions(map, off, dx, levels) {
  let s = '';
  off.forEach(pts => both(pts, dx).forEach(p => { s += `<path d="${smooth(p)}" fill="var(--bm-off)"/>`; }));
  Object.entries(map).forEach(([m, shapes]) => {
    const v = levels[m] || 0;
    const fill = v > 0 ? 'var(--a-mus)' : 'var(--bm-off)', op = v > 0 ? Math.max(0.28, Math.min(1, v)) : 1;
    shapes.forEach(pts => both(pts, dx).forEach(p => { s += `<path d="${smooth(p)}" fill="${fill}" opacity="${op}" stroke="var(--bm-base)" stroke-width=".9"/>`; }));
  });
  return s;
}
/* Detalles: línea media y marcas del abdomen */
const details = dx => `<path d="M${50 + dx},60 V100 M${43 + dx},70 H${57 + dx} M${42.5 + dx},80 H${57.5 + dx} M${43 + dx},90 H${57 + dx}" stroke="var(--bm-base)" stroke-width=".9" fill="none"/>`;

export function bodyMapSVG(levels = {}) {
  return silhouette(0) + regions(FRONT, FRONT_OFF, 0, levels) + details(0)
    + silhouette(112) + regions(BACK, BACK_OFF, 112, levels)
    + `<path d="M162,31 V98" stroke="var(--bm-base)" stroke-width=".9"/>`
    + '<text x="50" y="216" text-anchor="middle" font-size="8.5" fill="var(--text3)" font-weight="600">FRENTE</text>'
    + '<text x="162" y="216" text-anchor="middle" font-size="8.5" fill="var(--text3)" font-weight="600">ESPALDA</text>';
}
export const BODYMAP_VIEWBOX = '0 0 212 220';
