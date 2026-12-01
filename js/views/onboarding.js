/* Registro inicial: objetivo, experiencia, días, lugar, prioridades y datos personales */
import {html, useState, useMemo, useEffect} from '../vendor/preact-htm.js';
import {store, completeOnboarding} from '../store.js';
import {GOALS, LEVELS, PLACES, FOCUS, ACTIVITY} from '../data/content.js';
import {generatePlan, dayMinutes, dayMuscles, splitFor} from '../engine/generator.js';
import {Icon} from '../ui/icons.js';
import {cx, Switch, Seg, NumField, Chip} from '../ui/kit.js';
import {pushStep, back, clearSteps} from '../ui/nav.js';
import {fromUnit, toUnit, round, pl} from '../engine/util.js';

const ORDER = ['welcome', 'goal', 'level', 'days', 'place', 'focus', 'body', 'build', 'ready'];
const DURATIONS = [30, 45, 60, 75, 90];

export const Opt = ({on, icon, title, desc, onClick}) => html`<button class=${cx('opt', on && 'on')} onClick=${onClick} aria-pressed=${!!on}>
  ${icon && html`<div class="oi"><${Icon} n=${icon}/></div>`}
  <div class="col"><div class="t">${title}</div>${desc && html`<div class="d">${desc}</div>`}</div>
  ${on && html`<${Icon} n="check" cls="" style="color:var(--primary)"/>`}</button>`;

function initial() {
  const d = store.state.draft || {};
  const unit = store.state.settings.unit || 'kg';
  return {name: '', sex: d.sex || 'h', age: d.age ?? null, height: d.height ?? null, weightDisp: d.weight ? round(toUnit(d.weight, unit), 1) : null,
    activity: d.activity || 'lig', goal: d.goal || null, level: null, days: 3, duration: 60, equipment: d.equipment || 'gym',
    preferMachines: !!d.preferMachines, focus: [], unit};
}
export const toProfile = p => {
  const {weightDisp, ...rest} = p;
  return {...rest, weight: weightDisp ? round(fromUnit(weightDisp, p.unit), 2) : null};
};

