/* Textos de la app: opciones del perfil, consejos y referencias */
export const GOALS = {
  fat: {n: 'Perder grasa', d: 'Bajar de peso conservando tu músculo.', icon: 'flame'},
  muscle: {n: 'Ganar músculo', d: 'Aumentar tu masa muscular.', icon: 'dumbbell'},
  strength: {n: 'Ganar fuerza', d: 'Levantar más peso en los ejercicios básicos.', icon: 'trophy'},
  recomp: {n: 'Recomposición', d: 'Perder grasa y ganar músculo a la vez.', icon: 'scale'},
  health: {n: 'Salud y forma', d: 'Más energía, mejor postura y constancia.', icon: 'heart'}
};
export const LEVELS = {
  beg: {n: 'Principiante', d: 'Menos de 6 meses entrenando o retomando.'},
  int: {n: 'Intermedio', d: 'Entre 6 meses y 2 años de forma constante.'},
  adv: {n: 'Avanzado', d: 'Más de 2 años y técnica sólida.'}
};
export const PLACES = {
  gym: {n: 'Gimnasio completo', d: 'Máquinas, poleas, barras y mancuernas.', icon: 'building'},
  machines: {n: 'Máquinas y poleas', d: 'Sin zona de peso libre.', icon: 'machine'},
  dumbbells: {n: 'Mancuernas', d: 'En casa o en un gimnasio pequeño.', icon: 'dumbbell'},
  home: {n: 'En casa sin equipo', d: 'Peso corporal y bandas elásticas.', icon: 'home'}
};
export const FOCUS = {
  gluteos: 'Glúteos', piernas: 'Piernas', pecho: 'Pecho', espalda: 'Espalda', hombros: 'Hombros', brazos: 'Brazos', abdomen: 'Abdomen'
};
export const ACTIVITY = {
  sed: {n: 'Sedentaria', d: 'Oficina y poco caminar', f: 1.2},
  lig: {n: 'Ligera', d: 'De pie o caminando a ratos', f: 1.375},
  mod: {n: 'Moderada', d: 'Trabajo activo o muchos pasos', f: 1.55},
  alta: {n: 'Alta', d: 'Trabajo físico intenso', f: 1.725}
};
export const EFFORT = [
  {v: 1, n: 'Fácil'}, {v: 2, n: 'Normal'}, {v: 3, n: 'Duro'}, {v: 4, n: 'Al límite'}
];
export const HABITS = [
  {id: 'protein', n: 'Proteína'}, {id: 'sleep', n: 'Dormir 7 h+'}, {id: 'steps', n: '8.000 pasos'}, {id: 'water', n: 'Agua'}
];

/* Consejos por categoría; los de objetivo solo se muestran a quien lo tiene */
export const TIPS = [
  {g: '*', t: 'Sube la carga cuando completes el tope de repeticiones en todas las series. La app te lo indica en cada ejercicio.'},
  {g: '*', t: 'RIR 2 significa terminar la serie sabiendo que podrías hacer 2 repeticiones más con buena técnica.'},
  {g: '*', t: 'Anota la posición del asiento de cada máquina en sus notas: repetir el ajuste hace comparable tu progreso.'},
  {g: '*', t: '¿Máquina ocupada? Toca el menú del ejercicio y elige "Cambiar ejercicio": te sugerimos alternativas para el mismo músculo.'},
  {g: '*', t: 'Descansa 2–3 minutos en los ejercicios principales. Acortar los descansos no quema más grasa y sí baja tu rendimiento.'},
  {g: '*', t: 'Duerme 7–9 horas: la recuperación ocurre fuera del gimnasio.'},
  {g: '*', t: 'Si tu fuerza cae dos sesiones seguidas, revisa sueño, comida y estrés antes de añadir más trabajo.'},
  {g: '*', t: 'La constancia de las semanas vale más que la perfección de un día.'},
  {g: '*', t: 'Haz 1–2 series de calentamiento ligeras antes del primer ejercicio pesado del día.'},
  {g: 'fat', t: 'Pierde alrededor de 0,5–1 % de tu peso por semana: más rápido aumenta el riesgo de perder músculo.'},
  {g: 'fat', t: 'Entrenar pesado es la señal que conserva tu músculo en déficit. La grasa se pierde con la dieta.'},
  {g: 'fat', t: 'Caminar 8.000–10.000 pasos al día suma gasto calórico sin cansar tus piernas para el gimnasio.'},
  {g: 'fat', t: 'Medio plato de verduras en cada comida: más volumen y saciedad con pocas calorías.'},
  {g: 'recomp', t: 'En recomposición la báscula se mueve poco: mira tu cintura y tus récords de fuerza.'},
  {g: 'recomp', t: 'Proteína alta (unos 2 g por kg) todos los días: es la base para ganar músculo mientras pierdes grasa.'},
  {g: 'muscle', t: 'Para ganar músculo come un poco por encima de tu mantenimiento: unas 200–300 kcal extra.'},
  {g: 'muscle', t: 'Lleva las series cerca del fallo (1–2 repeticiones en reserva): ahí está el estímulo.'},
  {g: 'muscle', t: 'Sube de peso unos 0,25–0,5 % por semana; si subes más rápido, probablemente es grasa.'},
  {g: 'strength', t: 'En los ejercicios principales prioriza la técnica y descansa 3 minutos entre series.'},
  {g: 'strength', t: 'Registra tu mejor serie de cada sesión: la fuerza se construye con pequeños aumentos.'},
  {g: 'health', t: 'Dos o tres sesiones por semana bastan para mejorar fuerza, postura y energía.'},
  {g: 'health', t: 'Combina fuerza con 150 minutos semanales de actividad aeróbica moderada.'}
];

