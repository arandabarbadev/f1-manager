# Data Model · 034-carrera-de-verdad

Datos nuevos y extendidos. Nada viaja en el guardado: todo se
deriva de forma determinista al arrancar (igual que `Track.path`
hoy). El jugador no introduce datos.

---

## 1 · Tabla de metas reales (nuevo, en `src/tracks-generator.ts`)

```ts
interface TrackReality {
  // Fracción de vuelta (0..1) donde está la meta REAL del circuito,
  // sobre la polilínea densa ANTES de rotar. Calibrada visualmente
  // (research R3); la rotación la convierte en el punto 0.
  sfFrac: number;
  // Lado del carril de boxes respecto a la recta de meta:
  // 'in' hacia el interior del trazado (por defecto), 'out' al exterior.
  pitSide: 'in' | 'out';
}
// 21 entradas, una por TRACK_PROFILES, en el mismo orden.
```

**Validación**: `sfFrac ∈ [0,1)`; la calibración se audita con
`npm run maps` (la 'S' cae en la recta de meta) y con la evidencia
de la página de calibración (SC-001).

## 2 · `Track` extendido (en `src/types.ts`)

```ts
interface PitBoxSlot {
  teamIndex: number;      // 0..9, orden estable de equipos
  t: number;              // posición en el carril (fracción 0..1)
  point: { x: number; y: number }; // coordenadas del mundo (derivadas)
}

interface Track {
  // ...todo lo existente SIN cambios (id, name, totalLaps, path,
  // overtakeDifficulty, tyreDegradationFactor, pitLaneTimeLoss)...
  // path ahora ROTADO: el índice 0 ES la meta real.

  // Derivado, no persistido. Recorrido en bolsa: sale de la línea de
  // meta, avanza junto a la recta por el lado `pitSide`, boxes de
  // equipo en medio, y reincorpora EN la línea (research R4).
  pitLane: {
    path: { x: number; y: number }[]; // polilínea cerrada-ancha en coords de mundo
    boxes: PitBoxSlot[];              // 10, uno por equipo
  };
}
```

**Reglas de derivación** (deterministas, en `tracks-generator.ts`):
- Carril anclado a `path[0]` (la meta) con separación ~1,8× el ancho
  de pista en unidades de mundo; longitud ~18 % de la recta de meta.
- `boxes[i].t` reparte los 10 boxes en el tramo medio del carril.
- La bolsa NO puede tocar la pista: se calibra `pitSide` por
  circuito y un chequeo del harness mide la separación mínima
  (como ya hace hoy con secciones paralelas del trazado,
  `test-harness.ts:225-246`).

**Estados**: sin transiciones — geometría estática por circuito.

## 3 · Cámara de la vista de carrera (estado de UI, en `race-screen.ts`)

```ts
interface RaceCamera {
  scale: number;   // 1 = encuadre entero .. 8 = máximo zoom (FR-007/8)
  cx: number;      // centro de la vista en coords de mundo (0..1)
  cy: number;
}
```

- **Transiciones**: `entorno → zoom` por gesto o botón (continua,
  anclada a los dedos/cursor); `cualquier estado → entorno` por
  «Ver todo» (salto directo, sin animación — R5).
- **Reglas**: pan acotado (el trazado nunca sale del encuadre por
  completo); gestos SOLO sobre el canvas; inerte bajo presentación,
  elección de gomas y resultados (R5).

## 4 · Recorrido visual de la parada (mapping de render, sin modelo nuevo)

Mientras `car.status === 'inPit'` (motor intacto):

```
pitProgress = 1 − car.pitTimerSec / (pitLaneTimeOverrideSec ?? track.pitLaneTimeLoss)
posición    = entrada (0..0.2) → box del equipo (0.2..0.8, detenido) → salida (0.8..1)
```

- La pierna de entrada EMPIEZA en `path[0]` (la meta) y la de salida
  TERMINA en `path[0]`: continuidad total, sin teletransportes (R4).
- `pitProgress` es puro render: `lapProgress`, `currentLap` y
  tiempos del motor no se tocan (FR-005/006).

## 5 · Entidades NO afectadas

`RaceCarState`, `RaceState`, guardados (slot/nube), economía,
palmarés: intactos. Los eventos del motor (`pitEntry`, `pitExit` si
existe) se consumen como hoy — el recorrido visual lee el ESTADO
(`status` + `pitTimerSec`), no eventos, así que no se pierde nada si
un tick avanza más de una parada.
