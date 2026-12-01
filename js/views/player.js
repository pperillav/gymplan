/* Entrenamiento en curso: series, descanso, cambios de ejercicio y resumen final */
import {html, useState, useEffect, useRef} from '../vendor/preact-htm.js';
import {store, completeSet, updateSet, addSet, removeSet, toggleWarmup, addWarmups, removeActive, moveActive, swapActive,
  setActiveRest, adjustRest, skipRest, discardWorkout, finishWorkout, renameActive, updateWorkout} from '../store.js';
import {getEx, exMuscleText, PLATE_EQ, exName} from '../data/exercises.js';
import {suggest, warmup, exerciseSessions} from '../engine/progression.js';
import {workoutVolume, workoutSets, workoutMinutes, weekInfo} from '../engine/stats.js';
import {EFFORT} from '../data/content.js';
import {pl, fmtClock, fmtW, fmtVol, toUnit, fromUnit, num, fmtRest, fmtLong, todayISO} from '../engine/util.js';
import {Icon} from '../ui/icons.js';
import {Thumb, IconBtn, Stepper, Empty, Callout, dec, cx} from '../ui/kit.js';
import {push, replace, back, backToRoot, openMenu, openSheet, closeOverlay, confirm, toast} from '../ui/nav.js';
import {openAlternatives, openNote, openRename, openPlates} from './shared.js';
import {beep, buzz, primeAudio, shareText} from '../ui/device.js';
import {BodyMap, heat} from '../ui/anim.js';

const workSets = w => { const c = {}; w.items.forEach(it => { const ex = getEx(it.ex); if (!ex || ex.t === 'c') return; const n = it.sets.filter(s => s.type !== 'w').length; Object.entries(ex.m).forEach(([m, f]) => { c[m] = (c[m] || 0) + n * f; }); }); return c; };

export function Elapsed({start}) {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick(x => x + 1), 1000); return () => clearInterval(t); }, []);
  return fmtClock((Date.now() - start) / 1000);
}

/* Celda numérica: guarda mientras escribes y respeta lo que tecleas */
function Cell({value, placeholder, onValue, mode = 'decimal', label}) {
  const [txt, setTxt] = useState(value == null ? '' : dec(value));
  const focused = useRef(false);
  useEffect(() => { if (!focused.current) setTxt(value == null ? '' : dec(value)); }, [value]);
  return html`<input inputmode=${mode} enterkeyhint="done" aria-label=${label} value=${txt} placeholder=${placeholder}
    onFocus=${e => { focused.current = true; e.target.select(); }} onBlur=${() => { focused.current = false; }}
    onInput=${e => { setTxt(e.target.value); onValue(num(e.target.value)); }}/>`;
}

const FIELD = {w: 'reps', bw: 'reps', t: 'sec', c: 'min'};
const HEAD = {reps: 'REPS', sec: 'SEG', min: 'MIN'};

