import assert from 'node:assert/strict'
import { symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { checkSequence, receipt, verify } from '../tools/release-check.mjs'
import { fixture } from './release-steps.js'

test('evidence notes can follow a freeze but runtime inputs, tests and public assets cannot change', t => {
  const { put, root, close } = fixture()
  t.after(close)
  const frozen = receipt(root)
  put('vault/decision.md', 'Hold')
  assert.deepEqual(verify(root, frozen), frozen)
  assert.throws(() => verify(root, { ...frozen, node: 'other' }), /Node version/)
  for (const name of ['src/view.css', 'src/rules.js', 'tests/check.mjs', 'public/vale-worker.js', 'vite.config.js']) {
    const before = receipt(root)
    put(name, 'different')
    assert.throws(() => verify(root, before), /Source changed/)
  }
  const complete = receipt(root)
  put('dist/extra.bin', 'x')
  assert.throws(() => verify(root, complete), /Bundle changed/)
  symlinkSync(join(root, 'vault'), join(root, 'dist', 'shortcut'))
  assert.throws(() => receipt(root), /non-file/)
})

test('incomplete builds and mismatched package versions cannot be recorded', t => {
  const { put, root, close } = fixture()
  t.after(close)
  put('dist/assets/index-ABCD1234.js', '')
  assert.throws(() => receipt(root), /entry module/)
  put('dist/index.html', '<p>Version 0.1.0</p>')
  assert.throws(() => receipt(root), /entry module/)
  put('package.json', '{"version":"0.2.0"}')
  assert.throws(() => receipt(root), /Package versions/)
})

test('release replay requires all three observations in order from one candidate and runtime', () => {
  const frozen = { fingerprint: 'source', node: process.version }
  const status = { ...frozen, state: 'passed', seconds: 86400, runs: ['a', 'b', 'c'] }
  const replay = seconds => {
    const index = [120, 7200, 86400].indexOf(seconds)
    return { seconds, runId: status.runs[index], startedAt: new Date(index * 86400000).toISOString() }
  }
  const check = changes => checkSequence({ ...status, ...changes }, frozen, replay)
  assert.deepEqual(check().map(r => r.seconds), [120, 7200, 86400])
  for (const bad of [{ seconds: 7200 }, { state: 'failed' }, { state: 'running' }, { runs: ['c'] }])
    assert.throws(() => check(bad), /Full observation/)
  assert.throws(() => check({ fingerprint: 'previous' }), /different candidate/)
  assert.throws(() => check({ node: 'v0' }), /different candidate/)
  assert.throws(() => check({ runs: ['c', 'b', 'a'] }), /Wrong/)
  assert.throws(() => checkSequence(status, frozen, () => replay(120)), /Wrong/)
  assert.throws(() => checkSequence(status, frozen, seconds =>
    ({ ...replay(seconds), startedAt: '2026-01-01T00:00:00Z' })), /overlapping/)
  assert.throws(() => checkSequence(status, frozen, () => { throw Error('truncated journal') }), /truncated/)
})
