# Contratos internos del frontend

El contrato HTTP es `oas/openapi.yaml` (no se duplica aquí). Este archivo fija las interfaces
entre capas del frontend para que componentes, hooks y servicios se construyan por separado.

## Facade: `services/taskService.ts`

Única puerta al gateway. Agrega `Authorization: Bearer <token>`, arma la URL con
`VITE_API_URL`, serializa JSON y normaliza errores a `ApiError`.

| Función | HTTP | Éxito | Errores esperados |
|---|---|---|---|
| `login(token)` | `POST /login` | `User` (200) | 401, 500, 502 |
| `listTasks({ cursor?, limit = 10 })` | `GET /tasks?limit&cursor` | `TaskPage` | 400 (`VALIDATION_ERROR`, `INVALID_CURSOR`), 401, 500, 502 |
| `createTask({ titulo, descripcion })` | `POST /tasks` | `Task` (201) | 400, 401, 500, 502 |
| `toggleTask(id, completada)` | `PATCH /tasks/{id}` | `Task` (200) | 400, 401, 403, 404, 410, 500, 502 |
| `deleteTask(id)` | `DELETE /tasks/{id}` | `void` (204) | 401, 403, 404, 410, 500, 502 |
| `setToken(token \| null)` | — | Fija el token que usan las llamadas | — |
| `setUnauthorizedHandler(fn)` | — | Se llama ante cualquier 401 | — |

`/register` no se usa: `/login` registra al usuario si no existe (ver research R2).

## Provider: `context/AuthContext.tsx`

```ts
type AuthValue = {
  user: User | null;
  status: 'anonymous' | 'authenticating' | 'authenticated';
  notice: string | null;          // aviso para la pantalla de login (sesión vencida, error)
  signIn(credential: string): Promise<void>; // llama taskService.login
  signOut(): void;                // limpia sessionStorage, token y GIS auto-select
};
```

## Custom Hook: `hooks/useInfiniteTasks.ts`

```ts
type UseInfiniteTasks = {
  items: Task[];
  status: 'idle' | 'loading' | 'error' | 'done';
  error: ApiError | null;
  sentinelRef: (node: Element | null) => void; // se coloca al final de la lista
  retry(): void;
  prepend(task: Task): void;
  replace(task: Task): void;
  remove(id: string): void;
};
```

## Utilidades: `utils/`

- `formatDate(iso: string): string` → `dd-mmm-yy`, mes en español de 3 letras, hora local.
- `formatTime(iso: string): string` → `hh:mm`, 24 h, hora local.
- `shortId(id: string): string` → primeros 6 caracteres.
