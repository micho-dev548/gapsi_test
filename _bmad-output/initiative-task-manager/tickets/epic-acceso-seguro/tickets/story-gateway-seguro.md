---
id: 1
type: story
title: "Gateway seguro con login y registro"
parent: epic-acceso-seguro
covers: [E01-REQ-01, E01-REQ-02, E01-REQ-03, E01-REQ-04, E01-REQ-05, E01-REQ-06, E01-REQ-07, E01-REQ-08, E01-REQ-09, E01-REQ-10]
okrs: [OKR-1, OKR-3]
invariants: [INV-3, INV-4, INV-8, INV-9]
context: [_bmad-output/initiative-task-manager/arch-spine-task-manager/arch-spine-task-manager.md, sources/gateway/AGENTS.md, sources/backend/AGENTS.md, ia/agents/neo.md]
after: ["1.2", "2.1"]
refined: true
hitl: true
risk: high
---

# Gateway seguro con login y registro

## Description

Dueño: **Neo**. Gateway: CORS → limpiar `X-User-*` → `verifyGoogleToken` → proxy `tasksServiceClient` → `errorHandler`. Go: casos de uso Login, Register y EnsureUser. Parte humana: el usuario crea el OAuth Client ID para la prueba real.

## Requirements

- Cubre E01-REQ-01 a E01-REQ-10 tal como están en la [épica](../epic-acceso-seguro.md#requirements).
- **Codificación:** el gateway shall enviar `X-User-Name` y `X-User-Picture` percent-encoded (AD-2).
- **Errores:** el gateway shall responder 401 con la forma de AD-3 y reenviar sin cambios los errores de Go.
- **Config:** `.env.example` del gateway shall listar `ALLOWED_ORIGINS` y `SERVICE_AUTH` con valores vacíos o locales.

## Invariants & Boundaries

- Binding invariants: `INV-3`, `INV-4`, `INV-8`, `INV-9`
- Patrones: Middleware (Chain of Responsibility) y Proxy, marcados con `// PATTERN:`.
- Must not change: `/health` sin autenticación.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-01 | Sin `Authorization` / token inválido | 401, el mock del servicio no recibe llamada | `node:test` |
| E01-REQ-02/03 | Cliente manda `X-User-Id: otro` con token válido | El servicio recibe el `sub` del token | `node:test` con verificador simulado |
| E01-REQ-05 | Origen no permitido | Sin cabeceras CORS | `node:test` |
| E01-REQ-06 | `POST /login` dos veces | 200 y `ultimoAcceso` actualizado | Test table-driven Go |
| E01-REQ-07/08 | `POST /register` dos veces | 201 y luego 409 | Test table-driven Go |
| E01-REQ-09 | `GET /tasks` de usuario nuevo | Usuario creado, 200 | Test table-driven Go |

Verify: `npm test` y `go test ./...` pasan; con un ID token real, curl al gateway recorre UJ-1.

## References

- parent — _bmad-output/initiative-task-manager/tickets/epic-acceso-seguro/epic-acceso-seguro.md, section Requirements
- architecture — _bmad-output/initiative-task-manager/arch-spine-task-manager/arch-spine-task-manager.md (AD-1, AD-2, AD-3, AD-5, AD-6, AD-10)
