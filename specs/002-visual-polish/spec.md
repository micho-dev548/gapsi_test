# Feature Specification: Pulido visual del Task Manager

**Feature Branch**: `main` (carpeta de la spec `002-visual-polish`)

**Created**: 2026-12-12

**Status**: Approved

**Input**: "Pulido visual del frontend: jerarquía del header, tarjetas con hover y transición al completar, tachado elegante, estado vacío amable, skeletons de carga, toasts, login atractivo, paleta coherente con contraste AA, responsive y `prefers-reduced-motion`. Solo Tailwind v4 y Font Awesome; sin cambiar el contrato de la API ni la lógica de sesión."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - La app se ve cuidada y se entiende de un vistazo (Priority: P1)

Una persona inicia sesión y encuentra una pantalla de acceso con identidad propia; ya dentro, el header destaca su foto, nombre y correo, la lista muestra tarjetas claras y, mientras cargan, siluetas de tareas en lugar de un spinner.

**Independent Test**: abrir la app sin sesión, iniciar sesión, crear, completar y eliminar una tarea en escritorio y en un ancho de 360 px.

**Acceptance Scenarios**:

1. **Given** la pantalla de acceso, **When** se abre, **Then** muestra marca, propuesta de valor y el botón de Google sobre un fondo con identidad visual.
2. **Given** el header, **When** hay sesión, **Then** se ven foto (o iniciales), nombre y correo con jerarquía clara (nombre más prominente que el correo) y el botón de cerrar sesión.
3. **Given** la lista cargando, **When** aún no llegan tareas o se pide la página siguiente, **Then** se muestran tarjetas skeleton con aviso accesible "Cargando tareas…".
4. **Given** una lista sin tareas, **When** termina de cargar, **Then** se ve un ícono de Font Awesome y un mensaje amable que invita a crear la primera.
5. **Given** una tarea, **When** el puntero pasa encima, **Then** la tarjeta se eleva levemente y muestra la acción de eliminar.
6. **Given** una tarea, **When** se marca como completada, **Then** el check hace una animación breve, la tarjeta cambia a tono de completada y el texto queda tachado (`line-through`) con una línea de color suave.
7. **Given** un aviso (toast), **When** aparece, **Then** entra deslizándose, muestra una barra con el tiempo restante y se puede cerrar con teclado.

### User Story 2 - Accesible y respetuosa con el movimiento (Priority: P1)

**Acceptance Scenarios**:

1. **Given** el sistema con `prefers-reduced-motion: reduce`, **When** se usa la app, **Then** no hay animaciones ni transiciones perceptibles.
2. **Given** navegación con teclado, **When** un control recibe foco, **Then** el foco es visible.
3. **Given** cualquier texto informativo, **When** se mide su contraste, **Then** cumple WCAG AA (≥ 4.5:1 en texto normal).

## Requirements *(mandatory)*

- **FR-001**: Solo se usan Tailwind v4 y Font Awesome; no se agregan dependencias.
- **FR-002**: No cambia el contrato con la API, la lógica de sesión ni los patrones `// PATTERN:` existentes.
- **FR-003**: Se respeta Atomic Design: `Skeleton` es átomo; `TaskSkeleton` es molécula.
- **FR-004**: Paleta: índigo (acción/marca), esmeralda (completado/éxito), rosa (peligro), slate (neutros).
- **FR-005**: Diseño usable desde 360 px de ancho; los toasts ocupan el ancho disponible en móvil.
- **FR-006**: `prefers-reduced-motion` desactiva animaciones y transiciones de forma global.

## Success Criteria *(mandatory)*

- **SC-001**: `npm run lint && npm run build && npm test` pasan.
- **SC-002**: Ningún texto informativo usa un gris con contraste menor a AA sobre su fondo.