function SetRow({it, i, s, n, ex, prev, sugW, sugType, wu, best, unit}) {
  const kind = ex.t, field = FIELD[kind] || 'reps';
  const lo = it.reps ? it.reps[0] : null, hi = it.reps ? it.reps[1] : null;
  let phW = null, phR = null;
  if (kind === 'w' && s.type === 'w') { phW = wu ? wu.w : null; phR = wu ? wu.reps : null; }
  else if (kind === 'w') { phW = sugW ?? (prev ? prev.w : null); phR = ['up', 'down'].includes(sugType) ? lo : sugType === 'new' ? null : (prev && prev.reps) || null; }
  else if (prev && prev[field]) phR = prev[field];
  else if (kind === 'c') phR = it.min || null;
  const rangeTxt = lo == null || s.type === 'w' ? '' : lo === hi ? String(lo) : `${lo}–${hi}`;
  const prevTxt = !prev ? '—' : kind === 'w' ? `${prev.w != null ? dec(toUnit(prev.w, unit)) : '—'} × ${prev.reps ?? '—'}`
    : kind === 'bw' ? `${prev.reps ?? '—'}` : kind === 't' ? `${prev.sec ?? '—'} s` : `${prev.min ?? '—'} min`;
  const check = () => {
    primeAudio();
    if (s.done) { completeSet(it.key, i); return; }
    const vals = {};
    if (kind === 'w') {
      const w = s.w ?? phW;
      if (w == null) { toast(ex.a ? 'Escribe la ayuda de la máquina' : 'Escribe el peso', {icon: 'warning'}); return; }
      vals.w = w;
    }
    const r = s[field] ?? phR;
    if (!(r > 0)) { toast({sec: 'Escribe los segundos', min: 'Escribe los minutos'}[field] || 'Escribe las repeticiones', {icon: 'warning'}); return; }
    vals[field] = r;
    completeSet(it.key, i, vals);
    buzz(25);
  };
  const fillPrev = () => { if (!prev || s.done) return; if (kind === 'w' && prev.w != null) updateSet(it.key, i, 'w', prev.w); if (prev[field] != null) updateSet(it.key, i, field, prev[field]); };
  const setMenu = () => openMenu(s.type === 'w' ? 'Serie de calentamiento' : 'Serie ' + n, [
    kind === 'w' && {icon: 'flame', label: s.type === 'w' ? 'Marcar como serie efectiva' : 'Marcar como calentamiento', sub: 'El calentamiento no cuenta para volumen ni récords', onClick: () => toggleWarmup(it.key, i)},
    {icon: 'trash', label: 'Eliminar serie', danger: true, onClick: () => removeSet(it.key, i)}
  ]);
  const pr = s.done && kind === 'w' && !ex.a && s.type !== 'w' && best != null && s.w > best;
  return html`<div class=${cx('set-r', kind !== 'w' && 'two', s.done && 'ok')}>
    <button class=${cx('sn', s.type === 'w' && 'w')} onClick=${setMenu} aria-label="Opciones de la serie">${pr ? html`<${Icon} n="trophy" s=${18} style="color:var(--gold)"/>` : n}</button>
    <div class="prev" onClick=${fillPrev}>${prevTxt}</div>
    ${kind === 'w' && html`<${Cell} label="Peso" value=${s.w == null ? null : toUnit(s.w, unit)} placeholder=${phW == null ? '' : dec(toUnit(phW, unit))}
      onValue=${v => updateSet(it.key, i, 'w', v == null ? null : fromUnit(v, unit))}/>`}
    <${Cell} label=${HEAD[field]} mode="numeric" value=${s[field]} placeholder=${phR != null ? String(phR) : rangeTxt} onValue=${v => updateSet(it.key, i, field, v)}/>
    <button class=${cx('chk', s.done && 'on')} onClick=${check} aria-label=${s.done ? 'Desmarcar serie' : 'Completar serie'}><${Icon} n="check" w=${3}/></button></div>`;
}

function RestForm({it}) {
  const [v, setV] = useState(it.rest || 0);
  return html`<div class="row between"><span class="t">Descanso</span><${Stepper} value=${v} min=${0} max=${600} step=${15} fmt=${fmtRest} onChange=${setV}/></div>
    <div class="chips wrap mt12">${[45, 60, 90, 120, 180].map(x => html`<button class=${cx('chip', v === x && 'on')} onClick=${() => setV(x)}>${fmtRest(x)}</button>`)}</div>
    <button class="btn primary block mt16" onClick=${() => { setActiveRest(it.key, v); closeOverlay(); }}>Guardar</button>`;
}

