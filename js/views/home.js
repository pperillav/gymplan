/* Inicio: próximo entrenamiento, semana, recuperación, hábitos y consejo del día */
import {html} from '../vendor/preact-htm.js';
import {store, nextDayIndex, toggleHabit, setSetting, exportBackup} from '../store.js';
import {dayMinutes, dayMuscles} from '../engine/generator.js';
import {weekInfo, weekStreak, recovery, totals, isDeload, programWeek, nutrition, weeklySeries} from '../engine/stats.js';
import {TIPS, HABITS, GOALS} from '../data/content.js';
import {todayISO, fmtLong, DIAS_C, fmtVol, seeded, dayNumber, daysBetween} from '../engine/util.js';
import {Icon} from '../ui/icons.js';
import {Ring, Bar, Section, cx} from '../ui/kit.js';
import {push, go} from '../ui/nav.js';
import {startDay} from './shared.js';
import {canInstall, install, updateReady, applyUpdate, downloadFile} from '../ui/device.js';

const HAB_ICON = {protein: 'food', sleep: 'moon', steps: 'steps', water: 'drop'};
const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'; };
export const recColor = pct => pct >= 90 ? 'var(--success)' : pct >= 60 ? 'var(--warning)' : 'var(--danger)';

function Banners() {
  const st = store.state;
  const out = [];
  if (updateReady()) out.push(html`<div class="banner"><${Icon} n="sparkle" style="color:var(--primary)"/><div class="col"><b>Versión nueva lista</b><span class="small muted">Tu progreso se conserva.</span></div><button class="btn primary sm" onClick=${applyUpdate}>Actualizar</button></div>`);
  if (canInstall()) out.push(html`<div class="banner"><${Icon} n="install" style="color:var(--primary)"/><div class="col"><b>Instala GymPlan</b><span class="small muted">Ábrela como una app, sin internet.</span></div><button class="btn primary sm" onClick=${install}>Instalar</button></div>`);
  const last = st.settings.lastBackup;
  if (st.workouts.length >= 6 && (!last || daysBetween(todayISO(), last) > 21)) out.push(html`<div class="banner"><${Icon} n="download" style="color:var(--primary)"/>
    <div class="col"><b>Guarda una copia</b><span class="small muted">Tus datos viven solo en este teléfono.</span></div>
    <button class="btn tonal sm" onClick=${() => { downloadFile('gymplan-copia-' + todayISO() + '.json', exportBackup()); setSetting('lastBackup', todayISO()); }}>Copiar</button></div>`);
  return out;
}

function Hero() {
  const st = store.state, a = st.active;
  if (a) return html`<div class="hero"><div class="overline">Entrenamiento en curso</div>
    <div class="h2" style="font-size:24px;margin:6px 0 2px">${a.name}</div>
    <div class="muted small">${a.items.reduce((n, it) => n + it.sets.filter(s => s.done).length, 0)} series completadas</div>
    <div class="btns mt16"><button class="btn white" onClick=${() => push('player')}><${Icon} n="play" s=${20}/>Continuar</button></div></div>`;
  if (!st.program || !st.program.days.length) return null;
  const i = nextDayIndex(st), d = st.program.days[i];
  const today = st.workouts.some(w => w.date === todayISO());
  const deload = isDeload(st);
  return html`<div class="hero">
    <div class="row between"><div class="overline">${today ? 'Hoy ya entrenaste · siguiente' : 'Tu próximo entrenamiento'}</div><div class="overline">Día ${i + 1} de ${st.program.days.length}</div></div>
    <div class="h2" style="font-size:26px;margin:8px 0 4px">${d.name}</div>
    <div class="muted small">${dayMuscles(d).join(' · ')}</div>
    <div class="row gap8 mt12 small" style="color:rgba(255,255,255,.9)"><${Icon} n="list" s=${17}/>${d.items.length} ejercicios<span style="opacity:.5">•</span><${Icon} n="clock" s=${17}/>~${dayMinutes(d)} min</div>
    ${deload && html`<div class="row gap8 mt12 small" style="background:rgba(255,255,255,.16);border-radius:12px;padding:8px 10px"><${Icon} n="refresh" s=${17}/>Semana de descarga: menos series, misma técnica.</div>`}
    <div class="btns mt16"><button class="btn white" onClick=${() => startDay(d.id)}><${Icon} n="play" s=${20}/>Empezar</button>
      <button class="btn ghost-white" onClick=${() => push('day', {dayId: d.id})}>Ver ejercicios</button></div></div>`;
}

