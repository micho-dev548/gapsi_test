import express from 'express'

// Crea la app sin escuchar puerto, para poder probarla en los tests.
export function createApp() {
  const app = express()
  app.use(express.json())

  app.get('/health', (_req, res) => res.json({ status: 'ok' }))

  return app
}