function ExCard({it, idx, count}) {
  const st = store.state, a = st.active, unit = st.settings.unit, ex = getEx(it.ex);
  if (!ex) return null;
  const sug = suggest(st, {...it, before: a.start}, {deload: a.deload});
  const prev = sug.prev || [];
  const sugW = ex.t === 'w' && sug.w != null ? sug.w : null;
  const firstW = (it.sets.find(s => s.type !== 'w' && s.w != null) || {}).w;
  const refW = firstW ?? sugW ?? (prev[0] ? prev[0].w : null);
  const wus = ex.t === 'w' && !ex.a ? warmup(refW, st, ex.id) : null;
  const best = ex.t === 'w' ? exerciseSessions(st, ex.id, {before: a.start}).reduce((b, ses) => Math.max(b, ...ses.sets.map(x => x.w || 0)), 0) || null : null;
  const note = st.exNotes[ex.id] && st.exNotes[ex.id].note;
  const done = it.sets.length > 0 && it.sets.every(s => s.done);
  const field = FIELD[ex.t] || 'reps';
  const menu = () => openMenu(ex.n, [
    {icon: 'info', label: 'Técnica e historial', onClick: () => push('exercise', {id: ex.id})},
    {icon: 'swap', label: 'Cambiar ejercicio', sub: 'Mismo músculo, otra máquina o variante', onClick: () => openAlternatives(ex.id, id => swapActive(it.key, id))},
    wus && {icon: 'flame', label: 'Agregar calentamiento', sub: `${fmtW(wus[0].w, unit)} × ${wus[0].reps} y ${fmtW(wus[1].w, unit)} × ${wus[1].reps}`, onClick: () => addWarmups(it.key, wus)},
    ex.eq in PLATE_EQ && {icon: 'plate', label: 'Calculadora de discos', onClick: () => openPlates(ex.id, refW)},
    {icon: 'note', label: note ? 'Editar nota' : 'Agregar nota', sub: 'Ajustes de la máquina, agarre…', onClick: () => openNote(ex.id)},
    idx > 0 && {icon: 'arrowUp', label: 'Mover arriba', onClick: () => moveActive(it.key, -1)},
    idx < count - 1 && {icon: 'arrowDown', label: 'Mover abajo', onClick: () => moveActive(it.key, 1)},
    {icon: 'trash', label: 'Quitar ejercicio', danger: true, onClick: async () => {
      if (it.sets.some(s => s.done) && !await confirm({title: '¿Quitar el ejercicio?', text: 'Se perderán sus series completadas.', ok: 'Quitar', danger: true})) return;
      removeActive(it.key);
    }}
  ]);
  let wn = 0, wi = 0;
  const sugCls = {up: 'up', down: 'down', deload: 'deload'}[sug.type] || '';
  const sugIcon = {up: 'arrowUp', down: 'arrowDown', deload: 'refresh', cardio: 'heart'}[sug.type] || 'info';
  return html`<section class=${cx('ex-card', done && 'done')}>
    <div class="row" style="gap:10px;align-items:flex-start">
      <button onClick=${() => push('exercise', {id: ex.id})} aria-label=${'Ver ' + ex.n}><${Thumb} ex=${ex}/></button>
      <button class="col" style="text-align:left" onClick=${() => push('exercise', {id: ex.id})}>
        <div class="ex-name">${ex.n}</div>
        <div class="ex-sub">${exMuscleText(ex)}${it.reps && ex.t !== 'c' ? ` · ${it.reps[0] === it.reps[1] ? it.reps[0] : it.reps[0] + '–' + it.reps[1]}${ex.t === 't' ? ' s' : ' reps'}` : ''}${it.rir != null && ex.t === 'w' ? ` · RIR ${it.rir}` : ''}</div></button>
      <${IconBtn} n="more" label="Opciones del ejercicio" cls="sm" onClick=${menu}/></div>
    ${note && html`<div class="note-line" onClick=${() => openNote(ex.id)}><${Icon} n="note" s=${16}/><span class="ellipsis">${note}</span></div>`}
    ${sug.text && html`<div class=${'sug ' + sugCls}><${Icon} n=${sugIcon} s=${17}/><span>${sug.text}</span></div>`}
    <div class="sets">
      <div class=${cx('set-h', ex.t !== 'w' && 'two')}><span>SERIE</span><span>ANTERIOR</span>${ex.t === 'w' && html`<span>${ex.a ? 'AYUDA' : unit.toUpperCase()}</span>`}<span>${HEAD[field]}</span><span></span></div>
      ${it.sets.map((s, i) => {
        const isW = s.type === 'w', n = isW ? 'C' : ++wn;
        const wu = isW && wus ? wus[Math.min(wi++, wus.length - 1)] : null;
        return html`<${SetRow} key=${i} it=${it} i=${i} s=${s} n=${n} ex=${ex} prev=${isW ? null : prev[n - 1] || null} sugW=${sugW} sugType=${sug.type} wu=${wu} best=${best} unit=${unit}/>`;
      })}
    </div>
    <div class="ex-foot">
      <button class="btn sm" onClick=${() => addSet(it.key)}><${Icon} n="plus" s=${18}/>Serie</button>
      ${ex.t !== 'c' && html`<button class="btn sm" onClick=${() => openSheet('Descanso · ' + ex.n, () => html`<${RestForm} it=${it}/>`)}><${Icon} n="timer" s=${18}/>${it.rest ? fmtRest(it.rest) : 'Sin descanso'}</button>`}
      ${ex.eq in PLATE_EQ && html`<button class="btn sm" aria-label="Calculadora de discos" onClick=${() => openPlates(ex.id, refW)}><${Icon} n="plate" s=${18}/></button>`}
    </div></section>`;
}

