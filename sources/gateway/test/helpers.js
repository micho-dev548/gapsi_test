import http from 'node:http'
import { createApp } from '../src/app.js'

// Identidad que devuelve el verificador simulado para el token "good".
export const PAYLOAD = {
  sub: 'sub-123',
  email: 'jose@example.com',
  name: 'José Pérez',
  picture: 'https://lh3.googleusercontent.com/a/x?s=96&c=1',
}

// Verificador simulado: solo "good" es válido; cuenta las llamadas.
export function fakeVerifier() {
  const v = {
    calls: 0,
    async verify(token) {
      v.calls++
      if (token !== 'good') throw new Error('token inválido')
      return PAYLOAD
    },
  }
  return v
}

// Servicio Go simulado: guarda cada request y responde según la ruta.
export async function startFakeGo() {
  const calls = []
  const server = http.createServer((req, res) => {
    let body = ''
    req.on('data', (c) => (body += c))
    req.on('end', () => {
      calls.push({ method: req.method, url: req.url, headers: req.headers, body })
      if (req.url === '/register') {
        res.writeHead(409, { 'Content-Type': 'application/json' })
        return res.end('{"error":{"code":"ALREADY_REGISTERED","message":"El usuario ya está registrado"}}')
      }
      if (req.url === '/tasks/borrada') {
        res.writeHead(410, { 'Content-Type': 'application/json', 'X-Go': 'si' })
        return res.end('{"error":{"code":"TASK_DELETED","message":"La tarea ha sido eliminada"}}')
      }
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ ok: true }))
    })
  })
  await new Promise((r) => server.listen(0, r))
  return { calls, url: `http://localhost:${server.address().port}`, close: () => server.close() }
}

// Levanta el gateway con dependencias simuladas y devuelve su URL base.
export async function startGateway({ goUrl, verifier = fakeVerifier(), serviceTokenProvider = null, allowedOrigins } = {}) {
  const app = createApp({
    config: {
      googleClientId: 'test-client-id',
      tasksServiceUrl: goUrl ?? 'http://localhost:1',
      allowedOrigins: allowedOrigins ?? ['http://localhost:5173'],
      serviceAuth: serviceTokenProvider !== null,
    },
    verifier,
    serviceTokenProvider,
    logger: { info() {}, warn() {}, error() {} },
  })
  const server = app.listen(0)
  await new Promise((r) => server.once('listening', r))
  return { url: `http://localhost:${server.address().port}`, verifier, close: () => server.close() }
}

