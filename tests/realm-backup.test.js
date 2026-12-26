import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { join as enter } from '../src/core/sim.js'
import { PUBLIC_CODE } from '../src/server/citizens.js'
import { partyStore, enterParty } from '../src/server/party-store.js'
import { backup } from '../src/server/realm-backup.js'

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'velthrain-backup-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const dataDir = join(root, 'live'), backupDir = join(root, 'recovery')
  mkdirSync(backupDir, { mode: 0o700 })
  const store = partyStore(dataDir)
  const room = store.realm()
  const profile = {
    version: 1, salt: 'b'.repeat(32), verifier: 'a'.repeat(64), friends: [], requests: [], blocked: [],
  }
  const hero = enter(room.world, 'p' + 'a'.repeat(16), 'Sable', { level: 17, gold: 343 })
  room.accounts.set('4'.repeat(64), { hero, profile, drops: [], cycle: room.world.cycle })
  store.save(room)
  const party = store.create()
  const { token } = enterParty(party, { name: 'Fenn' })
  store.save(party)
  const create = (keep = 2) => backup('create', { dataDir, backupDir, keep })
  return { dataDir, backupDir, store, room, party, token, create }
}

const world = PUBLIC_CODE + '.dd-world.json'
test('A separate generation restores public gold and a private return token, omitting operational data', t => {
  const { dataDir, backupDir, token, party, create } = fixture(t)
  for (const name of [world + '.pending', 'realm-ops.json', 'diagnostics', 'review']) {
    writeFileSync(join(dataDir, name), 'private')
  }
  const { snapshot, worlds } = create()
  assert.equal(worlds, 2)
  const dir = join(backupDir, snapshot)
  assert.deepEqual(readdirSync(dir).sort(), [world, party.code + '.dd-world.json', 'manifest.json'].sort())
  for (const name of readdirSync(dir)) assert.equal(statSync(join(dir, name)).mode & 0o077, 0)
  const restored = partyStore(dir)
  assert.equal([...restored.realm().accounts.values()][0].hero.gold, 343)
  assert.ok(enterParty(restored.read(party.code), { token }).id)
  assert.equal(backup('verify', { backupDir }).snapshot, snapshot)
  assert.deepEqual(readFileSync(join(dir, world)), readFileSync(join(dataDir, world)))
  writeFileSync(join(dir, world), readFileSync(join(dir, world), 'utf8') + ' ')
  assert.throws(() => backup('verify', { backupDir, snapshot }), /checksum/)
})

test('Unrestorable or absent public data cannot displace a verified generation', t => {
  const { dataDir, backupDir, create } = fixture(t)
  const { snapshot } = create(1)
  const path = join(dataDir, world)
  const record = JSON.parse(readFileSync(path))
  record.roster[0].profile = null
  writeFileSync(path, JSON.stringify(record))
  assert.throws(() => create(1), /restore/)
  rmSync(path)
  assert.throws(() => create(1), /public/)
  assert.deepEqual(readdirSync(backupDir), [snapshot])
  assert.equal(backup('verify', { backupDir }).worlds, 2)
})

test('Rotation touches only recognized generations and rejects overlap, escaping paths and unsafe files', t => {
  const { dataDir, backupDir, create } = fixture(t)
  const unrelated = join(backupDir, 'operator-note')
  writeFileSync(unrelated, 'keep')
  const ids = [create(), create(), create()].map(b => b.snapshot)
  assert.deepEqual(readdirSync(backupDir).sort(), ['operator-note', ...ids.slice(1)].sort())
  assert.equal(backup('verify', { backupDir, snapshot: ids[1] }).snapshot, ids[1])
  assert.throws(() => backup('verify', { backupDir, snapshot: '../live' }))
  assert.throws(() => backup('create', { dataDir, backupDir: dataDir }))
  assert.throws(() => create(0))
  assert.throws(() => create(6))
  if (process.platform !== 'win32') {
    const target = join(dataDir, world)
    rmSync(target)
    symlinkSync(join(backupDir, ids[1], world), target)
    assert.throws(() => create(1))
  }
  assert.equal(readFileSync(unrelated, 'utf8'), 'keep')
  assert.equal(backup('verify', { backupDir }).snapshot, ids[2])
})

test('An interrupted run or unrecognized file blocks rotation and leaves earlier data intact', t => {
  const { backupDir, create } = fixture(t)
  const { snapshot } = create(1)
  const lock = join(backupDir, '.velthrain-backup.lock')
  mkdirSync(lock, { mode: 0o700 })
  assert.throws(() => create(1), { code: 'EEXIST' })
  assert.ok(statSync(lock).isDirectory())
  rmSync(lock, { recursive: true })
  const note = join(backupDir, snapshot, 'hold')
  writeFileSync(note, 'operator hold')
  assert.throws(() => create(1), /unexpected files/)
  assert.equal(readFileSync(note, 'utf8'), 'operator hold')
  assert.deepEqual(readdirSync(backupDir), [snapshot])
  rmSync(note)
  assert.equal(backup('verify', { backupDir }).snapshot, snapshot)
})

