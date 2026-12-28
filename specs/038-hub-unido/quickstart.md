# Quickstart · 038-hub-unido (guía de validación)

## 1. Por código

```text
grep -rn "hero-links" src/   # esperado: cero resultados
npm run build && npm run harness   # limpio y verde
```

La unión es verificable por código: la `form-row` de identidad
se añade al `titleblock` (misma caja) con su etiqueta interna
`.tb-sep`.

## 2. En vivo (`npm run dev`)

1. Mi Equipo: UNA ficha con datos + identidad dentro; sin
   atajos debajo; las pestañas de arriba navegan igual.
2. Los inputs de identidad funcionan (nombre, color, pilotos,
   dorsales) — nada de su lógica cambia.

## Evidencias y límites honestos (regla IX)

- Verificación por código (grep + estructura DOM + build +
  harness); captura del hub pendiente de la primera apertura de
  Rafa (el seeder temporal de las capturas se borró tras la
  034, por diseño de la casa — reconstruirlo solo para una
  captura no añade verdad que el código ya no tenga).
