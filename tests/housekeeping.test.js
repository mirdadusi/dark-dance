import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, symlinkSync, writeFileSync, utimesSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { captures } from '../tools/housekeeping.mjs'

test('cleanup protects recent results, symlinks, source, archives and save files', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'dd-captures-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const now = Date.now()
  for (const [file, hours] of [
    ['old.jpg', 200],
    ['previous.webp', 12],
    ['new.png', 1],
    ['test.mjs', 240],
    ['user.mage.json', 300],
    ['history.zip', 301],
  ]) {
    const path = join(dir, file)
    writeFileSync(path, 'capture')
    utimesSync(path, 1, (now - hours * 3600000) / 1000)
  }
  symlinkSync(join(dir, 'old.jpg'), join(dir, 'link.png'))
  symlinkSync(dir, join(dir, 'loop'))
  assert.deepEqual(captures(join(dir, 'loop'), now), [])
  assert.deepEqual(
    captures(dir, now).map((f) => f.name),
    ['old.jpg'],
  )
  assert.deepEqual(
    captures(dir, now, 7).map((f) => f.name),
    ['previous.webp', 'old.jpg'],
  )
})
