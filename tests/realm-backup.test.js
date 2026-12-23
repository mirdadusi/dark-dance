import test from 'node:test'
import assert from 'node:assert/strict'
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
