# Data Model · 035-boxes-reales

Sin entidades NUEVAS: la feature convierte un dato existente de
preferencia en obligación. Cambios de SEMÁNTICA y de CONTRATO de
generación, no de forma.

## TrackReality (existente, forma intacta)

```text
{ slug: string, sfFrac: number, pitSide: 'in' | 'out' }
```

- `slug`: sufijo estable, alineado con `TRACK_PROFILES[i].slug`
  (el harness ya comprueba la alineación).
- `sfFrac`: fracción de vuelta donde vive la meta real
  (calibración 034, intacta).
- `pitSide`: **cambia su semántica** — de «lado preferido que
  el ajuste puede ignorar» a «lado VINCULANTE que el ajuste
  respeta siempre». Valores ratificados por research.md
  (ninguna fuente contradice los 21 declarados).

Validación: la existente (alineación con perfiles) + el chequeo
nuevo de fidelidad de lado (abajo).

## PitLane (existente, forma intacta)

```text
{ path: {x,y}[], boxes: { teamIndex, t, point }[] }
```

**Contrato de generación NUEVO** en `buildPitLane(path, side)`:

- Candidatos: SOLO el lado `side` declarado, iterando las
  escalas de `PIT_SCALES` de mayor a menor.
- Gana el primero que despeja (`pitClearance >= PIT_CLEAR_MIN`).
- Si NINGUNO despeja: gana el candidato de MAYOR clearance del
  lado declarado (nunca se prueba el lado contrario, nunca se
  devuelve sin carril).
- **Longitud adaptativa (FR-008, enmendada por FR-010)**: `wanted =
  min(0,16, recta·0,75) · escala`; el bolsín puede encogerse hasta
  `PIT_POCKET_MIN` (0,042), pero su punta NUNCA rebasa
  `recta·0,82` (la curva que cierra la recta); guarda
  anti-degenerado: mínimo rampa+clear si la recta es diminuta
  (auditar la posición de la meta si esa guarda llega a actuar).
  La curva de retorno vuelve pegada al carril (abombamiento
  1,05 — antes 1,3 — para que el carril largo no roce vecinos:
  sin ella Melbourne rozaba a 0,033).
- La caminata que mide la recta empieza en fracción 0,008 (no
  en 0,03): las rectas cortas se miden de verdad.
- El offset lateral NUNCA se reduce (la bolsa siempre despeja la
  cinta de pista a su lado) — regla heredada, se documenta.

## Semántica de los lados (se documenta, no cambia)

- `'in'` = hacia el centroide del trazado; `'out'` = el
  contrario. Se decide con el signo de `cross(t, c−p0)` en la
  recta de meta (lógica existente, intacta).

## Chequeo nuevo del harness

- **Fidelidad de lado**: para cada circuito, el carril generado
  vive en el lado que su `pitSide` declara (mismo cálculo de
  signo que la geometría; 21/21 en verde).
- El chequeo existente «carril sano» (despeje con la cinta)
  sigue en verde sin cambios.
