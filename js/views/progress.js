/* Progreso: resumen, cuerpo, historial, detalle de entrenamiento y medidas */
import {html, useState} from '../vendor/preact-htm.js';
import {store, addBody, deleteBody, deleteWorkout, updateWorkout} from '../store.js';
import {weeklySeries, totals, muscleSetsWeek, strengthTrend, assessment, weightTrend, composition, workoutVolume, workoutSets, workoutMinutes} from '../engine/stats.js';
import {exerciseStats} from '../engine/progression.js';
import {VOLUME_TARGET} from '../engine/generator.js';
import {MUSCLES, MAJOR, getEx, exName} from '../data/exercises.js';
import {EFFORT} from '../data/content.js';
import {pl, todayISO, fmtDM, fmtLong, fmtShort, monthName, parseIso, iso, fmtVol, fmtW, toUnit, fromUnit, fmtNum, round, DIAS_C, addDays, mondayOf} from '../engine/util.js';
import {Icon} from '../ui/icons.js';
import {TopBar, IconBtn, Seg, Bar, BarChart, LineChart, Empty, Section, NumField, Callout, dec, cx} from '../ui/kit.js';
import {push, back, openSheet, openMenu, closeOverlay, confirm, toast, ui} from '../ui/nav.js';
import {startRepeat} from './shared.js';
import {BodyMap, heat} from '../ui/anim.js';

/* ---------- Registrar medidas ---------- */
function MeasureForm({entry}) {
  const st = store.state, unit = st.settings.unit;
  const e = entry || {};
  const [v, setV] = useState({date: e.date || todayISO(), weight: e.weight ? round(toUnit(e.weight, unit), 1) : null, waist: e.waist ?? null, neck: e.neck ?? null, hip: e.hip ?? null, chest: e.chest ?? null, fat: e.fat ?? null});
  const set = p => setV(x => ({...x, ...p}));
  const save = () => {
    const out = {date: v.date, weight: v.weight ? round(fromUnit(v.weight, unit), 2) : null, waist: v.waist, neck: v.neck, hip: v.hip, chest: v.chest, fat: v.fat};
    if (!out.weight && !out.waist && !out.neck && !out.hip && !out.chest && !out.fat) { toast('Escribe al menos una medida', {icon: 'warning'}); return; }
    Object.keys(out).forEach(k => { if (out[k] === null) delete out[k]; });
    addBody(out); closeOverlay().then(() => toast('Medidas guardadas', {icon: 'check'}));
  };
  return html`<div class="field"><label>Fecha</label><input type="date" value=${v.date} max=${todayISO()} onInput=${ev => set({date: ev.target.value || todayISO()})}/></div>
    <div class="grid2"><${NumField} label="Peso" unit=${unit} value=${v.weight} onChange=${x => set({weight: x})}/><${NumField} label="Cintura (ombligo)" unit="cm" value=${v.waist} onChange=${x => set({waist: x})}/>
      <${NumField} label="Cuello" unit="cm" value=${v.neck} onChange=${x => set({neck: x})}/><${NumField} label="Cadera" unit="cm" value=${v.hip} onChange=${x => set({hip: x})}/>
      <${NumField} label="Pecho" unit="cm" value=${v.chest} onChange=${x => set({chest: x})}/><${NumField} label="Grasa (báscula)" unit="%" value=${v.fat} onChange=${x => set({fat: x})}/></div>
    <p class="xs faint" style="margin:0 0 12px">Con cintura y cuello (y cadera, si eres mujer) estimamos tu % de grasa. Mide siempre en ayunas y en el mismo lugar.</p>
    <button class="btn primary block" onClick=${save}>Guardar</button>`;
}
export const openMeasure = entry => openSheet(entry ? 'Editar medidas' : 'Registrar medidas', () => html`<${MeasureForm} entry=${entry}/>`);

