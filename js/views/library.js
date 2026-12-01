/* Biblioteca de ejercicios, selector, detalle con técnica, historial, gráficas y récords */
import {html, useState, useMemo} from '../vendor/preact-htm.js';
import {store, addActiveExercises, addItems, setExNote, addCustomExercise} from '../store.js';
import {allExercises, getEx, exGroup, exMuscleText, EQUIP, MUSCLES, PATTERNS, BASE} from '../data/exercises.js';
import {exerciseStats} from '../engine/progression.js';
import {fmtW, fmtVol, fmtLong, fmtShort, toUnit, fmtNum} from '../engine/util.js';
import {Icon} from '../ui/icons.js';
import {TopBar, IconBtn, Thumb, Seg, Chip, Stepper, LineChart, Empty, Callout, dec, cx} from '../ui/kit.js';
import {push, back, toast} from '../ui/nav.js';
import {ExRow, openNote} from './shared.js';
import {ExerciseAnim, BodyMap, hasAnim} from '../ui/anim.js';

const GROUPS = [['all', 'Todos'], ['legs', 'Piernas'], ['push', 'Empuje'], ['pull', 'Tirón'], ['core', 'Core'], ['cardio', 'Cardio']];
const norm = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function LibraryList({pick, onDone}) {
  const st = store.state;
  const [q, setQ] = useState('');
  const [g, setG] = useState('all');
  const [eq, setEq] = useState(null);
  const [sel, setSel] = useState([]);
  const list = useMemo(() => {
    const nq = norm(q.trim());
    return allExercises().filter(e => (g === 'all' || exGroup(e) === g) && (!eq || e.eq === eq)
      && (!nq || norm(e.n + ' ' + exMuscleText(e) + ' ' + EQUIP[e.eq]).includes(nq))).sort((a, b) => a.n.localeCompare(b.n, 'es'));
  }, [q, g, eq, st.custom.length]);
  const groups = [];
  list.forEach(e => { const L = e.n.charAt(0).toUpperCase(), last = groups[groups.length - 1]; if (last && last.L === L) last.items.push(e); else groups.push({L, items: [e]}); });
  const toggle = id => setSel(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  return html`
    <div class="search"><${Icon} n="search" s=${20} style="color:var(--text3)"/><input type="search" placeholder="Buscar ejercicio o músculo" value=${q} onInput=${e => setQ(e.target.value)} aria-label="Buscar"/>
      ${q && html`<button aria-label="Borrar búsqueda" onClick=${() => setQ('')}><${Icon} n="close" s=${20}/></button>`}</div>
    <div class="chips">${GROUPS.map(([k, l]) => html`<${Chip} on=${g === k} onClick=${() => setG(k)}>${l}</${Chip}>`)}</div>
    <div class="chips mt8">${Object.entries(EQUIP).map(([k, l]) => html`<${Chip} on=${eq === k} onClick=${() => setEq(eq === k ? null : k)}>${l}</${Chip}>`)}</div>
    <div class="xs faint" style="margin:12px 4px 0">${list.length} ejercicios</div>
    ${list.length ? groups.map(gr => html`<div class="letter">${gr.L}</div><div class="list">${gr.items.map(e => {
      const on = sel.includes(e.id);
      return html`<${ExRow} key=${e.id} ex=${e} onClick=${() => pick ? toggle(e.id) : push('exercise', {id: e.id})}
          meta=${html`${exMuscleText(e)} · ${EQUIP[e.eq]}${e.custom ? ' · Propio' : ''}`}
          right=${pick ? html`<div class=${cx('chk', on && 'on')} style="margin:0"><${Icon} n=${on ? 'check' : 'plus'} w=${2.6}/></div>` : html`<${Icon} n="right" s=${20} style="color:var(--text3)"/>`}/>`;
    })}</div>`) : html`<${Empty} icon="search" title="Sin resultados" text="Prueba con otro nombre o quita los filtros."><button class="btn tonal" onClick=${() => push('customEx')}>Crear ejercicio propio</button></${Empty}>`}
    ${pick && html`<div class="pick"><button class="btn primary block" style="box-shadow:var(--shadow)" disabled=${!sel.length} onClick=${() => onDone(sel)}>
      ${sel.length ? `Agregar ${sel.length} ${sel.length === 1 ? 'ejercicio' : 'ejercicios'}` : 'Elige uno o más ejercicios'}</button></div>`}`;
}

export function Library() {
  return html`<main class="screen"><${TopBar} noBack title="Ejercicios" actions=${html`<${IconBtn} n="plus" label="Crear ejercicio" onClick=${() => push('customEx')}/>`}/>
    <${LibraryList}/></main>`;
}

export function PickerScreen({mode, dayId}) {
  const done = ids => {
    if (mode === 'active') addActiveExercises(ids); else addItems(dayId, ids);
    back().then(() => toast(ids.length === 1 ? 'Ejercicio agregado' : `${ids.length} ejercicios agregados`, {icon: 'check'}));
  };
  return html`<main class="screen full"><${TopBar} title="Agregar ejercicios" actions=${html`<${IconBtn} n="plus" label="Crear ejercicio" onClick=${() => push('customEx')}/>`}/>
    <${LibraryList} pick onDone=${done}/></main>`;
}

const TABS = [['tec', 'Técnica'], ['hist', 'Historial'], ['chart', 'Gráficas'], ['rec', 'Récords']];
export function ExerciseScreen({id}) {
  const st = store.state, unit = st.settings.unit, ex = getEx(id);
  const [tab, setTab] = useState('tec');
  const [metric, setMetric] = useState('e1');
  if (!ex) return html`<main class="screen"><${TopBar} title="Ejercicio"/><${Empty} title="Ejercicio no encontrado"/></main>`;
  const stats = exerciseStats(st, id);
  const own = st.exNotes[id] || {};
  const w = ex.t === 'w';
  const muscles = Object.entries(ex.m).sort((a, b) => b[1] - a[1]);
  const setTxt = s => w ? `${fmtW(s.w, unit)} × ${s.reps}` : ex.t === 'bw' ? `${s.reps} repeticiones` : ex.t === 't' ? `${s.sec} s` : `${s.min} min`;
  const fmtM = {e1: v => fmtW(v, unit), w: v => fmtW(v, unit), vol: v => fmtVol(v, unit), reps: v => fmtNum(v)};
  const metrics = w ? [['e1', '1RM est.'], ['w', 'Peso máx.'], ['vol', 'Volumen'], ['reps', 'Reps']] : [['reps', ex.t === 't' ? 'Segundos' : ex.t === 'c' ? 'Minutos' : 'Reps']];
  const m = metrics.some(x => x[0] === metric) ? metric : metrics[0][0];
  const series = (stats.series[m] || []).map(p => ({d: p.d, v: m === 'reps' ? p.v : toUnit(p.v, unit)}));
  return html`<main class="screen"><${TopBar} title=${ex.n} sub=${exMuscleText(ex)}/>
    ${hasAnim(ex.id) ? html`<${ExerciseAnim} ex=${ex}/>` : html`<${Thumb} ex=${ex} cls="lg"/>`}
    <div class="chips wrap mt12"><span class="tag primary">${EQUIP[ex.eq]}</span>${muscles.map(([k, f]) => html`<span class=${cx('tag', f >= 1 && 'success')}>${MUSCLES[k].n}${f < 1 ? ' (apoyo)' : ''}</span>`)}
      <span class="tag">${PATTERNS[ex.pat] || ''}</span>${ex.l > 0 && html`<span class="tag gold">Requiere técnica</span>`}</div>
    <div class="mt16"><${Seg} value=${tab} options=${TABS} onChange=${setTab}/></div>
    ${tab === 'tec' && ex.eq !== 'cardio' && html`<div class="card mt12"><div class="t" style="margin-bottom:6px">Músculos que trabaja</div><${BodyMap} levels=${ex.m}/></div>`}
    ${tab === 'tec' && html`<div class="card mt12">${ex.s && ex.s.length ? html`<ol class="steps">${ex.s.map(s => html`<li>${s}</li>`)}</ol>` : html`<div class="small muted">Sin pasos registrados.</div>`}
        ${ex.e && html`<${Callout} kind="warn" icon="warning"><b>Error común:</b> ${ex.e}</${Callout}>`}
        ${ex.f && html`<${Callout} kind="info" icon="heart"><b>Si te molesta:</b> ${ex.f}</${Callout}>`}</div>
      <div class="card"><div class="row between"><div class="t">Tu nota</div><button class="link" onClick=${() => openNote(id)}>${own.note ? 'Editar' : 'Agregar'}</button></div>
        <div class="small muted mt8">${own.note || 'Anota el ajuste del asiento, el agarre o lo que te sirva.'}</div>
        ${w && html`<div class="row between mt16"><div class="col"><div class="t" style="font-size:15px">Incremento de carga</div><div class="xs faint">Cuánto sube la sugerencia en este ejercicio</div></div>
          <${Stepper} value=${own.inc || st.settings.increment} min=${0.5} max=${10} step=${0.5} fmt=${v => fmtW(v, unit)} onChange=${v => setExNote(id, {inc: v})}/></div>`}</div>`}
    ${tab === 'hist' && (stats.sessions.length ? stats.sessions.map(s => html`<div class="card mt12"><div class="row between"><b>${fmtLong(s.date)}</b></div>
        ${s.sets.map((x, i) => html`<div class="row small" style="margin-top:6px;gap:14px"><span class="faint num" style="width:18px">${i + 1}</span><span class="num">${setTxt(x)}</span></div>`)}</div>`)
      : html`<${Empty} icon="history" title="Aún sin historial" text="Cuando registres este ejercicio verás aquí cada sesión."/>`)}
    ${tab === 'chart' && html`<div class="card mt12">${metrics.length > 1 && html`<div class="chips">${metrics.map(([k, l]) => html`<${Chip} on=${m === k} onClick=${() => setMetric(k)}>${l}</${Chip}>`)}</div>`}
      <div class="mt12"><${LineChart} data=${series} fmt=${v => m === 'reps' ? fmtNum(v) : m === 'vol' ? fmtVol(v / (unit === 'lb' ? 2.2046226218 : 1), unit) : fmtNum(v, 1)} minSpan=${m === 'reps' ? 2 : 5}/></div>
      ${m === 'e1' && html`<div class="xs faint">1RM estimado con la fórmula de Epley a partir de tu mejor serie de cada sesión.</div>`}</div>`}
    ${tab === 'rec' && html`<div class="stats two mt12">${[['e1', '1RM estimado', w], ['w', 'Peso máximo', w], ['vol', 'Mejor volumen', w], ['reps', ex.t === 't' ? 'Más segundos' : ex.t === 'c' ? 'Más minutos' : 'Más repeticiones', true]]
      .filter(x => x[2]).map(([k, l]) => { const b = stats.best[k]; return html`<div class="stat"><div class="ic"><${Icon} n="trophy" s=${20} style="color:var(--gold)"/></div>
        <div class="v">${b ? (k === 'reps' ? fmtNum(b.v) : k === 'vol' ? fmtVol(b.v, unit) : fmtW(b.v, unit)) : '—'}</div><div class="l">${l}${b ? ' · ' + fmtShort(b.date) : ''}</div></div>`; })}</div>`}
  </main>`;
}

const PAT_FOR = {pecho: 'hpush', espalda: 'hpull', hombros: 'vpush', biceps: 'biceps', triceps: 'triceps', cuadriceps: 'squat', isquios: 'kneeFlex',
  gluteos: 'hipthrust', gemelos: 'calf', aductores: 'adduct', abdomen: 'core', lumbar: 'lowback'};
export function CustomExScreen() {
  const [v, setV] = useState({n: '', eq: 'maquina', m1: 'pecho', m2: '', t: 'w'});
  const set = p => setV(x => ({...x, ...p}));
  const save = () => {
    if (v.n.trim().length < 3) { toast('Escribe un nombre', {icon: 'warning'}); return; }
    const pat = v.eq === 'cardio' ? 'cardio' : PAT_FOR[v.m1];
    const ref = BASE.find(e => e.pat === pat) || BASE[0];
    const m = v.eq === 'cardio' ? {} : {[v.m1]: 1, ...(v.m2 && v.m2 !== v.m1 ? {[v.m2]: 0.5} : {})};
    const id = addCustomExercise({n: v.n.trim(), eq: v.eq, pat, m, t: v.eq === 'cardio' ? 'c' : v.t, p: ref.p, c: !!v.m2, s: [], r: 6});
    back().then(() => toast('Ejercicio creado', {icon: 'check'}));
    return id;
  };
  const muscleOpts = Object.entries(MUSCLES);
  return html`<main class="screen full"><${TopBar} title="Nuevo ejercicio"/>
    <div class="card"><div class="field"><label>Nombre</label><input value=${v.n} maxlength="40" placeholder="Ej.: Remo en máquina Hammer" onInput=${e => set({n: e.target.value})}/></div>
      <div class="field"><label>Equipo</label><select value=${v.eq} onChange=${e => set({eq: e.target.value})}>${Object.entries(EQUIP).map(([k, l]) => html`<option value=${k}>${l}</option>`)}</select></div>
      ${v.eq !== 'cardio' && html`<div class="grid2"><div class="field"><label>Músculo principal</label><select value=${v.m1} onChange=${e => set({m1: e.target.value})}>${muscleOpts.map(([k, x]) => html`<option value=${k}>${x.n}</option>`)}</select></div>
        <div class="field"><label>Secundario</label><select value=${v.m2} onChange=${e => set({m2: e.target.value})}><option value="">Ninguno</option>${muscleOpts.map(([k, x]) => html`<option value=${k}>${x.n}</option>`)}</select></div></div>
      <div class="field"><label>Se registra con</label><${Seg} value=${v.t} options=${[['w', 'Peso y reps'], ['bw', 'Solo reps'], ['t', 'Tiempo']]} onChange=${t => set({t})}/></div>`}</div>
    <button class="btn primary block" onClick=${save}>Crear ejercicio</button></main>`;
}