/* Barra de descanso */
function RestBar() {
  const r = store.state.active.rest;
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, []);
  const left = Math.max(0, (r.until - now) / 1000);
  const next = r.key && store.state.active.items.find(i => i.key === r.key);
  return html`<div class="rest" role="timer" aria-live="off"><div class="fill" style=${`width:${(1 - left / Math.max(1, r.total)) * 100}%`}></div>
    <div class="in"><div class="col"><div class="lab ellipsis">${left > 0 ? 'Descanso' + (next ? ' · ' + exName(next.ex) : '') : '¡A la siguiente serie!'}</div>
      <div class="time">${left > 0 ? fmtClock(Math.ceil(left)) : '0:00'}</div></div>
      <button class="btn sm" onClick=${() => adjustRest(-15)} aria-label="Restar 15 segundos">−15</button>
      <button class="btn sm" onClick=${() => adjustRest(15)} aria-label="Sumar 15 segundos">+15</button>
      <button class="btn sm" style="background:var(--primary);color:#fff" onClick=${skipRest}>${left > 0 ? 'Saltar' : 'OK'}</button></div></div>`;
}

/* Alarma de fin de descanso (funciona también con el entrenamiento minimizado) */
export function RestAlarm() {
  const r = store.state.active && store.state.active.rest;
  const fired = useRef(false);
  useEffect(() => {
    if (!r) return;
    fired.current = false;
    const t = setInterval(() => {
      const left = r.until - Date.now();
      if (left > 0) { fired.current = false; return; }
      if (fired.current) return;
      fired.current = true;
      if (left > -30000) { beep(3); buzz([220, 120, 220]); }
      setTimeout(() => { const cur = store.state.active && store.state.active.rest; if (cur && cur.at === r.at && cur.until <= Date.now()) skipRest(); }, 6000);
    }, 300);
    return () => clearInterval(t);
  }, [r && r.at, r && r.until]);
  return null;
}

export function Player() {
  const st = store.state, a = st.active;
  useEffect(() => { if (!a) back(); }, [!a]);
  if (!a) return null;
  const unit = st.settings.unit;
  const total = a.items.reduce((n, it) => n + it.sets.length, 0);
  const doneN = a.items.reduce((n, it) => n + it.sets.filter(s => s.done).length, 0);
  const vol = a.items.reduce((v, it) => v + it.sets.filter(s => s.done && s.type !== 'w').reduce((x, s) => x + (s.w > 0 && s.reps > 0 ? s.w * s.reps : 0), 0), 0);
  const discard = async () => {
    if (await confirm({title: '¿Descartar el entrenamiento?', text: 'No se guardará nada de esta sesión.', ok: 'Descartar', danger: true})) { discardWorkout(); }
  };
  const finish = async () => {
    if (!doneN) { discard(); return; }
    const pending = total - doneN;
    if (pending && !await confirm({title: '¿Terminar el entrenamiento?', text: `Quedan ${pending} ${pending === 1 ? 'serie' : 'series'} sin marcar. Solo se guardan las completadas.`, ok: 'Terminar'})) return;
    const res = finishWorkout();
    if (res) replace('summary', {id: res.id, prs: res.prs});
  };
  return html`<main class="screen full">
    <div class="player-head">
      <div class="row" style="gap:4px">
        <${IconBtn} n="down" label="Minimizar" onClick=${() => back()}/>
        <button class="col" style="text-align:left" onClick=${() => openRename('Nombre del entrenamiento', a.name, renameActive)}>
          <div class="t ellipsis" style="font-size:17px">${a.name}</div><div class="xs faint">${fmtLong(todayISO())}</div></button>
        <button class="btn primary sm" onClick=${finish}>Terminar</button></div>
      <div class="pstats"><div><div class="v"><${Elapsed} start=${a.start}/></div><div class="l">Duración</div></div>
        <div><div class="v">${fmtVol(vol, unit)}</div><div class="l">Volumen</div></div>
        <div><div class="v">${doneN}/${total}</div><div class="l">Series</div></div></div>
      <div class="bar" style="height:4px;margin:0 12px"><i style=${`width:${total ? doneN / total * 100 : 0}%`}></i></div></div>
    ${a.deload && html`<${Callout} kind="info" icon="refresh">Semana de descarga: la mitad de las series, el mismo peso y lejos del fallo.</${Callout}>`}
    <div class="mt12">${a.items.length ? a.items.map((it, i) => html`<${ExCard} key=${it.key} it=${it} idx=${i} count=${a.items.length}/>`)
      : html`<${Empty} icon="dumbbell" title="Entrenamiento vacío" text="Agrega los ejercicios que harás hoy."/>`}</div>
    <button class="btn tonal block" onClick=${() => push('picker', {mode: 'active'})}><${Icon} n="plus"/>Agregar ejercicios</button>
    <button class="btn text danger block mt8" onClick=${discard}>Descartar entrenamiento</button>
    ${a.rest && html`<${RestBar} key=${a.rest.at}/>`}
  </main>`;
}

