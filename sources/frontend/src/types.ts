// Tipos del dominio según oas/openapi.yaml (campos en español).

export type User = {
  id: string
  nombre: string
  email: string
  foto: string
  creadoEn: string
  ultimoAcceso: string
}

export type Task = {
  id: string
  titulo: string
  descripcion: string
  completada: boolean
  creadoEn: string
}

export type TaskPage = {
  items: Task[]
  nextCursor: string | null
}

export type CreateTaskInput = {
  titulo: string
  descripcion?: string
}

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'INVALID_CURSOR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'ALREADY_REGISTERED'
  | 'TASK_DELETED'
  | 'INTERNAL_ERROR'
  | 'BAD_GATEWAY'
  | 'NETWORK_ERROR'

// Error normalizado por taskService; status 0 = sin respuesta (red).
export class ApiError extends Error {
  readonly status: number
  readonly code: ApiErrorCode

  constructor(status: number, code: ApiErrorCode, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

// Límites de validación de la tarea (contrato).
export const TITULO_MAX = 100
export const DESCRIPCION_MAX = 500
