# Feature Specification: Task Manager web

**Feature Branch**: `main` (el repo trabaja directo en `main`; carpeta de la spec `001-task-manager-web`)

**Created**: 2026-12-12

**Status**: Clarified

**Input**: User description: "Task Manager web: el usuario inicia sesión con Google (Google Identity Services) y la app llama a POST /login del gateway con el ID token. El header muestra nombre y email del usuario y un botón para cerrar sesión. Se ve la lista de sus tareas, las más nuevas primero, con scroll infinito por cursor (IntersectionObserver, 10 por página). Cada tarea muestra título, descripción opcional, y la fecha de creadoEn como dd-mmm-yy y la hora como hh:mm. El usuario crea una tarea con título obligatorio (1–100) y descripción opcional (≤500). Puede marcarla como completada, que se ve tachada, y desmarcarla. Puede eliminarla, con confirmación, y deja de verse. Se muestran los errores de la API (401 vuelve al login, 403, 404, 410 'La tarea ha sido eliminada', 400 de validación). Stack: React 19 + Vite + TypeScript + Tailwind v4 + Font Awesome, Atomic Design, y los patrones Provider (AuthContext), Custom Hook (useInfiniteTasks) y Facade (taskService). Configuración por VITE_GOOGLE_CLIENT_ID y VITE_API_URL."

## Clarifications

### Session 2026-12-12

- Q: ¿La sesión debe sobrevivir a la recarga de la página o se pide iniciar sesión de nuevo en cada recarga? → A: El ID token se guarda en `sessionStorage`; la sesión sigue al recargar hasta que vence (~1 h) y, al vencer, un 401 cierra la sesión y lleva al login.
- Q: ¿Se muestra el identificador de cada tarea y cómo? → A: Sí: los primeros 6 caracteres en gris y tamaño pequeño; el id completo aparece al pasar el mouse (tooltip `title`).
- Q: ¿En qué idioma se muestra el mes abreviado de la fecha? → A: En español, por ejemplo `12-dic-26`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Iniciar sesión con Google y ver mi identidad (Priority: P1)

Una persona abre la aplicación y, mientras no haya iniciado sesión, solo ve la pantalla de acceso con el botón "Iniciar sesión con Google". Al elegir su cuenta de Google, la aplicación avisa al sistema de que ingresó (el sistema la registra si es la primera vez) y le muestra la aplicación con un encabezado que incluye su nombre, su correo y un botón para cerrar sesión. Al cerrar sesión vuelve a la pantalla de acceso.

**Why this priority**: sin usuario autenticado no se muestra la aplicación; todo lo demás depende de saber quién es el usuario.

**Independent Test**: abrir la app sin sesión, iniciar sesión con una cuenta de Google y comprobar que el encabezado muestra el nombre y el correo de esa cuenta; cerrar sesión y comprobar que se vuelve a la pantalla de acceso.

**Acceptance Scenarios**:

1. **Given** una persona sin sesión, **When** abre cualquier pantalla de la app, **Then** solo ve la pantalla de acceso y ningún dato de tareas.
2. **Given** la pantalla de acceso, **When** la persona inicia sesión con su cuenta de Google y el sistema confirma el ingreso, **Then** ve la app con su nombre y su correo en el encabezado.
3. **Given** una persona que ingresa por primera vez, **When** inicia sesión, **Then** el sistema la registra y entra igual que un usuario existente, sin pasos extra.
4. **Given** una persona con sesión, **When** pulsa "Cerrar sesión", **Then** se descartan su identidad y su lista y vuelve a la pantalla de acceso.
5. **Given** que el sistema rechaza el ingreso (token inválido o servicio caído), **When** la persona intenta entrar, **Then** permanece en la pantalla de acceso y ve un mensaje de error comprensible.

---

### User Story 2 - Ver mis tareas con scroll infinito (Priority: P1)

