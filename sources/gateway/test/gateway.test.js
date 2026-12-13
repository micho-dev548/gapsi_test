import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { PAYLOAD, startFakeGo, startGateway } from './helpers.js'

const ORIGIN = 'http://localhost:5173'

describe('gateway con SERVICE_AUTH=false', () => {
  let go, gw
  before(async () => {
    go = await startFakeGo()
    gw = await startGateway({ goUrl: go.url })
  })
  after(() => {
    gw.close()
    go.close()
  })

  test('/health responde 200 sin token y sin llamar a Go', async () => {
    const before = go.calls.length
    const res = await fetch(`${gw.url}/health`)
    assert.equal(res.status, 200)
    assert.deepEqual(await res.json(), { status: 'ok' })
    assert.equal(go.calls.length, before)
  })

  // E01-REQ-01: 401 con la forma de AD-3 y sin llamar al servicio Go.
  const unauthorized = [
    { name: 'sin Authorization en /tasks', path: '/tasks', headers: {}, message: 'Falta el token de Google' },
    { name: 'sin Authorization en /login', path: '/login', method: 'POST', headers: {}, message: 'Falta el token de Google' },
    { name: 'sin Authorization en /register', path: '/register', method: 'POST', headers: {}, message: 'Falta el token de Google' },
    { name: 'esquema que no es Bearer', path: '/tasks', headers: { Authorization: 'Basic abc' }, message: 'Falta el token de Google' },
    { name: 'Bearer vacío', path: '/tasks', headers: { Authorization: 'Bearer   ' }, message: 'Falta el token de Google' },
    { name: 'token inválido', path: '/tasks', headers: { Authorization: 'Bearer falso' }, message: 'El token de Google no es válido' },
    { name: 'token inválido con X-User-Id del cliente', path: '/tasks/abc', headers: { Authorization: 'Bearer falso', 'X-User-Id': 'sub-123' }, message: 'El token de Google no es válido' },
  ]
  for (const tc of unauthorized) {
    test(`401: ${tc.name}`, async () => {
      const before = go.calls.length
      const res = await fetch(gw.url + tc.path, { method: tc.method ?? 'GET', headers: tc.headers })
      assert.equal(res.status, 401)
      assert.deepEqual(await res.json(), { error: { code: 'UNAUTHORIZED', message: tc.message } })
      assert.equal(go.calls.length, before, 'no debe llamar al servicio Go')
    })
  }

  // E01-REQ-02/03: se descarta X-User-* del cliente y se pone la identidad del token.
  test('reemplaza X-User-* del cliente por el sub del token y no reenvía el token del usuario', async () => {
    const res = await fetch(`${gw.url}/tasks?limit=5&cursor=abc`, {
      headers: {
        Authorization: 'Bearer good',
        'X-User-Id': 'otro',
        'X-User-Email': 'evil@example.com',
        'X-User-Admin': 'true',
      },
    })
    assert.equal(res.status, 200)
    const call = go.calls.at(-1)
    assert.equal(call.method, 'GET')
    assert.equal(call.url, '/tasks?limit=5&cursor=abc')
    assert.equal(call.headers['x-user-id'], PAYLOAD.sub)
    assert.equal(call.headers['x-user-email'], PAYLOAD.email)
    assert.equal(call.headers['x-user-name'], 'Jos%C3%A9%20P%C3%A9rez')
    assert.equal(decodeURIComponent(call.headers['x-user-picture']), PAYLOAD.picture)
    assert.equal(call.headers['x-user-admin'], undefined)
    assert.equal(call.headers.authorization, undefined)
  })

  test('reenvía método, ruta y body de POST /tasks', async () => {
    const body = JSON.stringify({ titulo: 'Comprar pan' })
    const res = await fetch(`${gw.url}/tasks`, {
      method: 'POST',
      headers: { Authorization: 'Bearer good', 'Content-Type': 'application/json' },
      body,
    })
    assert.equal(res.status, 200)
    const call = go.calls.at(-1)
    assert.equal(call.method, 'POST')
    assert.equal(call.url, '/tasks')
    assert.equal(call.body, body)
  })

  test('reenvía POST /login con la identidad', async () => {
    const res = await fetch(`${gw.url}/login`, { method: 'POST', headers: { Authorization: 'bearer good' } })
    assert.equal(res.status, 200)
    assert.equal(go.calls.at(-1).url, '/login')
    assert.equal(go.calls.at(-1).headers['x-user-id'], PAYLOAD.sub)
  })

  // AD-3: los errores de Go pasan sin cambios.
  const goErrors = [
    { path: '/register', method: 'POST', status: 409, body: '{"error":{"code":"ALREADY_REGISTERED","message":"El usuario ya está registrado"}}' },
    { path: '/tasks/borrada', method: 'PATCH', status: 410, body: '{"error":{"code":"TASK_DELETED","message":"La tarea ha sido eliminada"}}' },
  ]
  for (const tc of goErrors) {
    test(`reenvía tal cual el ${tc.status} de Go`, async () => {
      const res = await fetch(gw.url + tc.path, { method: tc.method, headers: { Authorization: 'Bearer good' } })
      assert.equal(res.status, tc.status)
      assert.equal(await res.text(), tc.body)
    })
  }

  // E01-REQ-05: CORS solo para ALLOWED_ORIGINS.
  test('CORS: origen permitido recibe cabeceras en /health y en respuestas de Go', async () => {
    for (const path of ['/health', '/tasks/borrada']) {
      const res = await fetch(gw.url + path, { headers: { Origin: ORIGIN, Authorization: 'Bearer good' } })
      assert.equal(res.headers.get('access-control-allow-origin'), ORIGIN, path)
      assert.match(res.headers.get('vary') ?? '', /Origin/, path)
    }
  })

  test('CORS: preflight de origen permitido responde 204 sin token y sin llamar a Go', async () => {
    const before = go.calls.length
    const res = await fetch(`${gw.url}/tasks/abc`, {
      method: 'OPTIONS',
      headers: { Origin: ORIGIN, 'Access-Control-Request-Method': 'PATCH', 'Access-Control-Request-Headers': 'authorization,content-type' },
    })
    assert.equal(res.status, 204)
    assert.equal(res.headers.get('access-control-allow-origin'), ORIGIN)
    assert.match(res.headers.get('access-control-allow-methods'), /PATCH/)
    assert.match(res.headers.get('access-control-allow-headers'), /Authorization/)
    assert.equal(go.calls.length, before)
  })

  test('CORS: origen no permitido no recibe cabeceras CORS', async () => {
    const before = go.calls.length
    const res = await fetch(`${gw.url}/health`, { headers: { Origin: 'https://evil.example.com' } })
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('access-control-allow-origin'), null)

    const pre = await fetch(`${gw.url}/tasks`, {
      method: 'OPTIONS',
      headers: { Origin: 'https://evil.example.com', 'Access-Control-Request-Method': 'GET' },
    })
    assert.equal(pre.status, 204)
    assert.equal(pre.headers.get('access-control-allow-origin'), null)
    assert.equal(pre.headers.get('access-control-allow-methods'), null)
    assert.equal(go.calls.length, before)
  })

  test('ruta desconocida responde 404 con la forma de AD-3', async () => {
    const res = await fetch(`${gw.url}/no-existe`)
    assert.equal(res.status, 404)
    assert.deepEqual(await res.json(), { error: { code: 'NOT_FOUND', message: 'Ruta no encontrada' } })
  })
})

