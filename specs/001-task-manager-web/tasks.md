---
description: "Tareas de implementación del Task Manager web"
---

# Tasks: Task Manager web

**Input**: documentos de diseño en `specs/001-task-manager-web/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui-contracts.md

**Tests**: la spec no pide TDD. Solo se agregan pruebas livianas de las utilidades puras con
`node --test` (sin dependencias nuevas), en la fase final.

**Organization**: tareas agrupadas por historia de usuario. Rutas relativas a la raíz del repo.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: historia de la spec (US1…US6)

## Phase 1: Setup

- [X] T001 Verificar `.env.example` con `VITE_GOOGLE_CLIENT_ID=` vacío y `VITE_API_URL=http://localhost:8080`, y que `.env` esté ignorado por git, en sources/frontend/.env.example y sources/frontend/.gitignore
- [X] T002 [P] Poner `lang="es"`, título "Task Manager" y crear las carpetas `pages/`, `services/`, `utils/` en sources/frontend/index.html y sources/frontend/src/
- [X] T003 [P] Definir tema base y keyframes sutiles (`fade-in`, `slide-down`) con Tailwind v4 en sources/frontend/src/index.css
- [X] T004 [P] Declarar tipos de `import.meta.env` (`VITE_GOOGLE_CLIENT_ID`, `VITE_API_URL`) y del global `google` de GIS en sources/frontend/src/vite-env.d.ts

## Phase 2: Foundational (bloquea todas las historias)

- [X] T005 Definir `User`, `Task`, `TaskPage`, `CreateTaskInput` y `ApiError` según data-model.md (`User.*`, `Task.*`, `TaskPage.nextCursor`, `ApiError.code`) en sources/frontend/src/types.ts
- [X] T006 [P] Leer y validar la configuración `VITE_*` (research R11), exportar `config` y `missingConfig` en sources/frontend/src/services/config.ts
- [X] T007 Implementar la Facade `taskService` (`setToken`, `setUnauthorizedHandler`, `login`, `listTasks`, `createTask`, `toggleTask`, `deleteTask`) con `fetch` nativo, `Authorization: Bearer` y normalización a `ApiError` (research R4, R5; contracts/ui-contracts.md) en sources/frontend/src/services/taskService.ts
- [X] T008 [P] Crear átomos `Button`, `Input`, `TextArea`, `Checkbox`, `Icon`, `Avatar`, `Spinner` con Tailwind y transiciones en sources/frontend/src/components/atoms/
- [X] T009 [P] Crear `useToasts` y la molécula `Toast` más el organismo `ToastStack` (avisos no bloqueantes, cierre a los 5 s) en sources/frontend/src/hooks/useToasts.ts, sources/frontend/src/components/molecules/Toast.tsx y sources/frontend/src/components/organisms/ToastStack.tsx

**Checkpoint**: base lista; las historias pueden empezar.

## Phase 3: User Story 1 - Iniciar sesión con Google (P1) 🎯 MVP

**Goal**: solo usuarios autenticados ven la app; header con nombre, correo y cerrar sesión.

**Independent Test**: escenarios 1–4 y 13 de quickstart.md.

- [X] T010 [P] [US1] Envolver Google Identity Services (carga del script, `initialize`, `renderButton`, `disableAutoSelect`) según research R1 en sources/frontend/src/services/googleIdentity.ts
- [X] T011 [P] [US1] Guardar, leer y borrar la sesión en `sessionStorage` y descartar tokens vencidos por `exp` (data-model.md `Session.token`, `Session.expiresAt`; research R3) en sources/frontend/src/services/session.ts
- [X] T012 [US1] Implementar el Provider `AuthContext` (`user`, `status`, `notice`, `signIn`, `signOut`, registro del handler de 401) con `// PATTERN: Provider` en sources/frontend/src/context/AuthContext.tsx
- [X] T013 [P] [US1] Crear la molécula `UserBadge` (avatar, `User.nombre`, `User.email` de data-model.md) en sources/frontend/src/components/molecules/UserBadge.tsx
- [X] T014 [US1] Crear el organismo `Header` con `UserBadge` y botón "Cerrar sesión" en sources/frontend/src/components/organisms/Header.tsx
- [X] T015 [US1] Crear el template `AppLayout` (header fijo + contenido centrado) en sources/frontend/src/components/templates/AppLayout.tsx
- [X] T016 [US1] Crear `LoginPage` con botón GIS, estado de carga, aviso de `notice` y aviso de configuración incompleta en sources/frontend/src/pages/LoginPage.tsx
- [X] T017 [US1] Conectar `AuthProvider` en sources/frontend/src/main.tsx y la decisión login/tareas en sources/frontend/src/App.tsx

## Phase 4: User Story 2 - Ver mis tareas con scroll infinito (P1)

**Goal**: lista propia, más nuevas primero, páginas de 10 por cursor.

**Independent Test**: escenarios 7 y 12 de quickstart.md; formato `dd-mmm-yy`, `hh:mm` e id corto.

