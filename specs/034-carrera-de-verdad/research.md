# Research · 034-carrera-de-verdad

Decisiones de diseño técnico con su porqué y las alternativas
descartadas. Cada entrada cita el código real que la motiva.

---

## R1 · ¿Dónde está la meta hoy y quién la decide?

**Hallazgo**: `src/race-screen.ts:827-841` dibuja la línea de meta
"cruzada al track en t = 0": `sampler.pointAt(0)` sobre la polilínea
densa. Ese t=0 es el punto 0 del trazado publicado
(`generateTrack` en `src/tracks-generator.ts:183-212`), que a su vez
es el punto 0 de cada traza GPS de `src/real-layouts.ts`. Es decir:
la meta cae donde la traza empezó a grabarse — de ahí lo de "donde
te ha dado la gana".

**Consecuencia**: la parrilla, el conteo de vueltas y la entrada a
boxes ya usan ese mismo t=0 (la simulación cruza meta en
`lapProgress` 1→0, `src/simulation.ts:265-280`). La meta ES el
origen del mundo para todo el sistema.

## R2 · Estrategia: mover el origen (rotación) vs tocar el renderer

**Decisión**: tabla de datos `sfFrac` (0..1, fracción de vuelta
donde está la meta REAL) por cada uno de los 21 circuitos, y en
`generateTrack` ROTAR la polilínea densa para que esa fracción
pase a ser el punto 0 (rotación cíclica de índices + renormalizado).

**Por qué**: todo lo que ya vive en t=0 — línea, parrilla, conteo,
"entra en boxes al cruzar meta" (copy existente del juego,
`src/race-screen.ts:1204`) — hereda la meta real SIN tocar ni una
línea del renderer ni de la simulación. Una carrera de N vueltas da
exactamente el mismo resultado con el origen girado (todos recorren
el mismo arco), así que SC-004 sale gratis.

**Alternativas descartadas**:
- *Parámetro `sfAt` consumido por renderer y sim*: obliga a tocar el
  motor (riesgo SC-004) y a repasar cada consumidor de t=0.
- *Reordenar los puntos de `REAL_LAYOUTS` a mano*: mismo efecto pero
  editando datos crudos a ciegas; la rotación explícita con fracción
  es auditable y calibrable.

**Impacto en el harness**: `test-harness.ts:195-213` recalcula el
trazado esperado inline y compara punto a punto con el publicado.
La rotación rompería la comparación aunque el trazado siga siendo
el real. **Arreglo**: extraer el pipeline a una función compartida
exportada de `tracks-generator.ts` (muestrear → rotar →
normalizar) y que el harness la use para su expectativa — el CHEQUEO
sigue siendo "el trazado publicado ES la traza real", ahora vía el
mismo código en vez de duplicándolo (menos deriva futura).

## R3 · Las 21 metas reales: de dónde salen las fracciones

**Decisión**: tabla `sfFrac` + `pitSide` (lado del carril) por
circuito, calibrada a ojo contra el mapa real de cada circuito con
una página de calibración temporal que dibuja los 21 trazados con
marcador de meta y boceto del carril; evidencia en contacto único
(contact sheet) + verificación visual mía circuito a circuito
(conozco los trazados: Bakú meta en la recta corta de boxes y no en
la avenida del castillo de 2,2 km, Silverstone en la recta Hamilton
tras Club, Spa cerca de La Source…).

**Tolerancia**: la spec fija "fidelidad de maqueta": la meta sobre
la recta de meta REAL, punto exacto aproximado al juego. La
calibración es visual y queda registrada en la evidencia.

**Alternativa descartada**: heurística "recta más larga = meta"
(falla en Bakú, COTA, Mónaco, donde la recta más larga NO es la de
meta) — los datos explícitos son honestos y corregibles.

## R4 · Carril de boxes: geometría "bolsa" anclada a la meta

**Hallazgo**: en parada, `car.status = 'inPit'`, `lapProgress` queda
congelado en ~0 y `pitTimerSec` cuenta hacia 0
(`src/simulation.ts:243-250, 326-337`); el renderer hoy encoge el
punto y lo hace translúcido EN la meta (`race-screen.ts:1064-1078`).

**Decisión**: el carril es un desvío en forma de bolsa junto a la
recta de meta: entra EN la línea (coincide con el evento del motor),
avanza por la calle lateral con los 10 boxes de equipo (uno por
equipo, color del equipo), y reincorpora EN la línea. Mientras
`inPit`, el coche se dibuja sobre el carril: la posición sale de
mapear `1 − pitTimerSec/total` a [entrada → box → parada → salida]
(piernas ~20 % / 60 % detenido / 20 %).

