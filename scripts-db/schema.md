# Esquema de Firestore — Task Manager

Base de datos: Firestore (modo nativo). La configuración vive en `sources/database/`:

- Índices: `sources/database/firestore.indexes.json`
- Reglas: `sources/database/firestore.rules`
- Emulador: `sources/database/firebase.json` (Firestore en `localhost:8085`, UI en `4000`, proyecto `demo-gapsi`)

Todos los campos de dominio van en español. Decisiones de arquitectura relacionadas: AD-4 (cursor), AD-6 (alta idempotente), AD-8 (borrado lógico y listado), AD-10 (id de usuario = `sub`).

## Colección `users`

Documento `users/{sub}`: el id es el `sub` del ID token de Google (AD-10). Lo crea el servicio Go en `EnsureUser` (create; "ya existe" no es error).

| Campo | Tipo | Descripción |
|---|---|---|
| (id del documento) | string | `sub` de Google |
| `nombre` | string | Nombre mostrado |
| `email` | string | Correo de la cuenta de Google |
| `foto` | string | URL de la foto de perfil (puede ir vacía) |
| `creadoEn` | timestamp | Alta del usuario |
| `ultimoAcceso` | timestamp | Último `/login` |

## Colección `tasks`

Documento `tasks/{id}`: el id lo genera Firestore (`NewDoc` / `doc()`); el cliente nunca lo define.

| Campo | Tipo | Descripción |
|---|---|---|
| (id del documento) | string | Generado por Firestore |
| `titulo` | string | Título de la tarea |
| `descripcion` | string | Descripción |
| `completada` | boolean | Estado de la tarea |
| `eliminada` | boolean | Borrado lógico (INV-7: nunca hay delete físico). Se crea en `false` |
| `userId` | string | `sub` del dueño (= id en `users`) |
| `creadoEn` | timestamp | Única fuente de fecha y hora de creación; ordena y pagina |

`eliminada` y `userId` no se exponen en la API.

## Consultas e índices

| Consulta | Uso | Índice compuesto |
|---|---|---|
| `where userId == X` + `where eliminada == false` + `orderBy creadoEn desc` + `limit N` + `startAfter(<snapshot>)` | Listado paginado (AD-8) | `tasks`: `userId ASC, eliminada ASC, creadoEn DESC` |
| `doc(id).get()` | Lectura por id (404/403/410, AD-7) | No requiere |

Paginación por cursor, nunca offset: el cursor que viaja al cliente es base64url del id del último documento; el repositorio lo lee, obtiene el snapshot y hace `startAfter(snapshot)` (AD-4).

Toda consulta nueva necesita su índice en `sources/database/firestore.indexes.json` (el emulador no exige índices, GCP sí).

## Reglas

`firestore.rules` deniega toda lectura y escritura de clientes (`allow read, write: if false`). Solo el backend accede con el SDK de servidor (Admin / Go con service account), que no evalúa reglas.

## Datos de prueba (`seed.js`)

| Usuario (id) | Tareas | Completadas | Eliminadas | Visibles en el listado |
|---|---|---|---|---|
| `seed-user-1` (o `SEED_USER_ID`) | 20 | 7 | 1 | 19 (2 páginas con `limit` 10) |
| `seed-user-2` (o `SEED_USER_ID_2`) | 10 | 4 | 1 | 9 |

`creadoEn` escalonado cada 3 horas desde 2026-12-01 15:00 UTC (fecha fija, el seed es determinista). Las tareas se identifican por `(userId, titulo)` para que el seed sea idempotente.