// E01-REQ-04: con SERVICE_AUTH el proxy envía un ID token de servicio en lugar del del usuario.
describe('gateway con SERVICE_AUTH activo', () => {
  test('envía el token de servicio en Authorization', async () => {
    const go = await startFakeGo()
    const gw = await startGateway({ goUrl: go.url, serviceTokenProvider: { getAuthorization: async () => 'Bearer svc-token' } })
    try {
      const res = await fetch(`${gw.url}/tasks`, { headers: { Authorization: 'Bearer good' } })
      assert.equal(res.status, 200)
      assert.equal(go.calls.at(-1).headers.authorization, 'Bearer svc-token')
    } finally {
      gw.close()
      go.close()
    }
  })

  test('si no obtiene el token de servicio responde 502 sin llamar a Go', async () => {
    const go = await startFakeGo()
    const gw = await startGateway({
      goUrl: go.url,
      serviceTokenProvider: { getAuthorization: async () => { throw new Error('sin metadata server') } },
    })
    try {
      const res = await fetch(`${gw.url}/tasks`, { headers: { Authorization: 'Bearer good' } })
      assert.equal(res.status, 502)
      assert.deepEqual(await res.json(), { error: { code: 'BAD_GATEWAY', message: 'El servicio de tareas no está disponible' } })
      assert.equal(go.calls.length, 0)
    } finally {
      gw.close()
      go.close()
    }
  })
})

test('Go caído: 502 con la forma de AD-3', async () => {
  const gw = await startGateway({ goUrl: 'http://127.0.0.1:1' })
  try {
    const res = await fetch(`${gw.url}/tasks`, { headers: { Authorization: 'Bearer good' } })
    assert.equal(res.status, 502)
    assert.deepEqual(await res.json(), { error: { code: 'BAD_GATEWAY', message: 'El servicio de tareas no está disponible' } })
  } finally {
    gw.close()
  }
})
