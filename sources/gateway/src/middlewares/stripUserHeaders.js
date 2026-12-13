// Borra todo X-User-* que envíe el cliente: la identidad solo la pone el gateway (E01-REQ-02, INV-9).
export function stripUserHeaders(req, _res, next) {
  for (const name of Object.keys(req.headers)) {
    if (name.startsWith('x-user-')) delete req.headers[name]
  }
  next()
}
