---
description: "Task list: 038-hub-unido"
---

# Tasks: hub-unido (038)

- [X] T001 Quitar el bloque `hero-links` de `src/team-screen.ts`
      (los botones atajo + su appendChild) — las pestañas de
      arriba quedan como única navegación
- [X] T002 Unir la ficha: el título y la `form-row` de identidad
      pasan a vivir DENTRO del `titleblock` en
      `src/team-screen.ts` (una sola caja)
- [X] T003 `src/team-screen.css`: fuera los estilos `.hero-links`;
      dentro la etiqueta de sección `.tb-sep`, la form-row como
      fila completa de la ficha, y el margen del titleblock
      30→10 px (pegado al héroe)
- [X] T004 `DESIGN.md` + `.impeccable/design.json`: hub unido, sin
      rastro de los atajos
- [X] T005 Verificación: grep cero `hero-links` en src, build +
      harness en verde
- [X] T006 Evidencia honesta en quickstart + commit único +
      push + Pages (XIII) + tachar Fase 5 en `specs/PENDING.md`
      y actualizar la memoria del proyecto

## MVP

T001+T002: el hub queda unido; el resto es higiene y
publicación.
