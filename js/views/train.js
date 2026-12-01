/* Entrenar: plan semanal, entrenamiento libre y editor de cada día */
import {html, useState} from '../vendor/preact-htm.js';
import {store, nextDayIndex, startWorkout, regeneratePlan, renameDay, updateItem, removeItem, moveItem, swapItem} from '../store.js';
import {dayMinutes, dayMuscles, weeklySets, VOLUME_TARGET} from '../engine/generator.js';
import {MUSCLES, MAJOR, getEx, exMuscleText} from '../data/exercises.js';
import {GOALS, LEVELS} from '../data/content.js';
import {fmtRest, fmtLong, fmtVol} from '../engine/util.js';
import {workoutMinutes, workoutVolume} from '../engine/stats.js';
import {Icon} from '../ui/icons.js';
import {TopBar, IconBtn, Section, Bar, Stepper, Empty, cx} from '../ui/kit.js';
import {push, openMenu, openSheet, closeOverlay, confirm, toast} from '../ui/nav.js';
import {startDay, ExRow, ROLE, openAlternatives, openRename} from './shared.js';
import {BodyMap, heat} from '../ui/anim.js';
const daySets = day => { const c = {}; day.items.forEach(it => { const ex = getEx(it.ex); if (!ex || ex.t === 'c') return; Object.entries(ex.m).forEach(([m, f]) => { c[m] = (c[m] || 0) + it.sets * f; }); }); return c; };

const repsText = it => it.role === 'cardio' ? `${it.min || (it.reps && it.reps[0]) || 15} min` : `${it.sets} × ${it.reps ? (it.reps[0] === it.reps[1] ? it.reps[0] : it.reps[0] + '–' + it.reps[1]) : '—'}${getEx(it.ex) && getEx(it.ex).t === 't' ? ' s' : ''}`;
export {repsText};

