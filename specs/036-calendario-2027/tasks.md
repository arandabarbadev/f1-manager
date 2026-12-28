---
description: "Task list for feature implementation: 036-calendario-2027"
---

# Tasks: calendario-2027 (036)

**Input**: Design documents from `/specs/036-calendario-2027/`

## Phase 1: Setup

- [X] T001 Baseline: `npm run harness` en verde antes de tocar
      (los invariantes, no la muestra aleatoria de carrera)

## Phase 2: Catálogo (bloquea todo)

- [X] T002 Array CALENDAR de `tools/convert-layouts.js` → las 24
      rondas del 2027 en orden (fuera it-1953, nl-1948, es-1986;
      dentro bh-2002, cn-2004, pt-2008, at-1969, tr-2005,
      qa-2004 en su hueco) + `node tools/convert-layouts.js`
      regenerando `src/real-layouts.ts` (24 trazados)
- [X] T003 `TRACK_PROFILES` en `src/tracks-generator.ts` → 24
      filas en el mismo orden: fuera imola/zandvoort/jerez,
      dentro barein/shanghai/portimao/spielberg/estambul/lusail
      con los números del plan (vueltas, km, corneriness, deg,
      pit)
- [X] T004 `TRACK_REALITY` en `src/tracks-generator.ts` → 24
      filas alineadas: sfFrac de las 6 nuevas CALIBRADO (método
      035: comprobar si cada traza empieza en su meta real,
      coordenadas GPS si hay hito, hoja contra mapa) + pitSide
      provisionales del plan verificados en la hoja
- [X] T005 `SPRINT_ROUND_IDS` en `src/weekend.ts` → las 10 rondas
      sprint de Rafa

## Phase 3: Verificación y calibración

- [X] T006 `src/test-harness.ts`: «24 circuitos», retirados
      fuera incluye imola/zandvoort/jerez, sprints = las 10,
      NUEVO chequeo de orden del calendario 2027
- [X] T007 Saves compatibles: verificar el camino del calendario
      guardado con ids retirados (precedente 018) y que la
      temporada nueva de una partida vieja corre el 2027
- [X] T008 Hoja de calibración de las 6 nuevas (focus de
      `tools/sheet-pits.js`) → ajustar sfFrac/pitSide contra los
      mapas reales → guardar en `evidence/`

## Phase 4: Cierre

- [X] T009 `npm run build` + `npm run harness` completos en verde
- [X] T010 Tabla de evidencias en quickstart.md con método y
      límites honestos
- [X] T011 Commit único + push + Pages (regla XIII)
- [X] T012 Tachar la Fase 3 en `specs/PENDING.md` y anotar el
      commit

## Dependencies & Execution Order

T002 → T003 → T004 (las tres tablas en paralelo por posición) →
T005 → T006 → (T007, T008) → T009-T012. T004 y T008 iteran
juntos (calibrar con la hoja hasta que el orden y el lado
cuadren).

## MVP

T002-T004: la temporada ya ES el 2027 con sus circuitos; el
resto la verifica y la publica.
