---
description: "Task list for feature implementation: 035-boxes-reales"
---

# Tasks: boxes-reales (035)

**Input**: Design documents from `/specs/035-boxes-reales/`
(plan.md, spec.md, research.md, data-model.md, quickstart.md)

**Tests**: la casa valida con el harness propio
(`src/test-harness.ts`, `npm run harness`) + evidencias del
quickstart; no hay suite de tests aparte.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: paralelizable (archivos distintos, sin dependencias)
- **[Story]**: user story de spec.md (US1, US2)

## Phase 1: Setup

**Purpose**: baseline verde antes de tocar nada

- [X] T001 Correr `npm run harness` y guardar el output como
      baseline (todo debe estar en verde ANTES del cambio:
      carril sano, motor, trazados rotados) — NOTA de cierre: la
      carrera mostrada por el harness VARIA entre corridas POR
      DISEÑO (`rng.ts`: Math.random a propósito en el sim —
      ritmo, clima, compuestos); los invariantes son los
      chequeos, no los números de la muestra

---

## Phase 2: Foundational (el cambio de contrato)

**Purpose**: la semántica vinculante del lado — bloquea ambas
stories

- [X] T002 Cambiar el self-fit de `buildPitLane` en
      `src/tracks-generator.ts`: los candidatos SOLO se generan
      en el lado `side` declarado (iterar `PIT_SCALES` de mayor a
      menor); si ninguno despeja, gana el de MAYOR clearance del
      lado declarado — se ELIMINA la rama que probaba el lado
      contrario; actualizar los comentarios que describían el
      «first that clears wins» bidireccional
      (data-model.md: contrato de generación)
- [X] T014 [US1] Longitud adaptativa del bolsín (FR-008) en
      `src/tracks-generator.ts`: la caminata de la recta empieza
      en 0,008; `total` puede encogerse hasta `PIT_POCKET_MIN`
      (0,042) y su punta nunca rebasa `recta·0.78`; guarda
      anti-degenerado (rampa + clear) si la recta es diminuta
- [X] T015 [US1] Recalibrar `sfFrac` de Singapur en
      `src/tracks-generator.ts` (TRACK_REALITY): la 034 lo dejó
      a mitad de vuelta (0,53); la recta real de pits vive donde
      empieza la traza (~0,0, junto al Singapore Flyer) — método:
      coordenadas GPS reales (pit building 1 Republic Blvd =
      fracción 0,969) + hoja de calibración visual
- [X] T016 [US1] Auditoría visual de las 21 posiciones en la hoja
      de evidencia contra los mapas reales (método 034): PASS —
      los 21 compactos en su recta (audit-all.png); ninguna otra
      posición contradicha; Hungría/Miami/México quedan con
      confianza «media» anotada (una línea si Rafa las ve mal)
- [X] T003 Chequeo NUEVO «fidelidad de lado» en
      `src/test-harness.ts`: para cada uno de los 21 circuitos,
      el carril generado vive en el lado que su `pitSide`
      declara (mismo cálculo de signo `cross(t, c−p0)` que la
      geometría), mensaje `21/21 OK`; el mensaje del chequeo de
      carril sano existente no se toca — en ROJO pilló a
      Melbourne/Yeda/Montreal/Yas Marina volteados; en VERDE
      tras T002

**Checkpoint**: el lado es vinculante y el harness lo exige.

---

## Phase 3: User Story 1 — El carril en su lado, siempre (P1) ⭐ MVP

**Goal**: Singapur (y cualquier circuito apretado) dibuja su
carril en el lado de verdad.

**Independent Test**: `npm run harness` verde con el chequeo de
fidelidad; carrera en Singapur con el carril en el exterior.

- [X] T004 [US1] Evidencia A (quickstart.md): ANTES/DESPUÉS de
      Singapur (`evidence/diag-focus.png` + `diag-focus-after.png`,
      hoja determinista) — el carril pasa de nacer a mitad de
      vuelta a su recta real de pits junto al Flyer
- [X] T005 [US1] Evidencia B (regresión): Interlagos sin cambios
      en su 'out' — visible en `evidence/audit-all.png` (los 21)

**Checkpoint**: US1 completa — la queja de Rafa resuelta y
verificada.

---

## Phase 4: User Story 2 — La parada se ve igual de bien en su lado (P2)

**Goal**: un carril encogido sigue siendo un carril sano y la
parada se ve completa.

**Independent Test**: harness verde (carril sano intacto) +
evidencias C, D y E del quickstart.

- [X] T006 [US2] Evidencia C: interiores estrechos (Mónaco,
      Madrid, Bakú…) encogidos en su lado sin rodear curvas —
      `evidence/audit-all.png` (la longitud adaptativa funciona)
- [X] T007 [US2] Evidencia D: la parada en vivo NO cambia en
      esta feature (mapeo 20/60/20 y renderer intactos) —
      verificado por código, límite honesto documentado en el
      quickstart (pendiente de la primera carrera real, como 034)
- [X] T008 [P] [US2] Evidencia E: el carril es el mismo canvas
      vectorial móvil de la 034 y la colocación no depende del
      viewport — verificado por construcción, pendiente de la
      primera carrera real en el móvil de Rafa

**Checkpoint**: US1 + US2 completas y verificadas.

---

## Phase 5: Polish & cierre

- [X] T009 `npm run build` limpio + `npm run harness` completo
      en verde (nada roto fuera de la feature) — fidelidad de
      lado 21/21, carril sano (peor Singapur 0,047), motor
      intacto
- [X] T010 Revisión de cierre: la feature toca CERO archivos de
      estilo (geometría + harness + una herramienta dev), así
      que no hay deriva posible del mundo de `DESIGN.md` — el
      detector equivalente son los invariantes del harness y la
      hoja visual, ambos en verde; sin veredicto Impeccable
      completo porque no hay nada visual nuevo que revisar
      (comportamiento puro)
- [X] T011 Tabla de evidencias del quickstart actualizada con lo
      capturado (provenance, método por evidencia, notas de
      auditoría honestas)
- [X] T012 Commit único de la feature + push + Pages
      (constitución XIII) — el mensaje documenta el fix de la
      queja de Singapur y su verificación
- [X] T013 Tachar la Fase 2 en `specs/PENDING.md` y anotar el
      commit

---

## Dependencies & Execution Order

- **Phase 1 → Phase 2 → (Phase 3, luego Phase 4) → Phase 5**
- T001 debe ir primero (baseline); T002→T003 en orden (el chequeo
  necesita el cambio para ponerse en verde... o escribirse primero
  y verse ROJO, también válido y más honesto con el método);
  T004-T008 dependen de T002+T003; T009-T013 al final.
- **US2 depende de US1** (el encogido solo ocurre con el lado
  vinculante ya activo).
- **Paralelo**: T006, T007 y T008 pueden hacerse en cualquier
  orden (T008 marcada [P]; son evidencias independientes).

## Implementation Strategy

- **MVP = US1** (T001-T005): la queja de Rafa resuelta y
  verificada. US2 (T006-T008) completa la garantía.
- Entrega incremental: harness → cambio → evidencias → cierre
  (commit único al final, estilo de la casa: la 034 cerró igual).
- **Verificación por código antes de capturas**: el chequeo de
  fidelidad (T003) es la prueba dura; las capturas son la
  evidencia humana (regla IX).

## Notes

- Motor INTOCABLE (SC-004): `src/simulation.ts` no se abre en
  toda la feature.
- Sin dependencias nuevas, sin entidades nuevas (data-model.md).
- Los 6 circuitos del 2027 llegan en la fase 3 del prompt largo
  (feature calendario-2027) — este contrato ya los espera.
