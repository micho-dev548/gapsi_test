// Pone la identidad interna para el servicio Go (E01-REQ-03, AD-2). Nombre y foto van
// percent-encoded porque los headers HTTP no admiten texto fuera de ASCII.
export function forwardIdentity(req, _res, next) {
  const { sub, email, name, picture } = req.user
  req.headers['x-user-id'] = sub
  req.headers['x-user-email'] = email
  req.headers['x-user-name'] = encodeURIComponent(name)
  req.headers['x-user-picture'] = encodeURIComponent(picture)
  next()
}