export const PROTEIN_FOODS = [
  ['Pechuga de pollo cocida (150 g)', 45], ['Carne de res magra cocida (150 g)', 40], ['Atún en agua (1 lata)', 30],
  ['3 huevos + 3 claras', 30], ['Proteína whey (1 scoop)', 24], ['Yogur griego natural (200 g)', 18],
  ['Lentejas cocidas (1 taza)', 18], ['Queso campesino (100 g)', 16]
];

export const SCIENCE = [
  {t: 'Volumen', d: 'Entre 10 y 20 series semanales por músculo producen más hipertrofia que menos (Schoenfeld et al., 2017). Tu plan reparte el volumen según tu nivel.'},
  {t: 'Frecuencia', d: 'Entrenar cada músculo unas dos veces por semana es una buena forma de repartir ese volumen.'},
  {t: 'Esfuerzo y repeticiones', d: 'Con un esfuerzo similar cerca del fallo, rangos amplios de repeticiones generan hipertrofia comparable (Schoenfeld et al., 2017b). La fuerza máxima se entrena mejor con cargas altas.'},
  {t: 'Progresión doble', d: 'Primero sumas repeticiones; cuando llegas al tope del rango en todas las series, subes la carga (Kraemer y Ratamess, 2004).'},
  {t: 'Descansos', d: 'Descansar 2–3 minutos en los ejercicios principales mejora la fuerza y la hipertrofia frente a descansos cortos (Schoenfeld et al., 2016).'},
  {t: 'Proteína', d: 'Alrededor de 1,6–2,2 g por kg al día maximiza la ganancia muscular con entrenamiento (Morton et al., 2018).'},
  {t: 'Ritmo de pérdida', d: 'Perder peso de forma gradual preserva mejor la masa magra y la fuerza (Garthe et al., 2011).'},
  {t: 'Cardio y fuerza', d: 'El cardio moderado interfiere poco con las ganancias de fuerza e hipertrofia (Wilson et al., 2012).'},
  {t: 'Calorías', d: 'Estimadas con la ecuación de Mifflin-St Jeor y tu nivel de actividad. Ajusta según tu tendencia real de peso.'},
  {t: '% de grasa', d: 'Estimado con perímetros (método de la Marina de EE. UU.). Sirve para seguir tendencias, no como medida exacta.'}
];
export const REFERENCES = [
  'Schoenfeld BJ, Ogborn D, Krieger JW. Dose-response relationship between weekly resistance training volume and increases in muscle mass. J Sports Sci. 2017;35(11):1073-1082.',
  'Schoenfeld BJ, Grgic J, Ogborn D, Krieger JW. Strength and hypertrophy adaptations between low- vs. high-load resistance training. J Strength Cond Res. 2017;31(12):3508-3523.',
  'Schoenfeld BJ, Pope ZK, Benik FM, et al. Longer interset rest periods enhance muscle strength and hypertrophy in resistance-trained men. J Strength Cond Res. 2016;30(7):1805-1812.',
  'Kraemer WJ, Ratamess NA. Fundamentals of resistance training: progression and exercise prescription. Med Sci Sports Exerc. 2004;36(4):674-688.',
  'Morton RW, Murphy KT, McKellar SR, et al. A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength. Br J Sports Med. 2018;52(6):376-384.',
  'Garthe I, Raastad T, Refsnes PE, Koch A, Sundgot-Borgen J. Effect of two different weight-loss rates on body composition and strength and power-related performance in elite athletes. Int J Sport Nutr Exerc Metab. 2011;21(2):97-104.',
  'Wilson JM, Marin PJ, Rhea MR, et al. Concurrent training: a meta-analysis examining interference of aerobic and resistance exercises. J Strength Cond Res. 2012;26(8):2293-2307.',
  'Mifflin MD, St Jeor ST, Hill LA, et al. A new predictive equation for resting energy expenditure in healthy individuals. Am J Clin Nutr. 1990;51(2):241-247.',
  'Hodgdon JA, Beckett MB. Prediction of percent body fat for U.S. Navy men and women from body circumferences and height. Naval Health Research Center; 1984.'
];
