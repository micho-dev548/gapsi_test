// Crea un error con la forma de AD-3 que errorHandler sabe responder.
export function httpError(status, code, message) {
  return Object.assign(new Error(message), { status, code, expose: message })
}

// Responde directo con la forma única del error (AD-3).
export function sendError(res, status, code, message) {
  res.status(status).json({ error: { code, message } })
}