/* ---------- Resumen ---------- */
function Summary() {
  const st = store.state, unit = st.settings.unit, t = totals(st), p = st.profile;
  const ws = weeklySeries(st, 8);
  const ms = muscleSetsWeek(st), [lo, hi] = VOLUME_TARGET[p.level] || [10, 16];
  const fz = strengthTrend(st);
  const mains = [...new Set((st.program ? st.program.days : []).flatMap(d => d.items.filter(i => i.role === 'main').map(i => i.ex)))]
    .map(id => ({id, s: exerciseStats(st, id)})).filter(x => x.s.best.e1);
  if (!st.workouts.length) return html`<${Empty} icon="trend" title="Tu progreso aparecerá aquí" text="Completa tu primer entrenamiento para ver gráficas, récords y tendencias."/>`;
  return html`<div class="stats mt12">
      <div class="stat"><div class="v">${t.workouts}</div><div class="l">${t.workouts === 1 ? 'Entrenamiento' : 'Entrenamientos'}</div></div>
      <div class="stat"><div class="v">${t.minutes < 60 ? t.minutes + ' min' : fmtNum(t.minutes / 60, 1) + ' h'}</div><div class="l">Tiempo total</div></div>
      <div class="stat"><div class="v">${fmtVol(t.volume, unit)}</div><div class="l">Volumen total</div></div></div>
    <div class="card"><div class="t">Entrenamientos por semana</div><div class="xs faint">La línea verde es tu meta (${p.days})</div>
      <div class="mt12"><${BarChart} data=${ws.map((w, i) => ({l: fmtDM(w.wk), v: w.count, hl: i === ws.length - 1}))} target=${p.days} color="var(--success)"/></div></div>
    <div class="card"><div class="t">Volumen por semana</div><div class="xs faint">Peso × repeticiones de tus series efectivas</div>
      <div class="mt12"><${BarChart} data=${ws.map((w, i) => ({l: fmtDM(w.wk), v: w.volume, hl: i === ws.length - 1}))} fmt=${v => { const x = toUnit(v, unit); return x >= 1000 ? fmtNum(x / 1000, 1) + 'k' : fmtNum(x); }}/></div></div>
    <div class="card"><div class="t">Series de esta semana</div><div class="xs faint">Meta para tu nivel: ${lo}–${hi} por músculo</div>
      <div class="mt12"><${BodyMap} levels=${heat(ms, hi)} legend=${false} compact/></div>
      ${MAJOR.map(m => { const v = Math.round(ms[m] || 0); return html`<div class="vol-row"><span>${MUSCLES[m].n}</span><${Bar} pct=${v / hi * 100} color=${v >= lo ? 'var(--success)' : 'var(--primary)'}/><b>${v}</b></div>`; })}</div>
    ${fz && html`<div class="card row"><div class="li-icon" style=${fz.pct >= 0 ? 'color:var(--success);background:var(--success-soft)' : 'color:var(--warning);background:var(--warning-soft)'}><${Icon} n=${fz.pct >= 0 ? 'trend' : 'arrowDown'}/></div>
      <div class="col"><div class="t">Fuerza ${fz.pct >= 0 ? '+' : ''}${fmtNum(fz.pct, 1)} %</div><div class="small muted">1RM estimado en tus básicos: últimas 2 semanas frente a las 4 anteriores</div></div></div>`}
    ${mains.length > 0 && html`<${Section} title="Tus básicos · 1RM estimado"/><div class="list">${mains.map(x => html`<button class="li" onClick=${() => push('exercise', {id: x.id})}>
      <div class="li-icon"><${Icon} n="trophy" s=${20} style="color:var(--gold)"/></div><div class="col"><div class="t ellipsis">${exName(x.id)}</div><div class="meta">Mejor: ${fmtShort(x.s.best.e1.date)}</div></div>
      <b class="num">${fmtW(x.s.best.e1.v, unit)}</b></button>`)}</div>`}`;
}

/* ---------- Cuerpo ---------- */
function Body() {
  const st = store.state, unit = st.settings.unit, p = st.profile;
  const a = assessment(st), wt = weightTrend(st);
  const last = [...st.body].reverse().find(b => b.weight);
  const lastM = [...st.body].reverse().find(b => b.waist || b.neck || b.hip || b.chest || b.fat);
  const comp = lastM ? composition({...lastM, weight: lastM.weight || (last && last.weight)}, p) : null;
  const weights = st.body.filter(b => b.weight).slice(-60).map(b => ({d: b.date, v: toUnit(b.weight, unit)}));
  const waists = st.body.filter(b => b.waist).slice(-30).map(b => ({d: b.date, v: b.waist}));
  return html`<div class=${'card assess mt12 ' + a.color}><div class="tt">${a.title}</div><div class="small muted mt8">${a.text}</div>
      ${a.lines.map(l => html`<div class="small" style="margin-top:6px">• ${l}</div>`)}</div>
    <button class="btn primary block" onClick=${() => openMeasure()}><${Icon} n="plus"/>Registrar peso y medidas</button>
    <div class="card mt12"><div class="row between"><div class="col"><div class="t">Peso</div><div class="xs faint">${wt ? `Tendencia: ${wt.kgWeek >= 0 ? '+' : ''}${dec(round(toUnit(wt.kgWeek, unit), 2))} ${unit}/semana` : 'Pésate 3 veces por semana para ver tu tendencia'}</div></div>
      <div class="h2 num">${last ? fmtW(round(last.weight, 1), unit) : '—'}</div></div>
      <div class="mt12"><${LineChart} data=${weights} minSpan=${2}/></div></div>
    ${comp && html`<div class="stats"><div class="stat"><div class="v">${fmtNum(comp.fat, 1)} %</div><div class="l">Grasa${comp.estimated ? ' (estimada)' : ''}</div></div>
      <div class="stat"><div class="v">${fmtW(round(comp.lean, 1), unit)}</div><div class="l">Masa magra</div></div><div class="stat"><div class="v">${fmtW(round(comp.fatKg, 1), unit)}</div><div class="l">Masa grasa</div></div></div>`}
    ${waists.length > 1 && html`<div class="card"><div class="t">Cintura</div><div class="mt12"><${LineChart} data=${waists} color="var(--warning)" minSpan=${3} fmt=${v => fmtNum(v, 1) + ' cm'}/></div></div>`}
    ${lastM && html`<div class="card"><div class="row between"><div class="t">Últimas medidas</div><span class="xs faint">${fmtShort(lastM.date)}</span></div>
      <div class="grid2 mt12">${[['waist', 'Cintura'], ['neck', 'Cuello'], ['hip', 'Cadera'], ['chest', 'Pecho']].filter(([k]) => lastM[k]).map(([k, l]) => html`<div><div class="xs faint">${l}</div><b class="num">${fmtNum(lastM[k], 1)} cm</b></div>`)}</div></div>`}
    ${st.body.length > 0 && html`<button class="btn outline block" onClick=${() => push('measures')}>Ver todas las medidas</button>`}
    ${!p.height && html`<${Callout} kind="info">Agrega tu altura en Perfil para estimar tu % de grasa.</${Callout}>`}`;
}

