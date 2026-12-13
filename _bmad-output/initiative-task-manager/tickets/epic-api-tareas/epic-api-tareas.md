---
type: epic
title: "E02 · API de tareas"
parent: initiative-task-manager
covers: [CAP-3, CAP-4, CAP-5]
okrs: [OKR-1, OKR-3, OKR-4]
invariants: [INV-1, INV-2, INV-4, INV-5, INV-6, INV-7, INV-10]
sources: [_bmad-output/initiative-task-manager/prd-task-manager/prd-task-manager.md]
companions: [_bmad-output/initiative-task-manager/arch-spine-task-manager/arch-spine-task-manager.md]
after: [epic-persistencia]
refined: true
status: done
risk: medium
---

# E02 · API de tareas

## Description

El servicio Go expone `/tasks` (listar, crear, alternar completada, eliminar) sobre los repositorios de E03 y lo documenta en `oas/openapi.yaml`.

## Outcome

Con `X-User-Id`, un cliente recorre UJ-2 y los rechazos de UJ-3 contra el servicio Go.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | Recorridos UJ-1..3 | 0 de 3 | 3 de 3 local | 3 de 3 Cloud Run | + colección | Prueba manual | todas |
| OKR-3 | Errores con test | 0 de 6 | 6 de 6 unitario | + integración | + colección | go test / npm test | todas |
| OKR-4 | p95 GET /tasks | sin desplegar | < 1 s | < 500 ms | < 200 ms | Cloud Run / curl -w | todas |

## Requirements

- **E02-REQ-01 (OKR-1, OKR-4) — Listar:** WHEN llega `GET /tasks`, el servicio shall devolver `{ items, nextCursor }` del usuario, más nuevas primero.
- **E02-REQ-02 — Límite:** IF `limit` está fuera de 1–50, THEN el servicio shall responder 400; sin `limit` usa 10.
- **E02-REQ-03 — Cursor inválido:** IF el cursor es ilegible, THEN el servicio shall responder 400 `INVALID_CURSOR`.
- **E02-REQ-04 — Crear:** WHEN llega `POST /tasks` válido, el servicio shall responder 201 con la tarea, `completada: false` y `creadoEn` ISO 8601 UTC.
- **E02-REQ-05 — Validar:** IF `titulo` recortado no mide 1–100 o `descripcion` supera 500, THEN el servicio shall responder 400.
- **E02-REQ-06 — Alternar:** WHEN llega `PATCH /tasks/{id}` con `completada`, el servicio shall guardar ese valor y devolver la tarea.
- **E02-REQ-07 — Eliminar:** WHEN el dueño pide `DELETE /tasks/{id}`, el servicio shall marcarla eliminada y responder 204.
- **E02-REQ-08 (OKR-3) — 404:** IF la tarea no existe, THEN el servicio shall responder 404.
- **E02-REQ-09 (OKR-3) — 403:** IF la tarea es de otro usuario, eliminada o no, THEN el servicio shall responder 403.
- **E02-REQ-10 (OKR-3) — 410:** IF la tarea es propia y está eliminada, THEN el servicio shall responder 410 "La tarea ha sido eliminada".
- **E02-REQ-11 — Contrato:** `oas/openapi.yaml` shall documentar `/tasks` con sus respuestas y la forma de error de AD-3.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **1** (Neo) | API `/tasks` completa en Go + OAS | E02-REQ-01..11 | INV-1, INV-2, INV-4, INV-5, INV-6, INV-7, INV-10 | OKR-1, OKR-3, OKR-4 |

## Done when

- Tests table-driven cubren 400, 403, 404 y 410 con el repositorio simulado y pasan.
- UJ-2 pasa contra el servicio Go local con el emulador.

## Boundaries

- Non-goal: autenticación y usuarios (E01); despliegue (E04).

## References

- parent — _bmad-output/initiative-task-manager/initiative-task-manager.md, section Capabilities
- architecture — _bmad-output/initiative-task-manager/arch-spine-task-manager/arch-spine-task-manager.md (AD-3, AD-4, AD-7, AD-8, AD-9)
