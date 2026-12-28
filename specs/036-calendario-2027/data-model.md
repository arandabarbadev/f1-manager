# Data Model · 036-calendario-2027

Sin entidades nuevas de FORMA: cambian los CONTENIDOS de las
tablas existentes y una lista.

## Calendario de temporada (24)

- Se construye desde el catálogo de circuitos en su orden (como
  hoy): 24 entradas = Baréin, Arabia Saudí, Australia, Japón,
  China, Miami, Canadá, Mónaco, Portugal, Gran Bretaña, Austria,
  Bélgica, Hungría, Italia (Monza), España (Madrid), Azerbaiyán,
  Turquía, Singapur, EE. UU. (Austin), México, Brasil,
  Las Vegas, Catar, Abu Dabi.
- Partidas guardadas: un id de ronda retirado (imola,
  zandvoort, jerez) sigue siendo válido como dato histórico (la
  spec 018 ya resolvió el caso: el catálogo se reduce, los
  resultados guardados no se tocan) — la NUEVA temporada de esa
  partida corre el 2027.

## TRACK_REALITY (24 filas, 6 nuevas)

```text
{ slug: 'barein',    sfFrac: <calibrado>, pitSide: 'in' }
{ slug: 'shanghai',  sfFrac: <calibrado>, pitSide: 'in' }
{ slug: 'portimao',  sfFrac: <calibrado>, pitSide: 'in' }
{ slug: 'spielberg', sfFrac: <calibrado>, pitSide: 'in' }
{ slug: 'estambul',  sfFrac: <calibrado>, pitSide: 'out' }
{ slug: 'lusail',    sfFrac: <calibrado>, pitSide: 'in' }
```

- Alineación por posición con TRACK_PROFILES (el harness ya la
  exige).
- sfFrac por el método 035: coordenadas GPS reales + hoja
  contra mapa; pitSide del research con verificación visual.

## SPRINT_ROUND_IDS (10)

`gp-barein`, `gp-melbourne`, `gp-suzuka`, `gp-montreal`,
`gp-monaco`, `gp-silverstone`, `gp-monza`, `gp-interlagos`,
`gp-lusail`, `gp-yasmarina` — Miami, Spa y Austin salen;
Interlagos conserva.

## Chequeos del harness (actualizados)

- «24 circuitos» (era 21); retirados fuera: + imola, zandvoort,
  jerez.
- «sprints solo en las rondas reales»: las 10 de Rafa.
- Fidelidad de lado y carril sano: ya recorren ALL_TRACKS →
  cubren 24 solos.
- NUEVO: orden del calendario = la lista 2027 exacta.
