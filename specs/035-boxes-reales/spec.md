# Feature Specification: La calle de boxes, en su lado de verdad

**Feature Branch**: `035-boxes-reales`

**Created**: 2026-12-24

**Status**: Draft

**Input**: User description: "En Singapur boxes está donde te da la gana: la calle de boxes tiene que dibujarse siempre en el lado que le toca de verdad en cada circuito."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - El carril en su lado, siempre (Priority: P1)

Como jugador que conoce los circuitos, cuando miro una carrera el
carril de boxes aparece en el lado que le toca en el circuito
real — Singapur a la izquierda (exterior), Interlagos a la
izquierda (exterior), el resto en su lado declarado. Hoy el
dibujo ajusta el carril "donde cabe": si el lado de verdad está
apretado, lo vuela al lado contrario y se nota que está puesto
donde le da la gana. Cada circuito ya declara su lado (el mismo
dato con el que se calibró la meta real); ese lado es un hecho,
no una sugerencia.

**Why this priority**: Es la corrección de realidad directa y la
queja original: Singapur se ve mal porque su lado declarado (el
correcto) se ignora cuando el espacio aprieta. Sin esto, el
carril puede aparecer del lado contrario en cualquier circuito
estrecho.

**Independent Test**: Abrir carreras en circuitos cuyo lado
declarado es el interior apretado (Singapur el caso visible) y
comparar el dibujo con el mapa real: el carril queda en su lado
declarado, aunque tenga que ser más pequeño.

**Acceptance Scenarios**:

1. **Given** una carrera en Singapur, **When** se dibuja el
   circuito, **Then** el carril de boxes está en el exterior de
   la recta de meta (izquierda en dirección de marcha), como en
   el circuito real.
2. **Given** cualquier circuito de la temporada, **When** se
   dibuja el carril, **Then** el carril queda en el lado que ese
   circuito declara, comprobable lado a lado con el mapa real.
3. **Given** un circuito con poco espacio en su lado de verdad,
   **When** el dibujo ajusta el carril, **Then** lo ajusta en
   TAMAÑO (más corto, más pequeño) y nunca lo cambia de lado.

---

### User Story 2 - La parada se ve igual de bien en su lado (Priority: P2)

Como jugador que manda a su coche a boxes, cuando el carril se
encoge para caber en su lado de verdad, la parada se sigue viendo
completa y clara: el coche deja la pista, pasa por su box pintado
en el color de su equipo, y se reincorpora. Un carril más pequeño
no puede volverse invisible ni comerse la pista: sigue siendo un
carril sano.

**Why this priority**: Es la garantía de que el fix de US1 no
rompe lo que la carrera ya tiene: el carril legible y la parada
visible son el valor de la 034 y no se negocian.

**Independent Test**: Correr carreras con paradas en los
circuitos estrechos y ver cada parada completa: entrada → box →
salida, con los boxes de equipo en su color, sin que el carril
invada la pista ni desaparezca.

**Acceptance Scenarios**:

1. **Given** un carril encogido por espacio, **When** un coche
   para, **Then** se le ve recorrer entrada → su box → salida sin
   cortes ni saltos.
2. **Given** el carril encogido, **When** se dibuja junto a la
   pista, **Then** mantiene un hueco limpio con la cinta de
   asfalto (carril sano) y los 10 boxes siguen pintados en el
   color de su equipo.

---

### Edge Cases

- ¿Qué pasa si ni el tamaño más pequeño cabe en el lado de
  verdad? El carril se queda con el tamaño más despejado QUE
  QUEPA EN SU LADO, aunque no sea perfecto — mejor pequeño en el
  lado de verdad que perfecto en el lado contrario.
- ¿Y si un circuito nuevo (los que llegan con el calendario
  2027) declara un lado que aún nadie ha calibrado? Su lado se
  calibra contra el mapa real con evidencia antes de publicarse
  (método de la 034); esta feature no añade circuitos, solo
  fija el comportamiento.
- ¿Cambia algo en el motor o los tiempos? No: la parada sigue
  siendo el evento de siempre; solo cambia dónde se DIBUJA el
  carril.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El carril de boxes de cada circuito debe dibujarse
  SIEMPRE en el lado que su dato de realidad declara, en los 21
  circuitos de la temporada actual.
- **FR-002**: El ajuste automático de espacio del carril debe
  poder reducir su tamaño (más corto, más pequeño) pero NUNCA
  cambiarlo de lado ni descartarlo.