**Por qué la bolsa y no entrada-antes-de-última-curva**: el motor
entra a boxes exactamente al cruzar meta; si la salida del carril
cayera en otra fracción E, el coche teletransportaría de E a 0 al
reanudar (motor intocable). Anclar AMBOS extremos a la línea hace
el recorrido continuo y honesto con los tiempos. Fidelidad de
maqueta, no de plano (Assumption de la spec).

**Alternativas descartadas**:
- *Simular el recorrido por el carril dentro del motor*: toca SC-004
  y recalibra la economía del tiempo de boxes.
- *Carril recto de línea a E y aceptar el salto*: pop visible justo
  cuando miras de cerca (que es lo que estrena esta feature).

**Lado del carril**: `pitSide` por circuito ('in' hacia el interior
por defecto, 'out' donde el interior esté ocupado por el propio
trazado); se calibra junto a la meta.

## R5 · Zoom: cámara en el canvas con redibujo vectorial

**Decisión**: estado de cámara {escala, cx, cy} en unidades del
mundo. Gestos: pellizco con dos pointers (móvil, primario), rueda
(encima del canvas, escritorio), botones +/− y «Ver todo»
(FR-009); arrastre con un dedo para desplazar (FR-008). Límites:
escala 1 (encuadre entero) a 8×; pan acotado para que el trazado no
se pierda. El trazado pasa de capa bitmap fija (`trackLayer`) a
**Path2D en coordenadas de mundo + setTransform por frame** (halo,
borde blanco, asfalto, carril, meta como paths cacheados; se
regeneran solo al redimensionar). Coches y efectos dibujan bajo la
misma transformada.

**Por qué vectorial**: al hacer zoom sobre un bitmap, las líneas se
emborronan y los coches (vectoriales) quedarían nítidos sobre un
trazado borroso. Path2D cacheado se traza barato a 60 fps.

**Fallback documentado**: si el móvil de validación tironcea, se
mantiene la capa bitmap para escala 1 (encuadre entero, caso actual)
y el vectorial solo con zoom activo — decisión medible en la
validación (SC-005).

**LOD de coches**: hoy son puntos con dorsal
(`race-screen.ts:1040-1090`). Con radio en pantalla ≥ ~14 px se
cambia a miniatura orientada: cuerpo con la librea del equipo, ruedas
oscuras, alerón, dorsal — suficiente para "distinguir librea e
identidad" (FR-008). El punto sigue existiendo en el encuadre entero.

**Gestos sin secuestros** (FR-010): `touch-action: none` SOLO en el
canvas; la torre y los mandos fuera de él siguen con su scroll y
tap. El pellizco no zoomea la página (preventDefault en el canvas).
Zoom inactivo durante presentación/elección de gomas/resultados (sus
capas ya cubren el canvas).

**reduced-motion**: el zoom es interacción directa del usuario, no
animación ambiental; los anillos/textos flotantes ya se apagan hoy
(`race-screen.ts:993`) y siguen igual. El botón «Ver todo» vuelve
SIN animación de transición (salto directo, calmado).

## R6 · Vestuario: leyes del mundo aplicadas

- Controles de zoom (+/−/ver todo) = accionables → Ley del Volt
  (activo/foco volt, fantasma hairline, 44 px), igual que
  pausa/velocidades (`DESIGN.md`).
- Meta, carril, boxes y coches SON contenido del deporte (como el
  asfalto y las banderas): variables de contenido (`--track-*`,
  contorno `--car-outline`), no cromo. El carril se dibuja como el
  asfalto pero más estrecho y con línea de borde propia para
  distinguirse (FR-003) en ambos temas (FR-011).
- El dorsal y la librea siguen siendo DATOS (ley «La Librea es un
  Dato»): la miniatura con zoom pinta el color crudo del equipo,
  nunca el cromo.

## R7 · Datos, persistencia y PWA

- `Track` gana geometría DERIVADA (carril) recalculada por arranque:
  el guardado no cambia (guarda `trackId`; `career.ts` no serializa
  paths). Partidas viejas cargan igual (Assumption de la spec).
- Sin assets nuevos: el sw sigue en v4 (los assets con hash cambian
  solos; el HTML ya va a red primero, L2).

## R8 · Verificación y sus límites honestos

- `npm run maps` (`layouts-preview.ts`) marca 'S' en `pointAt(0)`:
  tras la rotación, el ASCII ya enseña la meta calibrada — chequeo
  barato sin abrir el juego.
- La página de calibración (estática, canvas) SÍ es capturable en
  headless → evidencia de las 21 metas + carriles.
- La secuencia de parada y el zoom en vivo dependen de rAF: en
  headless el reloj virtual no lo avanza (lección de 033). Se
  verifican por código + primera carrera real (constitución IX:
  dicho qué falta y cómo se comprobará).
