import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import http from 'node:http'
import { after, before, describe, test } from 'node:test'
import { GraphQLError } from 'graphql'
import { createRootValue, formatError } from '../src/graphql/resolvers.js'
import { PAYLOAD, startGateway } from './helpers.js'

const TASK = { id: 't1', titulo: 'Comprar pan', descripcion: '', completada: false, creadoEn: '2026-12-12T18:30:15.123Z' }
const USER = {
  id: PAYLOAD.sub,
  nombre: PAYLOAD.name,
  email: PAYLOAD.email,
  foto: PAYLOAD.picture,
  creadoEn: '2026-12-01T09:00:00.000Z',
  ultimoAcceso: '2026-12-12T18:30:15.123Z',
}
const goError = (code, message) => JSON.stringify({ error: { code, message } })

// Servicio Go simulado para GraphQL: responde según "MÉTODO ruta" y guarda cada request.
async function startFakeGo() {
  const calls = []
  const routes = {
    'GET /tasks?limit=2&cursor=abc': [200, JSON.stringify({ items: [TASK], nextCursor: 'c2' })],
    'GET /tasks': [200, JSON.stringify({ items: [], nextCursor: null })],
    'GET /tasks?limit=99': [400, goError('VALIDATION_ERROR', 'limit debe estar entre 1 y 50')],
    'POST /tasks': (body) => [201, JSON.stringify({ ...TASK, ...JSON.parse(body) })],
    'PATCH /tasks/t1': (body) => [200, JSON.stringify({ ...TASK, ...JSON.parse(body) })],
    'PATCH /tasks/nope': [404, goError('NOT_FOUND', 'La tarea no existe')],
    'PATCH /tasks/otra': [403, goError('FORBIDDEN', 'No tienes permiso sobre esta tarea')],
    'PATCH /tasks/borrada': [410, goError('TASK_DELETED', 'La tarea ha sido eliminada')],
    'DELETE /tasks/t1': [204, ''],
    'DELETE /tasks/borrada': [410, goError('TASK_DELETED', 'La tarea ha sido eliminada')],
    'DELETE /tasks/texto': [500, 'panic', 'text/plain'],
    'POST /login': [200, JSON.stringify(USER)],
  }
  const server = http.createServer((req, res) => {
    let body = ''
    req.on('data', (c) => (body += c))
    req.on('end', () => {
      calls.push({ method: req.method, url: req.url, headers: req.headers, body })
      let route = routes[`${req.method} ${req.url}`] ?? [500, goError('INTERNAL_ERROR', 'ruta no simulada')]
      if (typeof route === 'function') route = route(body)
      const [status, payload, type = 'application/json'] = route
      res.writeHead(status, status === 204 ? {} : { 'Content-Type': type })
      res.end(payload)
    })
  })
  await new Promise((r) => server.listen(0, r))
  return { calls, url: `http://localhost:${server.address().port}`, close: () => server.close() }
}

function gql(url, query, variables, headers = { Authorization: 'Bearer good' }) {
  return fetch(`${url}/graphql`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...headers },
    body: JSON.stringify({ query, variables }),
  })
}

