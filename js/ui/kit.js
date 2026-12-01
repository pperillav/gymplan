/* Componentes compartidos */
import {html, useState, useEffect, useMemo} from '../vendor/preact-htm.js';
import {Icon} from './icons.js';
import {ui, back, closeOverlay, hideToast} from './nav.js';
import {pictSVG} from '../data/pict.js';
import {thumbMarkup} from './anim.js';
import {exColor} from '../data/exercises.js';
import {parseIso, fmtShort, fmtNum, round} from '../engine/util.js';

export const cx = (...a) => a.filter(Boolean).join(' ');
export const dec = v => (v === null || v === undefined || v === '') ? '' : String(round(v, 2)).replace('.', ',');

export function TopBar({title, sub, onBack, actions, noBack}) {
  return html`<header class="topbar">
    ${!noBack && html`<button class="icon-btn" aria-label="Atrás" onClick=${onBack || (() => back())}><${Icon} n="back"/></button>`}
    <div class="tt" style=${noBack ? 'padding-left:8px' : ''}><h1>${title}</h1>${sub && html`<div class="sub">${sub}</div>`}</div>
    ${actions}
  </header>`;
}
export const IconBtn = ({n, label, onClick, cls}) => html`<button class=${cx('icon-btn', cls)} aria-label=${label} title=${label} onClick=${onClick}><${Icon} n=${n}/></button>`;

export function Thumb({ex, cls}) {
  const color = ex ? exColor(ex) : 'var(--primary)';
  const fig = ex && thumbMarkup(ex);
  return html`<div class=${cx('thumb', cls, fig && 'fig')} style=${`background:color-mix(in srgb, ${color} 15%, transparent)`}
    dangerouslySetInnerHTML=${{__html: fig || pictSVG(ex && ex.p, color)}}></div>`;
}

export function Ring({pct = 0, size = 84, sw = 8, color = 'var(--primary)', track = 'var(--surface3)', children}) {
  const r = (size - sw) / 2, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct));
  return html`<div class="ring-wrap" style=${`width:${size}px;height:${size}px`}>
    <svg width=${size} height=${size} viewBox=${`0 0 ${size} ${size}`} style="transform:rotate(-90deg)">
      <circle cx=${size / 2} cy=${size / 2} r=${r} fill="none" stroke=${track} stroke-width=${sw}/>
      <circle cx=${size / 2} cy=${size / 2} r=${r} fill="none" stroke=${color} stroke-width=${sw} stroke-linecap="round"
        stroke-dasharray=${c} stroke-dashoffset=${c * (1 - p)} style="transition:stroke-dashoffset .5s"/>
    </svg><div class="c">${children}</div></div>`;
}
export const Switch = ({on, onChange, label}) => html`<button role="switch" aria-checked=${!!on} aria-label=${label} class=${cx('switch', on && 'on')} onClick=${() => onChange(!on)}></button>`;
export const Seg = ({value, options, onChange}) => html`<div class="seg" role="tablist">${options.map(([v, l]) =>
  html`<button role="tab" aria-selected=${v === value} class=${v === value ? 'on' : ''} onClick=${() => onChange(v)}>${l}</button>`)}</div>`;
export const Chip = ({on, onClick, children, icon}) => html`<button class=${cx('chip', on && 'on')} onClick=${onClick}>${on && html`<${Icon} n=${icon || 'check'} s=${16}/>`}${children}</button>`;
export function Stepper({value, onChange, min = 0, max = 999, step = 1, fmt = v => v}) {
  const set = v => onChange(Math.max(min, Math.min(max, round(v, 2))));
  return html`<div class="stepper"><button aria-label="Menos" onClick=${() => set(value - step)}><${Icon} n="minus"/></button>
    <div class="v num">${fmt(value)}</div><button aria-label="Más" onClick=${() => set(value + step)}><${Icon} n="plus"/></button></div>`;
}
export const Bar = ({pct, color}) => html`<div class="bar"><i style=${`width:${Math.max(0, Math.min(100, pct))}%;${color ? 'background:' + color : ''}`}></i></div>`;
export const Section = ({title, action, onAction}) => html`<div class="section"><div class="overline">${title}</div>${action && html`<button class="link" onClick=${onAction}>${action}</button>`}</div>`;
export const Empty = ({icon = 'info', title, text, children}) => html`<div class="empty"><div class="ei"><${Icon} n=${icon} s=${30}/></div>
  <div class="t" style="color:var(--text)">${title}</div>${text && html`<div class="small mt8">${text}</div>`}${children && html`<div class="mt16">${children}</div>`}</div>`;
