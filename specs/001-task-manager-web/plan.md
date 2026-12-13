# Implementation Plan: Task Manager web

**Branch**: `main` (carpeta `001-task-manager-web`) | **Date**: 2026-12-12 | **Spec**: [spec.md](./spec.md)

## Summary

SPA en `sources/frontend` que autentica con Google Identity Services, confirma el ingreso con
`POST /login` del gateway y muestra las tareas del usuario con scroll infinito por cursor; permite
crear, completar/descompletar y eliminar con confirmación, y traduce los errores AD-3 a avisos.
El acceso a la API pasa solo por la fachada `taskService`, la sesión vive en el provider
`AuthContext` (persistida en `sessionStorage`) y la paginación en el hook `useInfiniteTasks`.
Decisiones en [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript ~7.0 sobre React 19.3

**Primary Dependencies**: Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), Font Awesome 7
(`@fortawesome/react-fontawesome`, `free-solid-svg-icons`), Google Identity Services (script
externo, sin paquete npm). Sin dependencias nuevas.

**Storage**: `sessionStorage` solo para la sesión (token + usuario); los datos viven en la API.

**Testing**: `npm run lint` (oxlint) y `npm run build` (`tsc -b` + Vite); escenarios manuales de
[quickstart.md](./quickstart.md). Sin runner de tests en esta feature (research R10).

**Target Platform**: navegadores modernos de escritorio y móvil; Firebase Hosting en producción.

**Project Type**: aplicación web (frontend SPA que consume el gateway).

**Performance Goals**: tarea creada visible < 1 s; marcar refleja < 1 s (optimista); páginas de
10 precargadas 200 px antes del final.

**Constraints**: sin `fetch` fuera de `taskService`; configuración solo `VITE_*`; textos en
español; `line-through` en completadas; fecha `dd-mmm-yy` y hora `hh:mm` desde `creadoEn`.

**Scale/Scope**: 2 páginas (login, tareas), ~15 componentes, 1 usuario por sesión, cientos de
tareas por usuario.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cómo lo cumple el plan | Estado |
|---|---|---|
| I. Atomic Design | Estructura `atoms/molecules/organisms/templates/pages`; lógica en `context/`, `hooks/`, `services/` | ✅ |
| II. Patrones marcados | `AuthContext` (Provider), `useInfiniteTasks` (Custom Hook), `taskService` (Facade), con `// PATTERN:`; ningún componente usa `fetch` | ✅ |
| III. Sin secretos, `VITE_*` | `services/config.ts` lee `VITE_GOOGLE_CLIENT_ID` y `VITE_API_URL`; `.env` no se crea ni commitea; aviso si falta config | ✅ |
| IV. Lint y build en verde | Tarea final obligatoria `npm run lint && npm run build` | ✅ |
| V. Dominio en español | Tipos `Task`/`User` con los nombres del contrato; meses en español | ✅ |
| VI. Cursor + IntersectionObserver | `useInfiniteTasks` con `nextCursor` y centinela observado | ✅ |
| VII. Comentarios breves | Regla en tareas; comentarios solo en patrones y decisiones | ✅ |

**Resultado inicial**: PASA, sin violaciones. **Re-check tras Fase 1**: PASA; el diseño
(`data-model.md`, `contracts/ui-contracts.md`) no introduce excepciones.

## Project Structure

### Documentation (this feature)

```text
specs/001-task-manager-web/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/ui-contracts.md
├── checklists/requirements.md
└── tasks.md              # lo crea /speckit-tasks
```

### Source Code (repository root)

```text
sources/frontend/
├── .env.example                     # VITE_GOOGLE_CLIENT_ID=, VITE_API_URL=http://localhost:8080
├── index.html
└── src/
    ├── main.tsx                     # monta <AuthProvider><App/></AuthProvider>
    ├── App.tsx                      # sin sesión → LoginPage; con sesión → TasksPage
    ├── index.css                    # Tailwind v4 + keyframes sutiles
    ├── types.ts                     # User, Task, TaskPage, ApiError
    ├── components/
    │   ├── atoms/        Button, Input, TextArea, Checkbox, Icon, Avatar, Spinner
    │   ├── molecules/    TaskItem, TaskForm, UserBadge, Toast
    │   ├── organisms/    Header, TaskList, ConfirmDialog, ToastStack
    │   └── templates/    AppLayout
    ├── pages/            LoginPage, TasksPage
    ├── context/          AuthContext (Provider)
    ├── hooks/            useInfiniteTasks (Custom Hook), useToasts
    ├── services/         taskService (Facade), googleIdentity, config, session
    └── utils/            formatDate, formatTime, shortId
```

**Structure Decision**: proyecto web único en `sources/frontend` (el backend y el gateway son
proyectos aparte, fuera del territorio de Trinity). Se respeta el árbol de la guía de Trinity y
se agregan `ConfirmDialog`, `Toast`/`ToastStack`, `useToasts`, `googleIdentity`, `config` y
`session` como piezas de soporte.

## Flujo principal

1. `App` verifica configuración (`config`). Si falta, `LoginPage` muestra el aviso.
2. `LoginPage` renderiza el botón GIS; el callback llama `AuthContext.signIn(credential)`.
3. `signIn` → `taskService.setToken` + `taskService.login` → guarda sesión → `TasksPage`.
4. `TasksPage` usa `useInfiniteTasks` y `useToasts`; `TaskForm` → `createTask` → `prepend`.
5. `TaskItem` → `toggleTask` optimista / `ConfirmDialog` → `deleteTask` → `remove`.
6. Cualquier 401 → handler de `taskService` → `signOut` con aviso.

## Complexity Tracking

Sin violaciones de la constitución; no aplica.
