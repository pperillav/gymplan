/* Perfil: objetivo y plan, nutrición, ajustes, datos y fundamentos */
import {html, useState} from '../vendor/preact-htm.js';
import {store, updateProfile, setSetting, exportBackup, importBackup, resetAll} from '../store.js';
import {GOALS, LEVELS, PLACES, FOCUS, ACTIVITY, PROTEIN_FOODS, SCIENCE, REFERENCES} from '../data/content.js';
import {nutrition, totals} from '../engine/stats.js';
import {splitFor} from '../engine/generator.js';
import {todayISO, toUnit, fromUnit, round, fmtW, fmtNum} from '../engine/util.js';
import {Icon} from '../ui/icons.js';
import {TopBar, Seg, Switch, Chip, Stepper, NumField, Ring, Callout, Empty, Section, cx} from '../ui/kit.js';
import {push, back, confirm, toast} from '../ui/nav.js';
import {Opt} from './onboarding.js';
import {VERSION, canInstall, install, downloadFile, pickFile, shareText, updateReady, applyUpdate} from '../ui/device.js';

const APP_URL = 'https://pperillav.github.io/gymplan/';
const Item = ({icon, title, sub, onClick, right, color}) => html`<button class="li" onClick=${onClick}>
  <div class="li-icon" style=${color ? `color:${color};background:color-mix(in srgb, ${color} 14%, transparent)` : ''}><${Icon} n=${icon} s=${21}/></div>
  <div class="col"><div class="t">${title}</div>${sub && html`<div class="meta">${sub}</div>`}</div>${right ?? html`<${Icon} n="right" s=${20} style="color:var(--text3)"/>`}</button>`;

export function Profile() {
  const st = store.state, p = st.profile, t = totals(st);
  const backup = () => { downloadFile('gymplan-copia-' + todayISO() + '.json', exportBackup()); setSetting('lastBackup', todayISO()); toast('Copia descargada', {icon: 'download'}); };
  const restore = async () => {
    const txt = await pickFile(); if (!txt) return;
    if (!await confirm({title: '¿Restaurar esta copia?', text: 'Reemplaza todos los datos actuales de la app por los del archivo.', ok: 'Restaurar', danger: true})) return;
    try { const s = importBackup(txt); toast(`Copia restaurada: ${s.workouts.length} entrenamientos`, {icon: 'check'}); } catch (e) { toast('El archivo no es una copia válida de GymPlan', {icon: 'warning'}); }
  };
  const wipe = async () => {
    if (!await confirm({title: '¿Borrar todos los datos?', text: 'Se eliminan tu plan, tu historial y tus medidas de este teléfono. No se puede deshacer. Descarga antes una copia si la quieres conservar.', ok: 'Borrar todo', danger: true})) return;
    resetAll();
  };
  return html`<main class="screen"><${TopBar} noBack title="Perfil"/>
    <div class="card row"><div class="avatar">${(p.name || 'G').trim().charAt(0).toUpperCase()}</div>
      <div class="col"><div class="h2">${p.name || 'Tu perfil'}</div><div class="small muted">${GOALS[p.goal].n} · ${LEVELS[p.level].n}</div>
        <div class="xs faint">${t.workouts} ${t.workouts === 1 ? 'entrenamiento' : 'entrenamientos'} · desde ${new Date(st.meta.created + 'T12:00').toLocaleDateString('es-CO', {month: 'short', year: 'numeric'})}</div></div></div>
    ${updateReady() && html`<div class="banner"><${Icon} n="sparkle"/><div class="col"><b>Versión nueva lista</b></div><button class="btn primary sm" onClick=${applyUpdate}>Actualizar</button></div>`}
    <${Section} title="Mi plan"/>
    <div class="list"><${Item} icon="target" title="Objetivo y preferencias" sub=${`${p.days} días · ${p.duration} min · ${PLACES[p.equipment].n}`} onClick=${() => push('goals')}/>
      <${Item} icon="food" color="var(--success)" title="Nutrición" sub="Calorías, proteína y alimentos" onClick=${() => push('nutrition')}/>
      <${Item} icon="ruler" color="var(--warning)" title="Medidas corporales" sub=${st.body.length ? `${st.body.length} ${st.body.length === 1 ? 'registro' : 'registros'}` : 'Peso, cintura, % de grasa'} onClick=${() => push('measures')}/></div>
    <${Section} title="App"/>
    <div class="list"><${Item} icon="settings" title="Ajustes" sub="Unidades, tema, descansos, sonido" onClick=${() => push('settings')}/>
      <${Item} icon="flask" color="var(--cardio)" title="Cómo funciona tu plan" sub="La ciencia detrás de cada decisión" onClick=${() => push('science')}/>
      ${canInstall() && html`<${Item} icon="install" title="Instalar GymPlan" sub="Ábrela como app y úsala sin internet" onClick=${install}/>`}
      <${Item} icon="share" title="Compartir GymPlan" sub="Envía el enlace a quien quieras" onClick=${() => shareText('GymPlan', 'Mi app de entrenamiento: planes según tu objetivo y registro de cada serie.', APP_URL)}/></div>
    <${Section} title="Tus datos"/>
    <div class="list"><${Item} icon="download" title="Descargar copia de seguridad" sub=${st.settings.lastBackup ? 'Última: ' + st.settings.lastBackup : 'Nunca'} onClick=${backup}/>
      <${Item} icon="upload" title="Restaurar una copia" sub="Desde un archivo .json" onClick=${restore}/>
      <${Item} icon="trash" color="var(--danger)" title="Borrar todos los datos" onClick=${wipe} right=${null}/></div>
    <p class="xs faint" style="text-align:center;margin:18px 0 0">GymPlan ${VERSION} · Tus datos se guardan solo en este teléfono.</p></main>`;
}