export function Train() {
  const st = store.state, prog = st.program, p = st.profile;
  const next = nextDayIndex(st);
  const vol = weeklySets(prog), [lo, hi] = VOLUME_TARGET[p.level] || [10, 16];
  const recent = [...st.workouts].reverse().slice(0, 3);
  const menu = () => openMenu('Plan', [
    {icon: 'edit', label: 'Cambiar objetivo y preferencias', sub: 'Días, duración, equipo, prioridades', onClick: () => push('goals')},
    {icon: 'refresh', label: 'Rehacer el plan', sub: 'Vuelve a elegir los ejercicios', onClick: async () => {
      if (await confirm({title: '¿Rehacer el plan?', text: 'Se reemplazan los cambios que hiciste a tus días. Tu historial no se toca.', ok: 'Rehacer'})) { regeneratePlan(); toast('Plan nuevo listo', {icon: 'check'}); }
    }}
  ]);
  return html`<main class="screen">
    <${TopBar} noBack title="Entrenar" actions=${html`<${IconBtn} n="more" label="Opciones del plan" onClick=${menu}/>`}/>
    <button class="card tap row" style="width:100%;text-align:left" onClick=${() => { if (st.active) push('player'); else { startWorkout(null); push('player'); } }}>
      <div class="li-icon" style="background:var(--primary);color:#fff"><${Icon} n="plus"/></div>
      <div class="col"><div class="t">${st.active ? 'Volver al entrenamiento en curso' : 'Entrenamiento libre'}</div><div class="small muted">${st.active ? st.active.name : 'Empieza vacío y agrega los ejercicios que quieras'}</div></div></button>
    <${Section} title=${'Mi plan · ' + prog.name}/>
    <div class="small muted" style="margin:-4px 4px 10px">${GOALS[p.goal].n} · ${LEVELS[p.level].n} · ${prog.daysPerWeek} días · ${prog.duration} min</div>
    ${prog.days.map((d, i) => html`<div class=${cx('card tap', i === next && 'next')} style=${i === next ? 'border-color:var(--primary)' : ''} onClick=${() => push('day', {dayId: d.id})}>
      <div class="row"><div class="li-icon" style=${`font-weight:800;${i === next ? 'background:var(--primary);color:#fff' : ''}`}>${i + 1}</div>
        <div class="col"><span class="t">${d.name}</span>
          <div class="meta small muted">${dayMuscles(d).join(' · ')}</div><div class="xs faint row gap8" style="margin-top:2px">${i === next && html`<span class="tag primary" style="height:20px">Siguiente</span>`}${d.items.length} ejercicios · ~${dayMinutes(d)} min</div></div>
        <button class="icon-btn" style="background:var(--primary-soft);color:var(--primary)" aria-label=${'Empezar ' + d.name} onClick=${e => { e.stopPropagation(); startDay(d.id); }}><${Icon} n="play" s=${20}/></button></div></div>`)}
    <${Section} title="Series por semana"/>
    <div class="card">${MAJOR.map(m => { const v = Math.round(vol[m] || 0); return html`<div class="vol-row"><span>${MUSCLES[m].n}</span>
        <${Bar} pct=${v / (hi * 1.25) * 100} color=${v < lo ? 'var(--warning)' : v > hi * 1.2 ? 'var(--danger)' : 'var(--success)'}/><b>${v}</b></div>`; })}
      <div class="xs faint mt8">Meta para tu nivel: ${lo}–${hi} series por músculo. Las series indirectas cuentan la mitad.</div></div>
    <div class="card flat row"><${Icon} n="heart" style="color:var(--danger)"/><div class="small muted">${prog.cardio}</div></div>
    ${recent.length > 0 && html`<${Section} title="Últimos entrenamientos" action="Ver todo" onAction=${() => push('history')}/>
      <div class="list">${recent.map(w => html`<button class="li" onClick=${() => push('workout', {id: w.id})}><div class="li-icon"><${Icon} n="history" s=${20}/></div>
        <div class="col"><div class="t">${w.name}</div><div class="meta">${fmtLong(w.date)} · ${workoutMinutes(w)} min · ${fmtVol(workoutVolume(w), st.settings.unit)}</div></div><${Icon} n="right" s=${20} style="color:var(--text3)"/></button>`)}</div>`}
  </main>`;
}

/* Edición de series, repeticiones y descanso de un ejercicio del plan */
function ItemForm({dayId, item}) {
  const ex = getEx(item.ex);
  const [v, setV] = useState({sets: item.sets, lo: item.reps ? item.reps[0] : 8, hi: item.reps ? item.reps[1] : 12, rest: item.rest || 0, rir: item.rir ?? 2, min: item.min || 15});
  const set = patch => setV(x => ({...x, ...patch}));
  if (item.role === 'cardio') return html`<div class="setting" style="padding:8px 0"><div class="col"><div class="t">Minutos</div></div><${Stepper} value=${v.min} min=${5} max=${90} step=${5} onChange=${m => set({min: m})}/></div>
    <button class="btn primary block mt16" onClick=${() => { updateItem(dayId, item.id, {min: v.min, reps: [v.min, v.min]}); closeOverlay(); }}>Guardar</button>`;
  const unit = ex && ex.t === 't' ? ' s' : '';
  return html`<div class="setting" style="padding:8px 0"><div class="col"><div class="t">Series</div></div><${Stepper} value=${v.sets} min=${1} max=${8} onChange=${s => set({sets: s})}/></div>
    <div class="setting" style="padding:8px 0"><div class="col"><div class="t">Mínimo${unit ? ' (s)' : ' de repeticiones'}</div></div><${Stepper} value=${v.lo} min=${1} max=${v.hi} step=${unit ? 5 : 1} onChange=${x => set({lo: x})}/></div>
    <div class="setting" style="padding:8px 0"><div class="col"><div class="t">Máximo${unit ? ' (s)' : ' de repeticiones'}</div></div><${Stepper} value=${v.hi} min=${v.lo} max=${unit ? 180 : 40} step=${unit ? 5 : 1} onChange=${x => set({hi: x})}/></div>
    <div class="setting" style="padding:8px 0"><div class="col"><div class="t">Descanso</div></div><${Stepper} value=${v.rest} min=${0} max=${300} step=${15} fmt=${fmtRest} onChange=${x => set({rest: x})}/></div>
    <div class="setting" style="padding:8px 0"><div class="col"><div class="t">Reserva (RIR)</div><div class="xs">Repeticiones que te guardas al final</div></div><${Stepper} value=${v.rir} min=${0} max=${4} onChange=${x => set({rir: x})}/></div>
    <button class="btn primary block mt16" onClick=${() => { updateItem(dayId, item.id, {sets: v.sets, reps: [v.lo, v.hi], rest: v.rest, rir: v.rir}); closeOverlay(); }}>Guardar</button>`;
}

