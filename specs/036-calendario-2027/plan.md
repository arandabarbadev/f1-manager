# Implementation Plan: calendario-2027 (036)

**Branch**: `036-calendario-2027` | **Date**: 2026-12-25 | **Spec**: [spec.md](spec.md)

## Summary

La temporada pasa de 21 rondas al calendario real 2027 de 24:
RETIRAR Imola (`it-1953`), Zandvoort (`nl-1948`) y Jerez
(`es-1986`); AÑADIR Sakhir (`bh-2002`), Shanghái (`cn-2004`),
Portimão (`pt-2008`), Red Bull Ring (`at-1969`), Istanbul Park
(`tr-2005`) y Lusail (`qa-2004`) — trazados ya descargados y
validados por longitud real. Las tres tablas que definen un
circuito van en paralelo (método spec 018): el array CALENDAR de
`tools/convert-layouts.js` (orden + trazados → real-layouts.ts),
`TRACK_PROFILES` (números de juego) y `TRACK_REALITY` (meta real
+ lado del carril). Los sprints van a la lista de 10 de Rafa.
Motor sin abrir.

## Technical Context

**Language/Version**: TypeScript 5.9 vanilla + Vite 7.
**Primary Dependencies**: ninguna nueva (trazados de
bacinger/f1-circuits, la misma fuente de toda la casa).
**Storage**: el calendario de la partida se guarda como hoy
(ids de ronda); las partidas viejas con ids retirados siguen
cargando (precedente 018).
**Testing**: `npm run harness` + hoja de calibración
(`tools/sheet-pits.js`).
**Target Platform**: web/PWA, móvil primero.
**Constraints**: SC-004 motor intocable; comentarios y variables
en inglés.
**Scale/Scope**: 24 rondas; 6 circuitos nuevos con sfFrac
calibrado por coordenadas + hoja (método 035).

## Constitution Check

- **I. Spec antes que código**: spec.md validada antes de este
  plan ✓
- **Lección SC-004**: solo datos + catálogo; `simulation.ts` no
  se abre ✓
- **III. Sin dependencias nuevas** ✓
- **IX. Evidencias**: hoja de calibración de los 6 + captura de
  la temporada de 24 + harness verde, con método por evidencia ✓
- **XII. Cadena completa**: spec ✓ → plan (este) → tasks →
  analyze → implementar → validar ✓ en curso
- **XIII. Publicar al cerrar**: commit único + push + Pages ✓
- **Veredicto: PASS.**

## Decisiones técnicas (el CÓMO vive aquí)

**Ids de ronda nuevos** (kebab, inglés, casa): `barein`,
`shanghai`, `portimao`, `spielberg`, `estambul`, `lusail`
→ ids completos `gp-barein`, etc. Nombres de pantalla según el
calendario de Rafa: Baréin, China, Portugal, Austria, Turquía,
Catar.

**Números de juego (realistas, fuentes públicas)**:

| slug | vueltas | km | corneriness | deg | pit (s) |
|---|---|---|---|---|---|
| barein | 57 | 5.41 | 0.55 | 1.0 | 23 (research: 22,9 s) |
| shanghai | 56 | 5.45 | 0.60 | 1.05 | 23 |
| portimao | 66 | 4.65 | 0.60 | 1.0 | 21 |
| spielberg | 71 | 4.32 | 0.50 | 0.95 | 20 |
| estambul | 58 | 5.34 | 0.55 | 1.1 | 21 |
| lusail | 57 | 5.42 | 0.60 | 1.15 | 24 (el desgaste de Catar 2023 fue notorio) |

**pitSide provisionales** (del research 035, se verifican con la
hoja): `barein 'in'`, `shanghai 'in'` (derecha explícita =
interior en sentido horario), `portimao 'in'`, `spielberg 'in'`
(razonado izquierda = interior), `estambul 'out'` (antihoraria +
izquierda = exterior), `lusail 'in'` (horaria, FIA).

**sfFrac**: calibración por circuito con el método 035 —
coordenadas GPS reales cuando haya hito (pit building), hoja
visual contra mapa real en el resto. La traza de Singapur
empezaba en su propia meta: se comprueba lo mismo en cada traza
nueva antes de calibrar.

**Sprints**: `SPRINT_ROUND_IDS` → `gp-barein`, `gp-melbourne`,
`gp-suzuka`, `gp-montreal`, `gp-monaco`, `gp-silverstone`,
`gp-monza`, `gp-interlagos`, `gp-lusail`, `gp-yasmarina`.

## Project Structure

```text
tools/convert-layouts.js    # array CALENDAR → 24 en orden 2027
src/tracks-generator.ts     # TRACK_PROFILES + TRACK_REALITY (24)
src/real-layouts.ts        # regenerado por el script
src/weekend.ts             # SPRINT_ROUND_IDS (10)
src/test-harness.ts        # cuenta 24, retirados, sprints, orden
specs/036-calendario-2027/ # esta documentación + evidence/
```

**Structure Decision**: proyecto único plano, sin contracts/
(feature interna de datos).

## Complexity Tracking

Sin violaciones que justificar.
