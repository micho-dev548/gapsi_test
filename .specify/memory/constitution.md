<!--
Sync Impact Report
- Versión: plantilla sin llenar → 1.0.0 (ratificación inicial)
- Principios: 7 nuevos (I–VII), sustituyen los 5 marcadores de la plantilla
- Secciones agregadas: Restricciones técnicas, Flujo de trabajo y calidad, Governance
- Secciones eliminadas: ninguna
- TODO diferidos: ninguno
-->
# Constitución del Frontend del Task Manager (Examen Gapsi)

## Core Principles

### I. Atomic Design
- La UI se organiza en `src/components/{atoms,molecules,organisms,templates}` más `pages/`,
  `context/`, `hooks/`, `services/` y `utils/`.
- Un componente solo usa componentes de su nivel o de niveles inferiores (un átomo nunca importa
  una molécula; una página compone templates y organismos).
- La lógica de datos vive en `context/`, `hooks/` y `services/`; los componentes de
  `components/` solo presentan y emiten eventos.

**Razón**: el examen evalúa la arquitectura; capas claras permiten probar y revisar cada pieza.

### II. Patrones obligatorios marcados
- **Provider**: `AuthContext` guarda el usuario (nombre, correo) y el ID token de Google.
- **Custom Hook**: `useInfiniteTasks` encapsula la paginación por cursor y el scroll infinito.
- **Facade**: `services/taskService` es la única puerta al gateway (login, listar, crear,
  completar, eliminar); oculta `fetch`, URLs, el header `Authorization` y el manejo de errores.
- Componentes y hooks MUST NOT llamar a `fetch` directamente.
- Cada patrón MUST marcarse en el código con `// PATTERN: <Nombre> — <motivo>`.

**Razón**: los patrones son requisito explícito del examen y deben poder encontrarse con un grep.

### III. Sin secretos; configuración solo por `VITE_*`
- El Client ID de Google y la URL del gateway se leen solo de `VITE_GOOGLE_CLIENT_ID` y
  `VITE_API_URL`; nunca se escriben en el código.
- MUST NOT commitearse `.env`; solo `.env.example` con valores vacíos (el repo es público).
- Si falta configuración, la app muestra un aviso claro en lugar de fallar en blanco.

**Razón**: el repo es público y la misma build debe servir en local y en Firebase Hosting.

### IV. Calidad verificable antes de cerrar
- Toda tarea se cierra con `npm run lint && npm run build` en verde dentro de `sources/frontend`
  (`oxlint` + `tsc -b`); un error de tipos o de lint bloquea el cierre.
- No se agrega ESLint; el lint del proyecto es `oxlint`.
- Cada tarea se verifica contra su spec antes de pasar a la siguiente.

**Razón**: el build es la única verificación automática garantizada del frontend.

### V. Dominio en español, fiel al contrato
- Los campos de dominio usan los nombres del contrato `oas/openapi.yaml`: `titulo`,
  `descripcion`, `completada`, `creadoEn`, `nombre`, `email`, `foto`; nunca `title`,
  `createdAt`, etc.
- `creadoEn` (ISO 8601 UTC) es la única fuente de fecha y hora; `utils/formatDate` y
  `utils/formatTime` lo muestran como `dd-mmm-yy` (mes en español) y `hh:mm`.
- Si falta un endpoint o un campo, se pide a Neo con una SOLICITUD; no se inventa ni se simula
  como definitivo.
- Los textos de la interfaz están en español.

**Razón**: un solo vocabulario entre base de datos, API y UI evita traducciones y errores.

### VI. Paginación por cursor y scroll infinito
- El listado se pagina con el `nextCursor` opaco que devuelve la API (`limit` 10); nunca con
  offset ni números de página.
- La siguiente página se pide cuando un centinela al final de la lista entra en pantalla,
  detectado con `IntersectionObserver`; con `nextCursor: null` se deja de pedir.

**Razón**: es la convención de toda la arquitectura (INV-6) y la API no ofrece otra forma.

### VII. Comentarios breves y claros
- Los comentarios explican el porqué en una o dos líneas; no repiten lo que dice el código.
- Se comentan los patrones, las decisiones no obvias y los manejos de error especiales.

**Razón**: el código lo revisa un evaluador; comentarios cortos guían sin ruido.

## Restricciones técnicas

- Stack fijo: React 19 + Vite + TypeScript, Tailwind v4 y Font Awesome.
- Login con Google Identity Services; el ID token viaja en `Authorization: Bearer` en cada
  request al gateway, que lo valida (no hay sesión propia).
- Las tareas completadas se muestran con `line-through`; sin usuario autenticado no se muestra
  la app y el header muestra nombre y correo.
- Transiciones y animaciones sutiles con utilidades de Tailwind.
- Trinity solo escribe en `sources/frontend/`, `specs/` y `.specify/memory/`.

## Flujo de trabajo y calidad

- SDD con Spec Kit: `/speckit-specify` → `/speckit-clarify` → `/speckit-plan` →
  `/speckit-tasks` → `/speckit-implement`. No se escribe código sin spec aprobada.
- Las specs viven en `specs/<NNN-feature>/` de la raíz del repo.
- Commits directos en `main` con Conventional Commits (`feat(frontend): ...`), solo cuando se
  pidan.

## Governance

- Esta constitución prevalece sobre otras prácticas del frontend; `AGENTS.md` (raíz y
  `sources/frontend/`) la complementa y, ante conflicto, se corrigen ambos.
- Enmiendas: se proponen con `/speckit-constitution`, se documentan en el Sync Impact Report y
  requieren la aprobación del usuario.
- Versionado semántico: MAJOR si se elimina o redefine un principio, MINOR si se agrega uno o se
  amplía materialmente, PATCH para redacción.
- Cumplimiento: cada `plan.md` pasa el Constitution Check antes de la fase 0 y otra vez tras el
  diseño; toda excepción se justifica en Complexity Tracking.

**Version**: 1.0.0 | **Ratified**: 2026-12-12 | **Last Amended**: 2026-12-12