Con sesión iniciada, el usuario ve la lista de sus propias tareas, las más nuevas primero. Cada tarea muestra su título, su descripción (si tiene), la fecha de creación en formato `dd-mmm-yy` y la hora en formato `hh:mm`; las completadas se ven tachadas. Se cargan 10 tareas por página y, al acercarse al final de la lista, se cargan automáticamente las siguientes hasta que no queden más.

**Why this priority**: ver las tareas es el valor central de la app y la base para crear, completar y eliminar.

**Independent Test**: con un usuario que tenga más de 10 tareas, iniciar sesión, comprobar el orden y el formato de fecha y hora, y desplazarse hasta el final para ver que se cargan las siguientes páginas sin repetir ni saltar tareas.

**Acceptance Scenarios**:

1. **Given** un usuario con 25 tareas, **When** entra a la app, **Then** ve las 10 más recientes ordenadas de la más nueva a la más antigua.
2. **Given** que ya ve la primera página, **When** se desplaza hasta el final de la lista, **Then** se cargan las 10 siguientes debajo, con un indicador de carga mientras llegan.
3. **Given** que ya se cargó la última página, **When** llega al final, **Then** no se piden más tareas y se indica que no hay más.
4. **Given** una tarea creada el 12 de diciembre de 2026 a las 18:30 (hora local), **When** se muestra, **Then** la fecha aparece como `12-dic-26` y la hora como `18:30`.
7. **Given** una tarea con id `fEamdFOxXRpW0EZN5ql1`, **When** se muestra, **Then** se ve `fEamdF` en gris y tamaño pequeño, y al pasar el mouse aparece el id completo.
5. **Given** un usuario sin tareas, **When** entra a la app, **Then** ve un mensaje de lista vacía que lo invita a crear su primera tarea.
6. **Given** una tarea sin descripción, **When** se muestra, **Then** no aparece un espacio vacío ni texto de relleno en lugar de la descripción.

---

### User Story 3 - Crear una tarea (Priority: P2)

El usuario escribe un título obligatorio (1 a 100 caracteres) y, si quiere, una descripción (hasta 500 caracteres) y crea la tarea. La nueva tarea aparece al principio de la lista, sin completar.

**Why this priority**: sin crear tareas la app solo sirve para leer datos existentes; es el segundo paso del recorrido principal.

**Independent Test**: crear una tarea con título y descripción y comprobar que aparece arriba de la lista con su fecha y hora; intentar crear una con título vacío o demasiado largo y comprobar que no se crea y se explica el motivo.

**Acceptance Scenarios**:

1. **Given** el formulario de nueva tarea, **When** el usuario escribe un título válido y confirma, **Then** la tarea aparece al principio de la lista, sin completar, y el formulario se limpia.
2. **Given** el formulario, **When** el título está vacío o solo tiene espacios, **Then** no se puede crear la tarea y se indica que el título es obligatorio.
3. **Given** el formulario, **When** el título supera 100 caracteres o la descripción supera 500, **Then** no se envía y se indica el límite; el usuario ve cuántos caracteres lleva.
4. **Given** que el sistema rechaza la tarea por validación, **When** responde, **Then** se muestra el mensaje del sistema y se conserva lo escrito.
5. **Given** que el usuario envía el formulario, **When** la creación está en curso, **Then** el botón de crear queda deshabilitado para evitar tareas duplicadas.

---

### User Story 4 - Marcar y desmarcar una tarea como completada (Priority: P2)

El usuario marca una tarea como completada y la ve tachada; puede desmarcarla y vuelve a verse normal. La tarea conserva su lugar en la lista.

**Why this priority**: completar tareas es la acción principal de seguimiento de un gestor de tareas.

**Independent Test**: marcar una tarea, recargar la lista y comprobar que sigue tachada; desmarcarla y comprobar que deja de estarlo.

**Acceptance Scenarios**:

1. **Given** una tarea sin completar, **When** el usuario la marca, **Then** se ve tachada y el cambio se guarda.
2. **Given** una tarea completada, **When** el usuario la desmarca, **Then** deja de verse tachada y el cambio se guarda.
3. **Given** que el sistema rechaza el cambio, **When** responde con error, **Then** la tarea vuelve a su estado anterior y se muestra el mensaje correspondiente.