/* ---------- Historial ---------- */
export function History() {
  const st = store.state, unit = st.settings.unit;
  const now = new Date();
  const [ym, setYm] = useState([now.getFullYear(), now.getMonth()]);
  const [y, m] = ym;
  const first = new Date(y, m, 1, 12), start = mondayOf(first);
  const days = Array.from({length: 42}, (_, i) => addDays(start, i));
  const prefix = `${y}-${String(m + 1).padStart(2, '0')}`;
  const inMonth = st.workouts.filter(w => w.date.startsWith(prefix)).reverse();
  const recent = inMonth.length ? [] : [...st.workouts].reverse().slice(0, 10);
  const byDay = new Set(st.workouts.map(w => w.date));
  const shift = d => { const nd = new Date(y, m + d, 1); setYm([nd.getFullYear(), nd.getMonth()]); };
  const today = todayISO();
  const rows = days.slice(35).every(d => d.getMonth() !== m) ? days.slice(0, 35) : days;
  return html`<div class="card mt12"><div class="row between"><button class="icon-btn sm" aria-label="Mes anterior" onClick=${() => shift(-1)}><${Icon} n="left"/></button>
      <b>${monthName(y, m)}</b><button class="icon-btn sm" aria-label="Mes siguiente" onClick=${() => shift(1)}><${Icon} n="right"/></button></div>
    <div class="cal mt8">${DIAS_C.map(d => html`<div class="h">${d}</div>`)}${rows.map(d => { const k = iso(d); return html`<div class=${cx('d', byDay.has(k) && 'on', k === today && 'today', d.getMonth() !== m && 'out')}
      onClick=${() => { const w = st.workouts.filter(x => x.date === k); if (w.length) push('workout', {id: w[w.length - 1].id}); }}>${d.getDate()}</div>`; })}</div></div>
    ${!inMonth.length && recent.length > 0 && html`<${Section} title="Últimos entrenamientos"/>`}
    ${(inMonth.length ? inMonth : recent).length ? (inMonth.length ? inMonth : recent).map(w => html`<button class="card tap" style="width:100%;text-align:left;display:block" onClick=${() => push('workout', {id: w.id})}>
      <div class="row between"><div class="col"><div class="t">${w.name}</div><div class="small muted">${fmtLong(w.date)}</div></div>${w.prs > 0 && html`<span class="tag gold"><${Icon} n="trophy" s=${14}/>${w.prs}</span>`}</div>
      <div class="row small muted mt8" style="gap:16px"><span>${workoutMinutes(w)} min</span><span>${workoutSets(w)} ${pl(workoutSets(w), 'serie', 'series')}</span><span>${fmtVol(workoutVolume(w), unit)}</span></div>
      <div class="xs faint mt8 ellipsis">${w.items.map(it => exName(it.ex)).join(' · ')}</div></button>`)
      : html`<${Empty} icon="calendar" title="Sin entrenamientos este mes"/>`}`;
}
export const HistoryScreen = () => html`<main class="screen"><${TopBar} title="Historial"/><${History}/></main>`;

