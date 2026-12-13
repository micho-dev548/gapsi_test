import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatDate } from '../src/utils/formatDate.ts'
import { formatTime } from '../src/utils/formatTime.ts'
import { shortId } from '../src/utils/shortId.ts'

// Fechas armadas en hora local para que la prueba no dependa de la zona horaria.
const iso = (y: number, m: number, d: number, h = 0, min = 0) => new Date(y, m, d, h, min).toISOString()

test('formatDate usa dd-mmm-yy con mes en español', () => {
  assert.equal(formatDate(iso(2026, 11, 12, 18, 30)), '12-dic-26')
  assert.equal(formatDate(iso(2027, 0, 5)), '05-ene-27')
  assert.equal(formatDate(iso(2026, 8, 30)), '30-sep-26')
  assert.equal(formatDate('no-es-fecha'), '')
})

test('formatTime usa hh:mm en 24 h', () => {
  assert.equal(formatTime(iso(2026, 11, 12, 18, 30)), '18:30')
  assert.equal(formatTime(iso(2026, 11, 12, 7, 5)), '07:05')
  assert.equal(formatTime(iso(2026, 11, 12, 0, 0)), '00:00')
})

test('shortId deja los primeros 6 caracteres', () => {
  assert.equal(shortId('fEamdFOxXRpW0EZN5ql1'), 'fEamdF')
  assert.equal(shortId('abc'), 'abc')
})
