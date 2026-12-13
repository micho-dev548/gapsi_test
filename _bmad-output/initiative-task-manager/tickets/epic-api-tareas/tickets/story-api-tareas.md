---
id: 1
type: story
title: "API de tareas en el servicio Go"
parent: epic-api-tareas
covers: [E02-REQ-01, E02-REQ-02, E02-REQ-03, E02-REQ-04, E02-REQ-05, E02-REQ-06, E02-REQ-07, E02-REQ-08, E02-REQ-09, E02-REQ-10, E02-REQ-11]
okrs: [OKR-1, OKR-3, OKR-4]
invariants: [INV-1, INV-2, INV-4, INV-5, INV-6, INV-7, INV-10]
context: [_bmad-output/initiative-task-manager/arch-spine-task-manager/arch-spine-task-manager.md, sources/backend/AGENTS.md, ia/agents/neo.md]
after: ["1.2"]
refined: true
hitl: false
risk: medium
status: done
assignee: Neo
---

# API de tareas en el servicio Go

## Description

Dueño: **Neo**. Factory `NewTask`, casos de uso List/Create/Toggle/Delete, handlers Gin que leen `X-User-Id` y mapean errores a AD-3, y `oas/openapi.yaml` para `/tasks`.

## Requirements

- Cubre E02-REQ-01 a E02-REQ-11 tal como están en la [épica](../epic-api-tareas.md#requirements).
- **Orden de decisión (AD-7):** el caso de uso shall evaluar no existe → 404, otro dueño → 403, eliminada → 410.
- **Sin identidad:** IF falta `X-User-Id`, THEN el servicio shall responder 401 `UNAUTHORIZED`.
- **Id del cliente:** IF el body de `POST /tasks` trae `id`, THEN el servicio shall ignorarlo (INV-10).

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-2`, `INV-4`, `INV-5`, `INV-6`, `INV-7`, `INV-10`
- Patrones: Factory (`NewTask`) y Repository, marcados con `// PATTERN:`.
- Must not change: firmas de los repositorios de E03 salvo acuerdo.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-01 | `GET /tasks?limit=10` | 200, 10 items, `nextCursor` | Test table-driven + curl |
| E02-REQ-02 | `limit=0` / `limit=51` | 400 `VALIDATION_ERROR` | Test table-driven |
| E02-REQ-03 | `cursor=zzz` | 400 `INVALID_CURSOR` | Test table-driven |
| E02-REQ-04/05 | `titulo` "  " o de 101 | 400 | Test table-driven |
| E02-REQ-06 | `PATCH {completada:true}` y luego `false` | 200 con el valor | Test table-driven |
| E02-REQ-07 | `DELETE` propia | 204; ya no sale en el listado | Test table-driven |
| E02-REQ-08/09/10 | Id inexistente / ajeno / propio eliminado | 404 / 403 / 410 con mensaje | Test table-driven |
| E02-REQ-11 | `oas/openapi.yaml` | Rutas, esquemas y errores documentados | Revisión |

Verify: `go vet ./... && go test ./...` pasa y el recorrido con curl de UJ-2 funciona contra el emulador.

## References

- parent — _bmad-output/initiative-task-manager/tickets/epic-api-tareas/epic-api-tareas.md, section Requirements
- architecture — _bmad-output/initiative-task-manager/arch-spine-task-manager/arch-spine-task-manager.md (AD-3, AD-4, AD-7, AD-8, AD-9, Consistency conventions)

## Implementation notes (Neo, 2026-12-12)

- Dominio: Factory `NewTask(userID, titulo, descripcion)` marcada `// PATTERN: Factory`; recorta ambos campos, cuenta runas (titulo 1–100, descripcion ≤ 500), deja `completada=false`, `eliminada=false`, sin id y `creadoEn` = ahora UTC en ms. Errores nuevos `ErrForbidden`, `ErrTaskDeleted`, `ErrValidation` y `ValidationError` (mensaje + `errors.Is(err, ErrValidation)`).
- Casos de uso (`internal/app/tasks.go`, `TaskUseCases`): `ListTasks` (limit 1–50; el default 10 lo aplica el handler si no llega `limit`), `CreateTask`, `ToggleTask` (fija el valor enviado), `DeleteTask`. Orden AD-7 en `ownedTask`: 404 → 403 → 410 (ajena y eliminada da 403).
- HTTP (`internal/adapters/http`): grupo `/tasks` con middleware `requireUserID` (401 `UNAUTHORIZED`); `writeDomainError` mapea a `VALIDATION_ERROR`/`INVALID_CURSOR` 400, `NOT_FOUND` 404, `FORBIDDEN` 403, `TASK_DELETED` 410 ("La tarea ha sido eliminada") y `INTERNAL_ERROR` 500 sin detalle. `NoRoute` también usa AD-3. `POST` responde 201 con `Location`; `DELETE` 204 sin cuerpo; campos extra del body (`id`, `userId`, `completada`) se ignoran.
- `cmd/api/main.go`: cliente Firestore (`GCP_PROJECT_ID`, emulador por `FIRESTORE_EMULATOR_HOST`) → `FirestoreTaskRepository` → `TaskUseCases` → router; `/health` y godotenv se mantienen.
- Mock en memoria `internal/ports/mocks` (mismas reglas que el adaptador) usado por los tests de casos de uso y de handlers.
- OAS: `oas/openapi.yaml` (3.1) con `GET/POST /tasks`, `PATCH/DELETE /tasks/{id}`, esquemas `Task`, `TaskPage`, `Error` y ejemplos; se agregó `INTERNAL_ERROR` al enum de códigos.
- Verificado: `go vet` + `go test -count=1` en verde sin env y con el emulador; recorrido con curl contra el emulador con seed (2 páginas 10+9, crear, alternar, eliminar, 410, 403 con `seed-user-2`, 404, 401, 400).
- Pendiente (fuera de alcance): `EnsureUser`, `/login`, `/register` y el gateway (historia 3.1); logs en JSON (hoy `gin.Logger`).
- **Cerrada (2026-12-12):** `EnsureUser`, `/login`, `/register` y gateway entregados en la historia 3.1; API desplegada en Cloud Run y recorrida con newman (historia 4.1).

