# PENDING — fases del prompt largo de Rafa (2026-12-22)

> Regla XIV: esta lista vive en este archivo para que cualquier
> conversación nueva retome lo que falte sin perder nada. Cada
> función pasa la cadena completa (regla XII: spec, plan, tasks,
> analyze, implementar, validar) y se publica al cerrar (regla XIII).
> Al cerrar una fase se tacha aquí y se dice en el chat.

## Prompt original + correcciones

1. «En Singapur boxes está donde te da la gana: buscar dónde está
   la calle de boxes en TODOS los circuitos» → Fase 2
2. «En carrera quita los botones de agrandar o achicar o poner
   centrado» → Fase 4
3. «En el menú principal que todo esté unido» → Fase 5
4. Calendario 2027 OFICIAL (mandado por Rafa el 2026-12-23, es la
   fuente definitiva del juego — no hay que verificarlo): 24 rondas
   en orden — Baréin, Arabia Saudí, Australia, Japón, China,
   Miami, Canadá, Mónaco, Portugal (Portimão), Gran Bretaña,
   Austria, Bélgica, Hungría, Italia (Monza), España (Madrid),
   Azerbaiyán, Turquía, Singapur, EE. UU. (Austin), México,
   Brasil, Las Vegas, Catar, Abu Dabi — = **24 circuitos, ni
   uno más**.
5. Decisión final de Rafa (2026-12-23): «quita Jerez del
   calendario para que sea más realista» — el juego pasa de
   «Jerez como clásico guardado» (regla de la spec 018) a
   calendario 100% real. EVOLUCIÓN para no confundirse: primero
   pidió 25 (24+Jerez) y eligió dónde iba Jerez; luego lo quitó
   → lo DEFINITIVO es 24. Cuentas contra el juego actual (21):
   SALEN Imola, Zandvoort y Jerez; ENTRAN 6 — Sakhir (Baréin),
   Shanghái (China), Portimão (Portugal), Red Bull Ring
   (Austria), Istanbul Park (Turquía) y Lusail (Catar):
   21 − 3 + 6 = 24 ✓. El trazado de Jerez (`es-1986`) queda en
   `data/` con los demás retirados, sin usarse.

## Fase 1 — Investigación (2026-12-22) ✅ CERRADA 2026-12-24

- [x] Calendario 2027: mandado por Rafa (2026-12-23), ver arriba
- [x] Tabla de boxes real (lado izq/der, entrada, salida,
      peculiaridades, fuente) para los 24, con confianza por fila
      y los lados sin fuente marcados «calibración visual»
      (método 034)
- [x] Singapur al detalle: antihoraria, pit building en 1
      Republic Blvd, boxes a la IZQUIERDA = el 'out' que el juego
      YA declara es CORRECTO; el culpable es el self-fit que
      volteaba el lado cuando la bolsa no cabía
- [x] Estado actual documentado (self-fit de buildPitLane ignora
      el pitSide declarado si la bolsa no despeja)
      → `specs/035-boxes-reales/research.md`

## Fase 2 — Feature 035 «boxes-reales» (los 21 actuales) ✅ CERRADA 2026-12-25

- [x] Cadena completa (spec → plan → tasks → implementar →
      validar → evidencias, regla IX)
- [x] `pitSide` pasa a ser VINCULANTE: el self-fit puede ajustar
      escala/tamaño, NUNCA voltear el lado; lados corregidos donde
      la investigación diga que el declarado no es el real
      (AMPLITUD por hallazgo: la meta de Singapur recalibrada por
      coordenadas GPS a su recta real — la 034 la tenía a mitad
      de vuelta; bolsa adaptativa que nunca rodea la curva, antes
      desbordaba en 12; auditoría visual de los 21 PASS)
- [x] Commit único + push + Pages (regla XIII)

## Fase 3 — Feature 036 «calendario-2027» ✅ CERRADA 2026-12-28

