---
description: "Task list for feature implementation"
---

# Tasks: La carrera se ve como el deporte de verdad

**Input**: Design documents from `/specs/034-carrera-de-verdad/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Tests**: Sin suite nueva: la regresión es el harness existente, que
ESTA feature sí toca (fidelidad con rotación + chequeo "carril
sano") porque cambia el trazado publicado; el motor queda clavado
(SC-004). Validación visual con capturas (quickstart.md,
constitución IX).

**Organization**: Tasks grouped by user story (spec.md); cada fase
verificable de forma independiente.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1..US3)
- Include exact file paths in descriptions

## Path Conventions

Single project: `src/` at repository root. Renderer en
`src/race-screen.ts` (+ su css); trazados y su generador en
`src/tracks-generator.ts`, `src/real-layouts.ts`, `src/types.ts`;
regresión en `src/test-harness.ts`. Motor/economía/guardado
INTACTOS (SC-004).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Base verde y referencias clavadas.

- [X] T001 Base de regresión: `npm run harness` y `npm run build`
  verdes y anotados (nada del motor se toca en esta feature)
- [X] T002 [P] Clavar referencias: releer `DESIGN.md` (leyes:
  Volt, Semáfora, La Librea es un Dato; contenido vs cromo) y el
  código que esta feature toca — `src/race-screen.ts:780-1105`
  (capa de pista, meta en t=0, dibujo de coches), la parada en
  `src/simulation.ts:238-337` (`inPit` congela `lapProgress`),
  la fidelidad del trazado en `src/test-harness.ts:175-246`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: El trazado publicado estrena meta real como dato y la
herramienta para calibrarla. TODO lo demás se pinta encima.

- [X] T003 Pipeline compartido en `src/tracks-generator.ts`:
  extraer `buildPublishedPath(layout, sfFrac)` (muestrear →
  rotación cíclica de índices para que `sfFrac` sea el punto 0 →
  normalizar) y usarlo desde `generateTrack`; `generateTrack` sin
  otra lógica nueva
- [X] T004 [P] Tabla `TRACK_REALITY` (21 entradas, mismo orden que
  `TRACK_PROFILES`) en `src/tracks-generator.ts` con
  `sfFrac: number` (fracción de vuelta 0..1 de la meta REAL,
  restricción de data-model §1) y `pitSide: 'in' | 'out'` (valor
  inicial 'in' en las 21; `sfFrac` con estimación inicial a ojo
  sobre la recta de meta de cada circuito)
- [X] T005 Harness con rotación: `src/test-harness.ts` recalcula
  la expectativa de fidelidad con la MISMA pipeline compartida de
  T003 (el chequeo sigue siendo "lo publicado ES la traza real,
  solo girada"); verde con las estimaciones iniciales
- [X] T006 [P] Página de calibración temporal `calibrate-sf.html`
  + `calibrate-sf.ts` en la raíz (se borra al cerrar): contact
  sheet de los 21 circuitos (celda = trazado denso + marcador de
  meta en `pointAt(0)` + nombre + índice), y modo carrera sembrada
  (`?screen=race&seed=race` como el seeder de 033, del que copia el
  método) para las capturas del juego real
- [X] T007 Verificar `npm run maps`: la 'S' de
  `src/layouts-preview.ts` cae ahora en la meta calibrada (el
  marcador ya existe; confirmar que la rotación la arrastra)

**Checkpoint**: harness verde con el origen girado; calibración
visible sin abrir el juego.

---

## Phase 3: User Story 1 - La meta donde está la meta (Priority: P1) 🎯 MVP

**Goal**: Los 21 circuitos con la línea de meta sobre la recta real;
parrilla y conteo la heredan gratis (rotación).

**Independent Test**: quickstart §1 — `npm run maps` con la 'S' en
la recta real de los 21; captura del contact sheet; carrera en
formación con la meta bien puesta.

- [X] T008 [US1] Calibrar las 21 `sfFrac` de
  `src/tracks-generator.ts` con la página de T006 (dev server +
  headless): cada marcador sobre la recta de meta REAL del circuito
  (casos finos: Bakú recta corta de boxes y no la del castillo;
  Silverstone recta tras Club; Spa hacia La Source; Mónaco recta
  corta de boxes); harness verde tras cada ajuste (la expectativa
  gira igual)
- [X] T009 [US1] Verificación en juego real: carrera sembrada en
  formación por la página (`?screen=race&seed=race`) — línea de
  meta sobre la recta, parrilla delante (FR-001/002); evidencia
  `race-sf-grid.png` por el método de quickstart

**Checkpoint**: quickstart §1 completo — la meta es la de verdad
(MVP desplegable).

---

## Phase 4: User Story 2 - El carril de boxes a la vista (Priority: P2)

**Goal**: Carril visible y coches recorriéndolo al parar; el motor
ni se entera (mapping de render sobre `pitTimerSec`).

**Independent Test**: quickstart §2 — parada vista entrada → box →
salida; torre y tiempos como siempre.

- [X] T0010  [US2] Geometría del carril en `src/tracks-generator.ts`
  (`buildPitLane(path, pitSide)` → `Track.pitLane` en
  `src/types.ts`): bolsa anclada a `path[0]` (entrada y salida EN
  la línea, research R4), separación ~1,8× ancho de pista en
  unidades de mundo, 10 `PitBoxSlot` (uno por equipo, tramo medio)
  según data-model §2; determinista, no persistido
- [X] T0011  [US2] Chequeo "carril sano" en `src/test-harness.ts`:
  gap mínimo carril↔pista por circuito (patrón del
  `minSectionGap` existente); verde en los 21
- [X] T0012  [US2] Calibrar `pitSide` de las 21 entradas con la
  página de T006 (carril esbozado por celda): 'in' salvo donde el
  interior choque con el trazado; captura del contact sheet final
  (`sf-contact-sheet.png` + `sf-destacados.png` con Bakú,
  Silverstone, Spa y Mónaco)
- [X] T0013  [US2] Renderer del carril en `src/race-screen.ts`
  (`drawTrackLayer`): asfalto estrecho + borde propio (variable de
  contenido, no cromo; R6) y los 10 boxes con el color de equipo,
  legible en ambos temas (FR-003/011)
- [X] T0014  [US2] Recorrido visible de la parada en
  `src/race-screen.ts`: mientras `status === 'inPit'`, posición =
  mapping de data-model §4 (`pitProgress` sobre la bolsa, piernas
  20/60/20, parada en el box del EQUIPO); adiós al encogido
  translúcido actual (FR-004/005)
- [X] T0015  [US2] Verificación juego real: parada sembrada (coche
  `inPit` por estado inyectado en la página, motor intacto) con
  cámara en la meta; evidencia `race-pit-zoom.png` y
  `race-light-theme.png`

**Checkpoint**: quickstart §2 completo.

---

## Phase 5: User Story 3 - Zoom para ver los coches de cerca (Priority: P3)

**Goal**: Cámara en la vista de carrera: pellizco/rueda/controles,
arrastre, y coches con detalle al acercar. La carrera sigue fluida.

**Independent Test**: quickstart §3 — zoom y pan en desktop y 390;
controles del mundo; 20x + zoom sin tirones.

- [X] T0016  [US3] Vectorial + cámara en `src/race-screen.ts`:
  sustituir la capa bitmap por Path2D en coordenadas de mundo
  (halo, borde, asfalto, carril, meta, boxes — regeneran solo al
  redimensionar) dibujados bajo `setTransform` de la cámara
  (`RaceCamera` de data-model §3: escala 1..8, pan acotado); si el
  móvil de validación tironcea, fallback documentado: bitmap a
  escala 1 y vectorial solo con zoom (R5)
- [X] T0017  [US3] Gestos en `src/race-screen.ts` + css:
  pellizco (dos pointers, primario), arrastre con un dedo, rueda en
  desktop — `touch-action: none` SOLO en el canvas (la torre y los
  mandos siguen siendo suyos, FR-010), preventDefault contra el
  zoom de página; inerte bajo presentación/elección/resultados
- [X] T0018  [US3] Controles en `src/race-screen.ts` +
  `src/race-screen.css`: botones +/− y «Ver todo» (FR-009) al
  mundo (fantasma hairline, ≥44 px, activo/foco volt — Ley del
  Volt), visible junto al grupo de velocidades, sin scroll
  horizontal a 320 px
- [X] T0019  [US3] LOD de coches en `src/race-screen.ts`: radio en
  pantalla ≥ ~14 px → miniatura orientada (cuerpo con librea cruda
  del equipo, ruedas, alerón, dorsal — R6: librea es DATO, nunca
  cromo); debajo, el punto actual intacto (FR-008)
- [X] T0020  [US3] Verificación móvil y calma: 390/320 px sin scroll
  horizontal, pellizco y torre sin secuestros, `prefers-reduced-
  motion` sin transición de cámara (R5), 20x + zoom 8 fluido
  (SC-005); evidencia `race-zoom-controls.png` + `hub-unchanged.png`
  de regresión

**Checkpoint**: quickstart §3 completo.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T0021  Regresión final: `npm run harness` (mismos números del
  motor + chequeos de trazado) y `npm run build` en verde, sin
  assets nuevos en el bundle
- [X] T0022  Ejecutar `specs/034-carrera-de-verdad/quickstart.md`
  completo y guardar evidencias en
  `specs/034-carrera-de-verdad/evidence/` con su tabla de método
  (provenance) como en 033
- [X] T0023  Cierre Impeccable: detector limpio sobre los tocados,
  actualización de `DESIGN.md` + `.impeccable/design.json`
  (controles de zoom como accionables; meta/carril/miniaturas como
  contenido del deporte) y finish review con veredicto
- [X] T024  Borrar la página de calibración temporal, commit único
  de la feature (histórico de la casa) y publicación (push + Pages,
  constitución XIII)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: inmediato; T001 ∥ T002.
- **Foundational (Phase 2)**: bloquea TODO (pipeline, tabla,
  harness, página de calibración). T004 ∥ T006 (archivos distintos).
- **US1 (Phase 3)**: tras Phase 2 (necesita la página y la pipeline).
- **US2 (Phase 4)**: tras US1 (el carril se ancla a la meta ya
  calibrada; T013/T014 sobre el carril de T010).
- **US3 (Phase 5)**: tras US2 (el vectorial redibuja pista Y
  carril; el LOD asienta el mapeo de la parada).
- **Polish (Phase 6)**: con las tres historias cerradas.

### User Story Dependencies

- **US1 → US2 → US3** en orden natural, cada checkpoint validable.
- US1 NO depende de US2/US3: la meta real es desplegable sola (MVP).

### Parallel Opportunities

- T001 ∥ T002; T004 ∥ T006 dentro de Phase 2.
- T010 ∥ T013 (geometría vs renderer, se integran en T014).
- css de T018 suelto dentro de US3 hasta integrar.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 + 2 → origen girado + herramienta de calibración.
2. Phase 3 (US1) → parar y validar quickstart §1 (meta real ya en
   juego; parrilla y conteo heredados).
3. Phases 4-5 por prioridad, validando cada checkpoint.
4. Phase 6: regresión, evidencias, cierre Impeccable, commit y
   publicación.

---

## Notes

- Motor, economía y guardado INTACTOS: toda la feature es
  generador de trazados + renderer; SC-004 lo clava el harness.
- La bolsa de boxes ancla AMBOS extremos a la línea de meta
  (research R4): continuidad sin teletransportes porque el motor
  congela `lapProgress` en 0 durante `inPit`.
- Límites honestos (constitución IX): la secuencia de parada en
  vivo y el pellizco corren sobre rAF que headless no avanza (lección
  033) — evidencias con estado inyectado por la página y
  confirmación pendiente de la primera carrera real, dicho en
  quickstart.
- Página de calibración = herramienta temporal estilo seeder 033:
  vive en la raíz durante la validación y se borra en T024.
- Revisión de cierre Impeccable (tras T023): veredicto inicial «fix»
  con 6 correcciones materiales, todas aplicadas y verificadas —
  (1) pintura world-true: asfalto/carril/meta/boxes magnifican con
  la cámara igual que los coches (antes el coche era más ancho que
  su pista al 4x; la vista completa queda píxel-idéntica,
  comprobado), DESIGN.md y design.json actualizados y las 3
  capturas de zoom regeneradas; (2) correa del pan por-eje contra
  los bordes reales del circuito (antes un dedo podía sacar media
  pista de la pantalla del móvil); (3) proyección EXACTA del box
  sobre el arco del carril (el aparcado ya no salta ~20px al 4x);
  (4) higiene de T024 (tasks al día, calibrate-sf borrada al cerrar
  y redirects/ excluido del commit de la feature); (5) restos de la
  era bitmap fuera (comentario de capa muerta y view.ox/oy sin
  lectores); (6) paleta cacheada por tema — un getComputedStyle por
  frame en vez de ~40 (SC-005). Tras las correcciones: harness 0
  fallos, build verde, detector 0 anti-patrones en CSS, archivos y
  la carrera viva (misma advisory preexistente de jerarquía del HUD
  de 033), evidencias re-verificadas a mano. Veredicto final: ship.