/* Cambiar objetivo y preferencias (rehace el plan si cambia lo que lo define) */
export function GoalsScreen() {
  const st = store.state, unit = st.settings.unit;
  const [p, setP] = useState({...st.profile, weightDisp: st.profile.weight ? round(toUnit(st.profile.weight, unit), 1) : null, focus: st.profile.focus || []});
  const set = x => setP(v => ({...v, ...x}));
  const KEYS = ['goal', 'level', 'days', 'duration', 'equipment', 'preferMachines', 'focus'];
  const planChanged = KEYS.some(k => JSON.stringify(p[k]) !== JSON.stringify(st.profile[k]));
  const save = async () => {
    const {weightDisp, ...rest} = p;
    const patch = {...rest, weight: weightDisp ? round(fromUnit(weightDisp, unit), 2) : null};
    if (planChanged && !await confirm({title: '¿Rehacer tu plan?', text: 'Cambiaste lo que define tu plan. Se crearán días nuevos; tu historial no se toca.', ok: 'Rehacer plan'})) return;
    updateProfile(patch, planChanged);
    await back(); toast(planChanged ? 'Plan actualizado' : 'Perfil guardado', {icon: 'check'});
  };
  return html`<main class="screen full"><${TopBar} title="Objetivo y preferencias"/>
    <${Section} title="Objetivo"/>${Object.entries(GOALS).map(([k, g]) => html`<${Opt} on=${p.goal === k} icon=${g.icon} title=${g.n} desc=${g.d} onClick=${() => set({goal: k})}/>`)}
    <${Section} title="Experiencia"/><${Seg} value=${p.level} options=${Object.entries(LEVELS).map(([k, l]) => [k, l.n])} onChange=${v => set({level: v})}/>
    <${Section} title="Días y duración"/><div class="card"><div class="row between"><div class="col"><div class="t">Días por semana</div><div class="xs faint">${splitFor(p.days, p.level).name}</div></div>
      <${Stepper} value=${p.days} min=${2} max=${6} onChange=${v => set({days: v})}/></div>
      <div class="chips wrap mt12">${[30, 45, 60, 75, 90].map(m => html`<${Chip} on=${p.duration === m} onClick=${() => set({duration: m})}>${m} min</${Chip}>`)}</div></div>
    <${Section} title="Dónde entrenas"/>${Object.entries(PLACES).map(([k, pl]) => html`<${Opt} on=${p.equipment === k} icon=${pl.icon} title=${pl.n} desc=${pl.d} onClick=${() => set({equipment: k})}/>`)}
    ${p.equipment === 'gym' && html`<div class="card row"><div class="col"><div class="t">Prefiero máquinas</div><div class="small muted">El peso libre queda como alternativa.</div></div><${Switch} on=${p.preferMachines} onChange=${v => set({preferMachines: v})} label="Prefiero máquinas"/></div>`}
    <${Section} title="Músculos prioritarios (hasta 2)"/><div class="chips wrap">${Object.entries(FOCUS).map(([k, n]) => { const on = p.focus.includes(k);
      return html`<${Chip} on=${on} onClick=${() => set({focus: on ? p.focus.filter(x => x !== k) : [...p.focus, k].slice(-2)})}>${n}</${Chip}>`; })}</div>
    <${Section} title="Tus datos"/><div class="card"><div class="field"><label>Nombre</label><input value=${p.name || ''} maxlength="24" onInput=${e => set({name: e.target.value})}/></div>
      <div class="field"><label>Sexo</label><${Seg} value=${p.sex} options=${[['h', 'Hombre'], ['m', 'Mujer']]} onChange=${v => set({sex: v})}/></div>
      <div class="grid3"><${NumField} label="Edad" mode="numeric" value=${p.age} onChange=${v => set({age: v})}/><${NumField} label="Altura" unit="cm" mode="numeric" value=${p.height} onChange=${v => set({height: v})}/>
        <${NumField} label="Peso" unit=${unit} value=${p.weightDisp} onChange=${v => set({weightDisp: v})}/></div>
      <div class="field" style="margin-bottom:0"><label>Actividad diaria</label><select value=${p.activity} onChange=${e => set({activity: e.target.value})}>${Object.entries(ACTIVITY).map(([k, a]) => html`<option value=${k}>${a.n} · ${a.d}</option>`)}</select></div></div>
    <div class="pick"><button class="btn primary block" style="box-shadow:var(--shadow)" onClick=${save}>${planChanged ? 'Guardar y rehacer el plan' : 'Guardar'}</button></div></main>`;
}

