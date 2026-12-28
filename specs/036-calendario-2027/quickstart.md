# Quickstart · 036-calendario-2027 (guía de validación)

Prerequisitos: `npm install`; trazados nuevos ya en
`data/f1-circuits/` (descarga validada de la fase de
preparación).

## 1. Harness

```text
npm run harness
```

Esperado: «24 circuitos», retirados fuera (incluidos imola,
zandvoort, jerez), sprints = las 10 rondas de Rafa, fidelidad
de lado 24/24, carril sano, trazados rotados a su meta, orden
del calendario 2027, saves viejos OK.

## 2. Calibración de las 6 nuevas (ENTREGADA, método 035)

| Archivo | Verifica | Cómo se produce |
|---|---|---|
| `evidence/calib-nuevas.png` | Las 6 rondas nuevas con meta (marca blanca), carril (volt) y boxes sobre su trazado real | `node tools/sheet-pits.js focus` + Chrome headless |

Notas de calibración (honestidad, regla IX):

- Las 6 trazas EMPIEZAN en su recta de meta real (como ya
  hizo la de Singapur en la 035): sfFrac queda en 0 y se
  corrobora por tres vías — hoja visual contra el mapa real de
  cada circuito, caminata de recta con recta DETRÁS suficiente
  para la parrilla y recta DELANTE para el bolsín (Baréin
  0,406/0,413 · China 0,484/0,099 — clava el patrón real de
  línea al final de la recta principal — · Portugal 0,500/0,306
  · Austria 0,233/0,173 · Turquía 0,271/0,151 · Catar
  0,404/0,271), y el harness (fidelidad de lado 24/24, carril
  sano).
- pitSide ratificados en la hoja según lo razonado del research
  (Shanghái derecha = interior en sentido horario; Turquía
  antihoraria + izquierda = exterior; Lusail horaria por
  documento FIA). Corregibles en una línea si Rafa los ve mal.
- Saves viejos: todos los caminos guardados (main, team, race
  1913 con ternario) — los límites cosméticos son los mismos
  que la casa aceptó en la 018 (un id retirado en resultados
  antiguos muestra el id crudo; una ronda retirada actual
  renderiza el circuito de respaldo).

## 3. La temporada en juego (`npm run dev`)

1. Partida nueva: 24 rondas en orden 2027 (Baréin primero, Abu
   Dabi último), contador del hub «R{}/24».
2. Las rondas nuevas se corren; Miami/Spa/Austin sin sprint;
   Baréin con sprint.
3. Partida vieja (pre-036): carga y su siguiente temporada corre
   el 2027.

## 4. Build y cierre

```text
npm run build   # limpio
```

Evidencias en `evidence/` con su tabla de método; commit único
+ push + Pages (XIII); Fase 3 tachada en `specs/PENDING.md`.
