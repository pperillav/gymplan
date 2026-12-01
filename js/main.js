/* Arranque de GymPlan */
import {html, render, useReducer, useEffect, useLayoutEffect, Component} from './vendor/preact-htm.js';
import {store, load, subscribe, exportBackup} from './store.js';
import {ui, onUI, initNav, go, top} from './ui/nav.js';
import {OverlayHost} from './ui/kit.js';
import {Icon} from './ui/icons.js';
import {initUpdates, keepAwake, downloadFile} from './ui/device.js';
import {Onboarding} from './views/onboarding.js';
import {Home} from './views/home.js';
import {Train, DayScreen} from './views/train.js';
import {Player, MiniPlayer, Summary, RestAlarm} from './views/player.js';
import {Library, PickerScreen, ExerciseScreen, CustomExScreen} from './views/library.js';
import {Progress, WorkoutScreen, MeasuresScreen, HistoryScreen} from './views/progress.js';
import {Profile, GoalsScreen, NutritionScreen, SettingsScreen, ScienceScreen} from './views/profile.js';

const SCREENS = {player: Player, summary: Summary, day: DayScreen, exercise: ExerciseScreen, picker: PickerScreen, customEx: CustomExScreen,
  workout: WorkoutScreen, measures: MeasuresScreen, history: HistoryScreen, goals: GoalsScreen, nutrition: NutritionScreen, settings: SettingsScreen, science: ScienceScreen};
const TABS = {home: Home, train: Train, library: Library, progress: Progress, profile: Profile};
const NAV = [['home', 'Inicio', 'home'], ['train', 'Entrenar', 'dumbbell'], ['library', 'Ejercicios', 'book'], ['progress', 'Progreso', 'trend'], ['profile', 'Perfil', 'user']];

const media = window.matchMedia('(prefers-color-scheme: light)');
function applyTheme(theme) {
  const root = document.documentElement;
  if (root.dataset.theme !== theme) root.dataset.theme = theme;
  try { localStorage.setItem('gymplan-theme', theme); } catch (e) { /* sin almacenamiento */ }
  const light = theme === 'light' || (theme === 'system' && media.matches);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', light ? '#F4F6FA' : '#0D0F13');
}

function App() {
  const [, force] = useReducer(x => x + 1, 0);
  /* Suscripción síncrona: ningún aviso (por ejemplo, de actualización) se pierde antes del primer pintado */
  useLayoutEffect(() => { const a = subscribe(force), b = onUI(force); media.addEventListener('change', force); force(); return () => { a(); b(); }; }, []);
  const st = store.state;
  applyTheme(st.settings.theme);
  useEffect(() => { keepAwake(!!(st.active && st.settings.keepAwake)); }, [!!st.active, st.settings.keepAwake]);
  useLayoutEffect(() => { if (ui.restore != null) { window.scrollTo(0, ui.restore); ui.restore = null; } });
  if (!st.profile || !st.program) return html`<${Onboarding}/><${OverlayHost}/>`;
  const scr = top();
  const Screen = scr && SCREENS[scr.name];
  const Tab = TABS[ui.tab] || Home;
  return html`<div class="app">
      ${Screen ? html`<${Screen} key=${scr.key} ...${scr.params}/>` : html`<${Tab} key=${ui.tab}/>`}
      ${!Screen && st.active && html`<${MiniPlayer}/>`}
      ${!Screen && html`<nav class="bottomnav" aria-label="Secciones"><div class="in">${NAV.map(([k, l, i]) => html`<button class=${'nav-item' + (ui.tab === k ? ' on' : '')} aria-current=${ui.tab === k ? 'page' : null} onClick=${() => go(k)}>
        <span class="pill"><${Icon} n=${i} w=${ui.tab === k ? 2.4 : 2}/></span>${l}</button>`)}</div></nav>`}
    </div>${st.active && html`<${RestAlarm}/>`}<${OverlayHost}/>`;
}

/* Si algo falla al dibujar, nunca se pierden los datos: se ofrece descargarlos */
class Guard extends Component {
  componentDidCatch(err) { console.error(err); this.setState({err}); }
  render(props, state) {
    if (!state.err) return props.children;
    return html`<div class="ob"><div class="welcome"><div class="logo" style="background:var(--danger)"><${Icon} n="warning" s=${52}/></div>
      <h2>Algo salió mal</h2><p class="muted" style="max-width:320px">Tus datos están a salvo. Recarga la app; si el problema sigue, descarga una copia de tus datos.</p>
      <div class="small faint" style="max-width:320px;word-break:break-word">${String(state.err && state.err.message || state.err)}</div></div>
      <button class="btn primary block" onClick=${() => location.reload()}>Recargar</button>
      <button class="btn outline block mt12" onClick=${() => downloadFile('gymplan-copia.json', exportBackup())}>Descargar mis datos</button></div>`;
  }
}

load();
initNav();
const root = document.getElementById('app');
root.textContent = '';
render(html`<${Guard}><${App}/></${Guard}>`, root);
initUpdates();
/* Pide al navegador que no borre los datos de la app si el teléfono se queda sin espacio */
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* no disponible */ }
window.addEventListener('pagehide', () => { try { localStorage.setItem('gymplan', JSON.stringify(store.state)); } catch (e) { /* sin espacio */ } });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { try { localStorage.setItem('gymplan', JSON.stringify(store.state)); } catch (e) { /* sin espacio */ } } });