export function NutritionScreen() {
  const st = store.state, p = st.profile, n = nutrition(p);
  if (!n) return html`<main class="screen"><${TopBar} title="Nutrición"/><${Empty} icon="food" title="Faltan tus datos" text="Agrega edad, altura y peso para calcular tus calorías y tu proteína.">
    <button class="btn primary" onClick=${() => push('goals')}>Completar datos</button></${Empty}></main>`;
  const kc = [['Proteína', n.protein, 4, 'var(--primary)'], ['Carbohidratos', n.carbs, 4, 'var(--warning)'], ['Grasas', n.fat, 9, 'var(--pull)']];
  const advice = {fat: 'Déficit moderado: pierdes grasa y la proteína alta, junto con el entrenamiento de fuerza, protege tu músculo.', recomp: 'Déficit pequeño con proteína alta: ideal para perder grasa mientras ganas músculo.',
    muscle: 'Superávit pequeño: suficiente energía para construir músculo sin ganar grasa de más.', strength: 'Ligero superávit para rendir y recuperarte entre sesiones pesadas.', health: 'Calorías de mantenimiento con proteína suficiente para tu entrenamiento.'}[p.goal];
  return html`<main class="screen"><${TopBar} title="Nutrición" sub=${GOALS[p.goal].n}/>
    <div class="card row"><${Ring} pct=${1} size=${104} sw=${10} color="var(--success)"><div class="v">${n.kcal.toLocaleString('es-CO')}</div><div class="l">kcal/día</div></${Ring}>
      <div class="col" style="gap:8px">${kc.map(([l, g, f, c]) => html`<div><div class="row between small"><span>${l}</span><b class="num">${g} g</b></div>
        <div class="bar"><i style=${`width:${Math.round(g * f / n.kcal * 100)}%;background:${c}`}></i></div></div>`)}</div></div>
    ${n.low && html`<${Callout} kind="danger">Tu meta queda por debajo de ${n.min} kcal. No bajes de ahí sin supervisión profesional.</${Callout}>`}
    <div class="card"><div class="small" style="line-height:1.5">${advice}</div>
      <div class="row mt12" style="gap:16px"><div><div class="xs faint">Metabolismo basal</div><b class="num">${n.bmr.toLocaleString('es-CO')} kcal</b></div>
        <div><div class="xs faint">Mantenimiento</div><b class="num">${n.tdee.toLocaleString('es-CO')} kcal</b></div><div><div class="xs faint">Ajuste</div><b class="num">${n.adj > 0 ? '+' : ''}${n.adj}</b></div></div></div>
    <div class="t" style="margin:22px 4px 10px">Proteína: unos ${n.perMeal} g por comida (4 comidas)</div>
    <div class="list">${PROTEIN_FOODS.map(([f, g]) => html`<div class="li" style="cursor:default;min-height:52px"><div class="col"><div class="t" style="font-size:14.5px">${f}</div></div><b class="num">${g} g</b></div>`)}</div>
    <p class="xs faint">Estimación con la ecuación de Mifflin-St Jeor y tu nivel de actividad. Ajusta según tu tendencia de peso en Progreso → Cuerpo.</p></main>`;
}