function WeekCard() {
  const st = store.state, wi = weekInfo(st), today = todayISO();
  return html`<div class="card"><div class="row">
      <${Ring} pct=${wi.count / wi.target} size=${76} sw=${8} color="var(--success)"><div class="v">${wi.count}/${wi.target}</div><div class="l">sesiones</div></${Ring}>
      <div class="col" style="gap:4px"><div class="t">Esta semana</div>
        <div class="small muted">${wi.count >= wi.target ? '¡Meta cumplida! Descansa o suma cardio suave.' : `Te faltan ${wi.target - wi.count} para tu meta semanal.`}</div>
        ${programWeek(st) && html`<div class="xs faint">Semana ${programWeek(st)} de tu plan</div>`}</div></div>
    <div class="week">${wi.keys.map((k, i) => html`<div class=${cx('wd', wi.trained[i] && 'done', k === today && 'today')}>
      <span>${DIAS_C[i]}</span><div class="dot">${wi.trained[i] ? html`<${Icon} n="check" s=${18} w=${3}/>` : html`<span class="xs">${Number(k.slice(8))}</span>`}</div></div>`)}</div></div>`;
}

function Stats() {
  const st = store.state, t = totals(st), wk = weeklySeries(st, 1)[0];
  const streak = weekStreak(st);
  return html`<div class="stats">
    <div class="stat"><div class="ic"><${Icon} n="flame" s=${20}/></div><div class="v">${streak}</div><div class="l">${streak === 1 ? 'semana seguida' : 'semanas seguidas'}</div></div>
    <div class="stat"><div class="ic"><${Icon} n="calendar" s=${20}/></div><div class="v">${t.month}</div><div class="l">este mes</div></div>
    <div class="stat"><div class="ic"><${Icon} n="dumbbell" s=${20}/></div><div class="v">${fmtVol(wk.volume, st.settings.unit)}</div><div class="l">volumen semanal</div></div></div>`;
}

function RecoveryCard() {
  const st = store.state;
  if (!st.workouts.length) return null;
  const rec = recovery(st).filter(r => r.m !== 'aductores' && r.m !== 'lumbar').slice(0, 6);
  return html`<${Section} title="Recuperación muscular"/>
    <div class="card"><div class="rec">${rec.map(r => html`<div class="rec-item"><div class="row"><span>${r.n}</span><b class="num" style=${`color:${recColor(r.pct)}`}>${r.pct >= 100 ? 'Listo' : r.pct + ' %'}</b></div><${Bar} pct=${r.pct} color=${recColor(r.pct)}/></div>`)}</div>
    <div class="xs faint mt12">Estimado según las series de cada músculo y las horas desde tu última sesión.</div></div>`;
}

function Habits() {
  const st = store.state, d = todayISO(), h = st.habits[d] || {};
  const n = HABITS.filter(x => h[x.id]).length;
  return html`<${Section} title=${`Hábitos de hoy · ${n}/${HABITS.length}`}/>
    <div class="chips wrap">${HABITS.map(x => html`<button class=${cx('habit', h[x.id] && 'on')} aria-pressed=${!!h[x.id]} onClick=${() => toggleHabit(d, x.id)}>
      <${Icon} n=${h[x.id] ? 'check' : HAB_ICON[x.id]} s=${18}/>${x.n}</button>`)}</div>`;
}

function Tip() {
  const st = store.state, goal = st.profile && st.profile.goal;
  const list = TIPS.filter(t => t.g === '*' || t.g === goal);
  const t = list[Math.floor(seeded(dayNumber())() * list.length)];
  const n = nutrition(st.profile);
  return html`<${Section} title="Para tu objetivo"/>
    <div class="card row" style="align-items:flex-start"><div class="li-icon" style="color:var(--gold);background:var(--gold-soft)"><${Icon} n="sparkle" s=${20}/></div>
      <div class="col"><div class="xs faint" style="font-weight:700">CONSEJO DEL DÍA</div><div class="small" style="line-height:1.45;margin-top:2px">${t.t}</div></div></div>
    ${n && html`<button class="card tap row" style="width:100%;text-align:left" onClick=${() => push('nutrition')}>
      <div class="li-icon" style="color:var(--success);background:var(--success-soft)"><${Icon} n="food" s=${20}/></div>
      <div class="col"><div class="t">${n.kcal.toLocaleString('es-CO')} kcal · ${n.protein} g de proteína</div><div class="small muted">Tu meta diaria para ${GOALS[st.profile.goal].n.toLowerCase()}</div></div>
      <${Icon} n="right" s=${20} style="color:var(--text3)"/></button>`}`;
}

export function Home() {
  const st = store.state, name = st.profile && st.profile.name;
  return html`<main class="screen">
    <div class="row between" style="padding:calc(18px + env(safe-area-inset-top)) 4px 14px">
      <div class="col"><div class="small faint">${fmtLong(todayISO())}</div>
        <h1 class="h1">${greet()}${name ? ', ' + name : ''}</h1></div>
      <button class="avatar" style="width:44px;height:44px;font-size:18px" aria-label="Perfil" onClick=${() => go('profile')}>${(name || 'G').trim().charAt(0).toUpperCase()}</button></div>
    <${Banners}/><${Hero}/><${WeekCard}/><${Stats}/><${RecoveryCard}/><${Habits}/><${Tip}/>
  </main>`;
}