export function Onboarding() {
  const [p, setP] = useState(initial);
  const [step, setStep] = useState('welcome');
  const set = patch => setP(x => ({...x, ...patch}));
  const go = next => { const cur = step; pushStep(() => setStep(cur === 'build' ? 'body' : cur)); setStep(next); window.scrollTo(0, 0); };
  const nextOf = s => ORDER[ORDER.indexOf(s) + 1];
  const pick = (patch, s) => { set(patch); setTimeout(() => go(nextOf(s)), 160); };
  useEffect(() => { if (step === 'build') { const t = setTimeout(() => setStep('ready'), 1700); return () => clearTimeout(t); } }, [step]);
  const plan = useMemo(() => step === 'ready' ? generatePlan(toProfile(p)) : null, [step]);
  const finish = async () => { await clearSteps(); completeOnboarding(toProfile(p)); };
  const idx = ORDER.indexOf(step);
  const imported = store.state.meta.imported;

  const head = step !== 'welcome' && step !== 'build' && html`<div class="top">
    <button class="icon-btn" aria-label="Atrás" onClick=${() => back()}><${Icon} n="back"/></button>
    <div class="progress"><i style=${`width:${Math.min(100, idx / 6 * 100)}%`}></i></div>
    ${step === 'focus' ? html`<button class="btn text" onClick=${() => { set({focus: []}); go('body'); }}>Omitir</button>` : html`<div style="width:44px"></div>`}</div>`;

  let body;
  if (step === 'welcome') body = html`<div class="welcome">
      <div class="logo"><${Icon} n="logo" s=${60} w=${2.2}/></div>
      <h1 class="h1" style="font-size:34px">GymPlan</h1>
      <p class="muted" style="margin:0;font-size:16.5px;max-width:320px">Entrena con un plan hecho a tu medida y mira cómo progresas.</p>
      <div class="col" style="gap:12px;margin:18px 0 8px;flex:none;width:100%;max-width:340px">
        ${[['target', 'Plan según tu objetivo, tu nivel y tu equipo'], ['play', 'Animación de cada ejercicio y músculos que trabaja'], ['check', 'Registra cada serie con un toque'], ['trend', 'La app te dice cuándo subir el peso'], ['trophy', 'Récords, gráficas y medidas corporales']]
          .map(([i, t]) => html`<div class="feat"><div class="li-icon"><${Icon} n=${i} s=${20}/></div><span>${t}</span></div>`)}
      </div>
      ${imported && (imported.workouts > 0 || imported.body > 0) && html`<div class="banner" style="text-align:left;width:100%"><${Icon} n="history"/><div>Encontramos tu historial anterior:
        <b>${[imported.workouts > 0 && `${imported.workouts} ${pl(imported.workouts, 'entrenamiento', 'entrenamientos')}`, imported.body > 0 && `${imported.body} ${pl(imported.body, 'registro de medidas', 'registros de medidas')}`].filter(Boolean).join(' y ')}</b>. Se conserva al crear tu plan.</div></div>`}
    </div>
    <button class="btn primary block" onClick=${() => go('goal')}>Crear mi plan</button>
    <p class="xs faint" style="text-align:center;margin:12px 0 0">Sin cuentas ni anuncios. Tus datos se guardan solo en este teléfono.</p>`;
  else if (step === 'goal') body = html`<div class="body"><h2>¿Cuál es tu objetivo?</h2>
      <p class="lead">Define tus repeticiones, descansos, cardio y calorías.</p>
      ${Object.entries(GOALS).map(([k, g]) => html`<${Opt} on=${p.goal === k} icon=${g.icon} title=${g.n} desc=${g.d} onClick=${() => pick({goal: k}, 'goal')}/>`)}</div>`;
  else if (step === 'level') body = html`<div class="body"><h2>¿Cuánta experiencia tienes?</h2>
      <p class="lead">Ajusta las series y elige ejercicios acordes a tu técnica.</p>
      ${Object.entries(LEVELS).map(([k, l], i) => html`<${Opt} on=${p.level === k} icon=${['sparkle', 'bolt', 'trophy'][i]} title=${l.n} desc=${l.d} onClick=${() => pick({level: k}, 'level')}/>`)}</div>`;
  else if (step === 'days') body = html`<div class="body"><h2>¿Cuántos días a la semana?</h2>
      <p class="lead">Elige lo que puedas cumplir siempre. La constancia gana.</p>
      <div class="daypick">${[2, 3, 4, 5, 6].map(d => html`<button class=${p.days === d ? 'on' : ''} onClick=${() => set({days: d})}>${d}</button>`)}</div>
      <div class="card flat mt12 row"><${Icon} n="calendar" style="color:var(--primary)"/><div class="col"><div class="small faint">Tu rutina</div><div class="t">${splitFor(p.days, p.level).name}</div></div></div>
      <h2 style="font-size:20px;margin-top:26px">¿Cuánto dura cada sesión?</h2>
      <div class="chips wrap mt12">${DURATIONS.map(m => html`<${Chip} on=${p.duration === m} onClick=${() => set({duration: m})}>${m} min</${Chip}>`)}</div>
    </div><button class="btn primary block" onClick=${() => go('place')}>Continuar</button>`;
  else if (step === 'place') body = html`<div class="body"><h2>¿Dónde entrenas?</h2>
      <p class="lead">Solo verás ejercicios que puedes hacer con tu equipo.</p>
      ${Object.entries(PLACES).map(([k, pl]) => html`<${Opt} on=${p.equipment === k} icon=${pl.icon} title=${pl.n} desc=${pl.d} onClick=${() => set({equipment: k})}/>`)}
      ${p.equipment === 'gym' && html`<div class="card row mt12"><div class="col"><div class="t">Prefiero máquinas</div>
        <div class="small muted">Prioriza máquinas y poleas. El peso libre queda como alternativa.</div></div>
        <${Switch} on=${p.preferMachines} onChange=${v => set({preferMachines: v})} label="Prefiero máquinas"/></div>`}
    </div><button class="btn primary block" onClick=${() => go('focus')}>Continuar</button>`;
  else if (step === 'focus') body = html`<div class="body"><h2>¿Quieres priorizar algún músculo?</h2>
      <p class="lead">Opcional. Sumamos trabajo extra para ese grupo. Hasta 2.</p>
      <div class="chips wrap">${Object.entries(FOCUS).map(([k, n]) => {
        const on = p.focus.includes(k);
        return html`<${Chip} on=${on} onClick=${() => set({focus: on ? p.focus.filter(x => x !== k) : [...p.focus, k].slice(-2)})}>${n}</${Chip}>`;
      })}</div>
    </div><button class="btn primary block" onClick=${() => go('body')}>${p.focus.length ? 'Continuar' : 'Ninguno en especial'}</button>`;
  else if (step === 'body') body = html`<div class="body"><h2>Cuéntanos sobre ti</h2>
      <p class="lead">Para calcular tus calorías, tu proteína y seguir tu progreso.</p>
      <div class="field"><label>Tu nombre (opcional)</label><input value=${p.name} maxlength="24" autocomplete="given-name" onInput=${e => set({name: e.target.value})}/></div>
      <div class="field"><label>Sexo</label><${Seg} value=${p.sex} options=${[['h', 'Hombre'], ['m', 'Mujer']]} onChange=${v => set({sex: v})}/></div>
      <div class="grid3">
        <${NumField} label="Edad" mode="numeric" value=${p.age} onChange=${v => set({age: v})}/>
        <${NumField} label="Altura" unit="cm" mode="numeric" value=${p.height} onChange=${v => set({height: v})}/>
        <${NumField} label="Peso" unit=${p.unit} value=${p.weightDisp} onChange=${v => set({weightDisp: v})}/>
      </div>
      <div class="field"><label>Unidad de peso</label><${Seg} value=${p.unit} options=${[['kg', 'Kilogramos'], ['lb', 'Libras']]}
        onChange=${u => set({unit: u, weightDisp: p.weightDisp ? round(toUnit(fromUnit(p.weightDisp, p.unit), u), 1) : null})}/></div>
      <div class="field"><label>Actividad diaria (sin contar el gimnasio)</label>
        <select value=${p.activity} onChange=${e => set({activity: e.target.value})}>${Object.entries(ACTIVITY).map(([k, a]) => html`<option value=${k}>${a.n} · ${a.d}</option>`)}</select></div>
    </div><button class="btn primary block" onClick=${() => go('build')}>Crear mi plan</button>`;
  else if (step === 'build') body = html`<div class="welcome"><div class="spinner"></div><h2>Creando tu plan…</h2>
      <div class="col" style="gap:10px;flex:none">${['Eligiendo ejercicios para tu equipo', 'Ajustando series y repeticiones a tu objetivo', 'Calculando la duración de cada sesión']
        .map((t, i) => html`<div class="feat" style=${`animation:enter .3s ${0.35 * i}s both`}><${Icon} n="check" s=${18} style="color:var(--success)"/>${t}</div>`)}</div></div>`;
  else if (step === 'ready' && plan) body = html`<div class="body"><div class="row" style="gap:10px"><div class="tag success"><${Icon} n="check" s=${14}/>Listo</div></div>
      <h2>Tu plan${p.name ? ', ' + p.name.trim() : ''}</h2>
      <p class="lead">${plan.name} · ${plan.daysPerWeek} días por semana · ${GOALS[plan.goal].n}</p>
      <div class="list">${plan.days.map((d, i) => html`<div class="li" style="cursor:default">
        <div class="li-icon" style="font-weight:800">${i + 1}</div>
        <div class="col"><div class="t">${d.name}</div><div class="meta">${dayMuscles(d).join(' · ')}</div></div>
        <div class="xs faint" style="text-align:right">${d.items.length} ejerc.<br/>~${dayMinutes(d)} min</div></div>`)}</div>
      <div class="card flat row"><${Icon} n="heart" style="color:var(--danger)"/><div class="small muted">${plan.cardio}</div></div>
      <p class="small faint">Puedes cambiar ejercicios, series y descansos cuando quieras.</p>
    </div><button class="btn primary block" onClick=${finish}>Empezar a entrenar</button>`;

  return html`<div class="ob">${head}${body}</div>`;
}