test('Stage only verified copies into an empty private workspace, never over the installation or saves', t => {
  const { dataDir, backupDir, create, party, token } = fixture(t)
  const { snapshot } = create()
  const directory = join(backupDir, '..', 'staging')
  const stage = (stageDir, id = snapshot) => backup('stage', { backupDir, stageDir, snapshot: id })
  mkdirSync(directory, { mode: 0o700 })
  assert.throws(() => stage(dataDir))
  const nested = join(dataDir, 'staging')
  mkdirSync(nested, { mode: 0o700 })
  assert.throws(() => backup('stage', { snapshot, backupDir, dataDir, stageDir: nested }), /live/)
  assert.deepEqual(readdirSync(nested), [])
  rmSync(nested, { recursive: true })
  assert.throws(() => backup('stage', { snapshot, backupDir, dataDir: directory, stageDir: directory }),
    /live/)
  assert.throws(() => stage(join(backupDir, snapshot)))
  assert.throws(() => stage(process.cwd()))
  assert.throws(() => backup('stage', { backupDir, stageDir: directory }), /newest/)
  assert.throws(() => backup('stage', { snapshot, backupDir }), /directory/)
  if (process.platform !== 'win32') {
    const link = join(directory, '..', 'alias')
    symlinkSync(directory, link)
    assert.throws(() => stage(link))
  }
  assert.deepEqual(stage(directory), { snapshot, worlds: 2, verified: true, staged: true })
  assert.throws(() => stage(directory), /empty/)
  const ready = join(directory, 'worlds')
  assert.deepEqual(readdirSync(ready).sort(), [world, party.code + '.dd-world.json'].sort())
  for (const name of readdirSync(ready)) {
    assert.equal(statSync(join(ready, name)).mode & 0o077, 0)
    assert.deepEqual(readFileSync(join(ready, name)), readFileSync(join(backupDir, snapshot, name)))
  }
  const recovered = partyStore(ready)
  assert.ok(enterParty(recovered.read(party.code), { token }).id)
  const room = recovered.realm()
  const account = [...room.accounts.values()][0]
  account.hero.gold++
  recovered.save(room)
  assert.equal(backup('verify', { backupDir, snapshot }).worlds, 2)
  assert.deepEqual(readFileSync(join(dataDir, world)), readFileSync(join(backupDir, snapshot, world)))
})

test('Damage to the newest checkpoint blocks staging without falling back or leaving a ready directory', t => {
  const { backupDir, create } = fixture(t)
  const stageDir = join(backupDir, '..', 'staging')
  mkdirSync(stageDir, { mode: 0o700 })
  const { snapshot } = create()
  const damaged = create()
  writeFileSync(join(backupDir, damaged.snapshot, world), '{}')
  const stage = id => backup('stage', { backupDir, stageDir, snapshot: id })
  assert.throws(() => stage(damaged.snapshot), /checksum/)
  assert.throws(() => stage(snapshot), /newest/)
  assert.deepEqual(readdirSync(stageDir), [])
  assert.equal(backup('verify', { backupDir, snapshot }).verified, true)
})

test('A partial write or altered staged world cannot become ready', t => {
  const { backupDir, create } = fixture(t)
  const stageDir = join(backupDir, '..', 'staging')
  mkdirSync(stageDir, { mode: 0o700 })
  const { snapshot } = create()
  const stage = () => backup('stage', { snapshot, backupDir, stageDir })
  const stageRoot = fs.realpathSync(stageDir)
  // Only interrupt this disposable output. Leave the backup and all other
  // writes untouched. Always restore the built-in before the next test.
  const write = fs.writeFileSync
  let fault = 'full'
  t.mock.method(fs, 'writeFileSync', (file, bytes, ...args) => {
    if (typeof file !== 'string' || !file.startsWith(stageRoot) || !file.endsWith(world))
      return write(file, bytes, ...args)
    if (fault === 'full') {
      write(file, bytes.subarray(0, 256), ...args)
      throw Object.assign(Error('Synthetic storage limit'), { code: 'ENOSPC' })
    }
    write(file, Buffer.concat([bytes, Buffer.from(' ')]), ...args)
  })
  syncBuiltinESMExports()
  try {
    assert.throws(stage, { code: 'ENOSPC' })
    assert.deepEqual(readdirSync(stageDir), [])
    fault = 'corrupt'
    assert.throws(stage, /checksum/)
    assert.deepEqual(readdirSync(stageDir), [])
  } finally {
    t.mock.restoreAll()
    syncBuiltinESMExports()
  }
  assert.equal(backup('verify', { backupDir, snapshot }).verified, true)
  assert.equal(stage().worlds, 2)
})