describe('POST /graphql', () => {
  let go, gw
  before(async () => {
    go = await startFakeGo()
    gw = await startGateway({ goUrl: go.url })
  })
  after(() => {
    gw.close()
    go.close()
  })

  const unauthorized = [
    { name: 'sin token', headers: {}, message: 'Falta el token de Google' },
    { name: 'token inválido', headers: { Authorization: 'Bearer falso' }, message: 'El token de Google no es válido' },
  ]
  for (const tc of unauthorized) {
    test(`401 ${tc.name}, sin llamar a Go`, async () => {
      const before = go.calls.length
      const res = await gql(gw.url, '{ me { id } }', undefined, tc.headers)
      assert.equal(res.status, 401)
      assert.deepEqual(await res.json(), { error: { code: 'UNAUTHORIZED', message: tc.message } })
      assert.equal(go.calls.length, before)
    })
  }

  test('query tasks pagina con limit y cursor y reenvía la identidad', async () => {
    const res = await gql(gw.url, 'query($l: Int, $c: String) { tasks(limit: $l, cursor: $c) { items { id titulo descripcion completada creadoEn } nextCursor } }', { l: 2, c: 'abc' })
    assert.equal(res.status, 200)
    assert.deepEqual(await res.json(), { data: { tasks: { items: [TASK], nextCursor: 'c2' } } })
    const call = go.calls.at(-1)
    assert.equal(call.url, '/tasks?limit=2&cursor=abc')
    assert.equal(call.headers['x-user-id'], PAYLOAD.sub)
    assert.equal(call.headers['x-user-name'], 'Jos%C3%A9%20P%C3%A9rez')
    assert.equal(call.headers.authorization, undefined, 'el token del usuario no llega a Go')
  })

  test('query tasks sin argumentos y última página', async () => {
    const res = await gql(gw.url, '{ tasks { items { id } nextCursor } }')
    assert.deepEqual(await res.json(), { data: { tasks: { items: [], nextCursor: null } } })
    assert.equal(go.calls.at(-1).url, '/tasks')
  })

  test('query me usa POST /login', async () => {
    const res = await gql(gw.url, '{ me { id nombre email foto creadoEn ultimoAcceso } }')
    assert.deepEqual(await res.json(), { data: { me: USER } })
    assert.equal(go.calls.at(-1).method, 'POST')
    assert.equal(go.calls.at(-1).url, '/login')
  })

  test('mutation createTask envía titulo y descripcion', async () => {
    const res = await gql(gw.url, 'mutation { createTask(titulo: "Pagar luz", descripcion: "hoy") { id titulo descripcion completada } }')
    assert.deepEqual(await res.json(), { data: { createTask: { id: 't1', titulo: 'Pagar luz', descripcion: 'hoy', completada: false } } })
    const call = go.calls.at(-1)
    assert.equal(call.method, 'POST')
    assert.equal(call.headers['content-type'], 'application/json')
    assert.deepEqual(JSON.parse(call.body), { titulo: 'Pagar luz', descripcion: 'hoy' })
  })

  test('mutation createTask sin descripcion no la envía', async () => {
    await gql(gw.url, 'mutation { createTask(titulo: "Solo título") { id } }')
    assert.deepEqual(JSON.parse(go.calls.at(-1).body), { titulo: 'Solo título' })
  })

  test('mutation setCompletada hace PATCH con completada', async () => {
    const res = await gql(gw.url, 'mutation { setCompletada(id: "t1", completada: true) { id completada } }')
    assert.deepEqual(await res.json(), { data: { setCompletada: { id: 't1', completada: true } } })
    assert.equal(go.calls.at(-1).method, 'PATCH')
    assert.deepEqual(JSON.parse(go.calls.at(-1).body), { completada: true })
  })

  test('mutation deleteTask devuelve true con el 204 de Go', async () => {
    const res = await gql(gw.url, 'mutation { deleteTask(id: "t1") }')
    assert.deepEqual(await res.json(), { data: { deleteTask: true } })
    assert.equal(go.calls.at(-1).method, 'DELETE')
    assert.equal(go.calls.at(-1).url, '/tasks/t1')
  })

  // AD-3: el código de Go pasa a extensions.code y el HTTP status a extensions.status.
  const errors = [
    { name: '404 NOT_FOUND', query: 'mutation { setCompletada(id: "nope", completada: true) { id } }', field: 'setCompletada', code: 'NOT_FOUND', status: 404, message: 'La tarea no existe' },
    { name: '403 FORBIDDEN', query: 'mutation { setCompletada(id: "otra", completada: false) { id } }', field: 'setCompletada', code: 'FORBIDDEN', status: 403, message: 'No tienes permiso sobre esta tarea' },
    { name: '410 TASK_DELETED en setCompletada', query: 'mutation { setCompletada(id: "borrada", completada: true) { id } }', field: 'setCompletada', code: 'TASK_DELETED', status: 410, message: 'La tarea ha sido eliminada' },
    { name: '410 TASK_DELETED en deleteTask', query: 'mutation { deleteTask(id: "borrada") }', field: 'deleteTask', code: 'TASK_DELETED', status: 410, message: 'La tarea ha sido eliminada' },
    { name: '400 VALIDATION_ERROR', query: '{ tasks(limit: 99) { nextCursor } }', field: 'tasks', code: 'VALIDATION_ERROR', status: 400, message: 'limit debe estar entre 1 y 50' },
    { name: 'error de Go sin JSON → INTERNAL_ERROR', query: 'mutation { deleteTask(id: "texto") }', field: 'deleteTask', code: 'INTERNAL_ERROR', status: 500, message: 'Error interno del servidor' },
  ]
  for (const tc of errors) {
    test(`mapea ${tc.name}`, async () => {
      const res = await gql(gw.url, tc.query)
      assert.equal(res.status, 200)
      const body = await res.json()
      assert.equal(body.data, null)
      assert.equal(body.errors.length, 1)
      assert.equal(body.errors[0].message, tc.message)
      assert.deepEqual(body.errors[0].path, [tc.field])
      assert.deepEqual(body.errors[0].extensions, { code: tc.code, status: tc.status })
    })
  }

  test('el id se codifica en la ruta hacia Go', async () => {
    await gql(gw.url, 'mutation { deleteTask(id: "a/b") }')
    assert.equal(go.calls.at(-1).url, '/tasks/a%2Fb')
  })

  // GraphQL over HTTP: con application/json la validación falla con 200; con graphql-response+json, 400.
  const invalid = [
    { accept: 'application/json', status: 200 },
    { accept: 'application/graphql-response+json', status: 400 },
  ]
  for (const tc of invalid) {
    test(`query inválida (${tc.accept}) responde ${tc.status} sin llamar a Go`, async () => {
      const before = go.calls.length
      const res = await gql(gw.url, '{ noExiste }', undefined, { Authorization: 'Bearer good', Accept: tc.accept })
      assert.equal(res.status, tc.status)
      const body = await res.json()
      assert.equal(body.data, undefined)
      assert.ok(body.errors.length > 0)
      assert.equal(go.calls.length, before)
    })
  }

  test('descarta X-User-* del cliente', async () => {
    await gql(gw.url, '{ me { id } }', undefined, { Authorization: 'Bearer good', 'X-User-Id': 'otro' })
    assert.equal(go.calls.at(-1).headers['x-user-id'], PAYLOAD.sub)
  })
})

