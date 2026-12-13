import {
  ApiError,
  type ApiErrorCode,
  type CreateTaskInput,
  type Task,
  type TaskPage,
  type User,
} from '../types'
import { config } from './config'

// PATTERN: Facade — única puerta al gateway: oculta fetch, URL base, header Authorization,
// JSON y la normalización de errores; componentes y hooks nunca llaman a fetch.

let token: string | null = null
let onUnauthorized: (() => void) | null = null

const GENERIC_ERROR = 'No se pudo conectar con el servidor. Intenta de nuevo.'

function setToken(value: string | null) {
  token = value
}

function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let res: Response
  try {
    res = await fetch(`${config.apiUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', GENERIC_ERROR)
  }

  if (res.ok) {
    return (res.status === 204 ? undefined : await res.json()) as T
  }

  const error = await toApiError(res)
  // Un 401 en cualquier llamada cierra la sesión (FR-023).
  if (res.status === 401) onUnauthorized?.()
  throw error
}

// Lee la forma común { error: { code, message } } (AD-3).
async function toApiError(res: Response): Promise<ApiError> {
  try {
    const data = (await res.json()) as { error?: { code?: string; message?: string } }
    if (data.error?.code && data.error.message) {
      return new ApiError(res.status, data.error.code as ApiErrorCode, data.error.message)
    }
  } catch {
    // Cuerpo vacío o no JSON: se usa el mensaje genérico.
  }
  const code: ApiErrorCode = res.status === 401 ? 'UNAUTHORIZED' : 'INTERNAL_ERROR'
  return new ApiError(res.status, code, GENERIC_ERROR)
}

function login(idToken: string): Promise<User> {
  setToken(idToken)
  return request<User>('POST', '/login')
}

function listTasks({ cursor, limit = 10 }: { cursor?: string | null; limit?: number } = {}) {
  const params = new URLSearchParams({ limit: String(limit) })
  if (cursor) params.set('cursor', cursor)
  return request<TaskPage>('GET', `/tasks?${params}`)
}

function createTask(input: CreateTaskInput) {
  return request<Task>('POST', '/tasks', {
    titulo: input.titulo.trim(),
    descripcion: input.descripcion?.trim() ?? '',
  })
}

function toggleTask(id: string, completada: boolean) {
  return request<Task>('PATCH', `/tasks/${encodeURIComponent(id)}`, { completada })
}

function deleteTask(id: string) {
  return request<void>('DELETE', `/tasks/${encodeURIComponent(id)}`)
}

export const taskService = {
  setToken,
  setUnauthorizedHandler,
  login,
  listTasks,
  createTask,
  toggleTask,
  deleteTask,
}
