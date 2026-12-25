# Research · 035-boxes-reales

**Método**: investigación web (WebSearch) hecha por Claude el
2026-12-23/24, circuito a circuito, con fuente por fila. Dos
agentes previos murieron por el límite de uso de 5 horas de la
cuenta, así que se investigó en línea, en lotes. Los lados sin
fuente textual explícita se marcan «calibración visual»: se
fijan contra el mapa real con evidencia (contact sheet), el mismo
método con el que la 034 calibró las 21 metas y que Rafa ratificó
(SHIP). Nada inventado: si no había fuente, se dice.

## R1 · El diagnóstico: por qué Singapur «está donde le da la gana»

- `TRACK_REALITY` (tracks-generator.ts:86) YA declara el lado por
  circuito (`pitSide: 'in' | 'out'`) y el de Singapur ('out') es
  **CORRECTO**: la carrera es antihoraria y el pit building está
  en 1 Republic Blvd, junto a la recta de meta → boxes a la
  IZQUIERDA en dirección de marcha = EXTERIOR del trazado.
- El fallo es el **self-fit** de `buildPitLane`
  (tracks-generator.ts:398-410): si la bolsa del lado declarado
  no despeja la cinta de pista, prueba el lado CONTRARIO y luego
  escalas menores — «gana el primero que cabe». En Singapur el
  exterior está ocupado cerca y el self-fit lo volteaba/encogía
  «donde cabía». Verificado por código; pendiente de la captura
  antes/después en la evidencia de la implementación.
- **Decisión que habilita la fase 2**: `pitSide` pasa a ser
  VINCULANTE — el self-fit puede ajustar escala/longitud de la
  bolsa, NUNCA voltear el lado. Si nada cabe, se queda con la
  escala más despejada DEL LADO DECLADO.

### R1-bis · Corrección del diagnóstico (hallazgo de implementación)

La queja de Rafa en Singapur era la POSICIÓN, no solo el lado.
La 034 calibró su meta en la fracción 0,53 del trazado (zona del
Esplanade, 1,29087N 103,85241E) cuando la recta real de pits
vive junto al Singapore Flyer, fracción ~0,96-0,00 de la traza:
el pit building (1 Republic Blvd) cae en la fracción 0,969 y la
traza EMPIEZA en la propia recta de meta. El carril nacía a
mitad de vuelta — eso es el «donde te da la gana». Se recalibra
sfFrac con coordenadas GPS reales + hoja de calibración. Además
el self-fit sí volteaba el lado en 4 circuitos (Melbourne, Yeda,
Montreal, Yas Marina — lo pilló el chequeo nuevo en rojo), y el
suelo mínimo fijo del bolsín (0,055) lo sacaba de su recta en 12
(peores Madrid 4,1× y Bakú 3,0×): lado vinculante + carril que
vive en su recta. La auditoría visual de las 21 posiciones va en
la evidencia de la feature (método 034: hoja contra mapa real).

## R2 · La tabla de los 24 (orden del calendario 2027)

«Cal. visual» = se fija contra el mapa real con evidencia
(método 034); los lados izq/der son en DIRECCIÓN DE MARCHA por
la recta de meta.

