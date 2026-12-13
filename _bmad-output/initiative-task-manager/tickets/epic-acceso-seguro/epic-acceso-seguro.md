---
type: epic
title: "E01 · Acceso seguro"
parent: initiative-task-manager
covers: [CAP-1, CAP-2]
okrs: [OKR-1, OKR-3]
invariants: [INV-3, INV-4, INV-8, INV-9]
sources: [_bmad-output/initiative-task-manager/prd-task-manager/prd-task-manager.md]
companions: [_bmad-output/initiative-task-manager/arch-spine-task-manager/arch-spine-task-manager.md]
after: [epic-persistencia, epic-api-tareas]
refined: true
status: done
risk: high
---

# E01 · Acceso seguro

## Description

El gateway Node valida el ID token de Google, limpia y pone la identidad interna y reenvía al servicio Go, que registra e ingresa usuarios.

## Outcome

Solo un usuario con token de Google válido llega a sus tareas; queda registrado y con `ultimoAcceso` al día.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | Recorridos UJ-1..3 | 0 de 3 | 3 de 3 local | 3 de 3 Cloud Run | + colección | Prueba manual | todas |
| OKR-3 | Errores con test | 0 de 6 | 6 de 6 unitario | + integración | + colección | go test / npm test | todas |

## Requirements

- **E01-REQ-01 (OKR-3) — 401:** IF falta el ID token o no es válido para `GOOGLE_CLIENT_ID`, THEN el gateway shall responder 401 sin llamar al servicio Go.
- **E01-REQ-02 — Limpiar headers:** El gateway shall borrar todo header `X-User-*` que envíe el cliente.
- **E01-REQ-03 — Identidad interna:** WHEN el token es válido, el gateway shall enviar `X-User-Id`, `X-User-Email`, `X-User-Name` y `X-User-Picture` al servicio Go.
- **E01-REQ-04 — Token de servicio:** WHILE `SERVICE_AUTH` no es `false`, el proxy shall enviar un ID token de servicio con audience `TASKS_SERVICE_URL`.
- **E01-REQ-05 — CORS:** El gateway shall aceptar solo los orígenes de `ALLOWED_ORIGINS`.
- **E01-REQ-06 (OKR-1) — Login:** WHEN llega `POST /login`, el servicio shall registrar al usuario si no existe y actualizar `ultimoAcceso`.
- **E01-REQ-07 — Registro:** WHEN llega `POST /register` de un usuario nuevo, el servicio shall crearlo y responder 201.
- **E01-REQ-08 (OKR-3) — 409:** IF el usuario de `POST /register` ya existe, THEN el servicio shall responder 409 `ALREADY_REGISTERED`.
- **E01-REQ-09 — Alta automática:** WHEN un usuario no registrado llama a `/tasks`, el servicio shall registrarlo antes de atender.
- **E01-REQ-10 — Contrato:** `oas/openapi.yaml` shall documentar `/login`, `/register` y el esquema de seguridad Bearer.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **1** (Neo) | Gateway con cadena de middlewares y proxy + login/registro en Go | E01-REQ-01..10 | INV-3, INV-4, INV-8, INV-9 | OKR-1, OKR-3 |

## Done when

- `npm test` cubre 401, limpieza de headers y CORS; `go test` cubre 409 y alta automática.
- UJ-1 pasa en local con un ID token real de Google.

## Boundaries

- Non-goal: login que no sea Google; sesiones propias.
- Touch point: OAuth Client ID; owner: usuario (consola GCP).

## References

- parent — _bmad-output/initiative-task-manager/initiative-task-manager.md, section Capabilities
- architecture — _bmad-output/initiative-task-manager/arch-spine-task-manager/arch-spine-task-manager.md (AD-1, AD-2, AD-3, AD-5, AD-6, AD-10)

## Notes

- Open question: el usuario crea el OAuth Client ID en GCP para probar UJ-1 con token real; hasta entonces los tests simulan el verificador.