export function DayScreen({dayId}) {
  const st = store.state, day = st.program && st.program.days.find(d => d.id === dayId);
  if (!day) return html`<main class="screen"><${TopBar} title="Día"/><${Empty} title="Este día ya no existe"/></main>`;
  const itemMenu = (it, i) => openMenu(getEx(it.ex) ? getEx(it.ex).n : '', [
    {icon: 'info', label: 'Ver técnica e historial', onClick: () => push('exercise', {id: it.ex})},
    {icon: 'swap', label: 'Cambiar por otro ejercicio', onClick: () => openAlternatives(it.ex, id => swapItem(dayId, it.id, id))},
    {icon: 'tune', label: 'Series, repeticiones y descanso', onClick: () => openSheet('Ajustar ' + (getEx(it.ex) ? getEx(it.ex).n : ''), () => html`<${ItemForm} dayId=${dayId} item=${it}/>`)},
    i > 0 && {icon: 'arrowUp', label: 'Mover arriba', onClick: () => moveItem(dayId, it.id, -1)},
    i < day.items.length - 1 && {icon: 'arrowDown', label: 'Mover abajo', onClick: () => moveItem(dayId, it.id, 1)},
    {icon: 'trash', label: 'Quitar del día', danger: true, onClick: () => removeItem(dayId, it.id)}
  ]);
  return html`<main class="screen full">
    <${TopBar} title=${day.name} sub=${`${day.items.length} ejercicios · ~${dayMinutes(day)} min`}
      actions=${html`<${IconBtn} n="edit" label="Cambiar nombre" onClick=${() => openRename('Nombre del día', day.name, n => renameDay(dayId, n))}/>`}/>
    <div class="list">${day.items.map((it, i) => {
      const ex = getEx(it.ex);
      return html`<${ExRow} ex=${ex} onClick=${() => itemMenu(it, i)}
        meta=${html`${repsText(it)}${it.role !== 'cardio' && it.rest ? ' · ' + fmtRest(it.rest) : ''} · ${ROLE[it.role]}${it.focus ? ' · Prioridad' : ''}`}
        right=${html`<${Icon} n="more" s=${20} style="color:var(--text3)"/>`}/>`;
    })}</div>
    <button class="btn tonal block" onClick=${() => push('picker', {mode: 'day', dayId})}><${Icon} n="plus"/>Agregar ejercicios</button>
    <p class="xs faint" style="text-align:center;margin-top:14px">Toca un ejercicio para cambiarlo, ajustarlo o quitarlo.</p>
    <div class="card mt16"><div class="t">Músculos que trabajas este día</div><div class="xs faint" style="margin-bottom:8px">Más intenso = más series</div>
      <${BodyMap} levels=${heat(daySets(day), 8)} legend=${false} compact/></div>
    <div class="pick"><button class="btn primary block" style="box-shadow:var(--shadow)" onClick=${() => startDay(dayId)}><${Icon} n="play" s=${20}/>Empezar ${day.name}</button></div>
  </main>`;
}
