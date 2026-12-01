/* Utilidades: fechas, formato, unidades y aleatorios estables */
export const pad = n => String(n).padStart(2, '0');
export const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const parseIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const todayISO = () => iso(new Date());
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const mondayOf = d => { const x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
export const weekKey = s => iso(mondayOf(typeof s === 'string' ? parseIso(s) : s));
export const daysBetween = (a, b) => Math.round((parseIso(a) - parseIso(b)) / 864e5);
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const num = v => { if (v === null || v === undefined || v === '') return null; const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };
export const round = (v, d = 1) => { const f = 10 ** d; return Math.round(v * f) / f; };
export const sum = arr => arr.reduce((a, b) => a + b, 0);
export const pl = (n, one, many) => n === 1 ? one : many;

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS_L = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const DIAS_C = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
export const fmtShort = s => { const d = parseIso(s); return d.getDate() + ' ' + MESES[d.getMonth()]; };
export const fmtDM = s => s.slice(8, 10) + '/' + s.slice(5, 7);
export const fmtLong = s => { const d = parseIso(s); const t = DIAS_L[d.getDay()] + ', ' + d.getDate() + ' de ' + MESES_L[d.getMonth()]; return t.charAt(0).toUpperCase() + t.slice(1); };
export const monthName = (y, m) => MESES_L[m].charAt(0).toUpperCase() + MESES_L[m].slice(1) + ' ' + y;
export const relDays = s => {
  const n = daysBetween(todayISO(), s);
  if (n <= 0) return 'hoy';
  if (n === 1) return 'ayer';
  if (n < 7) return 'hace ' + n + ' días';
  if (n < 14) return 'hace 1 semana';
  if (n < 60) return 'hace ' + Math.floor(n / 7) + ' semanas';
  return fmtShort(s);
};
export const fmtClock = sec => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return h ? h + ':' + pad(m) + ':' + pad(s) : m + ':' + pad(s); };
export const fmtDur = min => { min = Math.round(min); return min >= 60 ? Math.floor(min / 60) + ' h ' + (min % 60 ? (min % 60) + ' min' : '') : min + ' min'; };
export const fmtRest = s => s >= 60 ? Math.floor(s / 60) + ':' + pad(s % 60) : s + ' s';
export const fmtNum = (v, d = 0) => (v === null || v === undefined || !Number.isFinite(v)) ? '—' : Number(v.toFixed(d)).toLocaleString('es-CO', {maximumFractionDigits: d});

/* Unidades: todo se guarda en kg; se muestra en la unidad elegida */
export const LB = 2.2046226218;
export const toUnit = (kg, unit) => kg === null || kg === undefined ? null : (unit === 'lb' ? kg * LB : kg);
export const fromUnit = (v, unit) => v === null || v === undefined ? null : (unit === 'lb' ? v / LB : v);
export const fmtW = (kg, unit, withUnit = true) => {
  if (kg === null || kg === undefined || !Number.isFinite(kg)) return '—';
  const v = toUnit(kg, unit);
  const r = unit === 'lb' ? Math.round(v * 2) / 2 : Math.round(v * 100) / 100;
  return String(r).replace('.', ',') + (withUnit ? ' ' + unit : '');
};
export const fmtVol = (kg, unit) => {
  const v = toUnit(kg, unit) || 0;
  if (v >= 10000) return (v / 1000).toFixed(1).replace('.', ',') + (unit === 'lb' ? 'k lb' : ' t');
  return Math.round(v).toLocaleString('es-CO') + ' ' + unit;
};

/* Generador pseudoaleatorio estable (para elegir tips del día, etc.) */
export const seeded = seed => { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; };
export const dayNumber = () => Math.floor(parseIso(todayISO()).getTime() / 864e5);