- [x] El calendario de la temporada = las 24 rondas del 2027 en
      su orden (Baréin abre, Abu Dabi cierra), 100% realista; con
      respecto al juego actual: RETIRAR Imola, Zandvoort y Jerez,
      AÑADIR Sakhir, Shanghái, Portimão, Red Bull Ring,
      Istanbul Park y Lusail (21 − 3 + 6 = 24)
- [x] Trazados descargados y validados (prep 2026-12-23): los 6
      geojson nuevos ya están en `data/f1-circuits/` con su
      longitud real comprobada — bh-2002 (Baréin, 5,4 km),
      cn-2004 (Shanghái, 5,5 km), pt-2008 (Portimão, 4,7 km —
      NO confundir con pt-1972 = Estoril), at-1969 (Red Bull
      Ring, 4,3 km, trazado actual), tr-2005 (Istanbul Park,
      5,3 km), qa-2004 (Lusail, 5,4 km). Sin commitear hasta el
      spec de esta fase. El orden del calendario vive en el
      array CALENDAR de `tools/convert-layouts.js` (ahí se
      quitan it-1953/nl-1948/es-1986 y se añaden los 6 en su
      hueco 2027), y TRACK_PROFILES/TRACK_REALITY van en paralelo
      (spec 018 lo hizo igual)
- [x] `TRACK_REALITY` nuevo: sfFrac calibrado por circuito nuevo
      (proceso 035: las 6 trazas empiezan en su recta de meta
      real, corroborado por hoja + caminatas de recta) + su
      `pitSide` real de la investigación
- [x] Resuelto DEFINITIVO (Rafa, 2026-12-23): Jerez FUERA del
      calendario — la temporada es exactamente el 2027 (24
      rondas); su trazado queda en `data/` sin usarse
- [x] Saves viejos: calendarios guardados con Imola/Zandvoort
      deben cargar igual (precedente spec 018 «retirados fuera»)
- [x] Sprints (Rafa, 2026-12-23, fuente definitiva): las 10 rondas
      sprint del 2027 son Baréin (Sakhir), Australia (Albert
      Park), Japón (Suzuka), Canadá (Montreal), Mónaco, Gran
      Bretaña (Silverstone), Italia (Monza), Brasil (Interlagos),
      Catar (Lusail) y Abu Dabi (Yas Marina). `SPRINT_ROUND_IDS`
      en weekend.ts pasa de [gp-miami, gp-spa, gp-austin,
      gp-interlagos] a esas 10 (slugs nuevos por definir en el
      spec); ojo: Miami, Spa y Austin PIERDEN su sprint; el
      harness «sprints solo en las rondas reales» se actualiza
      igual
- [x] Harness actualizado: cuenta 24, orden del calendario 2027
- [x] Cadena completa + evidencias + commit + push

## Fase 4 — Feature 037 «carrera-sin-botones-zoom» ✅ CERRADA 2026-12-28

- [x] Quitar los 3 botones de la vista de carrera (+/−/⤢,
      grupo `.zoom-group` en race-screen.ts); los gestos (pellizco,
      rueda, arrastre) se quedan — lo que molesta son los botones,
      no la cámara
- [x] Decisión FINAL: el doble toque propuesto queda DESCARTADO
      (la petición era QUITAR, no añadir; «ver todo» se recupera
      alejando) — documentado en spec/plan de la 037
- [x] Cadena completa + evidencias + commit + push

## Fase 5 — Feature 038 «hub-unido» ✅ CERRADA 2026-12-28

Aclaración de Rafa (2026-12-22): «la tabla no está unida» y
«abajo salen las opciones para ir (pilotos, sede, rivales etc)
y arriba también: quita lo de abajo».

- [x] Quitar los atajos `hero-links` del panel Mi Equipo
      (botones Pilotos/Sede/Rivales/Patrocinadores/Campeonato que
      duplicaban las pestañas de la barra de arriba) — cero
      referencias en src
- [x] Unir el panel: la identidad vive DENTRO de la ficha (una
      sola caja con etiqueta de sección interna tb-sep) y la
      ficha pegada al héroe (margen 30→10 px) — UNA tabla
      continua
- [x] Cadena completa + evidencias + commit + push