| # | Circuito | Lado | Entrada / Salida | Particularidades | Fuente | Confianza |
|---|----------|------|------------------|------------------|--------|-----------|
| 1 | Baréin (Sakhir) | cal. visual | entrada en la curva final | recta de meta de ¾ km con pits y línea juntos | [Fandom](https://f1.fandom.com/wiki/Bahrain_International_Circuit), [racingcircuits.info](https://www.racingcircuits.info/middle-east/bahrain/bahrain-international-circuit.html) | hechos OK, lado por calibrar |
| 2 | Arabia Saudí (Yeda) | heredado 'in' (cal. 034) | pits en la recta, enfrente el gran stand A | recta de meta junto al lago de la cornisa | [f1experiences](https://f1experiences.com/blog/where-to-watch-the-action-at-the-saudi-arabian-gp) | media |
| 3 | Australia (Melbourne) | derecha (razonado: lado lago) | entrada antes de T1 | pit building en 12 Aughtie Drive; se construye uno NUEVO listo para 2028 | [development.vic.gov.au](https://www.development.vic.gov.au/projects/albert-park), [Wikipedia](https://en.wikipedia.org/wiki/Albert_Park_Circuit) | media-alta |
| 4 | Japón (Suzuka) | DERECHA | entrada tras la última chicane; **salida por TÚNEL DEBAJO de la pista**, reincorpora antes de T2 | la salida subterránea es única junto a Yas Marina | [keithprowse](https://www.keithprowsetravel.com/blog/suzuka-circuit-guide) | alta |
| 5 | China (Shanghái) | DERECHA explícito | recta corta de boxes de 0,8 km hacia T1 | «the pits are on driver's right here», gran stand enfrente | [Fandom](https://f1.fandom.com/wiki/Shanghai_International_Circuit) | alta |
| 6 | Miami | izquierda (razonado: exterior al estadio) | salida reincorpora antes de T1 | el Hard Rock Stadium queda ENFRENTE dentro del bucle; boxes fuera | [grandprixgrandtours](https://www.grandprixgrandtours.com/miami-circuit-guide) | media |
| 7 | Canadá (Montreal) | IZQUIERDA explícito | entrada en T13, kink derecha-izquierda dentro del carril | «pit lane entry is on the left-hand side of Turn 13» | [oversteer48](https://oversteer48.com/montreal-grand-prix-track-layout) | alta |
| 8 | Mónaco | IZQUIERDA (lado puerto) | se despega ANTES de la última curva (Anthony Noghes): derecha y luego izquierda | carril estrecho, límite 60 km/h; puerto Port Hercule al otro lado de la recta | [formula1.com](https://www.formula1.com/en/latest/article/explained-why-there-are-pit-lane-speed-limits-in-f1-and-how-they-are-measured.jc4jiWVsfbRhb62QomSf0) | alta |
| 9 | Portugal (Portimão) | cal. visual | salida en la salida de T1 | recta de boxes de ~1 km frenando CUESTA ABAJO hacia T1 | [fiawec](https://www.fiawec.com/en/news/portimao-the-track-explained/7057), [racingcircuits.info](https://www.racingcircuits.info/europe/portugal/algarve-portimao.html) | hechos OK, lado por calibrar |
| 10 | Gran Bretaña (Silverstone) | heredado 'in' (cal. 034) | The Wing en la recta Hamilton (Club→Abbey) | DOBLE complejo: los pits históricos viven en la recta Woodcote–Copse | [silverstone.co.uk (mapa oficial)](https://www.silverstone.co.uk/sites/default/files/pdf/F1%20Master%20Map%202023.pdf) | media |
| 11 | Austria (Red Bull Ring) | izquierda (razonado) | salida en la salida de T1 (lo ve la tribuna Steiermark) | gran stand principal enfrente de los boxes en la recta | [learntorace](https://learntorace.wordpress.com/2014/04/15/red-bull-ring-track-guide), [f1experiences](https://f1experiences.com/blog/where-to-watch-the-action-at-the-austrian-gp) | media |
| 12 | Bélgica (Spa) | IZQUIERDA | entrada antes de La Source; salida antes de Eau Rouge | tribunas Gold 1/9 enfrente (lado derecho) | [belgium.gp](https://www.belgium.gp/en/map-of-the-grandstands-5) | media-alta |
| 13 | Hungría | DERECHA | — | tribuna principal en el exterior izquierdo, enfrente del pit building | [oversteer48](https://oversteer48.com/hungaroring-pit-exit-2-grandstand) | media-alta |
| 14 | Italia (Monza) | DERECHA | tras Parabolica hacia el Rettifilo | muro de boxes a la izquierda del carril, garages a la derecha; tribuna enfrente | [f1italy](https://www.f1italy.com/en/map-of-the-grandstands-1) | media-alta |
| 15 | España (Madring) | cal. visual | — | carril de 550 m con hueco de 150 m SIN garajes en medio (garages partidos, integrado en IFEMA) | [The Race/Instagram](https://www.instagram.com/reel/DdEM9bcis5D/?hl=en), [The Athletic](https://www.nytimes.com/athletic/7582325/2026/09/11/madrid-f1-track-breakdown-spanish-gp) | hechos OK, lado por calibrar |
| 16 | Azerbaiyán (Bakú) | heredado 'in' (cal. 034) | entrada junto a la recta de meta (tras la última curva, junto a la de 350 km/h) | pits en la Freedom Square junto al Government House; Rosberg criticó lo peligrosa de la entrada | [Wikipedia](https://en.wikipedia.org/wiki/Baku_City_Circuit) | media |
| 17 | Turquía (Istanbul Park) | izquierda (razonado: ANTIHORARIA) | salida junto a T1 | T1 horquilla izquierda cuesta abajo tras la recta; 14 curvas; antihoraria | [Wikipedia](https://en.wikipedia.org/wiki/Istanbul_Park), [Wikimedia (foto salida)](https://commons.wikimedia.org/wiki/File:Istanbul_park_turn_1_and_pit_lane_exit.JPG) | media-alta |
| 18 | Singapur | IZQUIERDA = 'out' ✓ (el juego ya lo declara bien) | entrada en la recta | ANTIHORARIA; pit building en 1 Republic Blvd entre la recta y el Singapore Flyer | [Waze/pit building](https://www.waze.com/th/live-map/directions/sg/singapore/f1-pit-building-marina-bay-street-circuit?to=place.ChIJM5PnSKoZ2jERM3ITdWLI4hc), [singaporegp.sg (mapa oficial)](https://singaporegp.sg/media/2023/circuit-park-map/2023-06-circuit-park-map.pdf) | alta |
| 19 | EE. UU. (Austin) | cal. visual (razonado: derecha) | salida reincorpora antes de T1 | gran stand principal junto a boxes en la recta subiendo hacia T1 | [circuitoftheamericas](https://circuitoftheamericas.com/ticket/grandstands-and-reserved-seating-f1) | media |
| 20 | México | izquierda (razonado) | — | gran stand principal enfrente del pit building en la recta de 1,2 km | [grandprixgrandtours](https://www.grandprixgrandtours.com/mexico-circuit-guide) | media |
| 21 | Brasil (Interlagos) | IZQUIERDA explícito = 'out' ✓ | el carril arranca ANTES de la recta y reincorpora tras Curva do Sol | carril de los más largos de la F1; hubo planes de mover boxes a la Reta Oposta que nunca se construyeron; antihoraria | [Wikipedia](https://en.wikipedia.org/wiki/Interlagos_Circuit), [racingcircuits.info](https://www.racingcircuits.info/south-america/brazil/interlagos.html) | alta |
| 22 | Las Vegas | IZQUIERDA | entrada tras T17 | ANTIHORARIA; pit building de 300.000 ft² (Grand Prix Plaza, esquina Harmon/Koval); existe plano oficial FIA del carril | [f1lasvegasgp A-Z](https://www.f1lasvegasgp.com/a-z-guide), [FIA (plano del carril 2026)](https://www.fia.com/system/files/decision-document/2026_las_vegas_grand_prix_-_competition_notes_-_circuit_map_pit_lane_drawing_emergency_exits_map_and_red_zone.pdf) | alta |
| 23 | Catar (Lusail) | cal. visual | — | HORARIA (documento oficial FIA: «DIRECTION: Clockwise»); 16 curvas | [ESPN](http://www.espn.com/f1/circuit/_/id/600026765), [FIA Lusail 2025](https://www.fia.com/system/files/decision-document/2025_lusail_event_-_visa_-_f2_qatar_2025.pdf) | hechos OK, lado por calibrar |
| 24 | Abu Dabi (Yas Marina) | heredado 'in' (cal. 034) | **salida por TÚNEL por DEBAJO de la pista**, reincorpora tras T1 | el gran stand principal ESTRIBA el carril; única junto a Suzuka | [Wikipedia](https://en.wikipedia.org/wiki/Yas_Marina_Circuit) | media |

## R3 · Implicaciones para la implementación

- **Fase 2 (035)**: lado vinculante en `buildPitLane` (R1). La
  tabla ratifica los lados ya declarados de los 18 que se quedan
  (Singapur e Interlagos explícitos: 'out' correcto). Correcciones
  de lado detectadas: NINGUNA con fuente que la contradiga — la
  calibración visual de 034 aguanta.
- **Fase 3 (036)**: los 6 nuevos necesitan `sfFrac` (calibración
  visual, método 034) + `pitSide` (valores de esta tabla: Shanghái
  derecha explícito; RBR e Istanbul izquierda razonado; Baréin,
  Portimão y Lusail por calibración visual con evidencia).
- **Cuentas de la maqueta**: el carril del juego es una BOLSA
  anclada en meta (entrada y salida EN la línea, motor intocable,
  SC-004). Las peculiaridades reales (túneles de Suzuka/Yas, el
  kink de Mónaco/Montreal, el hueco de garajes del Madring, el
  arranque anticipado de Interlagos) se documentan pero NO se
  simulan: fidelidad de maqueta, no de plano (Assumption heredada
  de la 034). Si Rafa quiere alguna de ellas, es feature aparte.
- **Sprint 2027 (por contexto)**: las 10 rondas sprint ya las dio
  Rafa (ver specs/PENDING.md); nada de esto afecta al carril.

## R4 · Curiosidades que se quedan apuntadas

- Melbourne estrena pit building nuevo para 2028
  (development.vic.gov.au).
- Silverstone tiene DOS complejos de boxes; el juego usa los
  modernos (The Wing, recta Hamilton).
- El Madring parte los garages en dos mitades con 150 m de hueco
  en medio del carril.
- Interlagos conserva boxes en la recta principal porque los de
  la Reta Oposta nunca se construyeron.