describe('POST /graphql: servicio Go y token de servicio', () => {
  test('envía el token de servicio cuando SERVICE_AUTH está activo', async () => {
    const go = await startFakeGo()
    const gw = await startGateway({ goUrl: go.url, serviceTokenProvider: { getAuthorization: async () => 'Bearer svc-token' } })
    try {
      const res = await gql(gw.url, '{ me { id } }')
      assert.deepEqual(await res.json(), { data: { me: { id: PAYLOAD.sub } } })
      assert.equal(go.calls.at(-1).headers.authorization, 'Bearer svc-token')
    } finally {
      gw.close()
      go.close()
    }
  })

  const unavailable = [
    { name: 'sin token de servicio', goUrl: null, serviceTokenProvider: { getAuthorization: async () => { throw new Error('sin metadata') } } },
    { name: 'Go caído', goUrl: 'http://127.0.0.1:1', serviceTokenProvider: null },
  ]
  for (const tc of unavailable) {
    test(`${tc.name}: BAD_GATEWAY 502`, async () => {
      const go = await startFakeGo()
      const gw = await startGateway({ goUrl: tc.goUrl ?? go.url, serviceTokenProvider: tc.serviceTokenProvider })
      try {
        const body = await (await gql(gw.url, '{ tasks { nextCursor } }')).json()
        assert.equal(body.errors[0].message, 'El servicio de tareas no está disponible')
        assert.deepEqual(body.errors[0].extensions, { code: 'BAD_GATEWAY', status: 502 })
        assert.equal(go.calls.length, 0)
      } finally {
        gw.close()
        go.close()
      }
    })
  }
})

test('oas/schema.graphql es idéntico al schema que sirve el gateway', async (t) => {
  const served = await readFile(new URL('../src/graphql/schema.graphql', import.meta.url), 'utf8')
  let published
  try {
    published = await readFile(new URL('../../../oas/schema.graphql', import.meta.url), 'utf8')
  } catch {
    return t.skip('oas/ no está disponible (build fuera del repo)')
  }
  assert.equal(published, served)
})

describe('resolvers: errores internos', () => {
  const silent = { error() {} }

  test('un error que no es de Go sale del resolver sin traducir', async () => {
    const boom = new Error('bug')
    const ctx = { user: PAYLOAD, api: { request: async () => { throw boom } } }
    await assert.rejects(createRootValue().me({}, ctx), (err) => err === boom)
  })

  const cases = [
    {
      name: 'error de resolver sin code se oculta como INTERNAL_ERROR',
      err: new GraphQLError('detalle interno', { path: ['me'], originalError: new Error('detalle interno') }),
      want: { message: 'Error interno del servidor', extensions: { code: 'INTERNAL_ERROR', status: 500 }, path: ['me'] },
    },
    {
      name: 'error con code de Go pasa igual',
      err: new GraphQLError('La tarea no existe', { originalError: new Error('x'), extensions: { code: 'NOT_FOUND', status: 404 } }),
      want: { message: 'La tarea no existe', extensions: { code: 'NOT_FOUND', status: 404 } },
    },
    {
      name: 'error de validación (sin originalError) pasa igual',
      err: new GraphQLError('Cannot query field "x"'),
      want: { message: 'Cannot query field "x"', extensions: {} },
    },
  ]
  for (const tc of cases) {
    test(tc.name, () => {
      const got = formatError(tc.err, silent)
      assert.equal(got.message, tc.want.message)
      assert.deepEqual({ ...got.extensions }, tc.want.extensions)
      if (tc.want.path) assert.deepEqual(got.path, tc.want.path)
    })
  }
})
