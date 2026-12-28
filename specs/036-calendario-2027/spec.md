# Feature Specification: La temporada es el 2027 de verdad

**Feature Branch**: `036-calendario-2027`

**Created**: 2026-12-25

**Status**: Draft

**Input**: User description: "Tienen que ser los de 2027" — el calendario del juego es el campeonato real de F1 2027 con sus 24 rondas en su orden exacto (la lista que dio Rafa, fuente definitiva), nada más; y los sprints en las 10 rondas que los tienen en 2027.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - La temporada 2027, ronda a ronda (Priority: P1)

Como jugador, cuando empiezo una temporada corro EXACTAMENTE
las 24 rondas del campeonato 2027 en su orden real: Baréin
abre en marzo, Abu Dabi cierra en diciembre, y entre medias
China, Portugal, Austria y Turquía — circuitos que el juego
nunca ha tenido. Imola, Zandvoort y Jerez ya no están: el
calendario es 100% real (decisión de Rafa: Jerez fuera «para
que sea más realista», aunque había sido el clásico guardado
de la casa desde la 018).

**Why this priority**: Es la identidad de la temporada — el
orden, el número de rondas y qué circuitos existen lo cambian
todo lo demás (campeonato, palmarés, finanzas, stats).

**Independent Test**: Empezar una temporada nueva y recorrerla:
24 rondas en el orden 2027, con las 6 nuevas corriendo y las 3
retiradas ausentes.

**Acceptance Scenarios**:

1. **Given** una temporada nueva, **When** se construye su
   calendario, **Then** tiene 24 rondas en el orden exacto del
   2027 (Baréin primero, Abu Dabi último, Madrid ronda 15,
   Singapur ronda 18).
2. **Given** el calendario, **When** se buscan Imola, Zandvoort
   o Jerez, **Then** no están (sus trazados quedan archivados
   sin usarse).
3. **Given** una partida vieja con rondas retiradas guardadas,
   **When** se carga, **Then** sigue funcionando (precedente
   spec 018) y su SIGUIENTE temporada ya corre el 2027.

---

### User Story 2 - Las 6 rondas nuevas con su sitio real (Priority: P2)

Como jugador, cuando corro las rondas nuevas (Baréin, China,
Portugal, Austria, Turquía, Catar) veo sus circuitos de verdad:
la meta sobre su recta real de meta (calibrada con el método de
coordenadas GPS + hoja que estrenó la 035) y el carril de boxes
en su lado real (la investigación con fuentes de la 035 ya lo
trajo: Shanghái derecha explícito, Austria y Turquía razonados,
Baréin/Portimão/Catar con calibración visual anotada).

**Why this priority**: Una ronda nueva sin su meta real y sin
carril bien puesto repetiría el «donde te da la gana» que la
035 acaba de arreglar.

**Independent Test**: Abrir las 6 rondas nuevas y comparar la
hoja de calibración con los mapas reales: meta en su recta,
carril en su lado, harness en verde con los 24.

**Acceptance Scenarios**:

1. **Given** cualquiera de las 6 rondas nuevas, **When** se
   abre su fin de semana, **Then** la meta está sobre su recta
   real y el carril de boxes en su lado real.
2. **Given** la verificación automática de la casa, **When**
   corre con 24 circuitos, **Then** está en verde (fidelidad de
   lado 24/24, carril sano, trazados reales rotados a su meta).

---

### User Story 3 - Los sprints donde el 2027 los pone (Priority: P3)

Como jugador, los fines de semana sprint ocurren en las 10
rondas que el 2027 tiene: Baréin, Australia, Japón, Canadá,
Mónaco, Gran Bretaña, Monza, Brasil, Catar y Abu Dabi (la
lista que dio Rafa). Miami, Spa y Austin PIERDEN el sprint que
llevaban desde el formato 2023-25; Interlagos lo conserva.

**Why this priority**: Es el formato del fin de semana — cambia
cuándo hay clasificación corta y cómo se reparte el fin de
semana, pero no toca el corazón del calendario.

**Independent Test**: Recorrer el calendario: sprint solo en
las 10 rondas de la lista, quali→carrera en el resto.

**Acceptance Scenarios**:

1. **Given** cualquiera de las 10 rondas sprint, **When** llega
   su fin de semana, **Then** corre clasificación + sprint +
   carrera.
2. **Given** una ronda sin sprint en 2027 (p. ej. Miami), **When**
   llega su fin de semana, **Then** va clasificación → carrera
   sin sprint.

---

### Edge Cases

- ¿Y las partidas viejas? Cargan igual (precedente 018: las
  rondas retiradas se van del catálogo, los datos guardados
  siguen siendo válidos); la temporada nueva ya es el 2027.
- ¿Y el palmarés y las stats con 24 rondas? Heredan: cuentan
  rondas corridas, no rondas totales — el conteo se adapta.
- ¿Circuitos 2027 aún sin sede confirmada? No existen para el
  juego: la lista de Rafa es la fuente definitiva, cerrada.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: La temporada debe tener exactamente las 24 rondas
  del calendario 2027 en su orden, ni una más ni una menos.
- **FR-002**: Las 6 rondas nuevas deben correrse con su trazado
  real, su meta calibrada en su recta real y su carril de boxes
  en su lado real.
- **FR-003**: Imola, Zandvoort y Jerez deben quedar fuera del
  calendario nuevo, con sus trazados archivados sin usarse.
- **FR-004**: El formato sprint debe caer solo en las 10 rondas
  sprint de 2027; el resto clasificación → carrera.
- **FR-005**: Las partidas guardadas con rondas retiradas deben
  cargar sin romperse y sus temporadas nuevas pasar al 2027.
- **FR-006**: El motor de carrera no cambia (SC-004): las rondas
  nuevas son datos; la economía y los tiempos usan su perfil.

### Key Entities

- **Ronda de temporada**: 24 entradas en orden (id de circuito
  + posición); se construye desde el catálogo de circuitos.
- **Dato de realidad por circuito**: meta real (fracción) + lado
  del carril — 6 entradas nuevas calibradas con el método 035.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: La temporada muestra 24 rondas en el orden 2027
  (verificable en la pantalla de temporada y el contador del
  hub).
- **SC-002**: Las 6 rondas nuevas existen con meta y carril en
  su sitio real, verificables en la hoja de calibración contra
  los mapas reales + verificación automática en verde.
- **SC-003**: Los sprints caen exactamente en las 10 rondas de
  la lista de Rafa.
- **SC-004**: La verificación de la casa queda en verde con 24
  circuitos, los saves viejos cargan y el build está limpio.

## Assumptions

- El calendario 2027 y las 10 rondas sprint son los que mandó
  Rafa (fuente definitiva; no se contrastan con la web — mandato
  explícito de «tu solo tienes que buscar su trazado y su calle
  de boxes»).
- Los trazados GPS de las 6 rondas ya están descargados y
  validados por longitud real (fase de preparación, en
  `data/f1-circuits/`).
- Los lados del carril de las 6 nuevas salen del research de la
  035 con sus confianzas: Shanghái derecha (explícito), Austria
  y Turquía (razonados), Baréin/Portimão/Catar por calibración
  visual con evidencia — corregibles en una línea.
- Los números de juego de las 6 nuevas (vueltas, km, degradación,
  pérdida de boxes) son realistas de fuentes públicas y quedan
  documentados en el plan (regla de la casa: sin inventar sin
  avisar).
- Los ids internos de las rondas nuevas se eligen en el plan
  (técnicos, en inglés como toda la casa).