export const Callout = ({kind = 'info', icon, children}) => html`<div class=${'callout ' + kind}><${Icon} n=${icon || (kind === 'info' ? 'info' : 'warning')} s=${20}/><div>${children}</div></div>`;

export function NumField({label, value, onChange, unit, mode = 'decimal', placeholder}) {
  const [txt, setTxt] = useState(dec(value));
  useEffect(() => { setTxt(t => (parseFloat(String(t).replace(',', '.')) === value ? t : dec(value))); }, [value]);
  return html`<div class="field"><label>${label}${unit ? ` (${unit})` : ''}</label>
    <input inputmode=${mode} value=${txt} placeholder=${placeholder} onInput=${e => { setTxt(e.target.value); const n = parseFloat(e.target.value.replace(',', '.')); onChange(Number.isFinite(n) ? n : null); }}/></div>`;
}

/* Gráfica de línea con área (fechas en el eje x) */
export function LineChart({data, fmt = v => fmtNum(v, 1), color = 'var(--primary)', height = 150, minSpan = 0}) {
  const id = useMemo(() => 'g' + Math.random().toString(36).slice(2, 8), []);
  if (!data || !data.length) return html`<div class="small faint" style="padding:24px 0;text-align:center">Sin datos todavía</div>`;
  const W = 340, H = height, pl = 6, pr = 6, pt = 22, pb = 22;
  const vs = data.map(p => p.v);
  let lo = Math.min(...vs), hi = Math.max(...vs);
  const span = Math.max(hi - lo, minSpan, Math.abs(hi) * 0.02, 0.5);
  const mid = (hi + lo) / 2; lo = mid - span * 0.62; hi = mid + span * 0.62;
  const t0 = parseIso(data[0].d).getTime(), t1 = parseIso(data[data.length - 1].d).getTime();
  const X = d => data.length === 1 ? W / 2 : pl + (parseIso(d).getTime() - t0) / ((t1 - t0) || 1) * (W - pl - pr);
  const Y = v => pt + (hi - v) / (hi - lo) * (H - pt - pb);
  const pts = data.map(p => [X(p.d), Y(p.v)]);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const area = line + ` L${pts[pts.length - 1][0].toFixed(1)} ${H - pb} L${pts[0][0].toFixed(1)} ${H - pb} Z`;
  const last = pts[pts.length - 1], lv = data[data.length - 1].v;
  const maxI = vs.indexOf(Math.max(...vs));
  return html`<svg class="chart" viewBox=${`0 0 ${W} ${H}`} role="img">
    <defs><linearGradient id=${id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color=${color} stop-opacity=".28"/><stop offset="1" stop-color=${color} stop-opacity="0"/></linearGradient></defs>
    ${[0.25, 0.5, 0.75].map(f => html`<line x1="0" x2=${W} y1=${pt + f * (H - pt - pb)} y2=${pt + f * (H - pt - pb)} stroke="var(--outline)" stroke-dasharray="3 4"/>`)}
    ${data.length > 1 && html`<path d=${area} fill=${`url(#${id})`}/>`}
    ${data.length > 1 && html`<path d=${line} fill="none" stroke=${color} stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`}
    ${data.length <= 24 && pts.map(p => html`<circle cx=${p[0]} cy=${p[1]} r="2.6" fill="var(--surface)" stroke=${color} stroke-width="1.8"/>`)}
    <circle cx=${last[0]} cy=${last[1]} r="5" fill=${color}/>
    ${maxI !== data.length - 1 && data.length > 2 && html`<text x=${Math.min(W - 30, Math.max(30, pts[maxI][0]))} y=${pts[maxI][1] - 9} text-anchor="middle" font-size="11" fill="var(--text3)" font-weight="600">${fmt(vs[maxI])}</text>`}
    <text x=${Math.min(W - 4, Math.max(40, last[0]))} y=${Math.max(13, last[1] - 10)} text-anchor=${last[0] > W - 40 ? 'end' : 'middle'} font-size="12.5" font-weight="800" fill="var(--text)">${fmt(lv)}</text>
    <text x="2" y=${H - 5} font-size="11" fill="var(--text3)">${fmtShort(data[0].d)}</text>
    ${data.length > 1 && html`<text x=${W - 2} y=${H - 5} font-size="11" fill="var(--text3)" text-anchor="end">${fmtShort(data[data.length - 1].d)}</text>`}
  </svg>`;
}

