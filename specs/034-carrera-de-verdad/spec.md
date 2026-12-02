# Feature Specification: La carrera se ve como el deporte de verdad

**Feature Branch**: `034-carrera-de-verdad`

**Created**: 2026-11-16

**Status**: Draft

**Input**: User description: "La carrera se ve como el deporte de verdad. Hoy la línea de meta aparece donde le toca al trazado según cómo está generado el circuito, no donde está la meta en el circuito real; quiero la meta en su sitio real de la vida real en cada uno de los 21 circuitos. Además el carril de boxes no existe en el dibujo: quiero que se vea el carril de boxes (entrada, boxes, salida) y que los coches lo usen al parar. Y quiero poder hacer zoom en la vista de carrera para ver los coches de cerca, también en móvil."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - La meta donde está la meta (Priority: P1)

Como jugador, cuando abro un fin de semana de GP veo la línea de meta
del circuito donde está en la vida real: sobre la recta de meta de
verdad, con la parrilla delante y el conteo de vueltas cruzando esa
línea. Hoy la línea aparece donde le toca al trazado por cómo se
generó (a veces en mitad de una curva o en un sitio que no es la
recta principal), y se nota que está "colocada donde ha dado la
gana".

**Why this priority**: Es la corrección de realidad más visible y la
que más descoloca al que conoce los circuitos: la meta es EL punto
de referencia de una carrera (vueltas, parrilla, récords).

**Independent Test**: Abrir el fin de semana de varios GPs distintos
y comparar con el circuito real: la línea está sobre la recta de
meta real en los 21 circuitos, la parrilla sale antes de la línea y
el contador de vuelta cambia al cruzarla.

**Acceptance Scenarios**:

1. **Given** un fin de semana en cualquier circuito, **When** se ve
   el trazado, **Then** la línea de meta está sobre la recta de meta
   real de ese circuito (comprobable lado a lado con el mapa real).
2. **Given** la salida de una carrera, **When** se forma la
   parrilla, **Then** los coches están antes de la línea y la vuelta
   1 empieza al cruzarla.
3. **Given** un coche completando una vuelta, **When** cruza la
   línea, **Then** su contador de vuelta avanza en ese punto, no en
   otro.

---

### User Story 2 - El carril de boxes a la vista (Priority: P2)

Como jugador, cuando miro la carrera veo el carril de boxes del
circuito — entrada, la calle de boxes y la salida — como una pieza
más del trazado. Y cuando un coche (mío o de un rival) para en
boxes, lo VEOficar recorrerlo: deja la pista por la entrada, pasa
por su box deteniéndose, y vuelve a la pista por la salida. Hoy no
existe carril ninguno y la parada es solo un número.

**Why this priority**: La parada en boxes es de los momentos más
tácticos del juego; verla (y no solo leerla) la hace comprensible y
emocionante. Depende de US1 porque el carril vive junto a la recta
de meta.

**Independent Test**: Correr una carrera con paradas y observar cada
parada: entrada → box → salida visibles de principio a fin; la torre
y los tiempos siguen diciendo lo mismo que hoy.

**Acceptance Scenarios**:

1. **Given** cualquier circuito, **When** se dibuja el trazado,
   **Then** se distingue el carril de boxes (entrada, boxes, salida)
   junto a la recta de meta, separado de la pista.
2. **Given** un coche que decide parar, **When** llega a la altura
   de la entrada de boxes, **Then** abandona la línea de carrera por
   la entrada (no atraviesa el interior ni desaparece).
3. **Given** un coche en el carril, **When** llega a su box,
   **Then** se detiene en él el tiempo que dura la parada y vuelve a
   girar rueda hacia la salida, reincorporándose por la salida de
   boxes.
4. **Given** cualquier carrera con paradas, **When** termina,
   **Then** los tiempos y resultados son los mismos que daría la
   simulación sin esta mejora (el dibujo no cambia los números).

---

### User Story 3 - Zoom para ver los coches de cerca (Priority: P3)

Como jugador, quiero acercar la vista de la carrera para ver los
coches de cerca — adelantamientos, paradas en el box, cómo entra a
una curva — y desplazarme por el circuito mientras lo hago; en
móvil con los dedos (pellizco) y en escritorio con la rueda o
controles. Cuando termino, vuelvo al circuito entero con una acción
directa.

**Why this priority**: Es el premio de US1+US2: con meta y boxes de
verdad, mirar de cerca tiene chicha; sin zoom, el detalle nuevo pasa
desapercibido. Prioridad menor porque el juego funciona completo sin
ello.

**Independent Test**: Durante una carrera (parada o en vivo),
acercar, desplazarse, seguir los coches y volver a la vista
completa; los mandos de la carrera siguen respondiendo igual.

**Acceptance Scenarios**:

1. **Given** la vista de carrera, **When** se hace pellizco (o rueda
   / control de zoom), **Then** la vista se acerca centrada donde se
   pidió, sin saltos.
2. **Given** la vista acercada, **When** se arrastra, **Then** la
   vista se desplaza por el circuito sin perder de referencia dónde
   está uno.
