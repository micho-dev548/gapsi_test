const ALLOW_METHODS = 'GET, POST, PATCH, DELETE, OPTIONS'
const ALLOW_HEADERS = 'Authorization, Content-Type'

// CORS solo para los orígenes de ALLOWED_ORIGINS (E01-REQ-05). El preflight se responde aquí,
// antes de exigir token, porque el navegador no manda Authorization en OPTIONS.
export function cors(allowedOrigins) {
  const allowed = new Set(allowedOrigins)
  return (req, res, next) => {
    res.vary('Origin')
    const origin = req.headers.origin
    const ok = origin !== undefined && allowed.has(origin)
    if (ok) res.setHeader('Access-Control-Allow-Origin', origin)
    if (req.method !== 'OPTIONS') return next()
    if (ok) {
      res.setHeader('Access-Control-Allow-Methods', ALLOW_METHODS)
      res.setHeader('Access-Control-Allow-Headers', ALLOW_HEADERS)
      res.setHeader('Access-Control-Max-Age', '600')
    }
    // Origen no permitido: 204 sin cabeceras CORS, el navegador bloquea la petición real.
    res.status(204).end()
  }
}
