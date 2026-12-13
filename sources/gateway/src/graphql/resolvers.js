import { GraphQLError } from 'graphql'
import { identityHeaders } from '../middlewares/forwardIdentity.js'
import { TasksServiceError } from '../proxy/tasksServiceClient.js'

const INTERNAL = { code: 'INTERNAL_ERROR', status: 500, message: 'Error interno del servidor' }

// Traduce el error de Go (AD-3) a GraphQL: code y status en extensions.
function toGraphQLError(err) {
  if (err instanceof TasksServiceError) {
    return new GraphQLError(err.message, { extensions: { code: err.code, status: err.status } })
  }
  return err
}

// PATTERN: Facade — los resolvers dan una sola fachada GraphQL sobre los endpoints REST del
// servicio Go; solo orquestan (ruta, método, body e identidad) y no duplican reglas de negocio.
export function createRootValue() {
  // Llama a Go con la identidad del token verificado y traduce los errores.
  const call = async (ctx, method, path, body) => {
    try {
      return await ctx.api.request(method, path, { headers: identityHeaders(ctx.user), body })
    } catch (err) {
      throw toGraphQLError(err)
    }
  }
  const taskPath = (id) => `/tasks/${encodeURIComponent(id)}`

  return {
    tasks({ limit, cursor }, ctx) {
      const qs = new URLSearchParams()
      if (limit != null) qs.set('limit', String(limit))
      if (cursor != null) qs.set('cursor', cursor)
      const query = qs.toString()
      return call(ctx, 'GET', query ? `/tasks?${query}` : '/tasks')
    },
    // No hay GET /me en Go: /login es idempotente (AD-6) y devuelve el User completo.
    me(_args, ctx) {
      return call(ctx, 'POST', '/login')
    },
    createTask({ titulo, descripcion }, ctx) {
      return call(ctx, 'POST', '/tasks', descripcion == null ? { titulo } : { titulo, descripcion })
    },
    setCompletada({ id, completada }, ctx) {
      return call(ctx, 'PATCH', taskPath(id), { completada })
    },
    async deleteTask({ id }, ctx) {
      await call(ctx, 'DELETE', taskPath(id))
      return true
    },
  }
}

// Errores sin extensions.code que salgan de un resolver (bugs) se ocultan como INTERNAL_ERROR.
export function formatError(err, logger = console) {
  if (err instanceof GraphQLError && err.originalError && !err.extensions?.code) {
    logger.error(`gateway: error interno en GraphQL: ${err.originalError.message}`)
    return new GraphQLError(INTERNAL.message, {
      nodes: err.nodes,
      path: err.path,
      extensions: { code: INTERNAL.code, status: INTERNAL.status },
    })
  }
  return err
}
