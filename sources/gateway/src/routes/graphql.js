import { readFileSync } from 'node:fs'
import { Router } from 'express'
import { buildSchema } from 'graphql'
import { createHandler } from 'graphql-http/lib/use/express'
import { verifyGoogleToken } from '../middlewares/verifyGoogleToken.js'
import { createRootValue, formatError } from '../graphql/resolvers.js'

const schema = buildSchema(readFileSync(new URL('../graphql/schema.graphql', import.meta.url), 'utf8'))

// POST /graphql en el mismo tramo protegido que REST: verifyGoogleToken → handler GraphQL.
// La identidad va en el contexto y los resolvers la reenvían a Go en X-User-*.
export function graphqlRoutes({ verifier, tasksServiceApi, logger }) {
  const router = Router()
  router.post(
    '/graphql',
    verifyGoogleToken(verifier, logger),
    createHandler({
      schema,
      rootValue: createRootValue(),
      context: (req) => ({ user: req.raw.user, api: tasksServiceApi }),
      formatError: (err) => formatError(err, logger),
    }),
  )
  return router
}
