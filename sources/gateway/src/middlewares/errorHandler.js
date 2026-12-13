// Último eslabón de la cadena: todo error sale con la forma de AD-3 y sin detalles internos.
export function errorHandler(logger = console) {
  // eslint-disable-next-line no-unused-vars
  return (err, _req, res, next) => {
    if (res.headersSent) return next(err)
    const status = err.status ?? err.statusCode ?? 500
    if (err.code && err.expose) {
      return res.status(status).json({ error: { code: err.code, message: err.expose } })
    }
    if (status >= 400 && status < 500) {
      return res.status(status).json({ error: { code: 'VALIDATION_ERROR', message: 'Petición inválida' } })
    }
    logger.error(`gateway: error interno: ${err.message}`)
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Error interno del servidor' } })
  }
}
