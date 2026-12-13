// Headers internos con la identidad para el servicio Go (E01-REQ-03, AD-2). Nombre y foto van
// percent-encoded porque los headers HTTP no admiten texto fuera de ASCII.
export function identityHeaders({ sub, email, name, picture }) {
  return {
    'x-user-id': sub,
    'x-user-email': email,
    'x-user-name': encodeURIComponent(name),
    'x-user-picture': encodeURIComponent(picture),
  }
}

// Pone la identidad interna en el request que el proxy reenvía a Go.
export function forwardIdentity(req, _res, next) {
  Object.assign(req.headers, identityHeaders(req.user))
  next()
}
