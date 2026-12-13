---
title: "Arquitectura — Backend del Task Manager (Examen Gapsi)"
template: arch-spine
version: 1.0.0
status: final
created: "2026-12-12"
updated: "2026-12-12"
sources:
  - ../initiative-task-manager.md
  - ../prd-task-manager/prd-task-manager.md
  - AGENTS.md
  - sources/backend/AGENTS.md
  - sources/gateway/AGENTS.md
  - sources/database/AGENTS.md
  - "código actual: sources/backend, sources/gateway, sources/database (commit 95c350e)"
---

# Arquitectura — Backend del Task Manager (Examen Gapsi)

## Table of Contents
- [Context and inherited invariants](#context-and-inherited-invariants)
- [Coupling radar](#coupling-radar)
- [Design paradigm and boundaries](#design-paradigm-and-boundaries)
- [Invariants and decisions](#invariants-and-decisions)
- [Consistency conventions](#consistency-conventions)
- [Stack](#stack)
- [Structural seed and operations](#structural-seed-and-operations)
- [Contract index](#contract-index)
- [Capability map](#capability-map)
- [Explicitly deferred decisions](#explicitly-deferred-decisions)
- [Open questions](#open-questions)

## Context and inherited invariants
Iniciativa: [initiative-task-manager](../initiative-task-manager.md). Requisitos: [PRD](../prd-task-manager/prd-task-manager.md). No hay `arch-enterprise` padre.

**OKRs que la arquitectura debe cumplir (Passable / Good):**
- **OKR-1 — Recorridos verificables:** 3 de 3 en local / 3 de 3 en Cloud Run.
- **OKR-2 — Arranque para el evaluador:** ≤ 30 min / ≤ 15 min desde clonar.
- **OKR-3 — Errores con test:** 6 de 6 (400, 401, 403, 404, 409, 410) con test unitario / + integración contra el emulador.
- **OKR-4 — Listado rápido:** p95 de `GET /tasks` < 1 s / < 500 ms en Cloud Run.

**Invariantes heredadas:** INV-1 solo tareas propias · INV-2 solo el dueño elimina · INV-3 sin token no hay acceso · INV-4 identidad solo desde el gateway · INV-5 IDs del sistema · INV-6 paginación por cursor · INV-7 sin borrado físico · INV-8 sin secretos en el repo · INV-9 header del cliente descartado · INV-10 id del cliente ignorado.

**Sustantivos compartidos:** Tarea, Usuario, ID token, Identidad interna, Página, Cursor, Error (ver PRD).

**Convenciones ya vivas en el código (se ratifican):** gateway Express 5 en ES modules con `node:test` y `.env` por `--env-file`; servicio Go con Gin, carpetas hexagonales (`domain`, `ports`, `app`, `adapters/{http,firestore}`), `godotenv` y `/health`; Firestore con emulador en 8085, reglas que bloquean clientes e índice `userId` + `creadoEn`.

## Coupling radar
Temas que tocan 2+ épicas y que, construidos por separado, quedarían incompatibles (análisis de Neo):

| # | Señal | Épicas | Riesgo | Estado |
|---|---|---|---|---|
| S1 | Auth: ID token validado en cada request, sin sesión propia | E01, E02, E04 | Un token o sesión propia rompe el 401 común | Decidido (INV-3) |
| S2 | Headers de identidad internos (`X-User-Id` + perfil) | E01, E02, E03 | Nombres o codificación distintos rompen el alta y el filtro | `X-User-Id` decidido (INV-4, INV-9); perfil → OQ-4 |
| S3 | Forma común del error | E01, E02, E04 | El gateway da 401 y Go el resto; dos formas rompen front y tests | Abierto → OQ-2 |
| S4 | Contenido y validación del cursor | E02, E03 | El adaptador lo crea y el handler lo lee; si cambia, falla `startAfter` | Opaco decidido (INV-6); contenido → OQ-1 |
| S5 | Alta automática de usuario (upsert) | E01, E02, E03 | Debe ser idempotente y vivir en una sola capa; si no, `/register` da 409 inesperado | Comportamiento decidido; capa y mecanismo abiertos |
| S6 | Filtro de borrado lógico `eliminada` | E02, E03 | El listado filtra; las lecturas por id no, para distinguir 404/403/410 | Decidido (INV-7); índice lo ajusta Tank en E03 |
| S7 | Orden 404 → 403 → 410 | E02, E03 | Si el repositorio filtra por `userId`, el 403 se vuelve 404 | Reglas decididas (UJ-3); firma del puerto abierta |
| S8 | Gateway → servicio Go privado | E01, E04 | Si el proxy de E01 no lo prevé, E04 lo reescribe; `Authorization` ya lo usa el usuario | Abierto → OQ-3 |
| S9 | Config por env y CORS | E01, E04 | `ALLOWED_ORIGINS` debe coincidir con Hosting; falta en `.env.example` | Decidido (INV-8); ajuste menor |
| S10 | `creadoEn`: UTC y precisión | E02, E03 | Orden y cursor deben usar el mismo valor | Decidido; precisión queda como convención |

Descartados por tocar una sola épica: validación de `titulo`/`descripcion`, `limit`, alternar `completada` (E02); seed y reglas (E03); colección Postman (E04); `ultimoAcceso` (E01).

## Design paradigm and boundaries
**Paradigma:** API REST en dos servicios. El **gateway** (Node) es la única puerta pública: autentica, aplica CORS y reenvía. El **servicio Go** es privado y hexagonal: el dominio y los casos de uso no conocen Gin ni Firestore.

| Módulo | Responsabilidad | Dueño de datos |
|---|---|---|
| `gateway/middlewares` | Cadena: CORS → limpiar `X-User-*` → `verifyGoogleToken` → `errorHandler` | Ninguno (sin estado) |
| `gateway/proxy` | `tasksServiceClient`: reenvía, agrega identidad interna y token de servicio | Ninguno |
| `backend/internal/domain` | `Task`, `User`, errores de dominio, Factory `NewTask` | — |
| `backend/internal/ports` | `TaskRepository`, `UserRepository` | — |
| `backend/internal/app` | Casos de uso: Login, Register, EnsureUser, List/Create/Toggle/Delete Task | Reglas 404/403/410 |
| `backend/internal/adapters/http` | Router y handlers Gin; lee `X-User-*`; mapea errores a HTTP | — |
| `backend/internal/adapters/firestore` | Repositorios Firestore | Colecciones `tasks` y `users` |
| `sources/database` (Tank) | Índices, reglas, emulador, seed | Esquema |

**Auth y auditoría:** identidad solo desde el ID token de Google validado en el gateway; `creadoEn` y `ultimoAcceso` son la traza mínima.
**Telemetría (OKR-4):** el gateway registra método, ruta, status y latencia por request en JSON; el p95 se lee en las métricas de Cloud Run (`request_latencies`).

```mermaid
flowchart LR
  FE[Frontend React] -->|ID token| GW[Gateway Node]
  GW -->|X-User-* + token de servicio| HTTP[adapters/http]
  HTTP --> APP[app: casos de uso]
  APP --> DOM[domain]
  APP --> PORTS[ports]
  FS[adapters/firestore] -.implementa.-> PORTS
  FS --> DB[(Firestore)]
```

## Invariants and decisions
### AD-1 — Autenticación solo en el gateway, token en cada request [ADOPTED]
- **Binds:** E01, E02, E04
- **Prevents:** sesiones o tokens propios que rompan el 401 común.
- **Rule:** el gateway valida el ID token de Google (audience `GOOGLE_CLIENT_ID`) en cada request; sin token válido responde 401 y no llama al servicio Go. Go confía solo en el gateway.

### AD-2 — Identidad interna por headers `X-User-*`
- **Binds:** E01, E02, E03
- **Prevents:** dos caminos de identidad; alta automática sin perfil.
- **Rule:** el gateway borra todo `X-User-*` del cliente y envía `X-User-Id` (sub), `X-User-Email`, `X-User-Name` y `X-User-Picture`; nombre y foto van percent-encoded. (OQ-4 opción A, recomendada por Neo, aprobado)

### AD-3 — Forma única del error
- **Binds:** E01, E02, E04
- **Prevents:** que el front y los tests parseen dos formatos.
- **Rule:** todo error es `{ "error": { "code": "TASK_DELETED", "message": "La tarea ha sido eliminada" } }`, igual en gateway y Go; el gateway reenvía los errores de Go sin cambiarlos. (OQ-2 opción A, aprobado)

### AD-4 — Cursor opaco con el id del último documento
- **Binds:** E02, E03
- **Prevents:** que adaptador y handler interpreten distinto el cursor; empates de `creadoEn`.
- **Rule:** `nextCursor` = base64url del id del último documento; el repositorio lo lee y hace `startAfter(snapshot)`; cursor ilegible o ajeno → 400; última página → `null`. (OQ-1 opción A; cuesta una lectura extra por página, dentro de OKR-4, aprobado)

### AD-5 — Gateway → servicio Go privado con IAM de Cloud Run
- **Binds:** E01, E04
- **Prevents:** reescribir el proxy al desplegar; un servicio Go público.
- **Rule:** Go se despliega con `--no-allow-unauthenticated`; la service account del gateway tiene `roles/run.invoker` y el proxy envía un ID token de servicio (audience = `TASKS_SERVICE_URL`) en `Authorization`. En local se desactiva con `SERVICE_AUTH=false`. (OQ-3 opción A, aprobado)

### AD-6 — Alta automática idempotente en el servicio Go
- **Binds:** E01, E02, E03
- **Prevents:** 409 inesperados y altas duplicadas.
- **Rule:** el caso de uso `EnsureUser` crea el usuario si no existe (create con id = sub; "ya existe" no es error) y corre en `/login` y `/tasks`; `/register` usa el mismo create pero traduce "ya existe" a 409. `/login` además actualiza `ultimoAcceso`. (capa Go, no gateway, aprobado)

### AD-7 — El repositorio no filtra por usuario en lecturas por id
- **Binds:** E02, E03
- **Prevents:** que un 403 se convierta en 404.
- **Rule:** `FindByID` devuelve la tarea con `userId` y `eliminada`; el caso de uso decide en orden: no existe → 404, otro dueño → 403, eliminada → 410.

### AD-8 — Borrado lógico y consulta del listado [ADOPTED]
- **Binds:** E02, E03
- **Prevents:** tareas eliminadas en el listado; consultas sin índice.
- **Rule:** el listado consulta `userId == X`, `eliminada == false`, orden `creadoEn desc`, `limit`; el índice compuesto lo declara Tank. Nunca hay delete físico.

### AD-9 — Patrones obligatorios por capa [ADOPTED]
- **Binds:** all
- **Prevents:** perder puntos del examen por patrones ausentes o sin marcar.
- **Rule:** Go: Repository (puertos + adaptadores Firestore) y Factory (`NewTask`). Gateway: Middleware (Chain of Responsibility) y Proxy. Cada uno marcado con `// PATTERN: <Nombre> — <motivo>`.

### AD-10 — Documento de usuario con id = `sub` de Google
- **Binds:** E01, E03
- **Prevents:** usuarios duplicados y búsquedas por email.
- **Rule:** `users/{sub}`; `tasks.userId` guarda el mismo `sub`.

## Consistency conventions
| Concern | Convention |
|---|---|
| Nombres de dominio | Español: `titulo`, `descripcion`, `completada`, `eliminada`, `userId`, `creadoEn`, `nombre`, `email`, `foto`, `ultimoAcceso` |
| JSON | camelCase, mismos nombres que en Firestore; `eliminada` y `userId` no se exponen en `Task` |
| IDs | Tarea: generado por Firestore (`NewDoc`); usuario: `sub` |
| Fechas | Timestamp en Firestore; ISO 8601 en UTC con milisegundos en la API |
| Errores | AD-3; códigos en MAYÚSCULAS con guion bajo (`VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `ALREADY_REGISTERED`, `TASK_DELETED`, `INVALID_CURSOR`) |
| Paginación | `limit` 1–50 (default 10) + `cursor`; respuesta `{ items, nextCursor }` |
| Config | Variables de entorno; `.env.example` con valores vacíos; nada hardcodeado |
| Logs | JSON a stdout, sin tokens ni datos personales completos |
| Tests | Go table-driven con repositorio simulado; gateway `node:test`; integración contra el emulador |
| Contrato | `oas/openapi.yaml` se actualiza antes que el código |

## Stack
Ratificado del código vivo (instalado y compilando el 2026-12-12):

| Name | Version |
|---|---|
| Node.js | 26.13 (engines ≥ 26) |
| Express | 5.3 |
| google-auth-library | 11.4 |
| http-proxy-middleware | 4.2 |
| Go | 1.27.1 |
| Gin | 1.12.0 |
| godotenv | 1.5.1 |
| Firestore Go SDK | `cloud.google.com/go/firestore` (última versión al implementar E03, aprobado) |
| firebase-tools (emulador) | 15.39 |

## Structural seed and operations
**Entornos:** local (emulador 8085, gateway 8080, Go 8081) y producción (Cloud Run `northamerica-south1` + Firestore del proyecto GCP).
**Despliegue:** `gcloud run deploy --source` por servicio; gateway público, Go privado (AD-5); índices con `firebase deploy --only firestore:indexes`.
**Envolvente operativa:** Cloud Run escala a cero, `max-instances` bajo (≤ 2) para acotar costo; Firestore en capa gratuita; sin backups (datos de prueba).
**Gate antes de entregar:** `go vet`, `go test`, `npm test` en verde y recorrido UJ-1/UJ-2 contra la URL desplegada.

```mermaid
erDiagram
  USERS ||--o{ TASKS : "es dueño de"
  USERS { string id_sub string nombre string email string foto timestamp creadoEn timestamp ultimoAcceso }
  TASKS { string id string titulo string descripcion bool completada bool eliminada string userId timestamp creadoEn }
```

## Contract index
| Contract | Status | Owning epic | Canonical path |
|---|---|---|---|
| API pública (`/login`, `/register`, `/tasks`) | Por crear | E01 + E02 | `oas/openapi.yaml` |
| Headers internos gateway → Go | Decidido (AD-2, AD-5) | E01 | Este documento |
| Esquema e índices Firestore | Por actualizar | E03 | `sources/database/firestore.indexes.json`, `scripts-db/` |

## Capability map
| Épica | Dónde vive | Gobernada por |
|---|---|---|
| E01 Acceso seguro | `gateway/middlewares`, `gateway/proxy`, casos de uso Login/Register/EnsureUser | AD-1, AD-2, AD-3, AD-5, AD-6, AD-10 |
| E02 API de tareas | `backend/internal/{domain,app,adapters/http}`, `oas/` | AD-3, AD-4, AD-7, AD-8, AD-9 |
| E03 Persistencia | `backend/internal/adapters/firestore`, `sources/database`, `scripts-db` | AD-4, AD-6, AD-8, AD-10 |
| E04 Despliegue | Cloud Run, README, colección Postman | AD-5, convenciones de config |

## Explicitly deferred decisions
- Payloads exactos y ejemplos de cada endpoint → E01/E02, al escribir el OAS.
- Ruta para alternar `completada` (`PATCH /tasks/{id}` con body) → E02.
- Detalle del seed (cantidad y usuarios de prueba) → E03, Tank.
- ~~GraphQL~~ → **resuelto (OQ-5, 2026-12-12):** `/graphql` en el gateway (`oas/schema.graphql`) orquesta al servicio Go reusando `verifyGoogleToken`.
- Compartir tareas → fase futura (OQ-6 del PRD).

## Open questions
- Proyecto GCP y OAuth Client ID: los crea el usuario antes de E04 (y antes de probar login real en E01).
