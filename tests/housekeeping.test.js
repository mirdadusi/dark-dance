import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  mkdtempSync,
  mkdirSync,
  existsSync,
  linkSync,
  symlinkSync,
  writeFileSync,
  utimesSync,
  rmSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { captures, viteResidue, pruneResidue } from '../tools/housekeeping.mjs'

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

test('only abandoned Vite jobs expire, with no traversal of linked, shared or mixed directories', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'dark-dance-hygiene-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const modules = join(dir, 'node_modules')
  const now = Date.now(),
    old = (now - 26 * 3600000) / 1000
  const file = (leaf, when = old) => {
    const path = join(modules, leaf)
    mkdirSync(join(path, '..'), { recursive: true })
    writeFileSync(path, 'cached data')
    utimesSync(path, 1, when)
    utimesSync(join(path, '..'), 1, old)
    return path
  }
  const stale = file('.vite/deps_temp_1234abcd/three.js')
  file('.vite/deps_temp_1234abcd/three.js.map')
  const cfg = file('.vite-temp/vite.config.js.timestamp-1793478011123-565abc.mjs')
  const keep = [
    file('.vite/deps/three.js'),
    file('.vite/deps_temp_11110000/three.js', now / 1000),
    file('.vite/deps_temp_22220000/app.js'),
    file('.vite/deps_temp_22220000/profile.mage.json'),
    file('.vite-temp/notes.mjs'),
    file('.vite/deps_temp_33330000/three.js'),
    file('.vite/deps_temp_44440000/three.js'),
  ]
  linkSync(keep[5], join(dir, 'copy'))
  symlinkSync(join(modules, '.vite/deps'), join(modules, '.vite/deps_temp_55550000'))
  symlinkSync(keep[0], join(modules, '.vite/deps_temp_44440000/three.js.map'))
  for (const name of ['deps_temp_33330000', 'deps_temp_44440000'])
    utimesSync(join(modules, '.vite', name), 1, old)
  const entries = viteResidue(dir, now)
  assert.equal(entries.length, 2)
  assert.ok(existsSync(stale) && existsSync(cfg), 'preview must not mutate')
  const changed = file('.vite/deps_temp_1234abcd/new.js', now / 1000)
  pruneResidue(dir, entries, now)
  assert.equal(existsSync(cfg), false)
  assert.ok(existsSync(stale) && existsSync(changed), 'a job became active after preview')
  utimesSync(changed, 1, old)
  pruneResidue(dir, viteResidue(dir, now), now)
  assert.equal(existsSync(stale), false)
  assert.equal(existsSync(join(modules, '.vite/deps_temp_1234abcd')), false)
  assert.ok(keep.every((p) => existsSync(p)))
  symlinkSync(modules, join(dir, 'linked'))
  assert.deepEqual(viteResidue(join(dir, 'linked'), now), [])
})
