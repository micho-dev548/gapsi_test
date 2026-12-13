---
id: 1
type: story
title: "Backend desplegado en Cloud Run con README y colección"
parent: epic-despliegue
covers: [E04-REQ-01, E04-REQ-02, E04-REQ-03, E04-REQ-04, E04-REQ-05, E04-REQ-06]
okrs: [OKR-1, OKR-2, OKR-4]
invariants: [INV-8]
context: [_bmad-output/initiative-task-manager/arch-spine-task-manager/arch-spine-task-manager.md, ia/agents/neo.md, AGENTS.md]
after: ["3.1"]
refined: true
hitl: true
risk: medium
status: done
assignee: Neo
---

# Backend desplegado en Cloud Run con README y colección

## Description

Dueño: **Neo**, con pasos humanos del usuario (proyecto GCP, `gcloud auth`, Client ID). Tank despliega los índices con `firebase deploy`.

## Requirements

- Cubre E04-REQ-01 a E04-REQ-06 tal como están en la [épica](../epic-despliegue.md#requirements).
- **Secretos:** IF una variable es secreta o es el Client ID, THEN el despliegue shall pasarla por `--set-env-vars` o Secret Manager, nunca en el repo (INV-8).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-01 | curl directo al servicio Go | 403 de Cloud Run | curl |
| E04-REQ-02 | curl al gateway sin token | 401 | curl |
| E04-REQ-04 | Clon limpio + README | Backend responde `/health` en ≤ 15 min | Cronómetro |
| E04-REQ-05 | Ejecutar colección | Todas las peticiones pasan | Postman/Newman |
| E04-REQ-06 | 20 `curl -w` a `GET /tasks` | p95 < 500 ms | Script |

Verify: la colección Postman pasa contra la URL desplegada.

## References

- parent — _bmad-output/initiative-task-manager/tickets/epic-despliegue/epic-despliegue.md, section Requirements
- architecture — _bmad-output/initiative-task-manager/arch-spine-task-manager/arch-spine-task-manager.md (AD-5, Structural seed and operations)

## Implementation notes (Neo, 2026-12-12)

- **Región `northamerica-south1`** (no `us-central1` como decía la sección operativa del spine): Cloud Run está disponible ahí y es la misma región que Firestore `(default)`, así que Go → Firestore no cruza regiones.
- **Build:** Dockerfiles multi-stage propios (`golang:1.27.1-alpine` → `distroless/static:nonroot`; `node:26-alpine` con `npm ci --omit=dev`, usuario `node`) para no depender de que el buildpack ya traiga Go 1.27.1 y Node 26. `.gcloudignore` y `.dockerignore` excluyen `.env*`, tests y `node_modules`.
- **IAM (AD-5, E04-REQ-01):** service accounts propias en lugar de la default de Compute: `backend-sa` con `roles/datastore.user` (proyecto) y `gateway-sa` sin roles de proyecto, solo `roles/run.invoker` sobre el servicio `backend`. Backend `--no-allow-unauthenticated`, gateway `--allow-unauthenticated`; ambos `max-instances=2`.
- **Config:** backend `GCP_PROJECT_ID`, `GIN_MODE=release`; gateway `TASKS_SERVICE_URL`, `SERVICE_AUTH=true`, `ALLOWED_ORIGINS=http://localhost:5173`, `GOOGLE_CLIENT_ID` vacío (todo token → 401 hasta cargarlo). Nada de secretos en el repo (INV-8).
- **E04-REQ-03:** índice `tasks (userId ASC, eliminada ASC, creadoEn DESC, __name__ DESC)` en `READY` (desplegado por Tank).
- **Verificado en Cloud Run:** backend directo → 403; gateway `/health` → 200; `/tasks` sin token y con token falso → 401; preflight CORS desde `localhost:5173` → 204. Backend con identity token del dueño: `/health` 200 y `GET /tasks?limit=2` 200 `{"items":[],"nextCursor":null}` (Go → Firestore con el índice). Logs sin errores de arranque ni de Firestore.
- **Latencia (20 llamadas):** cliente → gateway `/health` p95 429 ms; cliente → backend `/tasks` p95 530 ms, dominado por la red de la máquina de prueba (Cloud Run registra p95 2 ms en el gateway y 73 ms en Go + Firestore).
- **Colección Postman** `oas/postman/task-manager.postman_collection.json` (v2.1, variables `baseUrl` e `idToken`, Bearer a nivel colección): salud, UJ-1 (login, registro 201/409, dos tareas de apoyo, primera página `limit=1`, siguiente página con cursor), UJ-2 (crear, completar, desmarcar, eliminar, ya no se lista), UJ-3 (401 sin token y con token falso, 404, 410 `TASK_DELETED` al completar y al reeliminar, 400) y limpieza. 20 requests, 43 tests de status y forma. El JSON parsea.
- OAS: se agrega el gateway desplegado a `servers`.
- **E04-REQ-05 (2026-12-12, cumplido):** `newman run` de la colección contra el gateway desplegado con un ID token real de Google (fuera del repo): 23 requests, 23 test-scripts, 52 assertions, **0 fallas**; respuesta media 249 ms (min 190, max 480). Incluye la carpeta GraphQL (createTask, tasks, deleteTask). La limpieza deja al usuario sin tareas de prueba.
- **E04-REQ-06 / OKR-4 (2026-12-12, cumplido):** 20 × `curl -w '%{time_total}'` a `GET /tasks?limit=10` autenticado por el gateway: 20/20 → 200, min 297 ms, **p50 453 ms, p95 487 ms** (< 500 ms), max 498 ms. Cloud Run (`gcloud logging`, `httpRequest.latency`, mismas llamadas más las de newman, n=23): gateway p50 38 ms / p95 60 ms; backend p50 23 ms / p95 31 ms. Casi todo el tiempo de cliente es red de la máquina de prueba a `northamerica-south1` (TLS + RTT), no el servicio.
- ~~Pendiente (HITL): cronometrar el README (E04-REQ-04); confirmar la URL de Firebase Hosting en `ALLOWED_ORIGINS`.~~ Resuelto (ver abajo). El usuario `users/neo-smoke-test` que dejó la prueba de humo **ya fue borrado por Tank** de Firestore de producción (no tenía tareas; verificado con 404).
- **Actualización (2026-12-12):** `ALLOWED_ORIGINS` en Cloud Run ya incluye `https://gapsi-task-manager-2026.web.app` y `https://gapsi-task-manager-2026.firebaseapp.com`, y `GOOGLE_CLIENT_ID` está cargado. Proyecto SoapUI `oas/soapui/task-manager-soapui-project.xml` (endpoint del gateway, propiedad `token`, TestSuite Health / Sin token 401 / Flujo con token con property transfer del id); `testrunner.sh` 5.10.1 contra Cloud Run: Health 2/2 y Sin token 401 4/4 assertions válidas. Quedaba solo cronometrar el README (E04-REQ-04, HITL).
- **E04-REQ-04 (2026-12-12, cumplido, HITL):** el usuario cronometró el README desde un clon limpio: emulador, seed (2 usuarios, 30 tareas), backend (health y tareas), gateway (200 health, 401 sin token, 204 CORS) y frontend 200, sin tocar nada; menos de 5 minutos con dependencias en caché (≤ 15 min).