3. **Given** la vista acercada al máximo, **When** pasa un coche,
   **Then** se le ve con detalle suficiente para distinguir su
   librea y su identidad.
4. **Given** cualquier nivel de zoom, **When** se pulsa el control
   de "ver todo", **Then** la vista vuelve al circuito entero.
5. **Given** la vista acercada, **When** se usan los mandos de la
   carrera (velocidades, pausa) o se desplaza la torre, **Then**
   siguen funcionando igual: el zoom no se los come.

### Edge Cases

- ¿Qué pasa con circuitos cuya recta de meta es corta o cuyo carril
  real es larguísimo (Mónaco)? El carril debe ser legible aunque sea
  estilizado; la fidelidad absoluta no vale la pérdida de lectura.
- ¿Y si la ubicación real de meta cae justo en una zona donde el
  trazado dibujado no tiene recta limpia? La meta se coloca en el
  punto real y la parrilla se adapta a lo que haya delante.
- Zoom al máximo + 20x de velocidad: la carrera sigue viva y fluida,
  sin que los coches "salten" de sitio.
- Pellizco con dos dedos sobre la zona del trazado vs scroll de la
  torre: cada gesto hace lo suyo, sin secuestros.
- El zoom durante la formación/salida y durante el panel de
  resultados: no entorpece esos estados.
- Tema claro y oscuro: carril, meta y coches legibles en ambos.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: La app sitúa la línea de meta de cada uno de los 21
  circuitos en su ubicación real (la recta de meta de verdad),
  no en el punto donde el trazado empiece por defecto.
- **FR-002**: Parrilla, salida y conteo de vueltas toman esa línea
  como referencia: se cruza la línea, se completa la vuelta.
- **FR-003**: El dibujo del circuito incluye el carril de boxes
  (entrada, calle de boxes con los boxes, salida) como parte del
  trazado, distinguible de la pista de carrera en ambos temas.
- **FR-004**: Cuando un coche para en boxes, su recorrido visible
  entra por la entrada de boxes, se detiene en su box y sale por la
  salida de boxes; nunca desaparece de la vista ni cruza por el
  interior del circuito.
- **FR-005**: La parada se ve durante el tiempo que la simulación ya
  le cobra: lo que se dibuja y lo que se cronometra cuentan la misma
  historia.
- **FR-006**: El tiempo total perdido en boxes y los resultados de
  la carrera NO cambian por esta mejora (la simulación sigue siendo
  la misma).
- **FR-007**: El jugador puede acercar y alejar la vista de carrera
  en cualquier momento (pellizco en táctil; rueda y controles
  visibles en escritorio).
- **FR-008**: Con la vista acercada se puede desplazar por el
  circuito arrastrando, y los coches se ven con detalle suficiente
  para distinguir librea e identidad.
- **FR-009**: Existe una acción directa para volver a la vista del
  circuito entero.
- **FR-010**: El zoom no interfiere con los mandos existentes
  (velocidades, pausa, torre, parada en boxes) ni con el
  comportamiento de la pantalla en móvil.
- **FR-011**: Meta, carril de boxes y zoom funcionan y son legibles
  en los temas oscuro y claro.

### Key Entities *(include if feature involves data)*

- **Línea de meta**: el punto del circuito donde realmente está la
  meta; referencia común de dibujo, parrilla y conteo de vueltas.
- **Carril de boxes**: recorrido anexo a la pista (entrada, boxes,
  salida) que pertenece al circuito; cada coche tiene su box en él.
- **Vista de carrera**: el encuadre con el que se mira el circuito
  (zoom y posición), elegible por el jugador en cada momento.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: En los 21 circuitos, la línea de meta cae sobre la
  recta de meta real (verificación visual lado a lado con el mapa
  real de cada circuito).
- **SC-002**: En una carrera con paradas, el 100 % de las paradas se
  ven completas: entrada → detención en el box → salida por boxes.
- **SC-003**: Con el zoom al máximo se distingue un coche (librea e
  identidad) y se ve una parada en su box de cerca.
- **SC-004**: Las carreras dan los mismos tiempos y resultados que
  antes del cambio (regresión automática en verde).
- **SC-005**: La vista responde fluida al zoom y al arrastre durante
  la carrera en vivo en un móvil de gama media, sin tirones
  perceptibles ni mandos entorpecidos.

## Assumptions

- Las posiciones reales de meta se toman de la geografía conocida de
  cada circuito (la recta de meta de verdad), con tolerancia visual
  al estilo del juego.
- El carril de boxes es estilizado pero honesto: entra y sale donde
  el circuito real, con los boxes donde cabe; fidelidad de
  maqueta, no de plano.
- La simulación (tiempos, degradación, economía, resultados) no se
  recalibra: esta feature cambia lo que se VE, no lo que PASA.
- La vista por defecto sigue siendo el circuito entero; el zoom es
  una elección del jugador y reversible.
- No hay datos nuevos del usuario ni cambios en el guardado: las
  partidas existentes cargan igual.
