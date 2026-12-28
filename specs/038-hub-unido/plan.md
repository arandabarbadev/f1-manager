# Implementation Plan: hub-unido (038)

**Branch**: `038-hub-unido` | **Date**: 2026-12-28 | **Spec**: [spec.md](spec.md)

## Summary

Quitar el bloque `hero-links` del panel Mi Equipo (los atajos que
duplicaban las pestañas) y unir la ficha con la identidad: la
`form-row` de identidad pasa a vivir DENTRO del `titleblock`
(una sola caja, hairlines internas, etiqueta de sección interna
`tb-sep`). El héroe conserva su sitio; la ficha se le pega
(margen 30→10 px).

## Technical Context

TS 5.9 + Vite 7 · sin deps nuevas · motor sin abrir ·
verificación: grep + build + harness.

## Constitution Check

I ✓ · SC-004 ✓ · III ✓ · IX (código + límite honesto de
captura) ✓ · XII ✓ · XIII ✓ · **PASS**.

## Project Structure

```text
src/team-screen.ts     # quitar hero-links; identidad dentro del titleblock
src/team-screen.css    # fuera .hero-links; dentro: .tb-sep, form en la caja
DESIGN.md + design.json # hub unido sin contradicciones
specs/038-hub-unido/
```

## Complexity Tracking

Sin violaciones.
