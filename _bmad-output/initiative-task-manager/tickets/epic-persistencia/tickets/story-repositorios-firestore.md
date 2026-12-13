---
id: 2
type: story
title: "Repositorios Firestore de tareas y usuarios"
parent: epic-persistencia
covers: [E03-REQ-04, E03-REQ-05, E03-REQ-06, E03-REQ-07, E03-REQ-08, E03-REQ-09]
okrs: [OKR-1, OKR-3, OKR-4]
invariants: [INV-1, INV-5, INV-6, INV-7]
context: [_bmad-output/initiative-task-manager/arch-spine-task-manager/arch-spine-task-manager.md, sources/backend/AGENTS.md, ia/agents/neo.md]
after: [1]
refined: true
hitl: false
risk: medium
status: done
assignee: Neo
---

# Repositorios Firestore de tareas y usuarios

## Description

Dueño: **Neo**. Define el dominio (`Task`, `User`, errores), los puertos `TaskRepository` y `UserRepository` y sus adaptadores Firestore, probados contra el emulador.

## Requirements

- **E03-REQ-04 — Crear con id del sistema:** WHEN se guarda una tarea, `FirestoreTaskRepository` shall generar el id con `NewDoc()` y guardar `creadoEn`.
- **E03-REQ-05 (OKR-4) — Listado por cursor:** WHEN se lista, el repositorio shall filtrar `userId` y `eliminada == false`, ordenar `creadoEn desc` y aplicar `startAfter` + `limit`.
- **E03-REQ-06 — Cursor opaco:** El repositorio shall devolver `nextCursor` como base64url del id del último documento, o `null` en la última página.
- **E03-REQ-06b — Cursor inválido:** IF el cursor no decodifica o no existe, THEN el repositorio shall devolver el error de dominio `ErrInvalidCursor`.
- **E03-REQ-07 — Lectura por id sin filtro:** WHEN se busca por id, el repositorio shall devolver la tarea con `userId` y `eliminada`, o `ErrNotFound`.
- **E03-REQ-08 — Borrado lógico:** WHEN se elimina, el repositorio shall poner `eliminada = true` sin borrar el documento.
- **E03-REQ-09 — Usuario idempotente:** WHEN se crea un usuario con id = `sub` existente, `FirestoreUserRepository` shall devolver `ErrAlreadyExists` sin sobrescribirlo.

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-5`, `INV-6`, `INV-7`
- Patrón: Repository marcado con `// PATTERN: Repository — <motivo>`.
- Must not change: `/health` y el router existente.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-04 | Crear tarea con id del cliente | Id distinto generado por Firestore | Test de integración |
| E03-REQ-05/06 | 25 tareas, limit 10 | 3 páginas 10/10/5, la última con `nextCursor` null, sin eliminadas | Test de integración |
| E03-REQ-06b | Cursor `zzz` | `ErrInvalidCursor` | Test de integración |
| E03-REQ-07 | Id de otro usuario | Tarea devuelta con su `userId` | Test de integración |
| E03-REQ-08 | Eliminar | Doc existe con `eliminada: true` | Test de integración |
| E03-REQ-09 | Crear usuario dos veces | Segunda vez `ErrAlreadyExists` | Test de integración |

Verify: `FIRESTORE_EMULATOR_HOST=localhost:8085 go test ./...` pasa en `sources/backend`.

## References

- parent — _bmad-output/initiative-task-manager/tickets/epic-persistencia/epic-persistencia.md, section Requirements
- architecture — _bmad-output/initiative-task-manager/arch-spine-task-manager/arch-spine-task-manager.md (AD-4, AD-6, AD-7, AD-8, AD-9, AD-10)

## Implementation notes (Neo, 2026-12-12)

- Dominio: `Task`, `User`, `Page[T]` (`NextCursor *string`, nil en la última página) y errores `ErrNotFound`, `ErrAlreadyExists`, `ErrInvalidCursor`.
- Puertos (`internal/ports/repositories.go`): `TaskRepository` (`Create` devuelve la tarea guardada con id de `NewDoc`; `FindByID` sin filtro; `List(ctx, userID, cursor, limit)`; `SetCompletada`; `MarkDeleted`) y `UserRepository` (`Create`, `Get`, `UpdateUltimoAcceso`, que no crea).
- Adaptadores en `internal/adapters/firestore` con `cloud.google.com/go/firestore` v1.29.2, marcados `// PATTERN: Repository`.
- `List` pide `limit+1` para saber si hay otra página; `nextCursor` = base64url sin relleno del id del último item. Cursor ilegible, inexistente o de otro usuario → `ErrInvalidCursor`.
- `creadoEn` se trunca a milisegundos en UTC; si llega en cero se usa la hora actual.
- Tests: unitarios del cursor + integración contra el emulador (se saltan sin `FIRESTORE_EMULATOR_HOST`), userIds únicos `test-<test>-<nanos>`.
- Verificado: `go vet ./... && go test ./...` en verde con y sin emulador.
- Pendiente (fuera de alcance): cablear el cliente y los repositorios en `cmd/api/main.go` con los casos de uso de E02/E01.
- **Cerrada (2026-12-12):** repositorios cableados en `cmd/api/main.go` (historias 2.1 y 3.1) y probados contra Firestore de producción en `northamerica-south1` (historia 4.1).
