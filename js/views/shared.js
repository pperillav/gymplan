/* Acciones y hojas compartidas entre pantallas */
import {html, useState} from '../vendor/preact-htm.js';
import {store, startWorkout, repeatWorkout, setExNote} from '../store.js';
import {getEx, exMuscleText, EQUIP, PLATE_EQ} from '../data/exercises.js';
import {alternatives} from '../engine/generator.js';
import {plates} from '../engine/progression.js';
import {fmtW, toUnit, fromUnit, num} from '../engine/util.js';
import {Icon} from '../ui/icons.js';
import {Thumb, Switch, dec, cx} from '../ui/kit.js';
import {push, confirm, openSheet, closeOverlay} from '../ui/nav.js';

export const ROLE = {main: 'Básico', acc: 'Accesorio', iso: 'Aislamiento', cardio: 'Cardio'};

export async function startDay(dayId) {
  if (store.state.active) {
    const fresh = await confirm({title: 'Tienes un entrenamiento en curso', text: '¿Descartarlo y empezar otro? Las series del actual se perderán.', ok: 'Empezar otro', cancel: 'Seguir el actual', danger: true});
    if (!fresh) { push('player'); return; }
  }
  startWorkout(dayId); push('player');
}
export async function startRepeat(wid) {
  if (store.state.active) {
    const fresh = await confirm({title: 'Tienes un entrenamiento en curso', text: '¿Descartarlo y repetir este?', ok: 'Repetir este', cancel: 'Seguir el actual', danger: true});
    if (!fresh) { push('player'); return; }
  }
  repeatWorkout(wid); push('player');
}

export const ExRow = ({ex, meta, right, onClick, cls}) => html`<button class=${cx('li', cls)} onClick=${onClick}>
  <${Thumb} ex=${ex}/><div class="col"><div class="t ellipsis">${ex ? ex.n : 'Ejercicio'}</div><div class="meta">${meta ?? (ex ? exMuscleText(ex) + ' · ' + EQUIP[ex.eq] : '')}</div></div>
  ${right}</button>`;

/* Cambiar un ejercicio por otro equivalente */
function AltList({exId, onPick}) {
  const [all, setAll] = useState(false);
  const list = alternatives(exId, store.state.profile, {all}).slice(0, 30);
  return html`<div class="row between" style="padding:0 4px 10px"><span class="small muted">Mostrar todo el equipo</span><${Switch} on=${all} onChange=${setAll} label="Mostrar todo el equipo"/></div>
    <div class="list">${list.length ? list.map(e => html`<${ExRow} ex=${e} onClick=${() => closeOverlay().then(() => onPick(e.id))} right=${html`<${Icon} n="swap" s=${20} style="color:var(--text3)"/>`}/>`)
      : html`<div class="empty small">No hay alternativas con tu equipo.</div>`}</div>`;
}
export const openAlternatives = (exId, onPick) => openSheet('Cambiar ' + (getEx(exId) ? getEx(exId).n : 'ejercicio'), () => html`<${AltList} exId=${exId} onPick=${onPick}/>`);

/* Nota e incremento propios de un ejercicio */
function NoteForm({exId}) {
  const cur = store.state.exNotes[exId] || {};
  const [txt, setTxt] = useState(cur.note || '');
  return html`<textarea placeholder="Ej.: asiento en 4, respaldo en 2, agarre neutro" value=${txt} onInput=${e => setTxt(e.target.value)} maxlength="200"></textarea>
    <p class="xs faint">Se mostrará cada vez que hagas este ejercicio.</p>
    <button class="btn primary block mt12" onClick=${() => { setExNote(exId, {note: txt.trim()}); closeOverlay(); }}>Guardar nota</button>`;
}
export const openNote = exId => openSheet('Nota · ' + (getEx(exId) ? getEx(exId).n : ''), () => html`<${NoteForm} exId=${exId}/>`);

/* Cambiar un nombre */
function RenameForm({value, onSave, placeholder}) {
  const [txt, setTxt] = useState(value || '');
  const save = () => { if (txt.trim()) { onSave(txt.trim()); closeOverlay(); } };
  return html`<input value=${txt} placeholder=${placeholder} maxlength="40" onInput=${e => setTxt(e.target.value)} onKeyDown=${e => e.key === 'Enter' && save()} ref=${el => el && !el.dataset.f && (el.dataset.f = 1, setTimeout(() => el.focus(), 120))}/>
    <button class="btn primary block mt16" onClick=${save}>Guardar</button>`;
}
export const openRename = (title, value, onSave) => openSheet(title, () => html`<${RenameForm} value=${value} onSave=${onSave}/>`);

/* Calculadora de discos */
function PlateCalc({exId, kg}) {
  const st = store.state, unit = st.settings.unit;
  const [txt, setTxt] = useState(kg ? dec(toUnit(kg, unit)) : '');
  const total = fromUnit(num(txt), unit);
  const r = total ? plates(total, exId, st) : null;
  const ex = getEx(exId);
  const COL = {25: '#EF4444', 20: '#3B82F6', 15: '#EAB308', 10: '#22C55E', 5: '#E5E7EB', 2.5: '#9CA3AF', 1.25: '#6B7280', 45: '#3B82F6', 35: '#EAB308'};
  return html`<div class="field"><label>Peso total (${unit})</label><input inputmode="decimal" value=${txt} onInput=${e => setTxt(e.target.value)}/></div>
    <div class="small muted" style="margin-bottom:10px">${PLATE_EQ[ex.eq] === 'bar' ? `Barra de ${fmtW(st.settings.barWeight ?? 20, unit)} (cámbiala en Ajustes).` : 'Máquina sin peso propio: solo discos.'}</div>
    ${r && html`<div class="card flat"><div class="overline">Por cada lado</div>
      ${r.list.length ? html`<div class="row wrap gap8 mt12" style="align-items:center">${r.list.map(p => html`<div style=${`height:${40 + Math.min(p, 25) * 2.2}px;min-width:${p >= 10 ? 30 : 22}px;border-radius:6px;background:${COL[p] || '#888'};color:#111;font-weight:800;font-size:12px;display:flex;align-items:center;justify-content:center;padding:0 4px`}>${dec(p)}</div>`)}</div>`
        : html`<div class="t mt8">Sin discos</div>`}
      ${r.rest > 0 && html`<div class="small mt12" style="color:var(--warning)">No se puede armar exacto: faltan ${dec(r.rest)} ${unit} por lado.</div>`}</div>`}
    <button class="btn tonal block mt12" onClick=${() => closeOverlay()}>Cerrar</button>`;
}
export const openPlates = (exId, kg) => openSheet('Calculadora de discos', () => html`<${PlateCalc} exId=${exId} kg=${kg}/>`);
