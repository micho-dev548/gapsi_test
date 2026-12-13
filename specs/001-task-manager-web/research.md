# Research: Task Manager web (Fase 0)

Todas las incógnitas del Technical Context quedan resueltas aquí. Fuente del contrato:
`oas/openapi.yaml` v0.3.0 (ya documenta `/login`, `/register` y `/tasks`).

## R1. Login con Google Identity Services (GIS)

- **Decision**: cargar el script oficial `https://accounts.google.com/gsi/client` de forma
  dinámica desde `services/googleIdentity.ts`, inicializar con `VITE_GOOGLE_CLIENT_ID` y pintar
  el botón con `google.accounts.id.renderButton`. El callback entrega `credential` (ID token JWT).
- **Rationale**: es la librería que emite el ID token que valida el gateway; sin dependencias
  npm extra; el botón oficial cumple las guías de marca de Google.
- **Alternatives considered**: `@react-oauth/google` (dependencia extra que solo envuelve GIS);
  flujo OAuth con `access_token` (el gateway espera un ID token, no un access token).

## R2. Confirmación del ingreso: `/login` y no `/register`

- **Decision**: tras recibir el `credential`, `taskService.login()` llama `POST /login` sin body;
  la respuesta `User` (200) alimenta el header. No se llama a `/register`.
- **Rationale**: el contrato define `/login` como idempotente y registra al usuario si no existe;
  `/register` daría 409 en cada ingreso posterior.
- **Alternatives considered**: `/register` y luego `/login` ante 409 (dos llamadas sin beneficio).

## R3. Persistencia de sesión (FR-007)

- **Decision**: `AuthContext` guarda `{ token, user }` en `sessionStorage`. Al montar, lee el
  token y decodifica (sin verificar) el claim `exp` del JWT; si ya venció lo descarta y muestra
  el login. Si sigue vigente restaura la sesión sin llamar a `/login`.
- **Rationale**: cumple la clarificación (sobrevive a la recarga, se pierde al cerrar pestaña);
  leer `exp` evita mostrar la app con un token vencido. La validación real sigue en el gateway.
- **Alternatives considered**: `localStorage` (persiste entre pestañas y cierres, más exposición);
  solo memoria (pierde la sesión al recargar, contra la clarificación).

## R4. Manejo de 401 centralizado

- **Decision**: `taskService` expone `setUnauthorizedHandler(fn)`; `AuthContext` registra
  `logout` con un aviso "Tu sesión venció, inicia sesión de nuevo". Toda respuesta 401 dispara el
  handler y además lanza `ApiError`.
- **Rationale**: un solo punto aplica FR-023 sin que cada componente revise el status.
- **Alternatives considered**: revisar 401 en cada componente (duplicado, fácil de olvidar).

## R5. Forma de los errores

- **Decision**: la fachada convierte toda respuesta no 2xx en `ApiError { status, code, message }`
  leyendo `{ error: { code, message } }` (AD-3). Sin cuerpo legible o sin red: `code` =
  `NETWORK_ERROR` y mensaje genérico en español.
- **Rationale**: la forma del error es única en gateway y Go; la UI muestra `message` tal cual.
- **Alternatives considered**: mapear mensajes por status en el front (duplica textos del backend).

## R6. Paginación y scroll infinito (`useInfiniteTasks`)

- **Decision**: el hook guarda `items`, `nextCursor`, `status` (`idle|loading|error|done`) y un
  `ref` centinela observado con `IntersectionObserver` (`rootMargin: 200px`). Pide
  `GET /tasks?limit=10&cursor=…` solo si no hay otra carga en curso y `nextCursor !== null`.
  Fusiona por `id` para evitar duplicados. Expone `prepend`, `replace`, `remove` y `retry`.
  Ante `INVALID_CURSOR` reinicia desde la primera página (FR-026).
- **Rationale**: cumple INV-6 y la regla de la constitución; el `rootMargin` precarga antes de
  llegar al final.
- **Alternatives considered**: evento `scroll` con cálculos de altura (más costoso y frágil);
  botón "cargar más" (no cumple el requisito).

## R7. Formato de fecha y hora (FR-011, FR-013)

- **Decision**: `utils/formatDate` usa un arreglo fijo de meses en español
  (`ene … dic`) y `utils/formatTime` arma `hh:mm` 24 h, ambos con la hora local del navegador
  (`Date#getDate/getHours…`).
- **Rationale**: `Intl` con locale `es` devuelve `sept` y puntos según el motor; un arreglo fijo
  garantiza siempre 3 letras y el resultado exacto `12-dic-26`.
- **Alternatives considered**: `Intl.DateTimeFormat('es-MX')` (salida variable); librerías como
  `date-fns` (dependencia innecesaria).

## R8. Completar con actualización optimista

- **Decision**: al marcar/desmarcar se cambia la tarea en la lista de inmediato, se bloquea su
  checkbox hasta la respuesta y, si falla, se revierte y se muestra el error (FR-020). Ante 404 o
  410 la tarea se quita de la lista (FR-024).
- **Rationale**: respuesta visual < 1 s (SC-005) aun con red lenta.
- **Alternatives considered**: esperar la respuesta (se siente lento y no aporta).

## R9. Confirmación de borrado y avisos

- **Decision**: organismo `ConfirmDialog` sobre el elemento nativo `<dialog>` con transición de
  Tailwind; avisos con un hook `useToasts` y la molécula `Toast` (no bloqueante, se cierra solo a
  los 5 s o con un botón).
- **Rationale**: `<dialog>` da foco y `Esc` accesibles sin dependencias; `window.confirm` no
  permite cuidar la parte visual que pide el examen.
- **Alternatives considered**: `window.confirm`; librería de modales o de toasts.

## R10. Pruebas

- **Decision**: la verificación obligatoria es `npm run lint && npm run build` (constitución IV)
  más los escenarios manuales de `quickstart.md` contra gateway y backend locales. No se agrega
  framework de pruebas en esta feature.
- **Rationale**: el proyecto no trae runner de tests y la constitución no lo exige; agregarlo
  amplía el alcance. Las funciones puras (`formatDate`, `formatTime`) quedan aisladas para
  probarlas si después se añade Vitest.
- **Alternatives considered**: Vitest + Testing Library (útil, pero es una decisión aparte).

## R11. Configuración faltante

- **Decision**: un módulo `services/config.ts` lee `import.meta.env.VITE_GOOGLE_CLIENT_ID` y
  `VITE_API_URL`; si falta alguno, `App` muestra una pantalla "Configuración incompleta".
- **Rationale**: cumple el caso límite de la spec y la constitución III.
