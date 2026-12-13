import { Router } from 'express'
import { forwardIdentity } from '../middlewares/forwardIdentity.js'
import { verifyGoogleToken } from '../middlewares/verifyGoogleToken.js'

// Rutas protegidas que se reenvían al servicio Go (/tasks incluye /tasks/{id}).
export const PROTECTED_PATHS = ['/login', '/register', '/tasks']

// Tramo protegido de la cadena: verifyGoogleToken → forwardIdentity → proxy al servicio Go.
export function protectedRoutes({ verifier, tasksServiceClient, logger }) {
  const router = Router()
  router.use(PROTECTED_PATHS, verifyGoogleToken(verifier, logger), forwardIdentity, tasksServiceClient)
  return router
}
