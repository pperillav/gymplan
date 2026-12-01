/* Componentes: animación del ejercicio, miniaturas y mapa de músculos */
import {html, useState, useEffect, useRef, useMemo} from '../vendor/preact-htm.js';
import {frameSVG, periodOf, moveFor, VIEWBOX, phase} from '../anim/index.js';
import {solveSide, solveFront} from '../anim/rig.js';
import {bodyMapSVG, BODYMAP_VIEWBOX} from './bodymap.js';
import {MUSCLES} from '../data/exercises.js';
import {Icon} from './icons.js';

const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function ExerciseAnim({ex}) {
  const box = useRef(null);
  const [playing, setPlaying] = useState(!reduced());
  const shell = useMemo(() => ({__html: `<svg viewBox="${VIEWBOX}" role="img" aria-label="Animación de ${ex.n.replace(/"/g, '')}"><g></g></svg>`}), [ex.id]);
  useEffect(() => {
    const g = box.current && box.current.querySelector('g');
    if (!g) return;
    const per = periodOf(ex.id);
    let raf = 0, last = 0, t0 = performance.now();
    const draw = now => { g.innerHTML = frameSVG(ex.id, ((now - t0) % per) / per, ex.m); };
    if (!playing) { g.innerHTML = frameSVG(ex.id, moveFor(ex.id) && moveFor(ex.id).cycle ? 0.2 : 0.48, ex.m); return; }
    const loop = now => { if (now - last > 32) { last = now; draw(now); } raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(loop); };
    document.addEventListener('visibilitychange', vis);
    return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', vis); };
  }, [ex.id, playing]);
  if (!moveFor(ex.id)) return null;
  return html`<div class="anim" ref=${box} onClick=${() => setPlaying(p => !p)}>
    <div class="anim-svg" dangerouslySetInnerHTML=${shell}></div>
    <span class="anim-hint">${playing ? 'TÉCNICA' : 'EN PAUSA'}</span>
    <button class="anim-ctl" aria-label=${playing ? 'Pausar animación' : 'Reproducir animación'}><${Icon} n=${playing ? 'pause' : 'play'} s=${18}/></button></div>`;
}

/* Miniatura: la figura en la posición final, centrada */
const thumbs = new Map();
export function thumbMarkup(ex) {
  if (thumbs.has(ex.id)) return thumbs.get(ex.id);
  const mv = moveFor(ex.id);
  let out = null;
  if (mv) {
    const t = mv.cycle ? 0.22 : 0.48;
    let vb = VIEWBOX;
    try {
      const pose = mv.cycle ? mv.at(t) : {...mv.a, ...mv.b};
      if (!pose.top) {
        let pts;
        if (pose.view === 'front' || pose.view === 'back') { const J = solveFront(pose); pts = [[J.cx, J.py - 78], [J.cx, J.py + 88], ...J.arms.map(a => a.Wr)]; }
        else { const J = solveSide(pose); pts = [J.H, J.K, J.A, J.S, J.Wr, J.E, [J.S[0], J.S[1] - 26]]; }
        const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
        const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys), s = Math.max(w, h) + 34;
        const cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
        vb = `${Math.round(cx - s / 2)} ${Math.round(cy - s / 2)} ${Math.round(s)} ${Math.round(s)}`;
      }
    } catch (e) { /* usa el encuadre completo */ }
    out = `<svg viewBox="${vb}" aria-hidden="true">${frameSVG(ex.id, t, ex.m, true)}</svg>`;
  }
  thumbs.set(ex.id, out);
  return out;
}

export function BodyMap({levels, legend = true, compact}) {
  const prim = Object.keys(levels).filter(k => levels[k] >= 1).map(k => MUSCLES[k] && MUSCLES[k].n).filter(Boolean);
  const sec = Object.keys(levels).filter(k => levels[k] > 0 && levels[k] < 1).map(k => MUSCLES[k] && MUSCLES[k].n).filter(Boolean);
  return html`<div class=${'bodymap' + (compact ? ' compact' : '')}>
    <svg viewBox=${BODYMAP_VIEWBOX} role="img" aria-label=${'Músculos: ' + [...prim, ...sec].join(', ')} dangerouslySetInnerHTML=${{__html: bodyMapSVG(levels)}}></svg>
    ${legend && html`<div class="legend">${prim.length > 0 && html`<span><i></i>Principal: ${prim.join(', ')}</span>`}${sec.length > 0 && html`<span><i class="sec"></i>Secundario: ${sec.join(', ')}</span>`}</div>`}</div>`;
}
/* Intensidad por músculo a partir de series (para mapas de calor) */
export function heat(sets, ref = 10) {
  const out = {};
  Object.entries(sets).forEach(([m, v]) => { if (v > 0) out[m] = Math.min(0.99, 0.3 + 0.69 * Math.min(1, v / ref)); });
  return out;
}
export {phase};
export const hasAnim = id => !!moveFor(id);
