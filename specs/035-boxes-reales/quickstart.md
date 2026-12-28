# Quickstart · 035-boxes-reales (guía de validación)

Prerequisitos: `npm install` hecho; PowerShell con ejecución
RemoteSigned (ya configurada en la máquina de Rafa).

## 1. Harness (lo primero, siempre)

```text
npm run harness
```

Esperado: todo verde, con el chequeo NUEVO «fidelidad de lado»
(21/21 carriles en su lado declarado) y los existentes sin
cambios (carril sano, motor, trazados rotados a su meta).

## 2. Evidencia (entregada)

Método: hoja de contactos determinista desde node
(`tools/sheet-pits.js`, patrón de la hoja de la 034 — inmune a
las capas de caché del modo dev), rasterizada con Chrome headless
desde fichero. La posición de Singapur además está verificada
con las coordenadas GPS reales del propio trazado (research
R1-bis). Rafa puede confirmarlo en vivo con `npm run dev` y una
carrera en Singapur.

| Archivo | Verifica | Cómo se produce |
|---|---|---|
| `evidence/diag-focus.png` | EL ANTES: Singapur con el carril nacido a mitad de vuelta (la queja original) y los 4 volteados (Melbourne, Yeda, Montreal, Yas Marina) en el lado contrario | Hoja de foco sobre el código PRE-fix |
| `evidence/diag-focus-after.png` | EL DESPUÉS: Singapur con el carril compacto en su recta real de pits (junto al Singapore Flyer, hacia T1-2-3) y los 4 recuperados en su lado declarado | Hoja de foco sobre el código POST-fix |
| `evidence/audit-all-24.png` | **LA PRUEBA COMPLETA (regenerada 2026-12-28 con el catálogo 2027): los 24 circuitos con meta (marca blanca), carril (volt) y sus 10 boxes — la respuesta a «pon boxes en todo»** | `node tools/sheet-pits.js all` + Chrome headless |
| `evidence/audit-all.png` | El mismo audit en su era (los 21 de antes del 2027, superado por audit-all-24) | `node tools/sheet-pits.js all` + Chrome headless |

Notas de auditoría (honestidad, regla IX):

- **Enmienda de visibilidad (2026-12-28, Rafa: «no me sale»)**:
  la pista pasa de 0,06 a 0,046 del lado menor del canvas (más
  fina, voz de plano técnico) y la calle de boxes del 34 % al
  50 % del ancho de pista con sus boxes escalando con ella —
  FR-009 de la spec. Verificable en vivo refrescando el juego
  (SW sin caché).
- **Enmienda de longitud (2026-12-28, Rafa: «pon más largo el
  carril»)**: la calle recorre el 75 % de su recta (antes 62 %)
  con tope por vuelta al 16 % (antes 11,5 %) y retorno recogido
  (1,05) — FR-010. El carril largo sigue sano: la hoja
  audit-all-24.png se regeneró con la geometría nueva y el
  harness quedó en verde (peor Melbourne 0,038 ≥ 0,035).

- Singapur: posición verificada por coordenadas GPS (pit building
  1 Republic Blvd = fracción 0,969 de la traza; la recta real de
  meta empieza en la fracción ~0) — la 034 la tenía en 0,53 (zona
  del Esplanade, a más de un kilómetro). El carril nuevo es el
  más apretado de los 21 (carril sano 0,047) porque su recta es
  corta de verdad.
- Lados con fuente explícita que CASAN con lo declarado: Mónaco
  (izquierda, formula1.com), Montreal (izquierda, oversteer48),
  Interlagos (izquierda = 'out', Wikipedia), Las Vegas y Austin
  (antihorarios + izquierda = interior, FIA/f1lasvegasgp),
  Shanghái al llegar en la fase 3 (derecha, Fandom).
- Confianza «media» anotada en el research (Hungría, México,
  Miami): el dibujo las muestra en su recta y sanas; si Rafa las
  ve mal en el juego, la corrección es una línea de
  `TRACK_REALITY`.
- La parada en vivo (D) no cambia en esta feature: el mapeo
  20/60/20 y el renderer del `inPit` están intactos — verificado
  por código, pendiente de la primera carrera real (límite
  honesto heredado de la 034).
- Móvil 390px (E): el carril es el mismo canvas vectorial de la
  034 (que ya tiene su evidencia móvil propia); la colocación no
  depende del viewport — verificado por construcción, pendiente
  de la primera carrera real en el móvil de Rafa.

## 3. Build

```text
npm run build
```

Esperado: limpio, sin warnings nuevas.

## 4. Cierre

- Evidencias en `specs/035-boxes-reales/evidence/` con su tabla
  de método (regla IX).
- Revisión Impeccable de cierre (detector sobre lo tocado) y
  veredicto.
- Commit único + push + Pages (regla XIII).
