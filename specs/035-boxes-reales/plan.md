# Implementation Plan: boxes-reales (035)

**Branch**: `035-boxes-reales` | **Date**: 2026-12-24 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/035-boxes-reales/spec.md`

## Summary

El lado declarado por circuito en la tabla de realidad
(`pitSide`, calibrado con la 034 y RATIFICADO por la
investigación con fuentes de research.md) pasa a ser VINCULANTE
en la geometría del carril: `buildPitLane` solo puede ajustar la
ESCALA de la bolsa (longitud/tamaño), NUNCA probar el lado
contrario. El fallback cuando nada cabe se queda con la escala
más despejada DEL LADO DECLARADO. **Ampliación por hallazgo de
implementación (R1-bis del research)**: la meta de Singapur está
recalibrada a su recta real de pits (coordenadas GPS), la
longitud del bolsín se adapta a la recta disponible (nunca
rebasa la curva) y las 21 posiciones se auditan visualmente en
la evidencia. Sin entidades nuevas, sin dependencias nuevas,
motor sin abrir.

## Technical Context

**Language/Version**: TypeScript 5.9, vanilla (sin framework),
Vite 7.

**Primary Dependencies**: ninguna nueva (canvas 2D propio).

**Storage**: N/A — la feature no toca persistencia.

**Testing**: `src/test-harness.ts` (`npm run harness`, corre en
Node).

**Target Platform**: web/PWA, móvil primero (390px) y
escritorio.

**Performance Goals**: 60 fps en el canvas de carrera (los
mismos de la 034; la cantidad de puntos del carril no cambia).

**Constraints**: SC-004 — el motor (`simulation.ts`) es
INTOCABLE; el carril es solo dibujo. Comentarios y variables en
inglés (regla de la casa).

**Scale/Scope**: los 21 circuitos de la temporada actual (los 6
del calendario 2027 llegan en la fase 3 con su lado ya
investigado).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Spec antes que código**: spec.md escrita y validada
  (checklist al 100 %) antes de este plan ✓
- **Lección SC-004 (motor desacoplado del render)**: la feature
  toca SOLO geometría de dibujo (`tracks-generator.ts`) y el
  chequeo del harness; `simulation.ts` no se abre ✓
- **III. Stack libre, sin dependencias nuevas**: cero nuevas ✓
- **IX. Evidencias**: quickstart con capturas lado a lado contra
  los mapas reales, método por evidencia ✓ (ver quickstart.md)
- **XII. Cadena completa**: spec ✓ → plan (este) → tasks →
  analyze → implementar → validar ✓ en curso
- **XIII. Lo público se publica**: commit único + push + Pages
  al cerrar ✓ planeado
- **Veredicto: PASS.** Sin violaciones que justificar.

## Project Structure

### Documentation (this feature)

```text
specs/035-boxes-reales/
├── plan.md              # este archivo
├── research.md          # fase 0: investigación con fuentes (fase 1 del prompt largo)
├── data-model.md        # fase 1
├── quickstart.md        # fase 1
├── checklists/
│   └── requirements.md  # checklist de la spec
└── evidence/            # se llena en la implementación (regla IX)
```

### Source Code (repository root)

```text
src/
├── tracks-generator.ts   # buildPitLane: el self-fit pasa a respetar el lado
├── test-harness.ts       # chequeo NUEVO de fidelidad de lado + carril sano
└── race-screen.ts        # solo lectura del carril (sin cambios esperados)
```

**Structure Decision**: proyecto único vanilla TS con `src/`
plano, como toda la casa; sin `contracts/` porque la feature es
interna (no expone interfaces a nada externo).

## Complexity Tracking

Sin violaciones que justificar — tabla vacía.
