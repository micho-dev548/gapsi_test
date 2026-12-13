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
status: done
assignee: Neo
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

## Implementation notes (Neo, 2026-12-12)

- Go, casos de uso (`internal/app/users.go`, `UserUseCases`): `EnsureUser` (create-if-absent con id = `sub`; "ya existe" no es error), `Register` (devuelve `ErrAlreadyExists` → 409), `Login` (crea si hace falta; si existía actualiza `ultimoAcceso` y lo relee). Reloj inyectable (`Now`) para los tests.
- Go, HTTP (`internal/adapters/http/users.go`): `requireUser` lee `X-User-Id/Email/Name/Picture` (nombre y foto se decodifican con `url.PathUnescape`; si vienen mal codificados se usan tal cual). `POST /login` → 200 con el usuario, `POST /register` → 201 o 409 `ALREADY_REGISTERED`. El grupo `/tasks` corre `EnsureUser` antes del handler (E01-REQ-09). `main.go` conecta `FirestoreUserRepository`.
- Gateway (`sources/gateway/src`): cadena `cors` → `stripUserHeaders` → `verifyGoogleToken` → `forwardIdentity` → `tasksServiceClient` → `errorHandler`, marcada `// PATTERN: Middleware (Chain of Responsibility)` en `app.js`. `/health` va antes del tramo protegido; se protegen y reenvían `/login`, `/register` y `/tasks*`. El preflight CORS se responde antes de pedir token.
- Proxy (`src/proxy/tasksServiceClient.js`, `// PATTERN: Proxy`): http-proxy-middleware v4; siempre quita el `Authorization` del usuario y, con `SERVICE_AUTH` distinto de `false`, pone el ID token de servicio (`GoogleAuth.getIdTokenClient(TASKS_SERVICE_URL)`). Si Go no responde o no se obtiene el token de servicio → 502 `BAD_GATEWAY` (AD-3). Los errores de Go pasan sin cambios.
- Inyección para tests: `createApp({ config, verifier, serviceTokenProvider, logger })`.
- OAS 0.3.0: `/health` (sin seguridad), `/login`, `/register`, esquema `User`, Bearer global, ejemplos de 401, 409 y 502 `BAD_GATEWAY` (código nuevo en el enum).
- Cobertura: Go `adapters/http` y `app` al 100% por función; gateway 100% de líneas en `src/` (`npm run coverage`).
- Verificado en local: curl al gateway sin token → 401, token falso → 401, `/health` → 200, preflight CORS → 204; directo a Go contra el emulador: register 201 → 409, login 200 con `ultimoAcceso` nuevo, `/tasks` de usuario nuevo 200.
- Pendiente (HITL): recorrer UJ-1 con un ID token real de Google; requiere que el usuario cree el OAuth Client ID y lo ponga en `GOOGLE_CLIENT_ID` del `.env` del gateway (y del front). Despliegue con IAM (AD-5) en E04.
- **Cerrada (2026-12-12):** UJ-1 recorrido con un ID token real de Google contra el gateway desplegado (newman, 0 fallas; ver historia 4.1). `GOOGLE_CLIENT_ID` cargado en Cloud Run y despliegue con IAM (AD-5) hecho en E04.
