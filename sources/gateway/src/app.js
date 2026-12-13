import express from 'express'
import { loadConfig } from './config/index.js'
import { cors } from './middlewares/cors.js'
import { errorHandler } from './middlewares/errorHandler.js'
import { sendError } from './middlewares/httpError.js'
import { stripUserHeaders } from './middlewares/stripUserHeaders.js'
import { createGoogleVerifier } from './middlewares/verifyGoogleToken.js'
import { createServiceTokenProvider, createTasksServiceApi, createTasksServiceClient } from './proxy/tasksServiceClient.js'
import { graphqlRoutes } from './routes/graphql.js'
import { protectedRoutes } from './routes/tasks.js'

// Crea la app sin escuchar puerto. El verificador de tokens y el proveedor del token de servicio
// se inyectan para simularlos en los tests; sin ellos se usan los reales de google-auth-library.
export function createApp({ config = loadConfig(), verifier, serviceTokenProvider, logger = console } = {}) {
  verifier ??= createGoogleVerifier(config.googleClientId)
  if (serviceTokenProvider === undefined) {
    serviceTokenProvider = config.serviceAuth ? createServiceTokenProvider(config.tasksServiceUrl) : null
  }
  const tasksServiceClient = createTasksServiceClient({ target: config.tasksServiceUrl, serviceTokenProvider, logger })
  // Mismo destino y token de servicio, para los resolvers GraphQL.
  const tasksServiceApi = createTasksServiceApi({ target: config.tasksServiceUrl, serviceTokenProvider, logger })

  const app = express()
  app.disable('x-powered-by')

  // PATTERN: Middleware (Chain of Responsibility) — cada eslabón resuelve una parte y decide si
  // sigue: cors → stripUserHeaders → verifyGoogleToken → forwardIdentity → tasksServiceClient →
  // errorHandler. Un eslabón que corta (preflight, 401) evita que la petición llegue a Go.
  app.use(cors(config.allowedOrigins))
  app.use(stripUserHeaders)

  // /health queda fuera de la autenticación.
  app.get('/health', (_req, res) => res.json({ status: 'ok' }))

  app.use(protectedRoutes({ verifier, tasksServiceClient, logger }))
  // POST /graphql: misma cadena (cors → stripUserHeaders → verifyGoogleToken) y resolvers sobre Go.
  app.use(graphqlRoutes({ verifier, tasksServiceApi, logger }))

  app.use((_req, res) => sendError(res, 404, 'NOT_FOUND', 'Ruta no encontrada'))
  app.use(errorHandler(logger))
  return app
}
