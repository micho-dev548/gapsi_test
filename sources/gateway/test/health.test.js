import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createApp } from '../src/app.js'

test('GET /health responde ok', async () => {
  const server = createApp().listen(0)
  const { port } = server.address()
  try {
    const res = await fetch(`http://localhost:${port}/health`)
    assert.equal(res.status, 200)
    assert.deepEqual(await res.json(), { status: 'ok' })
  } finally {
    server.close()
  }
})