---

### User Story 5 - Eliminar una tarea con confirmación (Priority: P3)

El usuario elige eliminar una tarea, la app le pide confirmar y, si confirma, la tarea deja de verse en la lista. Si cancela, no pasa nada.

**Why this priority**: completa el ciclo de vida de la tarea, pero la app ya aporta valor sin eliminar.

**Independent Test**: eliminar una tarea confirmando y comprobar que desaparece y no vuelve al recargar; repetir cancelando y comprobar que sigue en la lista.

**Acceptance Scenarios**:

1. **Given** una tarea en la lista, **When** el usuario pulsa eliminar, **Then** se le pide confirmación antes de hacer nada.
2. **Given** la confirmación abierta, **When** confirma, **Then** la tarea desaparece de la lista y no vuelve a aparecer al recargar.
3. **Given** la confirmación abierta, **When** cancela, **Then** la tarea sigue igual.
4. **Given** una tarea que ya fue eliminada en otra pestaña, **When** el usuario intenta eliminarla o marcarla, **Then** ve "La tarea ha sido eliminada" y la tarea desaparece de la lista.

---

### User Story 6 - Entender los errores del sistema (Priority: P2)

Cuando el sistema responde con un error, el usuario ve un mensaje claro y la app reacciona de forma coherente: si la sesión ya no es válida, vuelve a la pantalla de acceso; en los demás casos se queda donde estaba y explica qué pasó.

**Why this priority**: el examen evalúa el manejo de errores (400, 401, 403, 404, 410) y un error sin explicación deja al usuario sin saber qué hacer.

**Independent Test**: provocar cada tipo de error (sesión vencida, tarea ajena, tarea inexistente, tarea eliminada, dato inválido, servicio caído) y comprobar el mensaje y la reacción de la app.

**Acceptance Scenarios**:

1. **Given** una sesión vencida o inválida, **When** cualquier acción recibe "no autorizado" (401), **Then** se cierra la sesión y el usuario vuelve a la pantalla de acceso con un aviso de que debe ingresar de nuevo.
2. **Given** una acción sobre una tarea de otro usuario, **When** el sistema responde "prohibido" (403), **Then** se muestra que no tiene permiso sobre esa tarea.
3. **Given** una acción sobre una tarea que no existe, **When** el sistema responde "no encontrada" (404), **Then** se muestra que la tarea no existe y se quita de la lista.
4. **Given** una acción sobre una tarea eliminada, **When** el sistema responde 410, **Then** se muestra "La tarea ha sido eliminada" y se quita de la lista.
5. **Given** datos inválidos, **When** el sistema responde 400, **Then** se muestra el mensaje de validación que envía el sistema.
6. **Given** que el sistema no responde o falla (500/502 o sin red), **When** ocurre, **Then** se muestra un mensaje genérico y el usuario puede reintentar (por ejemplo, la carga de la siguiente página).

---

### Edge Cases

- El token de Google vence mientras el usuario usa la app (dura alrededor de una hora): la siguiente acción recibe 401 y se aplica el escenario 1 de la Historia 6.
- El usuario recarga la página con sesión iniciada: se comporta según FR-007 (la sesión sigue mientras el token no venza).
- El usuario cierra la pestaña o el navegador: la sesión se pierde y debe iniciar sesión de nuevo (ver FR-007).
- Se crea una tarea mientras ya hay varias páginas cargadas: la nueva aparece arriba sin duplicarse cuando se carga otra página.
- Se elimina una tarea con varias páginas cargadas: la paginación siguiente no repite ni omite tareas.
- La siguiente página falla al cargar: se muestra el error y una forma de reintentar, sin perder las tareas ya mostradas.
- El cursor de paginación es rechazado (400 `INVALID_CURSOR`): se recarga la lista desde la primera página.
- El usuario hace clic varias veces seguidas en completar o eliminar: solo se envía un cambio a la vez por tarea.
- Títulos o descripciones largos o sin espacios: se ajustan al ancho sin romper el diseño.
- La configuración del cliente de Google o de la dirección del servicio falta: la app muestra un mensaje de configuración incompleta en lugar de una pantalla en blanco.
- El usuario cancela la ventana de Google: permanece en la pantalla de acceso sin mensaje de error grave.

