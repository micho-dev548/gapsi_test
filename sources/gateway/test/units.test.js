import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { loadConfig } from '../src/config/index.js'
import { createGoogleVerifier } from '../src/middlewares/verifyGoogleToken.js'
import { errorHandler } from '../src/middlewares/errorHandler.js'
import { createServiceTokenProvider } from '../src/proxy/tasksServiceClient.js'

describe('loadConfig', () => {
  const cases = [
    {
      name: 'valores por defecto',
      env: {},
      want: { port: 8080, googleClientId: '', tasksServiceUrl: 'http://localhost:8081', allowedOrigins: [], serviceAuth: true },
    },
    {
      name: 'lee el entorno y separa los orígenes',
      env: {
        PORT: '9000',
        GOOGLE_CLIENT_ID: 'cid',
        TASKS_SERVICE_URL: 'https://go.run.app',
        ALLOWED_ORIGINS: ' http://localhost:5173 , https://app.web.app,, ',
        SERVICE_AUTH: 'false',
      },
      want: {
        port: 9000,
        googleClientId: 'cid',
        tasksServiceUrl: 'https://go.run.app',
        allowedOrigins: ['http://localhost:5173', 'https://app.web.app'],
        serviceAuth: false,
      },
    },
    { name: 'SERVICE_AUTH distinto de false lo deja activo', env: { SERVICE_AUTH: 'true' }, want: { serviceAuth: true } },
    { name: 'SERVICE_AUTH=FALSE también lo desactiva', env: { SERVICE_AUTH: ' FALSE ' }, want: { serviceAuth: false } },
  ]
  for (const tc of cases) {
    test(tc.name, () => {
      const got = loadConfig(tc.env)
      for (const [k, v] of Object.entries(tc.want)) assert.deepEqual(got[k], v, k)
    })
  }
})

describe('createGoogleVerifier', () => {
  // Cliente OAuth2 simulado: registra la audience y devuelve el payload indicado.
  const fakeClient = (payload, fail = false) => {
    const c = {
      calls: [],
      async verifyIdToken(opts) {
        c.calls.push(opts)
        if (fail) throw new Error('firma inválida')
        return { getPayload: () => payload }
      },
    }
    return c
  }

  test('valida con audience = GOOGLE_CLIENT_ID y devuelve la identidad', async () => {
    const client = fakeClient({ sub: 's1', email: 'a@b.c', name: 'Ana', picture: 'p', extra: 1 })
    const got = await createGoogleVerifier('cid', client).verify('tok')
    assert.deepEqual(client.calls, [{ idToken: 'tok', audience: 'cid' }])
    assert.deepEqual(got, { sub: 's1', email: 'a@b.c', name: 'Ana', picture: 'p' })
  })

  test('campos opcionales ausentes quedan vacíos', async () => {
    const got = await createGoogleVerifier('cid', fakeClient({ sub: 's1' })).verify('tok')
    assert.deepEqual(got, { sub: 's1', email: '', name: '', picture: '' })
  })

  const failures = [
    { name: 'sin GOOGLE_CLIENT_ID no llama a Google', clientId: '', client: fakeClient({ sub: 's1' }), calls: 0 },
    { name: 'firma inválida', clientId: 'cid', client: fakeClient(null, true), calls: 1 },
    { name: 'payload sin sub', clientId: 'cid', client: fakeClient({ email: 'a@b.c' }), calls: 1 },
    { name: 'payload vacío', clientId: 'cid', client: fakeClient(undefined), calls: 1 },
  ]
  for (const tc of failures) {
    test(`rechaza: ${tc.name}`, async () => {
      await assert.rejects(createGoogleVerifier(tc.clientId, tc.client).verify('tok'))
      assert.equal(tc.client.calls.length, tc.calls)
    })
  }

  test('sin cliente inyectado usa OAuth2Client de google-auth-library', () => {
    assert.equal(typeof createGoogleVerifier('cid').verify, 'function')
  })
})

describe('createServiceTokenProvider', () => {
  test('pide un IdTokenClient con audience = TASKS_SERVICE_URL una sola vez', async () => {
    const audiences = []
    const auth = {
      async getIdTokenClient(audience) {
        audiences.push(audience)
        return { getRequestHeaders: async () => new Headers({ Authorization: 'Bearer svc' }) }
      },
    }
    const provider = createServiceTokenProvider('https://go.run.app', auth)
    assert.equal(await provider.getAuthorization(), 'Bearer svc')
    assert.equal(await provider.getAuthorization(), 'Bearer svc')
    assert.deepEqual(audiences, ['https://go.run.app'])
  })

  test('falla si Google no devuelve Authorization', async () => {
    const auth = { getIdTokenClient: async () => ({ getRequestHeaders: async () => new Headers() }) }
    await assert.rejects(createServiceTokenProvider('https://go.run.app', auth).getAuthorization())
  })

  test('si falla, el siguiente intento vuelve a pedir el cliente', async () => {
    let n = 0
    const auth = {
      async getIdTokenClient() {
        if (++n === 1) throw new Error('sin metadata server')
        return { getRequestHeaders: async () => new Headers({ Authorization: 'Bearer svc' }) }
      },
    }
    const provider = createServiceTokenProvider('https://go.run.app', auth)
    await assert.rejects(provider.getAuthorization())
    assert.equal(await provider.getAuthorization(), 'Bearer svc')
  })

  test('sin auth inyectado usa GoogleAuth', () => {
    assert.equal(typeof createServiceTokenProvider('https://go.run.app').getAuthorization, 'function')
  })
})

describe('errorHandler', () => {
  const fakeRes = (headersSent = false) => {
    const r = {
      headersSent,
      code: 0,
      body: null,
      status(c) {
        r.code = c
        return r
      },
      json(b) {
        r.body = b
        return r
      },
    }
    return r
  }
  const silent = { error() {} }

  const cases = [
    { name: 'error con status y code', err: Object.assign(new Error('x'), { status: 502, code: 'BAD_GATEWAY', expose: 'Go caído' }), code: 502, body: { error: { code: 'BAD_GATEWAY', message: 'Go caído' } } },
    { name: 'error desconocido es 500 sin detalle', err: new Error('detalle interno'), code: 500, body: { error: { code: 'INTERNAL_ERROR', message: 'Error interno del servidor' } } },
    { name: 'error 4xx de Express (body inválido)', err: Object.assign(new Error('bad'), { status: 400 }), code: 400, body: { error: { code: 'VALIDATION_ERROR', message: 'Petición inválida' } } },
  ]
  for (const tc of cases) {
    test(tc.name, () => {
      const res = fakeRes()
      errorHandler(silent)(tc.err, {}, res, () => assert.fail('no debe delegar'))
      assert.equal(res.code, tc.code)
      assert.deepEqual(res.body, tc.body)
    })
  }

  test('si ya se enviaron cabeceras delega en Express', () => {
    const err = new Error('tarde')
    let delegated
    errorHandler(silent)(err, {}, fakeRes(true), (e) => (delegated = e))
    assert.equal(delegated, err)
  })
})
