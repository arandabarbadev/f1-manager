# Quickstart · 034-carrera-de-verdad

Guía de validación de principio a fin. Los bloques siguen las
historias del [spec](spec.md); las evidencias con capturas del juego
real (constitución IX) y método reproducible.

## Prerrequisitos

- `npm run dev` arrancado (puerto de Vite).
- Una partida con fin de semana pendiente (vale sembrada, como en
  033).
- Devtools para viewport móvil (390 px), tema claro/oscuro y
  `prefers-reduced-motion`.

## 0 · Regresión automática (motor intacto, SC-004)

```bash
npm run harness   # verde: mismos números + chequeos nuevos de circuitos
npm run build     # tipos y build limpios, sin assets nuevos
```

El harness estrena dos comprobaciones (research R2/R4):

- **Fidelidad con rotación**: el trazado publicado sigue siendo la
  traza real (misma pipeline compartida), solo girada para que el
  punto 0 sea la meta calibrada.
- **Carril sano**: la bolsa de boxes no invade la pista (gap mínimo
  verificado por circuito, como el chequeo de secciones paralelas).

## 1 · La meta donde está la meta (US-1)

1. `npm run maps`: la 'S' de cada ASCII cae sobre la recta de meta
   real de los 21 circuitos (chequeo barato sin abrir el juego).
2. Página de calibración temporal (`calibrate-sf.html`, se borra al
   cerrar): contact sheet de los 21 trazados con meta marcada y
   carril esbozado → comparación lado a lado con el mapa real
   (SC-001).
3. En el juego, abrir el fin de semana de varios GPs distintos: la
   línea de meta está sobre la recta real, la parrilla delante y el
   contador cruza en la línea (FR-001/002).

## 2 · El carril de boxes a la vista (US-2)

1. Con el juego en el dev server: carrera con paradas — cada coche
   que para se ve entrando por la línea, detenido en el box de su
   equipo y saliendo (FR-003/004), con la torre diciendo lo mismo
   de siempre (FR-005).
2. Tema claro y oscuro: carril legible en ambos (FR-011).

## 3 · Zoom para ver los coches de cerca (US-3)

1. En el juego (desktop): rueda sobre el canvas acerca donde apunta;
   botones +/− y «Ver todo» funcionan; arrastre desplaza (FR-007..9).
2. Viewport móvil 390: pellizco acerca/desaleja, un dedo arrastra,
   la torre sigue haciendo scroll con su gesto propio (FR-010).
3. Con zoom máximo en la recta de meta: se distingue librea y
   dorsal de un coche y se ve una parada de cerca (SC-003).
4. 20x + zoom máximo: la carrera sigue fluida, sin tirones (SC-005).

## 4 · Regresión de vestuario

1. El hub y el resto de pantallas siguen como en 033 (captura de
   regresión).
2. Los controles de zoom visten el mundo (fantasma hairline, activo
   volt, 44 px) — Ley del Volt.

## Evidencias a entregar

Capturas en `evidence/`, cada una verificada a mano (constitución IX).
Dos métodos, ambos del juego real (`src/` vivo en el dev server de
Vite, puerto 5173):

- **Contact sheet determinista**: `src/make-sheet.ts` (temporal) pinta
  los 21 trazados publicados como SVG estático desde node (sin
  navegador) y Chrome lo rasteriza desde fichero — inmune a las
  capas de caché del modo dev.
- **Carrera y hub montados** por `calibrate-sf.html` + `calibrate-sf.ts`
  (temporales, estilo seeder 033): roster sembrado
  (`buildTestRoster`), un coche clavado a `inPit` con fase ajustable
  (inyección de SOLO render tras el builder — el motor intacto) y un
  hook de cámara (`__calibCam`) que fija zoom/centro para headless.
  Método Chrome: `--headless=new --screenshot --no-proxy-server`
  (el proxy del sistema cachea por ruta e ignora query strings —
  lección de esta feature), perfil limpio por captura con rutas
  Windows absolutas vía `cygpath`, `--virtual-time-budget` 12 s,
  tutorial marcado como visto.

| Archivo | Verifica | Cómo se produce |
| --- | --- | --- |
| `sf-contact-sheet.png` | SC-001/FR-003: los 21 circuitos con la meta real (marca volt) y el carril de boxes con sus 10 boxes de equipo | SVG determinista rasterizado, 1920×2604 |
| `sf-destacados.png` | SC-001 casos finos: Bakú (meta en la recta corta de boxes, no la avenida del castillo), Silverstone, Spa y Mónaco ampliados | Ídem, 4 celdas a 1,45× |
| `race-sf-grid.png` | FR-001/002: carrera en formación — meta sobre la recta real y parrilla delante | Carrera sembrada Melbourne 1440×900 |
| `race-pit-dwell.png` | FR-003/004/005: carril con boxes de color y un coche APARCADO en su box (torre honesta: BOX 30s) | Sembrada con coche `inPit` fase 0.5 |
| `race-pit-light.png` | FR-011: lo mismo en papel, legible | Ídem con `&theme=light` |
| `race-zoom-pit.png` | FR-007/008 + SC-003: zoom ×4 sobre la meta — coches como CUERPOS orientados con librea y dorsal, carril y línea de meta nítidos (vectorial) | Hook de cámara scale 4, centro en la meta |
| `race-zoom-light.png` | FR-011 en zoom: papel + cuerpos legibles | Ídem con tema claro |
| `race-zoom-mobile.png` | FR-007/010 móvil: 390 px, ×2.5, torre y botones intactos, sin scroll horizontal | Viewport 390×844 |
| `race-zoom-controls.png` | FR-007/009: botones +/−/«Ver todo» del mundo (fantasma hairline, 44 px) sobre Monza auténtico | Carrera sembrada gp-monza sin zoom |
| `hub-unchanged.png` | Regresión: el hub viste exactamente como en 033 (rejilla, mast, riel, dos capas, chip de librea) | Modo hub sembrado (`?screen=hub`) |

Notas de validación (honestidad, constitución IX):

- La SECUENCIA completa de una parada en vivo y los GESTOS (pellizco,
  arrastre, rueda) corren sobre rAF/puntería real, que headless no
  ejercita: las capturas usan la inyección de estado + hook de cámara
  (solo render, motor intacto). El gesto queda verificado por código
  y pendiente de la primera carrera real en el móvil.
- Trazabilidad de la calibración, doble y barata: `npm run maps`
  (la 'S' ASCII cae en la meta de cada circuito) y el harness
  («trazados reales rotados a su meta» + «carril sano», gap mínimo
  verificado en los 21).
- Hallazgo honesto del cierre: el zoom inicial «funcionaba» en
  capturas que en realidad estaban congeladas (mi hook se inyectaba
  tras el primer resize y nunca aplicaba; bytes idénticos entre
  capturas distintas delataron el fraude). Arreglado y re-capturado;
  ninguna evidencia final procede de ese estado viciado.
- SC-004: `npm run harness` en verde con el mismo motor — los
  números de la carrera no cambian por verse mejor.