- **FR-003**: En Singapur el carril debe quedar en el exterior
  de la recta de meta (izquierda en dirección de marcha), lado a
  lado con el circuito real.
- **FR-004**: La parada en boxes debe seguir viéndose completa
  (entrada → box del equipo → salida) y el carril debe mantener
  su hueco limpio con la pista en cualquier tamaño resultante.
- **FR-005**: La verificación automática de la casa debe
  comprobar que el carril está en su lado declarado en TODOS los
  circuitos, además de los chequeos de carril sano que ya
  existen.
- **FR-006**: Nada del comportamiento de la carrera puede
  cambiar: tiempos de parada, resultados, torre y economía se
  quedan exactamente igual.
- **FR-007**: La meta de donde nace el carril debe ser la real: la
  de Singapur se recalibra sobre su recta real de pits (la
  avenida construida junto al Singapore Flyer), verificable con
  las coordenadas GPS reales del propio trazado — hallazgo de la
  implementación: la 034 la dejó a mitad de vuelta (fracción 0,53
  frente a la ~0,0 real donde empieza la traza).
- **FR-008**: El carril debe caber en la recta disponible tras la
  meta: puede encogerse por debajo del mínimo cómodo, pero su
  punta nunca puede rebasar la curva que cierra esa recta — el
  carril vive en la recta o se hace pequeño, no «rodea la curva»
  (hoy desborda en 12 circuitos por un mínimo fijo: peores
  Madrid 4,1× y Bakú 3,0×).
- **FR-009 (enmienda 2026-12-28, a petición de Rafa: «no me
  sale — pon más fino el trazado y que se note la calle»)**: el
  cromo de la pista se dibuja más fino y la calle de boxes gana
  presencia: pasa de hilo del 34 % a CALLE de servicio del
  50 % del ancho de pista, con sus bordes blancos y los boxes
  de equipo creciendo con ella — legible a simple vista,
  también en móvil.
- **FR-010 (enmienda 2026-12-28, Rafa: «pon más largo el
  carril»)**: la calle de boxes RECORRE su recta: del 62 % al
  75 % de la recta medida, con el tope por vuelta subido del
  11,5 % al 16 % — y la curva de retorno recogida (abombamiento
  1,3 → 1,05) para que el carril largo siga sin rozar las
  secciones vecinas.

### Key Entities

- **Dato de lado de boxes por circuito**: el lado (interior o
  exterior de la recta de meta) que cada circuito declara en la
  tabla de realidad; ya existe (calibrado contra los mapas
  reales con la meta en la 034) y esta feature lo convierte en
  vinculante. No se añaden entidades nuevas.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: En el 100 % de los 21 circuitos actuales, el
  carril dibujado está en su lado declarado, verificable en el
  dibujo lado a lado con el mapa real de cada circuito.
- **SC-002**: En Singapur (la queja original), el carril queda
  en el exterior de la recta de meta y ya no "salta de lado".
- **SC-003**: Ningún tiempo ni resultado de carrera cambia con
  respecto a la versión publicada (la parada se dibuja distinto
  solo en su posición, nunca se simula distinto).
- **SC-004**: La verificación automática de la casa queda en
  verde, incluido el chequeo nuevo de fidelidad de lado.
- **SC-005**: La meta de Singapur cae sobre su recta de pits real
  (lado a lado con el mapa del circuito) y su carril queda dentro
  de esa recta; el resto de posiciones se audita visualmente en
  la evidencia contra los mapas reales y cada corrección es de
  una línea.

## Assumptions

- Fidelidad de maqueta heredada de la 034: entrada y salida del
  carril viven EN la línea de meta y las peculiaridades reales
  (túneles de Suzuka/Yas Marina, el kink de Mónaco, el hueco de
  garajes del Madring, el arranque anticipado de Interlagos) se
  documentan en el research pero NO se simulan.
- Los lados declarados de los 21 actuales quedan RATIFICADOS por
  la investigación con fuentes (specs/035/research.md): ninguna
  fuente los contradice. Si en la evidencia saliera uno mal, es
  corregible en una línea del dato, no del comportamiento.
- Los 6 circuitos nuevos del calendario 2027 llegan en la fase 3
  con su lado ya investigado; esta feature no añade circuitos.
- Rafa no está disponible para aclaraciones (autorizó trabajar
  sin su OK): las decisiones dudosas quedan documentadas aquí y
  en el plan, y puede recortarlas a la vuelta.
