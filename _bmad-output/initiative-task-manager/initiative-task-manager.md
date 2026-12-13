---
type: initiative
title: "Task Manager – Examen Gapsi"
parent: none
okrs: [OKR-1, OKR-2, OKR-3, OKR-4]
sources:
  - _bmad-output/initiative-task-manager/prd-task-manager/prd-task-manager.md
companions:
  - _bmad-output/initiative-task-manager/prd-task-manager/prd-task-manager.md
  - _bmad-output/initiative-task-manager/arch-spine-task-manager/arch-spine-task-manager.md
risk: medium
---

# Task Manager – Examen Gapsi

## Description

Backend del Task Manager del examen Gapsi: gateway Node público, servicio Go privado y Firestore, verificable de punta a punta por el evaluador ([PRD](prd-task-manager/prd-task-manager.md), [arquitectura](arch-spine-task-manager/arch-spine-task-manager.md)).

## Outcome

El evaluador de Gapsi recorre login, CRUD, paginación y rechazos contra la URL desplegada y en local con solo el README.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Children |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | Recorridos UJ-1, UJ-2, UJ-3 completados | 0 de 3 | 3 de 3 en local | 3 de 3 en Cloud Run | + colección Postman/SoapUI | Prueba manual con README y colección | E01, E02, E03, E04 |
| OKR-2 | Minutos de clonar a backend respondiendo en local | sin README | ≤ 30 | ≤ 15 | ≤ 5 (un comando) | Cronómetro en clon limpio | E04 |
| OKR-3 | Errores 400/401/403/404/409/410 con test | 0 de 6 | 6 de 6 unitario | + integración con emulador | + en la colección | `go test ./...`, `npm test` | E01, E02 |
| OKR-4 | p95 de `GET /tasks` (10 tareas) en Cloud Run | sin desplegar | < 1 s | < 500 ms | < 200 ms | Cloud Run Metrics o 20 `curl -w` | E02, E03, E04 |

## Capabilities

| ID | Capability / Workstream | Owning Children | OKRs Moved |
| --- | --- | --- | --- |
| CAP-1 | Autenticación con Google y `POST /login` | E01 | OKR-1, OKR-3 |
| CAP-2 | Registro de usuarios (`POST /register` y automático) | E01, E03 | OKR-1, OKR-3 |
| CAP-3 | Listado paginado por cursor | E02, E03 | OKR-1, OKR-4 |
| CAP-4 | Crear, completar/desmarcar y borrado lógico | E02, E03 | OKR-1, OKR-3 |
| CAP-5 | Contrato `oas/openapi.yaml` | E02 | OKR-1 |
| CAP-6 | Despliegue en Cloud Run + README local | E04 | OKR-1, OKR-2, OKR-4 |

## Invariants

- **INV-1 — Solo tareas propias:** El backend shall leer y modificar solo las tareas del usuario autenticado.
- **INV-2 — Solo el dueño elimina:** IF un usuario que no es el dueño pide eliminar una tarea, THEN el backend shall responder 403.
- **INV-3 — Sin token no hay acceso:** IF una petición llega sin ID token válido, THEN el gateway shall responder 401 sin llamar al backend.
- **INV-4 — Identidad de confianza:** El backend shall tomar la identidad solo del header `X-User-Id` que pone el gateway.
- **INV-5 — IDs del sistema:** El sistema shall generar el id de cada tarea.
- **INV-6 — Paginación por cursor:** El backend shall paginar con cursor (`startAfter` + `limit`), nunca con offset.
- **INV-7 — Sin borrado físico:** El backend shall marcar las tareas eliminadas con `eliminada = true` sin borrar el documento.
- **INV-8 — Sin secretos en el repo:** El repositorio shall no contener secretos ni el Client ID.
- **INV-9 — Header del cliente descartado:** IF el cliente envía `X-User-Id`, THEN el gateway shall descartarlo.
- **INV-10 — ID del cliente ignorado:** IF el cliente envía un id al crear una tarea, THEN el backend shall ignorarlo.

## Done when

- UJ-1, UJ-2 y UJ-3 pasan contra la URL de Cloud Run (OKR-1 Good).
- Un clon limpio responde en local en ≤ 15 min siguiendo el README (OKR-2 Good).
- Los 6 códigos de error tienen test unitario e integración contra el emulador (OKR-3 Good).
- p95 de `GET /tasks` < 500 ms en Cloud Run (OKR-4 Good).

## Boundaries

- Non-goal: el frontend (Spec Kit, Trinity), roles de admin, login no Google, borrado físico.
- Non-goal: editar, restaurar, filtros y compartir tareas (fases futuras). GraphQL ya no es non-goal: **hecho** (OQ-5 resuelto, `/graphql` en el gateway orquesta al servicio Go).
- Touch point: Firebase Hosting como origen CORS; owner: Trinity.

## References

- prd — _bmad-output/initiative-task-manager/prd-task-manager/prd-task-manager.md, section Epic map
- architecture — _bmad-output/initiative-task-manager/arch-spine-task-manager/arch-spine-task-manager.md, section Invariants and decisions

## Notes

- Decision: 2026-12-12 — orden de construcción E03 → E02 → E01 → E04, adoptado del Epic map del PRD (E03 primero).
- Decision: 2026-12-12 — una historia por capa de dueño cuando Tank y Neo comparten épica (E03), porque los agentes no escriben fuera de su carpeta.