/* Barras (semanas, músculos) con línea de meta opcional */
export function BarChart({data, fmt = v => fmtNum(v), color = 'var(--primary)', height = 140, target}) {
  const W = 340, H = height, pt = 18, pb = 20;
  const max = Math.max(...data.map(d => d.v), target || 0, 1);
  const bw = W / data.length;
  const Y = v => pt + (1 - v / max) * (H - pt - pb);
  return html`<svg class="chart" viewBox=${`0 0 ${W} ${H}`} role="img">
    ${target && html`<line x1="0" x2=${W} y1=${Y(target)} y2=${Y(target)} stroke="var(--success)" stroke-dasharray="4 4" stroke-width="1.5"/>`}
    ${data.map((d, i) => {
      const h = Math.max(d.v > 0 ? 4 : 2, (H - pt - pb) * d.v / max), x = i * bw + bw * 0.2, w = bw * 0.6;
      return html`<g><rect x=${x} y=${H - pb - h} width=${w} height=${h} rx=${Math.min(6, w / 2)} fill=${d.v > 0 ? (d.hl ? color : `color-mix(in srgb, ${color} 55%, transparent)`) : 'var(--surface3)'}/>
        ${d.v > 0 && html`<text x=${x + w / 2} y=${H - pb - h - 5} text-anchor="middle" font-size="11" font-weight="700" fill="var(--text2)">${fmt(d.v)}</text>`}
        <text x=${x + w / 2} y=${H - 5} text-anchor="middle" font-size="10.5" fill="var(--text3)">${d.l}</text></g>`;
    })}
  </svg>`;
}

/* Capas: hojas, menús, diálogos y avisos */
export function OverlayHost() {
  const visible = ui.overlays.filter(o => o.kind !== 'step');
  useEffect(() => { document.body.style.overflow = visible.length ? 'hidden' : ''; }, [visible.length]);
  return html`${visible.map((o, i) => {
    const isTop = i === visible.length - 1;
    const scrim = html`<div class="scrim" style=${isTop ? '' : 'opacity:.3'} onClick=${() => isTop && closeOverlay()}></div>`;
    if (o.kind === 'dialog') return html`<div key=${o.id}>${scrim}<div class="dialog" role="alertdialog" aria-modal="true">
        <h3>${o.title}</h3>${o.text && html`<p>${o.text}</p>`}
        <div class="acts">${o.cancel && html`<button class="btn text" onClick=${() => closeOverlay(false)}>${o.cancel}</button>`}
          <button class=${cx('btn text', o.danger && 'danger')} onClick=${() => closeOverlay(true)}>${o.ok}</button></div></div></div>`;
    if (o.kind === 'menu') return html`<div key=${o.id}>${scrim}<div class="sheet menu" role="dialog" aria-modal="true"><div class="handle"></div>
        ${o.title && html`<h3>${o.title}</h3>`}
        ${o.items.filter(Boolean).map(it => html`<button class="li" style=${it.danger ? 'color:var(--danger)' : ''} onClick=${() => closeOverlay().then(() => it.onClick && it.onClick())}>
          <div class="li-icon" style=${it.danger ? 'color:var(--danger);background:var(--danger-soft)' : ''}><${Icon} n=${it.icon || 'right'} s=${21}/></div>
          <div class="col"><div class="t">${it.label}</div>${it.sub && html`<div class="meta">${it.sub}</div>`}</div></button>`)}</div></div>`;
    return html`<div key=${o.id}>${scrim}<div class="sheet" role="dialog" aria-modal="true"><div class="handle"></div>
      ${o.title && html`<h3>${o.title}</h3>`}${o.render && o.render()}</div></div>`;
  })}
  ${ui.toast && html`<div class=${cx('snack', ui.toast.top && 'top')} role="status" key=${ui.toast.id}>
    ${ui.toast.icon && html`<${Icon} n=${ui.toast.icon} s=${20}/>`}<span>${ui.toast.text}</span>
    ${ui.toast.action && html`<button class="btn text" onClick=${(t => () => { hideToast(); if (t.onAction) t.onAction(); })(ui.toast)}>${ui.toast.action}</button>`}</div>`}`;
}
