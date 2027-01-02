// node --test tests/logic.test.mjs     (no browser)
import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const Versions = createRequire(import.meta.url)('../site/versions.js')

test('?v= opens a known version, and anything else opens medium', () => {
  for (const v of Versions.IDS) assert.equal(Versions.fromQuery('?v=' + v), v)
  for (const q of ['', '?v=', '?v=tiny', '?v=LONG', '?t=5', '?v=toString']) assert.equal(Versions.fromQuery(q), 'medium', q)
  assert.equal(Versions.fromQuery('?utm=mail&v=short'), 'short')
})
