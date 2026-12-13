---
title: "PRD — Backend del Task Manager (Examen Gapsi)"
template: prd
version: 1.5.0
status: final
created: "2026-12-12"
updated: "2026-12-12"
sources:
  - AGENTS.md
  - sources/backend/AGENTS.md
  - sources/gateway/AGENTS.md
  - sources/database/AGENTS.md
  - ia/agents/neo.md
  - ia/agents/tank.md
  - "Examen práctico Ing. SW IA v1.0 (PDF, fuera del repo)"
---

# PRD — Backend del Task Manager (Examen Gapsi)

## Table of Contents
- [Problem and users](#problem-and-users) — quién lo lee, problema, quién construye
- [OKRs](#okrs) — O1 y OKR-1..4 con bandas
- [Scope and non-goals](#scope-and-non-goals) — ahora, después, nunca
- [Invariants](#invariants) — INV-1..10
- [Shared nouns and seams](#shared-nouns-and-seams) — Tarea, Usuario, cursor, errores; sistemas externos
- [Journeys](#journeys) — UJ-1..4
- [Capabilities Matrix](#capabilities-matrix) — CAP-1..6
- [Epic map](#epic-map) — E01..E04, primera E03
- [Deferred decisions and risks](#deferred-decisions-and-risks) — OQ-1..6, riesgos

## Problem and users
Lo leen Winston (arquitectura), Sofia (historias), Neo (backend) y Tank (Firestore). Se basa en el examen práctico de Gapsi y en [AGENTS.md](../../../AGENTS.md).

El examen pide un Task Manager full-stack hecho con IA, evaluado por requisito y peso. Este PRD cubre solo el backend: el gateway Node que expone la API pública y valida el login de Google, el servicio Go con la lógica de negocio, y Firestore. El frontend React consume el contrato y se planifica aparte con Spec Kit.

Usuarios: la persona que gestiona sus tareas con su cuenta de Google (ve, crea, completa y elimina solo las suyas) y el frontend, que consume la API. El evaluador de Gapsi juzga el resultado contra el examen.

Quien más pierde es el candidato: si el backend no cumple un requisito de peso alto (BMad, paginación, despliegue), pierde puntos en la evaluación.

Construyen: **Neo** el backend (gateway, servicio Go y contrato OpenAPI), **Tank** la base de datos (Firestore, índices, reglas y seed) y **Trinity** el frontend que consume la API. Las dudas de desarrollo se resuelven con el agente dueño de cada parte.

## OKRs
**O1 — El evaluador comprueba de punta a punta que el backend cumple el examen.**

| ID | Medida | Hoy | Passable | Good | Excellent | Cómo se mide / cuándo | Épicas |
|---|---|---|---|---|---|---|---|
| **OKR-1 — Recorridos verificables** | Recorridos UJ-1, UJ-2 y UJ-3 (login, CRUD, paginación, rechazos) que el evaluador completa | 0 de 3 | 3 de 3 en local | 3 de 3 contra la URL de Cloud Run | 3 de 3 + colección Postman/SoapUI que los recorre sola | Prueba manual con el README y la colección, antes de entregar | E01, E02, E03, E04 |
| **OKR-2 — Arranque para el evaluador** | Minutos desde clonar hasta el backend respondiendo en local, solo con el README | sin README | ≤ 30 min | ≤ 15 min | ≤ 5 min (un comando) | Cronometrar en un clon limpio, antes de entregar | E04 |
| **OKR-3 — Respuestas de error correctas** | Casos de error con test que falla si se rompen (400, 401, 403, 404, 409, 410) | 0 de 6 | 6 de 6 con test unitario | + test de integración contra el emulador | + los mismos casos en la colección del OKR-1 | `go test ./...` y `npm test` en cada commit | E01, E02 |
| **OKR-4 — Listado rápido** | Latencia p95 de `GET /tasks` (10 tareas) en Cloud Run | sin desplegar | < 1 s | < 500 ms | < 200 ms | Cloud Run Metrics o 20 llamadas con `curl -w`, tras desplegar | E02, E03, E04 |

Contra-métrica: **pasos manuales sin documentar en el README = 0**. Mantiene honestos al OKR-1 y al OKR-2: un despliegue que solo funciona en esta máquina no cuenta.

## Scope and non-goals
**Ahora:**
- E01–E04 completas: acceso seguro, API de tareas, persistencia en Firestore, despliegue y entrega.
- Contrato OpenAPI en `oas/openapi.yaml`, generado con VibeCoding.
- Tests unitarios: table-driven en Go y `node:test` en el gateway.
- Scripts de estructura y datos en `scripts-db/`.
- Colección de usuarios con registro propio (`POST /register`), registro automático en la primera llamada e ingreso con `POST /login`, que actualiza `ultimoAcceso`.

**Después (y qué lo traería):**
- GraphQL: deseable en el examen (peso 2); entra si E01–E04 terminan con tiempo. **Hecho (OQ-5 resuelto):** `/graphql` en el gateway orquesta al servicio Go.
- Editar título y descripción: si el frontend lo pide.
- Restaurar una tarea eliminada: el borrado lógico lo permite, pero nadie lo pidió.
- Filtrar (por ejemplo, solo completadas), buscar u ordenar de otra forma: si el frontend lo pide; cada filtro nuevo necesita su índice.
- Compartir tareas con otro usuario: el dueño da permiso de **lectura** (ver) o de **escritura** (ver y completar). Solo el dueño crea y elimina sus tareas. Entra en una fase futura, como épica propia.

**Nunca:**
- El frontend: se planifica y construye aparte con Spec Kit.
- Roles de administrador o permisos globales.
- Login que no sea Google.
- Borrado físico de tareas.

## Invariants
- **INV-1 — Solo tareas propias:** El backend shall leer y modificar solo las tareas del usuario autenticado. Al llegar el compartir (ver Scope), se suman las compartidas según su permiso.
- **INV-2 — Solo el dueño elimina:** IF un usuario que no es el dueño pide eliminar una tarea, THEN el backend shall rechazarlo con 403, tenga o no permisos sobre ella.
- **INV-3 — Sin token no hay acceso:** IF una petición llega al gateway sin un ID token de Google válido, THEN el gateway shall responder 401 y no llamar al backend.
- **INV-4 — Identidad de confianza:** El backend shall tomar la identidad del usuario solo del header `X-User-Id` que pone el gateway.
- **INV-5 — IDs del sistema:** El sistema shall generar el id de cada tarea.
- **INV-6 — Paginación por cursor:** El backend shall paginar con cursor (`startAfter` + `limit`) y nunca con offset.
- **INV-7 — Sin borrado físico:** El backend shall marcar las tareas eliminadas con `eliminada = true` y nunca borrar el documento.
- **INV-8 — Sin secretos en el repo:** El repositorio shall no contener secretos ni el Client ID; van en archivos `.env` no versionados.
- **INV-9 — Header del cliente descartado:** IF el cliente envía `X-User-Id`, THEN el gateway shall descartarlo.
- **INV-10 — ID del cliente ignorado:** IF el cliente envía un id al crear una tarea, THEN el backend shall ignorarlo.

## Shared nouns and seams
| Sustantivo | Qué es | Estados | Dónde vive su registro |
|---|---|---|---|
| **Tarea** | Lo que el usuario gestiona: `titulo`, `descripcion`, `completada`, `eliminada`, `userId`, `creadoEn` | pendiente ⇄ completada → eliminada | Firestore, colección `tasks` (E03) |
| **Usuario** | La persona autenticada: `id` (el `sub` de Google), `nombre`, `email`, `foto`, `creadoEn`, `ultimoAcceso`. Se registra con `POST /register` (201; 409 si ya existe) o automáticamente en su primera llamada a `/tasks` o a `POST /login`. Entra con `POST /login`, que actualiza `ultimoAcceso` | no registrado → registrado | Firestore, colección `users` (E01, E03) |
| **ID token** | Credencial que manda el front en cada petición | válido / inválido / vencido | Google lo emite; el gateway lo valida (E01) |
| **Identidad interna** | `X-User-Id` que el gateway pasa al servicio Go | — | Solo en tránsito, nunca persistida (E01, E02) |
| **Página** | Respuesta del listado: `items` + `nextCursor` | con más / última (`nextCursor: null`) | Se arma en cada llamada (E02) |
| **Cursor** | Marca opaca de dónde sigue la lista | — | Lo genera el backend; el cliente solo lo devuelve (E02, E03) |
| **Error** | Respuesta de error con código y mensaje | 400, 401, 403, 404, 409, 410 | Contrato OpenAPI (E01, E02) |

```mermaid
stateDiagram-v2
  [*] --> Pendiente: crear
  Pendiente --> Completada: completar
  Completada --> Pendiente: desmarcar
  Pendiente --> Eliminada: eliminar
  Completada --> Eliminada: eliminar
  Eliminada --> [*]
```

**Costuras (sistemas y contratos de afuera):**

| Sistema | Qué cruza | Dueño del otro lado |
|---|---|---|
| Google Identity | ID token → validación con su clave pública | Google |
| Frontend React | Peticiones HTTP según `oas/openapi.yaml` | Trinity |
| Firestore | Lecturas y escrituras de `tasks` y `users` | Tank |
| Cloud Run | Despliegue del gateway (público) y del servicio Go (privado) | Candidato (E04) |
| Firebase Hosting | Origen permitido por CORS | Trinity |

```mermaid
flowchart LR
  GI[Google Identity] -. clave pública .-> G
  F[Frontend · Trinity] -->|HTTP + ID token| G[Gateway · Cloud Run público]
  G -->|X-User-Id| B[Servicio Go · Cloud Run privado]
  B --> D[(Firestore · Tank)]
```

## Journeys
- **UJ-1 — Entrar y ver mis tareas:** Ana abre la app sin sesión → inicia sesión con Google (front) → el front llama a `POST /login`; el gateway valida su token y actualiza su último acceso (E01) → queda registrado si es su primera vez (E01, E03) → recibe la primera página de sus tareas, las más nuevas primero (E02, E03) → al bajar, recibe la página siguiente con el cursor hasta que no quedan más (E02, E03).
- **UJ-2 — Gestionar una tarea:** Ana, con sesión → crea una tarea con título y descripción opcional; el sistema le asigna id y fecha (E02, E03) → la marca como completada y puede desmarcarla (E02) → la elimina y deja de aparecer en su lista (E02, E03).
- **UJ-3 — Acceso rechazado:** una petición sin token válido recibe 401 del gateway (E01). Con token válido, una tarea que no existe o nunca se creó recibe 404, una tarea de otro usuario recibe 403 (también si está eliminada), y una tarea propia eliminada recibe 410 con el mensaje "La tarea ha sido eliminada" (E02). En ningún caso sale un dato ajeno.
- **UJ-4 — Evaluación:** el evaluador de Gapsi clona el repo → sigue el README para levantar todo en local o abre la URL desplegada → recorre UJ-1 y UJ-2 (E04).

```mermaid
flowchart LR
  F[Frontend] -->|ID token de Google| G[Gateway Node<br/>E01]
  G -->|401 si inválido| F
  G -->|X-User-Id| B[Servicio Go<br/>E02]
  B --> D[(Firestore<br/>E03)]
  D --> B --> G --> F
```

## Capabilities Matrix
| ID | Capability | Owning Epics | OKRs Moved |
|---|---|---|---|
| **CAP-1 — Autenticación con Google** | Validar el ID token y rechazar lo demás; `POST /login` (con `Authorization: Bearer <ID token>`) actualiza `ultimoAcceso` | E01 | OKR-1, OKR-3 |
| **CAP-2 — Registro de usuarios** | `POST /register` y registro automático en la primera llamada | E01, E03 | OKR-1, OKR-3 |
| **CAP-3 — Listado paginado** | Tareas propias, más nuevas primero, por cursor | E02, E03 | OKR-1, OKR-4 |
| **CAP-4 — Gestión de tareas** | Crear, completar/desmarcar y borrado lógico | E02, E03 | OKR-1, OKR-3 |
| **CAP-5 — Contrato de la API** | `oas/openapi.yaml` como fuente de verdad para el front | E02 | OKR-1 |
| **CAP-6 — Despliegue reproducible** | Cloud Run + README para levantarlo en local | E04 | OKR-1, OKR-2, OKR-4 |

## Epic map
**Primera épica: E03.** No depende de ninguna otra y desbloquea a E01 y E02; mientras tanto Neo avanza el dominio de E02 con el repositorio simulado.

### E01: Acceso seguro
- CAP-1, CAP-2. El gateway valida el token de Google, registra e ingresa al usuario y pasa su identidad al servicio Go.
- Hecho cuando: con token válido se llega al servicio; sin token, 401.
- Mueve OKR-1, OKR-3. Necesita de E03 la colección `users`.

Saved for this epic:
- Sin token válido → 401 y no se llama al backend.
- El gateway descarta `X-User-Id` si lo manda el cliente.
- CORS solo para `localhost:5173` y el dominio de Firebase Hosting.
- `POST /register`: 201 la primera vez; 409 "ya registrado" si existe.
- `POST /login` con las cabeceras necesarias (`Authorization: Bearer <ID token>`): actualiza `ultimoAcceso`.
- Registro automático en la primera llamada a `/tasks` o a `POST /login`.

### E02: API de tareas
- CAP-3, CAP-4, CAP-5. El servicio Go lista, crea, completa/desmarca y elimina tareas del usuario, documentado en OpenAPI.
- Hecho cuando: UJ-1 y UJ-2 pasan contra la API con el repositorio simulado.
- Mueve OKR-1, OKR-3, OKR-4. Necesita de E01 la identidad y de E03 el repositorio real.

Saved for this epic:
- Completar alterna: `completada: true|false`.
- Borrado lógico (`eliminada = true`).
- `limit` 1–50, por defecto 10; cursor opaco.
- `titulo` obligatorio 1–100 (sin espacios sobrantes); `descripcion` opcional ≤ 500; inválido → 400.
- 404 si la tarea no existe o nunca se creó; 403 si es de otro usuario (también eliminada); 410 con "La tarea ha sido eliminada" si es propia y está eliminada.

### E03: Persistencia en Firestore
- CAP-2, CAP-3, CAP-4. Tank prepara las colecciones `tasks` y `users`, índices, reglas y datos de prueba; Neo implementa los repositorios.
- Hecho cuando: el listado paginado funciona contra el emulador con los datos de prueba.
- Mueve OKR-1, OKR-4. No depende de otras épicas.

Saved for this epic:
- Índice del listado con `userId`, `eliminada` y `creadoEn desc`.
- Seed de ~30 tareas para probar el scroll infinito.
- Reglas que bloquean todo acceso directo de clientes.

### E04: Despliegue y entrega
- CAP-6. Gateway y servicio Go en Cloud Run, README para levantar todo en local.
- Hecho cuando: el evaluador recorre UJ-1 y UJ-2 contra la URL desplegada.
- Mueve OKR-1, OKR-2, OKR-4. Necesita E01–E03 terminadas.

Saved for this epic:
- Gateway público; servicio Go privado (solo lo llama el gateway).
- Colección Postman/SoapUI que recorre los flujos (banda Excellent del OKR-1).

## Deferred decisions and risks
| ID | Decisión o pregunta | Quién la resuelve | Cuándo se necesita |
|---|---|---|---|
| **OQ-1 — Formato del cursor** | Contenido exacto del cursor opaco y su validación | Winston (E02) | Antes de implementar el listado |
| **OQ-2 — Forma del error** | Estructura JSON común de los errores (código, mensaje) | Winston (E01, E02) | Antes del OpenAPI |
| **OQ-3 — Gateway → servicio privado** | Cómo se autentica el gateway ante el servicio Go privado en Cloud Run | Winston (E04) | Antes de desplegar |
| **OQ-4 — Datos del usuario al servicio** | Cómo pasan `nombre`, `email` y `foto` del token al servicio para registrar (headers internos u otro) | Winston (E01) | Antes de `/register` y `/login` |
| **OQ-5 — GraphQL** | ~~Si entra después de E04~~ **Resuelto (2026-12-12):** entra. El gateway expone `/graphql` (`oas/schema.graphql`), que orquesta al servicio Go con el mismo token | Candidato | Al terminar E04 |
| **OQ-6 — Compartir tareas** | Modelo de permisos y su lugar en `users` o en una colección nueva | Fase futura | Al planificar esa épica |

**Riesgos:**
- Sin el Client ID de OAuth y el proyecto de GCP no se prueba el login ni se despliega: el candidato los crea antes de E01.
- Un índice que existe en el emulador pero no en GCP rompe el listado desplegado: E03 despliega índices y reglas con `firebase deploy`.