## Requirements *(mandatory)*

### Functional Requirements

**Acceso y sesión**

- **FR-001**: La app MUST mostrar solo la pantalla de acceso mientras no haya un usuario autenticado; ninguna tarea ni acción de tareas es visible sin sesión.
- **FR-002**: La app MUST permitir iniciar sesión únicamente con una cuenta de Google.
- **FR-003**: Tras obtener la identidad de Google, la app MUST confirmar el ingreso con el sistema (que registra al usuario si es nuevo) y solo entonces mostrar la app.
- **FR-004**: El encabezado MUST mostrar el nombre y el correo del usuario autenticado y un botón para cerrar sesión.
- **FR-005**: Cerrar sesión MUST descartar la identidad del usuario y sus tareas cargadas y volver a la pantalla de acceso.
- **FR-006**: Toda petición al sistema MUST enviar la credencial de Google vigente del usuario.
- **FR-007**: La credencial de Google MUST guardarse solo durante la sesión de la pestaña (`sessionStorage`): al recargar la página la sesión continúa sin volver a iniciar sesión mientras el token no venza (~1 h); al cerrar la pestaña se pierde; al vencer, el primer 401 cierra la sesión y lleva al login (FR-023).

**Listado**

- **FR-008**: La app MUST mostrar solo las tareas del usuario autenticado, ordenadas de la más nueva a la más antigua.
- **FR-009**: La app MUST cargar las tareas en páginas de 10 y pedir la siguiente página automáticamente cuando el usuario llega al final de la lista, usando el cursor que devuelve el sistema (nunca saltos por posición).
- **FR-010**: La app MUST dejar de pedir páginas cuando el sistema indique que no hay más, y mostrar un indicador mientras carga una página.
- **FR-011**: Cada tarea MUST mostrar título, descripción (solo si tiene), fecha de creación como `dd-mmm-yy` y hora como `hh:mm` (24 h, hora local del navegador), calculadas desde la fecha de creación que entrega el sistema.
- **FR-012**: Cada tarea MUST mostrar los primeros 6 caracteres de su identificador en gris y tamaño pequeño, y el identificador completo al pasar el mouse.
- **FR-013**: El mes abreviado de la fecha MUST mostrarse en español, en minúsculas y con 3 letras (`ene`, `feb`, `mar`, `abr`, `may`, `jun`, `jul`, `ago`, `sep`, `oct`, `nov`, `dic`), por ejemplo `12-dic-26`.
- **FR-014**: Las tareas completadas MUST verse tachadas.
- **FR-015**: Con la lista vacía, la app MUST mostrar un mensaje que invite a crear la primera tarea.

**Crear**

- **FR-016**: La app MUST permitir crear una tarea con título obligatorio de 1 a 100 caracteres (sin contar espacios al inicio y al final) y descripción opcional de hasta 500.
- **FR-017**: La app MUST validar esos límites antes de enviar, mostrar el conteo de caracteres y deshabilitar la creación mientras el título no sea válido o haya un envío en curso.
- **FR-018**: La tarea creada MUST aparecer al principio de la lista, sin completar, con los datos que devuelve el sistema, y el formulario MUST limpiarse.

**Completar**

- **FR-019**: La app MUST permitir marcar y desmarcar cada tarea como completada y guardar el cambio en el sistema.
- **FR-020**: Si el cambio falla, la tarea MUST volver a su estado anterior y mostrarse el error.

**Eliminar**

- **FR-021**: La app MUST pedir confirmación antes de eliminar una tarea; al cancelar no se hace nada.
- **FR-022**: Al confirmar y recibir la confirmación del sistema, la tarea MUST desaparecer de la lista.

**Errores**

