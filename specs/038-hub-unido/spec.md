# Feature Specification: El hub unido

**Feature Branch**: `038-hub-unido`

**Created**: 2026-12-28

**Status**: Draft

**Input**: User description: "En el menú principal que todo esté unido" — aclaración de Rafa: "la tabla no está unida, después abajo salen las opciones para ir (pilotos, sede, rivales etc) y arriba sale también, así que quita lo de abajo."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Una sola ficha, sin duplicados (Priority: P1)

Como jugador, cuando abro Mi Equipo veo UNA ficha continua:
presupuesto, pilotos, sede, librea, mejor resultado e identidad
(Nombre, color, pilotos y dorsales) viven dentro de la misma
tabla con sus líneas finas — y debajo ya no aparece la fila de
atajos (Pilotos, Sede, Rivales, Patrocinadores, Campeonato) que
duplicaba las pestañas de la barra de arriba. El menú de
navegación vive solo arriba: una vez.

**Why this priority**: Es la petición literal con su aclaración:
lo que desunía la tablita era el bloque duplicado y las islas.

**Independent Test**: Abrir Mi Equipo: la ficha es una caja con
todo dentro; buscar los atajos debajo de la ficha = no existen;
las pestañas de arriba siguen llevando a cada sección.

**Acceptance Scenarios**:

1. **Given** el panel Mi Equipo, **When** se abre, **Then** la
   ficha del equipo (datos + identidad) es UNA caja continua con
   líneas finas internas.
2. **Given** el panel Mi Equipo, **When** se busca el bloque de
   atajos a otras secciones, **Then** no existe (las pestañas
   de arriba siguen siendo la única navegación).
3. **Given** cualquier pestaña del menú, **When** se navega,
   **Then** funciona como siempre (nada del resto cambia).

---

### Edge Cases

- ¿Se pierde el acceso a algo quitando los atajos? No: las
  pestañas de la barra de arriba llevan a las mismas secciones
  (eran accesos directos duplicados, no funciones propias).
- La identidad editable queda DENTRO de la ficha: sus inputs
  siguen funcionando igual (nombre, color, pilotos, dorsales).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El bloque de atajos del panel Mi Equipo debe
  desaparecer sin dejar huérfanos (botones, estilos,
  referencias).
- **FR-002**: La ficha del equipo y su identidad deben formar
  UNA tabla continua: misma caja, líneas finas internas, sin
  islas separadas entre datos e identidad.
- **FR-003**: La navegación por pestañas y todo lo demás del
  hub deben quedar exactamente igual.
- **FR-004**: Los documentos de diseño de la casa deben reflejar
  el hub unido (sin contradicciones).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Cero referencias al bloque de atajos en el código;
  la ficha+identidad comparten una sola caja (verificable por
  código: la identidad vive dentro del bloque de la ficha).
- **SC-002**: Build y verificación de la casa en verde; captura
  del hub pendiente de la primera apertura de Rafa (límite
  honesto de la casa: el seeder temporal se borró tras la 034).

## Assumptions

- "Quita lo de abajo" = el bloque de atajos completo (su
  aclaración lo nombra); la barra de pestañas de arriba se
  queda como única navegación.
- "La tabla no está unida" se resuelve uniendo la ficha con la
  identidad en una caja (y retirando lo que la partía).
- El héroe (nombre + regla) mantiene su lugar de dueño del
  tablón; la ficha simplemente se le pega (margen reducido).
