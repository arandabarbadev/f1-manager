---
description: "Task list: 037-carrera-sin-botones"
---

# Tasks: carrera-sin-botones (037)

- [X] T001 Quitar el grupo `.zoom-group` del template en
      `src/race-screen.ts` (los 3 botones + su aria-label)
- [X] T002 Quitar el cableado de los botones en
      `src/race-screen.ts` (3 querySelectors + 3 listeners) y
      ajustar el comentario del bloque de gestos; los gestos y
      `canvasPoint` quedan intactos
- [X] T003 Quitar los estilos `.zoom-group` de
      `src/race-screen.css` (bloque spec 034 de los controles)
- [X] T004 Actualizar `DESIGN.md` (la cámara: pellizco/rueda,
      sin botones) y `.impeccable/design.json` (componente
      «Cámara de carrera» sin el html/css de los botones)
- [X] T005 Verificación: grep de cero referencias
      (`zoom-btn|zoom-group|zoom-in|zoom-out|zoom-fit` fuera de
      specs), `npm run build` + `npm run harness` en verde
- [X] T006 Evidencia honesta en quickstart + commit único +
      push + Pages (XIII) + tachar Fase 4 en `specs/PENDING.md`

## MVP

T001+T002: los botones desaparecen y los gestos siguen — el
resto es higiene (css, docs de diseño) y publicación.