export function Progress() {
  const [tab, setTab] = useState(ui.progressTab || 'sum');
  const pick = t => { ui.progressTab = t; setTab(t); };
  return html`<main class="screen"><${TopBar} noBack title="Progreso"/>
    <${Seg} value=${tab} options=${[['sum', 'Resumen'], ['body', 'Cuerpo'], ['hist', 'Historial']]} onChange=${pick}/>
    ${tab === 'sum' ? html`<${Summary}/>` : tab === 'body' ? html`<${Body}/>` : html`<${History}/>`}</main>`;
}

/* ---------- Detalle de un entrenamiento ---------- */
export function WorkoutScreen({id}) {
  const st = store.state, unit = st.settings.unit, w = st.workouts.find(x => x.id === id);
  if (!w) return html`<main class="screen"><${TopBar} title="Entrenamiento"/><${Empty} title="Este entrenamiento ya no existe"/></main>`;
  const menu = () => openMenu(w.name, [
    {icon: 'repeat', label: 'Repetir este entrenamiento', onClick: () => startRepeat(w.id)},
    {icon: 'trash', label: 'Eliminar', danger: true, onClick: async () => {
      if (await confirm({title: '¿Eliminar este entrenamiento?', text: 'Se borra del historial y de tus estadísticas.', ok: 'Eliminar', danger: true})) { await back(); deleteWorkout(w.id); toast('Entrenamiento eliminado'); }
    }}
  ]);
  const setTxt = s => s.w != null && s.reps ? `${fmtW(s.w, unit)} × ${s.reps}` : s.reps ? `${s.reps} reps` : s.sec ? `${s.sec} s` : s.min ? `${s.min} min` : '—';
  return html`<main class="screen"><${TopBar} title=${w.name} sub=${fmtLong(w.date)} actions=${html`<${IconBtn} n="more" label="Opciones" onClick=${menu}/>`}/>
    <div class="stats two"><div class="stat"><div class="v">${workoutMinutes(w)} min</div><div class="l">Duración</div></div><div class="stat"><div class="v">${fmtVol(workoutVolume(w), unit)}</div><div class="l">Volumen</div></div>
      <div class="stat"><div class="v">${workoutSets(w)}</div><div class="l">${pl(workoutSets(w), 'Serie', 'Series')}</div></div><div class="stat"><div class="v">${w.prs || 0}</div><div class="l">${pl(w.prs || 0, 'Récord', 'Récords')}</div></div></div>
    <div class="card"><div class="t">Esfuerzo</div><div class="chips wrap mt8">${EFFORT.map(e => html`<button class=${cx('chip', w.effort === e.v && 'on')} onClick=${() => updateWorkout(w.id, {effort: e.v})}>${e.n}</button>`)}</div>
      ${w.note && html`<div class="small muted mt12">“${w.note}”</div>`}</div>
    ${w.items.map(it => html`<div class="card"><button class="row" style="width:100%;text-align:left" onClick=${() => push('exercise', {id: it.ex})}><div class="col"><div class="ex-name">${exName(it.ex)}</div></div><${Icon} n="right" s=${18} style="color:var(--text3)"/></button>
      ${it.sets.map((s, i) => html`<div class="row small" style="margin-top:6px;gap:14px"><span class=${s.type === 'w' ? 'num' : 'faint num'} style=${`width:18px;${s.type === 'w' ? 'color:var(--warning)' : ''}`}>${s.type === 'w' ? 'C' : it.sets.slice(0, i + 1).filter(x => x.type !== 'w').length}</span><span class="num">${setTxt(s)}</span></div>`)}</div>`)}
  </main>`;
}

/* ---------- Todas las medidas ---------- */
export function MeasuresScreen() {
  const st = store.state, unit = st.settings.unit;
  const list = [...st.body].reverse();
  return html`<main class="screen"><${TopBar} title="Medidas" actions=${html`<${IconBtn} n="plus" label="Registrar" onClick=${() => openMeasure()}/>`}/>
    ${list.length ? html`<div class="list">${list.map(b => html`<button class="li" onClick=${() => openMenu(fmtLong(b.date), [
        {icon: 'edit', label: 'Editar', onClick: () => openMeasure(b)},
        {icon: 'trash', label: 'Eliminar', danger: true, onClick: () => deleteBody(b.date)}])}>
      <div class="col"><div class="t">${fmtLong(b.date)}</div>
        <div class="meta">${[b.weight && fmtW(b.weight, unit), b.waist && `cintura ${fmtNum(b.waist, 1)}`, b.neck && `cuello ${fmtNum(b.neck, 1)}`, b.hip && `cadera ${fmtNum(b.hip, 1)}`, b.fat && `${fmtNum(b.fat, 1)} % grasa`].filter(Boolean).join(' · ')}</div></div>
      <${Icon} n="more" s=${20} style="color:var(--text3)"/></button>`)}</div>` : html`<${Empty} icon="ruler" title="Sin medidas" text="Registra tu peso y tus perímetros para seguir tu composición corporal."/>`}
  </main>`;
}
