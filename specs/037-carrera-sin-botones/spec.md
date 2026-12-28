# Feature Specification: La carrera se mira, no se aprieta

**Feature Branch**: `037-carrera-sin-botones`

**Created**: 2026-12-28

**Status**: Draft

**Input**: User description: "En carrera quita los botones de agrandar o achicar o poner centrado."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Sin botones en la vista de carrera (Priority: P1)

Como jugador, cuando miro una carrera la pantalla está limpia:
los botones +/−/⤢ que flotaban sobre el circuito ya no existen.
La cámara es solo de gestos: pellizco para el zoom (móvil),
rueda (escritorio) y arrastre para moverse — exactamente como
funcionan desde la 034, que es lo que a Rafa le gusta. El
«ver todo» se recupera alejando con el gesto, sin botón.

**Why this priority**: Es la petición literal: lo que molesta
son los botones, no la cámara.

**Independent Test**: Abrir una carrera: no hay rastro de los
tres botones; el zoom y el arrastre siguen funcionando; el
arranque de la vista sigue siendo «ver todo».

**Acceptance Scenarios**:

1. **Given** la vista de carrera, **When** se renderiza, **Then**
   no existe ningún control de zoom sobre el circuito (ni +, ni
   −, ni ⤢).
2. **Given** la vista de carrera, **When** se hace pellizco o se
   mueve la rueda, **Then** la cámara acerca/aleja (1–8×) como
   siempre.
3. **Given** la vista de carrera recién abierta, **When** se
   mira, **Then** arranca viendo el circuito entero, como
   siempre.

---

### Edge Cases

- ¿Cómo se recupera el «ver todo» sin botón? Alejando con el
  gesto/rueda — DECISIÓN documentada: no se inventa ningún
  gesto nuevo (doble toque descartado; la petición era quitar,
  no añadir). Rafa puede pedirlo después si lo echa de menos.
- Los botones eran la única vía no-gesto al zoom: su
  eliminación deja los gestos como única interfaz de cámara —
  es la decisión de Rafa y queda aquí registrada.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Los tres botones de zoom (+/−/⤢) deben desaparecer
  de la vista de carrera, sin dejar huérfanos en el código.
- **FR-002**: Los gestos de cámara deben quedar intactos:
  pellizco, arrastre, rueda y el arranque «ver todo».
- **FR-003**: Los estilos de los botones y su registro en los
  documentos de diseño de la casa deben retirarse (sin css
  huérfano, sin componentes muertos).
- **FR-004**: Nada más puede cambiar: torre, overlays, motor y
  el resto de pantallas exactamente igual.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Cero referencias a los botones de zoom en el
  código de la vista de carrera (verificable por búsqueda).
- **SC-002**: Los gestos y el arranque «ver todo» funcionan
  igual (verificación por código + la evidencia de gestos de la
  034 sigue en vigor; captura en vivo pendiente de la primera
  carrera de Rafa).
- **SC-003**: Build y verificación de la casa en verde, sin
  estilos ni componentes huérfanos.

## Assumptions

- La petición es quitar, no sustituir: no se añade ningún
  reemplazo de los botones (el doble toque propuesto en su día
  queda DESCARTADO y documentado).
- Los documentos de diseño (DESIGN.md + design.json) llevan los
  botones registrados como componente: se actualizan en la misma
  feature para no dejar contradicciones.