- [X] T018 [P] [US2] Implementar `formatDate` (`dd-mmm-yy`, meses en español fijos), `formatTime` (`hh:mm` 24 h) y `shortId` desde `Task.creadoEn` y `Task.id` de data-model.md (research R7) en sources/frontend/src/utils/formatDate.ts, sources/frontend/src/utils/formatTime.ts y sources/frontend/src/utils/shortId.ts
- [X] T019 [US2] Implementar el Custom Hook `useInfiniteTasks` (cursor `TaskPage.nextCursor`, `IntersectionObserver`, dedupe por id, `retry`, `prepend`, `replace`, `remove`, reinicio ante `INVALID_CURSOR`) con `// PATTERN: Custom Hook` en sources/frontend/src/hooks/useInfiniteTasks.ts
- [X] T020 [US2] Crear la molécula `TaskItem` (id corto con `title`, `Task.titulo`, `Task.descripcion` oculta si vacía, fecha, hora, `line-through` si `Task.completada`) en sources/frontend/src/components/molecules/TaskItem.tsx
- [X] T021 [US2] Crear el organismo `TaskList` (lista animada, centinela, spinner, vacío, "No hay más tareas", reintentar) en sources/frontend/src/components/organisms/TaskList.tsx
- [X] T022 [US2] Crear `TasksPage` con `AppLayout`, `useInfiniteTasks`, `TaskList` y `ToastStack` en sources/frontend/src/pages/TasksPage.tsx

## Phase 5: User Story 3 - Crear una tarea (P2)

**Goal**: crear con título 1–100 y descripción ≤ 500; aparece arriba.

**Independent Test**: escenarios 5 y 6 de quickstart.md.

- [X] T023 [US3] Crear la molécula `TaskForm` con validación de `CreateTaskInput.titulo` y `CreateTaskInput.descripcion` (data-model.md), contadores, botón deshabilitado durante el envío y error 400 junto al formulario en sources/frontend/src/components/molecules/TaskForm.tsx
- [X] T024 [US3] Conectar `TaskForm` con `taskService.createTask` y `prepend` en sources/frontend/src/pages/TasksPage.tsx

## Phase 6: User Story 4 - Completar y descompletar (P2)

**Goal**: tachado inmediato y persistente; revertir si falla.

**Independent Test**: escenario 8 de quickstart.md.

- [X] T025 [US4] Agregar el checkbox y el estado `busy` a `TaskItem` en sources/frontend/src/components/molecules/TaskItem.tsx
- [X] T026 [US4] Implementar el cambio optimista de `Task.completada` con reversión ante error (research R8) en sources/frontend/src/pages/TasksPage.tsx

## Phase 7: User Story 5 - Eliminar con confirmación (P3)

**Goal**: confirmar antes de eliminar; la tarea desaparece.

**Independent Test**: escenario 9 de quickstart.md.

- [X] T027 [P] [US5] Crear el organismo `ConfirmDialog` sobre `<dialog>` con transición (research R9) en sources/frontend/src/components/organisms/ConfirmDialog.tsx
- [X] T028 [US5] Agregar el botón eliminar a `TaskItem` y el flujo confirmar → `taskService.deleteTask` → `remove` en sources/frontend/src/components/molecules/TaskItem.tsx y sources/frontend/src/pages/TasksPage.tsx

## Phase 8: User Story 6 - Entender los errores (P2)

**Goal**: 401 al login; 403/404/410/400/5xx con aviso y reacción definida.

**Independent Test**: escenarios 10–12 de quickstart.md.

- [X] T029 [US6] Centralizar la reacción por `ApiError.code` (tabla de data-model.md): quitar la tarea ante 404/410, avisos con el mensaje de la API y genérico ante 5xx/red, en sources/frontend/src/pages/TasksPage.tsx
- [X] T030 [US6] Verificar que el 401 de cualquier llamada cierra la sesión con aviso desde `AuthContext` en sources/frontend/src/context/AuthContext.tsx

## Phase 9: Polish & Cross-Cutting

- [X] T031 [P] Pruebas livianas de `formatDate`, `formatTime` y `shortId` con `node --test` y script `test` en sources/frontend/tests/utils.test.ts y sources/frontend/package.json
- [X] T032 Revisar marcas `// PATTERN:` (Provider, Custom Hook, Facade), que no haya `fetch` fuera de `taskService` y comentarios breves en sources/frontend/src/
- [X] T033 Correr `npm run lint && npm run build` en verde en sources/frontend/
- [X] T034 Levantar `npm run dev`, comprobar que la pantalla de login renderiza (escenarios 1–2 de quickstart.md) y detener el servidor en sources/frontend/

## Dependencies & Execution Order

- Setup (T001–T004) → Foundational (T005–T009) → historias.
- US1 (T010–T017) es el MVP y la puerta de la app; US2 depende de US1 (la lista vive en la app
  autenticada).
- US3, US4, US5 y US6 dependen de US2 (`TasksPage` y `TaskItem`); entre ellas tocan
  `TasksPage.tsx` y `TaskItem.tsx`, así que van en secuencia US3 → US4 → US5 → US6.
- Polish al final.

## Parallel Example

```text
Foundational: T006, T008 y T009 a la vez (archivos distintos) tras T005.
US1: T010, T011 y T013 a la vez; luego T012 → T014 → T015 → T016 → T017.
US2: T018 en paralelo con T019.
```

## Implementation Strategy

1. MVP: Setup + Foundational + US1 (login y header) → validar escenarios 1–4.
2. US2 (listado) → demo de lectura.
3. US3 → US4 → US5 → US6, validando cada historia con su escenario de quickstart.
4. Polish: pruebas livianas, lint, build y comprobación en `npm run dev`.
