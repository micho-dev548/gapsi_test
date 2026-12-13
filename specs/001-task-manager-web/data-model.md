# Data Model: Task Manager web (Fase 1)

Modelos del lado del cliente. Los nombres siguen el contrato `oas/openapi.yaml` (campos de
dominio en español). El front no persiste datos propios salvo la sesión en `sessionStorage`.

## User (respuesta de `POST /login`)

| Campo | Tipo | Notas |
|---|---|---|
| `id` | string | `sub` de Google |
| `nombre` | string | Se muestra en el header |
| `email` | string | Se muestra en el header |
| `foto` | string | URL; puede ser vacía (se muestra un avatar con iniciales) |
| `creadoEn` | string ISO 8601 | No se muestra |
| `ultimoAcceso` | string ISO 8601 | No se muestra |

## Session (estado de `AuthContext`, persistido en `sessionStorage`)

| Campo | Tipo | Notas |
|---|---|---|
| `token` | string | ID token de Google (JWT) |
| `user` | User | Último usuario devuelto por `/login` |
| `expiresAt` | number (ms) | Derivado del claim `exp` del token; no se verifica la firma |

Transiciones:

```text
anonymous ──(credential de GIS)──▶ authenticating ──(200 /login)──▶ authenticated
authenticating ──(401/5xx/red)──▶ anonymous (+ aviso)
authenticated ──(logout | 401 en cualquier request | token vencido al recargar)──▶ anonymous
```

## Task (elemento de `TaskPage.items` y respuesta de crear y completar)

| Campo | Tipo | Validación en el front | Presentación |
|---|---|---|---|
| `id` | string | — | Primeros 6 caracteres, gris y pequeño; completo en `title` |
| `titulo` | string | Obligatorio; 1–100 tras recortar espacios | Tachado si `completada` |
| `descripcion` | string | Opcional; ≤ 500 | Se oculta si es vacía |
| `completada` | boolean | — | Checkbox; `line-through` si `true` |
| `creadoEn` | string ISO 8601 UTC | — | `dd-mmm-yy` y `hh:mm` en hora local |

Transiciones de una tarea en la UI:

```text
pendiente ⇄ completada        (PATCH /tasks/{id} { completada })
cualquiera ──(DELETE 204 | 404 | 410)──▶ fuera de la lista
```

Estado efímero por tarea en la lista: `busy: boolean` (hay un PATCH o DELETE en curso; bloquea
acciones repetidas).

## TaskPage (respuesta de `GET /tasks`)

| Campo | Tipo | Notas |
|---|---|---|
| `items` | Task[] | Hasta `limit` (10) tareas, `creadoEn` desc |
| `nextCursor` | string \| null | Opaco; `null` = última página |

## CreateTaskInput (body de `POST /tasks`)

| Campo | Tipo | Regla |
|---|---|---|
| `titulo` | string | Se envía recortado; 1–100 |
| `descripcion` | string | Opcional; ≤ 500; se envía `''` si está vacía |

## ApiError (error normalizado por `taskService`)

| Campo | Tipo | Notas |
|---|---|---|
| `status` | number | 0 si no hubo respuesta (red) |
| `code` | string | `VALIDATION_ERROR`, `INVALID_CURSOR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `ALREADY_REGISTERED`, `TASK_DELETED`, `INTERNAL_ERROR`, `BAD_GATEWAY` o `NETWORK_ERROR` (solo front) |
| `message` | string | El `message` de la API, o uno genérico en español |

Reacción de la UI por código (FR-023 a FR-026):

| Status / code | Reacción |
|---|---|
| 401 `UNAUTHORIZED` | `logout()` + aviso de sesión vencida |
| 403 `FORBIDDEN` | Aviso con el mensaje; la tarea se queda |
| 404 `NOT_FOUND` | Aviso + quitar la tarea |
| 410 `TASK_DELETED` | Aviso "La tarea ha sido eliminada" + quitar la tarea |
| 400 `VALIDATION_ERROR` | Mensaje junto al formulario o aviso; se conserva lo escrito |
| 400 `INVALID_CURSOR` | Recargar desde la primera página |
| 500/502/`NETWORK_ERROR` | Aviso genérico + reintentar |
