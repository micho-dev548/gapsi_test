import { GoogleAuth } from 'google-auth-library'
import { createProxyMiddleware } from 'http-proxy-middleware'
import { httpError, sendError } from '../middlewares/httpError.js'

const UNAVAILABLE = 'El servicio de tareas no está disponible'

// Obtiene el ID token de servicio con audience = TASKS_SERVICE_URL (AD-5). google-auth-library
// lo cachea y lo renueva; auth se inyecta para simularlo en los tests.
export function createServiceTokenProvider(audience, auth = new GoogleAuth()) {
  let client = null
  return {
    async getAuthorization() {
      try {
        client ??= auth.getIdTokenClient(audience)
        const headers = await (await client).getRequestHeaders()
        const value = headers.get('authorization')
        if (!value) throw new Error('Google no devolvió Authorization')
        return value
      } catch (err) {
        client = null // el siguiente request vuelve a intentarlo
        throw err
      }
    },
  }
}

// PATTERN: Proxy — tasksServiceClient es el sustituto local del servicio Go: el resto del gateway
// no sabe dónde vive ni cómo se autentica. Reemplaza el token del usuario por el de servicio
// (o lo quita en local), conserva ruta, query y body, y reenvía la respuesta de Go sin cambios.
export function createTasksServiceClient({ target, serviceTokenProvider = null, logger = console }) {
  const proxy = createProxyMiddleware({
    target,
    changeOrigin: true, // Cloud Run enruta por Host
    // Express quita el prefijo montado de req.url; se reenvía la ruta original completa.
    pathRewrite: (_path, req) => req.originalUrl,
    // Sin los plugins por defecto (responden en texto plano). Con un listener de 'error', httpxy no
    // propaga el fallo a next(), así que este responde el 502 con la forma de AD-3.
    ejectPlugins: true,
    plugins: [
      (proxyServer) =>
        proxyServer.on('error', (err, req, res) => {
          logger.error(`gateway: no se pudo llamar al servicio Go (${req.method} ${req.originalUrl}): ${err.message}`)
          if (typeof res?.writeHead !== 'function') return res?.destroy?.()
          if (res.headersSent) return res.end()
          sendError(res, 502, 'BAD_GATEWAY', UNAVAILABLE)
        }),
    ],
  })

  return async function tasksServiceClient(req, res, next) {
    // El token del usuario nunca llega a Go (AD-1).
    delete req.headers.authorization
    if (serviceTokenProvider) {
      try {
        req.headers.authorization = await serviceTokenProvider.getAuthorization()
      } catch (err) {
        logger.error(`gateway: no se obtuvo el token de servicio: ${err.message}`)
        return next(httpError(502, 'BAD_GATEWAY', UNAVAILABLE))
      }
    }
    return proxy(req, res, next)
  }
}

// Error del servicio Go (o de llegar a él) con el código y status de AD-3.
export class TasksServiceError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

// PATTERN: Proxy — variante programática del mismo sustituto para quien no reenvía un request
// tal cual (los resolvers GraphQL): misma URL, mismo token de servicio (AD-5) e identidad en X-User-*.
// Devuelve el JSON de Go o lanza TasksServiceError con el error de AD-3.
export function createTasksServiceApi({ target, serviceTokenProvider = null, logger = console, fetchImpl = fetch }) {
  return {
    async request(method, path, { headers = {}, body } = {}) {
      const outgoing = { ...headers }
      try {
        if (serviceTokenProvider) outgoing.authorization = await serviceTokenProvider.getAuthorization()
      } catch (err) {
        logger.error(`gateway: no se obtuvo el token de servicio: ${err.message}`)
        throw new TasksServiceError(502, 'BAD_GATEWAY', UNAVAILABLE)
      }
      if (body !== undefined) outgoing['content-type'] = 'application/json'

      let res
      try {
        res = await fetchImpl(new URL(path, target), {
          method,
          headers: outgoing,
          body: body === undefined ? undefined : JSON.stringify(body),
        })
      } catch (err) {
        logger.error(`gateway: no se pudo llamar al servicio Go (${method} ${path}): ${err.message}`)
        throw new TasksServiceError(502, 'BAD_GATEWAY', UNAVAILABLE)
      }

      if (res.status === 204) return null
      const data = await res.json().catch(() => null)
      if (res.ok) return data
      const error = data?.error
      if (error?.code && error?.message) throw new TasksServiceError(res.status, error.code, error.message)
      logger.error(`gateway: respuesta inesperada del servicio Go (${method} ${path}): ${res.status}`)
      throw new TasksServiceError(500, 'INTERNAL_ERROR', 'Error interno del servidor')
    },
  }
}