export function SettingsScreen() {
  const s = store.state.settings, unit = s.unit;
  const Row = ({t, d, children}) => html`<div class="setting"><div class="col"><div class="t">${t}</div>${d && html`<div class="xs">${d}</div>`}</div>${children}</div>`;
  return html`<main class="screen"><${TopBar} title="Ajustes"/>
    <${Section} title="General"/>
    <div class="card"><div class="field"><label>Unidad de peso</label><${Seg} value=${unit} options=${[['kg', 'Kilogramos'], ['lb', 'Libras']]} onChange=${v => setSetting('unit', v)}/></div>
      <div class="field" style="margin-bottom:0"><label>Tema</label><${Seg} value=${s.theme} options=${[['system', 'Sistema'], ['dark', 'Oscuro'], ['light', 'Claro']]} onChange=${v => setSetting('theme', v)}/></div></div>
    <${Section} title="Durante el entrenamiento"/>
    <div class="list"><${Row} t="Sonido al terminar el descanso"><${Switch} on=${s.sound} onChange=${v => setSetting('sound', v)} label="Sonido"/></${Row}>
      <${Row} t="Vibración"><${Switch} on=${s.vibrate} onChange=${v => setSetting('vibrate', v)} label="Vibración"/></${Row}>
      <${Row} t="Mantener la pantalla encendida"><${Switch} on=${s.keepAwake} onChange=${v => setSetting('keepAwake', v)} label="Pantalla encendida"/></${Row}></div>
    <${Section} title="Progresión"/>
    <div class="list"><${Row} t="Semana de descarga" d="Cada 6 semanas: mitad de series para recuperarte"><${Switch} on=${s.deload} onChange=${v => setSetting('deload', v)} label="Descarga"/></${Row}>
      ${unit === 'kg' && html`<${Row} t="Incremento de carga" d="Lo que sube la sugerencia al progresar"><${Stepper} value=${s.increment} min=${0.5} max=${10} step=${0.5} fmt=${v => fmtW(v, 'kg')} onChange=${v => setSetting('increment', v)}/></${Row}>`}
      <${Row} t="Peso de la barra" d="Para la calculadora de discos"><${Stepper} value=${s.barWeight ?? 20} min=${0} max=${25} step=${unit === 'kg' ? 2.5 : 1 / 2.2046226218 * 5} fmt=${v => fmtW(v, unit)} onChange=${v => setSetting('barWeight', v)}/></${Row}></div></main>`;
}

export function ScienceScreen() {
  return html`<main class="screen"><${TopBar} title="Cómo funciona tu plan"/>
    <p class="small muted" style="margin:4px 4px 12px;line-height:1.5">Cada decisión del plan se basa en la evidencia disponible sobre entrenamiento de fuerza, hipertrofia y composición corporal.</p>
    ${SCIENCE.map(x => html`<div class="card"><div class="t">${x.t}</div><div class="small muted mt8" style="line-height:1.5">${x.d}</div></div>`)}
    <${Section} title="Referencias"/><div class="card">${REFERENCES.map(r => html`<div class="xs muted" style="margin-bottom:8px;line-height:1.45">${r}</div>`)}</div>
    <p class="xs faint">GymPlan orienta tu entrenamiento; no reemplaza la valoración de un profesional de la salud. Si tienes una lesión o una condición médica, consulta antes de empezar.</p></main>`;
}
