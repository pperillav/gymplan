# GymPlan

Aplicación web instalable (PWA) para planificar y registrar el entrenamiento en el gimnasio. El plan se genera según el objetivo, la experiencia, los días disponibles y el equipo de cada persona. Funciona sin conexión y guarda los datos solo en el teléfono.

**Abrir la app:** https://pperillav.github.io/gymplan/

## Qué hace

- **Plan personalizado.** Al empezar, la app pregunta:
  - el objetivo: perder grasa, ganar músculo, ganar fuerza, recomposición o salud y forma;
  - la experiencia;
  - los días por semana y los minutos por sesión;
  - dónde entrena: gimnasio completo, solo máquinas, mancuernas o en casa;
  - los músculos que quiere priorizar.

  Con esas respuestas arma una rutina (cuerpo completo, torso/pierna o empuje/tirón/pierna) con 106 ejercicios disponibles.
- **Técnica animada.** Cada uno de los 106 ejercicios tiene una animación propia del movimiento completo, con la máquina o el implemento, y un mapa de frente y de espalda con los músculos principales y secundarios. Los músculos que trabajan se iluminan durante la contracción.
- **Registro de cada serie.** Muestra lo que se hizo la vez anterior y permite completar cada serie con un toque. Al marcar una serie arranca el descanso, que avisa con sonido y vibración al terminar. Incluye series de calentamiento, cambio de ejercicio y calculadora de discos.
- **Progresión automática.** La app sugiere el peso de cada sesión (progresión doble). Cada 6 semanas propone una semana de descarga.
- **Progreso.**
  - Récords y 1RM estimado.
  - Gráficas por ejercicio.
  - Volumen semanal por músculo.
  - Historial con calendario.
  - Peso, medidas y % de grasa (método de la Marina de EE. UU.).
  - Una evaluación según el objetivo.
- **Nutrición.** Calcula las calorías (Mifflin-St Jeor) y la proteína diaria.
- **Copias de seguridad.** Exporta e importa los datos en un archivo `.json`.

## Instalar en Android

1. Abrir el enlace en Chrome.
2. Tocar **Instalar** en el aviso de la app, o usar el menú ⋮ → **Instalar app**.
3. Abrirla desde el ícono como cualquier otra app.

Las actualizaciones llegan solas: cuando hay una versión nueva aparece el aviso **Actualizar**, y el historial se conserva.

## Privacidad

No hay cuentas, anuncios ni servidores propios: los datos viven en el almacenamiento local del navegador. Se recomienda descargar una copia de vez en cuando (Perfil → Descargar copia de seguridad).

## Estructura

| Carpeta | Contenido |
|---|---|
| `js/data/` | Biblioteca de ejercicios, pictogramas y textos |
| `js/engine/` | Generador de planes, progresión y estadísticas |
| `js/anim/` | Maniquí animado, equipos y movimientos de cada ejercicio |
| `js/views/` | Pantallas |
| `js/ui/` | Componentes, navegación y funciones del teléfono |
| `js/vendor/` | Preact + htm (sin paso de compilación) |
| `tools/build.py` | Genera íconos, `manifest.json` y `sw.js` |

Para publicar una versión nueva:

1. Cambiar `VERSION` en `js/ui/device.js`.
2. Ejecutar `python3 tools/build.py`.
3. Subir los cambios.

## Aviso

GymPlan orienta el entrenamiento; no reemplaza la valoración de un profesional de la salud.