- **FR-023**: Ante un 401 en cualquier acción, la app MUST cerrar la sesión y volver a la pantalla de acceso con un aviso.
- **FR-024**: Ante 403, 404, 410 y 400, la app MUST mostrar el mensaje que envía el sistema (por ejemplo, "La tarea ha sido eliminada" para 410) en un aviso visible y no bloqueante; ante 404 y 410 MUST además quitar la tarea de la lista.
- **FR-025**: Ante 500, 502 o falta de red, la app MUST mostrar un mensaje genérico y permitir reintentar sin perder lo ya mostrado.
- **FR-026**: Ante un cursor rechazado (400 `INVALID_CURSOR`), la app MUST recargar la lista desde la primera página.

**Configuración y experiencia**

- **FR-027**: El identificador de cliente de Google y la dirección del servicio MUST leerse de la configuración del entorno; nunca escritos en el código.
- **FR-028**: Los cambios visibles (aparición y desaparición de tareas, tachado, avisos) MUST tener transiciones sutiles.
- **FR-029**: Todos los textos de la interfaz MUST estar en español.

### Key Entities

- **Usuario**: persona autenticada con Google. Atributos visibles: nombre, correo y foto. Se identifica por su cuenta de Google; el sistema lo registra en su primer ingreso.
- **Tarea**: pertenece a un usuario. Atributos: identificador (lo genera el sistema), título, descripción (puede ser vacía), completada (sí/no) y fecha de creación (única fuente de la fecha y la hora mostradas y del orden).
- **Página de tareas**: conjunto de hasta 10 tareas más un cursor opaco para pedir la siguiente; sin cursor significa que no hay más.
- **Error**: respuesta del sistema con un código y un mensaje legible que la app muestra al usuario.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Una persona nueva inicia sesión y ve su lista (vacía o con tareas) en menos de 30 segundos desde que abre la app.
- **SC-002**: El 100 % de las pantallas con datos de tareas son inaccesibles sin sesión.
- **SC-003**: Crear una tarea toma menos de 15 segundos y la tarea se ve en la lista en menos de 1 segundo tras confirmarla.
- **SC-004**: Con 100 tareas, el usuario puede recorrer la lista completa solo desplazándose, sin pulsar botones, sin tareas repetidas ni omitidas.
- **SC-005**: Marcar o desmarcar una tarea se refleja visualmente en menos de 1 segundo.
- **SC-006**: Los 6 tipos de error (400, 401, 403, 404, 410 y fallo del servicio) muestran un mensaje comprensible y la reacción definida, verificable en 6 de 6 pruebas.
- **SC-007**: El 100 % de las tareas mostradas tienen fecha en `dd-mmm-yy` y hora en `hh:mm` coherentes con su fecha de creación.

## Assumptions

- El sistema (gateway) ya ofrece ingreso, listado paginado, crear, marcar/desmarcar y eliminar según el contrato `oas/openapi.yaml`; esta feature solo lo consume. El ingreso registra al usuario si no existe, por lo que la app no necesita una acción de "registrarse" aparte.
- Los datos del encabezado (nombre y correo) son los que devuelve el sistema al confirmar el ingreso.
- La hora se muestra en formato de 24 horas y en la zona horaria del navegador; el sistema entrega la fecha en UTC.
- Al marcar o desmarcar, la tarea conserva su posición en la lista (el orden es solo por fecha de creación).
- La eliminación es definitiva desde el punto de vista del usuario: no hay papelera ni deshacer.
- Fuera de alcance: editar título o descripción, filtros, búsqueda, ordenar por otros criterios y uso sin conexión (el contrato no ofrece edición).
- La app se usa en navegadores de escritorio y móviles actuales y debe verse bien en ambos.
- **Restricciones de proyecto (para el plan, no para el usuario)**: el examen fija React 19 + Vite + TypeScript, Tailwind v4 y Font Awesome; Atomic Design; los patrones Provider (`AuthContext`), Custom Hook (`useInfiniteTasks`, con `IntersectionObserver`) y Facade (`taskService`); y la configuración por `VITE_GOOGLE_CLIENT_ID` y `VITE_API_URL`. Se detallan en `/speckit-plan`.
