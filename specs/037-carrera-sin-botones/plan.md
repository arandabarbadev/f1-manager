# Implementation Plan: carrera-sin-botones (037)

**Branch**: `037-carrera-sin-botones` | **Date**: 2026-12-28 | **Spec**: [spec.md](spec.md)

## Summary

Quitar los tres botones de zoom de la vista de carrera y todo
su rastro: template (`race-screen.ts`), cableado JS, estilos
(`race-screen.css`) y su registro en `DESIGN.md` +
`.impeccable/design.json` (los gestos y el estado «ver todo»
quedan intactos — son código que no se toca).

## Technical Context

TS 5.9 + Vite 7 · sin dependencias nuevas · motor sin abrir ·
verificación: búsqueda de cero referencias + build + harness.

## Constitution Check

I (spec antes de código ✓) · SC-004 (motor intacto ✓) · III (sin
deps ✓) · IX (verificación por código + límite honesto de
captura ✓) · XII (cadena ✓) · XIII (publicar ✓) · **PASS**.

## Project Structure

```text
src/race-screen.ts      # template (grupo .zoom-group) + cableado
src/race-screen.css     # estilos .zoom-group (spec 034)
DESIGN.md               # la cámara ya no «lleva botones»
.impeccable/design.json # componente Cámara sin el html de botones
specs/037-carrera-sin-botones/
```

## Decisión registrada

Sin sustitutos: no se añade doble-toque ni ningún gesto nuevo
(fue propuesta vetada en el PENDING — la petición de Rafa es
QUITAR). El «ver todo» se recupera alejando.

## Complexity Tracking

Sin violaciones.
