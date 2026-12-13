---
type: epic
title: "E03 · Persistencia en Firestore"
parent: initiative-task-manager
covers: [CAP-2, CAP-3, CAP-4]
okrs: [OKR-1, OKR-4]
invariants: [INV-1, INV-5, INV-6, INV-7]
sources: [_bmad-output/initiative-task-manager/prd-task-manager/prd-task-manager.md]
companions: [_bmad-output/initiative-task-manager/arch-spine-task-manager/arch-spine-task-manager.md]
after: []
refined: true
status: done
risk: medium
---

# E03 · Persistencia en Firestore

## Description

Tank deja Firestore listo (índices, reglas, seed) y Neo implementa los repositorios de `tasks` y `users` contra el emulador.

## Outcome

Neo lista tareas paginadas por cursor contra el emulador con ~30 tareas de prueba.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | Recorridos UJ-1..3 | 0 de 3 | 3 de 3 local | 3 de 3 Cloud Run | + colección | Prueba manual | todas |
| OKR-4 | p95 GET /tasks | sin desplegar | < 1 s | < 500 ms | < 200 ms | Cloud Run / curl -w | todas |

## Requirements

- **E03-REQ-01 — Índice del listado:** El esquema shall declarar el índice compuesto de `tasks` `userId ASC, eliminada ASC, creadoEn DESC`.
- **E03-REQ-02 — Reglas cerradas:** Las reglas de Firestore shall denegar toda lectura y escritura de clientes.
- **E03-REQ-03 (OKR-1) — Seed:** WHEN se ejecuta el seed, el emulador shall contener ~30 tareas de dos usuarios de prueba, una eliminada.
- **E03-REQ-04 — Crear con id del sistema:** WHEN se guarda una tarea, el repositorio shall generar el id con `NewDoc()` y guardar `creadoEn`.
- **E03-REQ-05 (OKR-4) — Listado por cursor:** WHEN se lista, el repositorio shall filtrar `userId` y `eliminada == false`, ordenar `creadoEn desc` y aplicar `startAfter` + `limit`.
- **E03-REQ-06 — Cursor opaco:** El repositorio shall devolver `nextCursor` como base64url del id del último documento, o `null` en la última página.
- **E03-REQ-07 — Lectura por id sin filtro:** WHEN se busca una tarea por id, el repositorio shall devolverla con `userId` y `eliminada` sin filtrar por usuario.
- **E03-REQ-08 — Borrado lógico:** WHEN se elimina una tarea, el repositorio shall poner `eliminada = true` sin borrar el documento.
- **E03-REQ-09 — Usuario idempotente:** WHEN se crea un usuario existente, el repositorio shall devolver "ya existe" sin sobrescribirlo.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **1** (Tank) | Firestore listo: índice, reglas, seed, scripts-db | E03-REQ-01..03 | INV-7, INV-8 | OKR-1, OKR-4 |
| **2** (Neo) | Repositorios Firestore probados contra el emulador | E03-REQ-04..09 | INV-1, INV-5, INV-6, INV-7 | OKR-1, OKR-4 |

## Done when

- Los tests de integración de los repositorios pasan contra el emulador con el seed cargado.
- `firestore.indexes.json` declara el índice de E03-REQ-01.

## Boundaries

- Non-goal: casos de uso y HTTP (E02); usuarios por HTTP (E01).

## References

- parent — _bmad-output/initiative-task-manager/initiative-task-manager.md, section Capabilities
- architecture — _bmad-output/initiative-task-manager/arch-spine-task-manager/arch-spine-task-manager.md (AD-4, AD-6, AD-7, AD-8, AD-10)
