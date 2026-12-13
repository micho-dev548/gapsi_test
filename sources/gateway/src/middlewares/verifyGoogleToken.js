import { OAuth2Client } from 'google-auth-library'
import { sendError } from './httpError.js'

// Verificador real: valida firma, vencimiento, emisor y audience = GOOGLE_CLIENT_ID (AD-1).
// El cliente se inyecta para poder simularlo en los tests.
export function createGoogleVerifier(clientId, client = new OAuth2Client()) {
  return {
    async verify(idToken) {
      if (!clientId) throw new Error('GOOGLE_CLIENT_ID no configurado')
      const ticket = await client.verifyIdToken({ idToken, audience: clientId })
      const payload = ticket.getPayload()
      if (!payload?.sub) throw new Error('el token no trae sub')
      return {
        sub: payload.sub,
        email: payload.email ?? '',
        name: payload.name ?? '',
        picture: payload.picture ?? '',
      }
    },
  }
}

const BEARER = /^Bearer\s+(\S+)\s*$/i

// Sin token válido corta con 401 y la cadena no llega al proxy (E01-REQ-01, INV-3).
// Si es válido deja la identidad en req.user para el siguiente eslabón.
export function verifyGoogleToken(verifier, logger = console) {
  return async (req, res, next) => {
    const match = BEARER.exec(req.headers.authorization ?? '')
    if (!match) return sendError(res, 401, 'UNAUTHORIZED', 'Falta el token de Google')
    try {
      req.user = await verifier.verify(match[1])
    } catch (err) {
      logger.warn(`gateway: token rechazado: ${err.message}`)
      return sendError(res, 401, 'UNAUTHORIZED', 'El token de Google no es válido')
    }
    next()
  }
}