export function MiniPlayer() {
  const a = store.state.active;
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick(x => x + 1), 1000); return () => clearInterval(t); }, []);
  const rest = a.rest && a.rest.until > Date.now() ? (a.rest.until - Date.now()) / 1000 : null;
  return html`<button class="mini" onClick=${() => push('player')} aria-label="Abrir entrenamiento en curso">
    <span class="pulse"></span><div class="col" style="text-align:left"><b class="ellipsis">${a.name}</b>
    <span class="xs" style="opacity:.88">${rest != null ? 'Descanso · ' + fmtClock(Math.ceil(rest)) : 'En curso · ' + fmtClock((Date.now() - a.start) / 1000)}</span></div><${Icon} n="up"/></button>`;
}

/* Resumen al terminar */
export function Summary({id, prs = []}) {
  const st = store.state, w = st.workouts.find(x => x.id === id), unit = st.settings.unit;
  const [note, setNote] = useState(w ? w.note || '' : '');
  if (!w) return html`<main class="screen"><${Empty} title="Entrenamiento guardado"/></main>`;
  const wi = weekInfo(st);
  const setTxt = s => s.w ? `${dec(toUnit(s.w, unit))}×${s.reps}` : s.reps ? `${s.reps}` : s.sec ? `${s.sec} s` : `${s.min} min`;
  const share = () => shareText('Mi entrenamiento', `${w.name} · ${fmtLong(w.date)}\n${workoutMinutes(w)} min · ${workoutSets(w)} series · ${fmtVol(workoutVolume(w), unit)}${prs.length ? ` · ${prs.length} récord${prs.length > 1 ? 's' : ''}` : ''}\n\n`
    + w.items.map(it => `${exName(it.ex)}: ${it.sets.filter(s => s.type !== 'w').map(setTxt).join(', ')}`).join('\n') + '\n\nRegistrado con GymPlan');
  return html`<main class="screen full">
    <div class="finish-hero"><div class="badge"><${Icon} n="check" s=${44} w=${3}/></div>
      <h1 class="h1">¡Buen trabajo!</h1><div class="muted mt8">${w.name} · sesión ${wi.count} de ${wi.target} esta semana</div></div>
    <div class="stats two mt16">
      <div class="stat"><div class="v">${workoutMinutes(w)} min</div><div class="l">Duración</div></div>
      <div class="stat"><div class="v">${fmtVol(workoutVolume(w), unit)}</div><div class="l">Volumen</div></div>
      <div class="stat"><div class="v">${workoutSets(w)}</div><div class="l">${pl(workoutSets(w), 'Serie', 'Series')}</div></div>
      <div class="stat"><div class="v">${prs.length}</div><div class="l">${prs.length === 1 ? 'Récord' : 'Récords'}</div></div></div>
    ${prs.length > 0 && html`<div class="mt12">${prs.map(p => html`<div class="pr"><${Icon} n="trophy" cls="ico"/><div class="col"><div class="t">${exName(p.ex)}</div>
      <div class="small muted">${p.type === 'weight' ? `Peso máximo: ${fmtW(p.value, unit)} (antes ${fmtW(p.prev, unit)})` : `1RM estimado: ${fmtW(p.value, unit)} (antes ${fmtW(p.prev, unit)})`}</div></div></div>`)}</div>`}
    <div class="card mt12"><div class="t" style="margin-bottom:8px">Músculos trabajados</div><${BodyMap} levels=${heat(workSets(w), 8)} legend=${false} compact/></div>
    <div class="card mt12"><div class="t">¿Qué tan duro fue?</div>
      <div class="chips wrap mt12">${EFFORT.map(e => html`<button class=${cx('chip', w.effort === e.v && 'on')} onClick=${() => updateWorkout(w.id, {effort: e.v})}>${e.n}</button>`)}</div>
      <div class="field mt16" style="margin-bottom:0"><label>Nota</label><textarea placeholder="¿Cómo te sentiste? ¿Algo que ajustar?" value=${note} maxlength="300"
        onInput=${e => setNote(e.target.value)} onBlur=${() => updateWorkout(w.id, {note: note.trim()})}></textarea></div></div>
    <div class="btns mt16"><button class="btn outline" onClick=${share}><${Icon} n="share" s=${20}/>Compartir</button>
      <button class="btn primary" onClick=${() => { updateWorkout(w.id, {note: note.trim()}); backToRoot(); }}>Listo</button></div>
  </main>`;
}
