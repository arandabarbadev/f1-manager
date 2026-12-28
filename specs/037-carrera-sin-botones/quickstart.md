# Quickstart · 037-carrera-sin-botones (guía de validación)

## 1. Por código (verificación dura)

```text
grep -n "zoom-group\|zoom-btn\|zoom-in\|zoom-out\|zoom-fit" src/
```

Esperado: CERO resultados en `src/` (solo quedan los gestos:
pellizco, rueda, arrastre, `zoomAt`, `clampCam` — intactos).

```text
npm run build && npm run harness
```

Esperado: limpio y verde (nada del motor ni del resto tocado).

## 2. En vivo (`npm run dev`)

1. Carrera: sin rastro de +/−/⤢ sobre el circuito; arranca
   «ver todo»; pellizco/rueda/arrastre como siempre.
2. La torre y los overlays intactos.

## Evidencias y límites honestos (regla IX)

- La eliminación y la no-regresión de gestos se verifican por
  código (grep + build + harness); la evidencia de GESTOS viva
  de la 034 (capturas ×2.5/×4 y móvil 390) sigue en vigor porque
  ese código no se toca.
- La captura de la vista sin botones queda pendiente de la
  primera carrera de Rafa (el seeder temporal de la 034 se
  borró al cerrar aquella feature, por diseño de la casa).
