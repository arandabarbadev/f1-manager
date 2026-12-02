# Implementation Plan: La carrera se ve como el deporte de verdad

**Branch**: `034-carrera-de-verdad` | **Date**: 2026-11-16 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/034-carrera-de-verdad/spec.md`

## Summary

La carrera dibujada hoy sitúa la meta donde el trazado empieza por
defecto (el punto 0 de cada trazado GPS), no tiene carril de boxes
(las paradas son un punto quieto en la meta) y no se puede acercar.
La feature corrige las tres cosas SIN tocar la simulación (SC-004):
(1) cada circuito estrena su posición real de meta como dato y el
trazado publicado se ROTA para que esa posición sea el punto 0 —
así renderer, parrilla, conteo de vueltas y entrada a boxes (que ya
ocurre "al cruzar meta") la heredan gratis; (2) el carril de boxes
es geometría derivada del propio trazado (bolsa junto a la recta de
meta: entrada en la línea, boxes de equipo, salida que reincorpora
en la línea) y los coches en `inPit` la recorren en pantalla
mapeados a su `pitTimerSec`; (3) la vista de carrera gana cámara
(zoom por pellizco/rueda/controles + arrastre) con redibujo vectorial
del trazado y coches con más detalle al acercar.

## Technical Context

**Language/Version**: TypeScript 5 + Vite ( incumbente; sin cambios)

**Primary Dependencies**: Ninguna nueva. Canvas 2D del navegador
(rAF + Path2D ya usados). Constitución III: cero dependencias
nuevas, todo con la plataforma.

**Storage**: Sin cambios: los circuitos se regeneran deterministas
en cada arranque; el guardado guarda `trackId`, no geometría.

**Testing**: `npm run harness` (regresión del motor + chequeos de
circuitos) y `npm run build` (tipos). Validación visual con capturas
(constitución IX) desde el juego real montado por una página de
calibración temporal, como en 033.

**Target Platform**: PWA en móvil (móvil primero, constitución IV) y
escritorio; Canvas 2D en ambos.

**Project Type**: Web app de gestión (single project `src/`).

**Performance Goals**: 60 fps de rAF con el trazado vectorial y 20
coches a cualquier zoom en un móvil de gama media (SC-005); los
gestos no roban eventos a la torre ni a los mandos (FR-010).

**Constraints**: La simulación queda bit-a-bit idéntica (SC-004);
sin assets nuevos; offline PWA intacta (cache v4 sirve, los assets
con hash cambian solos).

**Scale/Scope**: 3 archivos centrales tocados (`tracks-generator.ts`,
`race-screen.ts`, `race-screen.css`) + harness/previews ajustados.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| # | Principio | Estado |
|---|-----------|--------|
| I | Spec antes que código | ✅ spec.md leída y ratificada |
| II | Privacidad | ✅ sin datos personales; nada nuevo sube |
| III | Stack libre, dependencias declaradas | ✅ cero dependencias nuevas (declarado arriba) |
| IV | Móvil primero | ✅ pellizco y arrastre son el gesto primario; botones ≥44 px |
| V | Se entiende sin explicación | ✅ «Ver todo» devuelve el encuadre; el carril se explica solo |
| VI | El usuario no pierde datos | ✅ nada que borrar; partidas intactas |
| VII | Requisitos comprobables usándolo | ✅ SC-001..005 con la app en la mano |
| VIII | Todo en mi carpeta | ✅ specs/código en el repo local; la página de calibración es temporal y se borra al cerrar |
| IX | Evidencias, no promesas | ✅ capturas de calibración + carrera; lo no capturable en headless, documentado con método alternativo |
| X | Carpeta abierta en el Explorador | ✅ misma carpeta de siempre abierta en VS Code |
| XI | Recordar /compact | ✅ se recuerda al cerrar la feature |
| XII | Spec Kit siempre | ✅ cadena completa en marcha |
| XIII | Lo público se publica | ✅ push + Pages al cerrar el commit |

**Violaciones**: ninguna que justificar.

## Project Structure

### Documentation (this feature)

```text
specs/034-carrera-de-verdad/
├── plan.md              # Este archivo
├── research.md          # Phase 0: decisiones y porqués
├── data-model.md        # Phase 1: datos nuevos (meta, carril, cámara)
├── quickstart.md        # Phase 1: guía de validación con evidencias
├── checklists/          # Checklist de spec (ya en verde)
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
src/
├── tracks-generator.ts  # Tabla de metas reales + rotación del trazado publicado
│                        #   + geometría del carril de boxes derivada (nuevo export)
├── types.ts             # Track extiende: carril de boxes (derivado, no persistido)
├── race-screen.ts       # Renderer: meta/parrilla ya en t=0 (heredado), recorrido
│                        #   visual del pit, cámara (zoom/pan/gestos), LOD de coches
├── race-screen.css      # Controles de zoom del mundo (volt en accionables)
├── test-harness.ts      # Fidelidad del trazado vía pipeline compartido + nuevos
│                        #   chequeos (rotación = meta real, carril sano)
└── layouts-preview.ts   # ASCII con 'S' en la meta real (npm run maps) para calibrar
```

**Structure Decision**: proyecto único `src/` (como toda la app); la
página de calibración temporal (`calibrate-sf.html` + `.ts`, estilo
seeder de 033) vive en la raíz solo durante la validación y se
borra al cerrar.

## Complexity Tracking

> Sin violaciones de constitución que justificar.
