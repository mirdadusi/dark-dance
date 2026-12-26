import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { join as enter } from '../src/core/sim.js'
import { backup } from '../src/server/realm-backup.js'
import { partyStore } from '../src/server/party-store.js'

export const restoreSteps = {
  'two private recovery points separated by an account deletion'(c) {
    c.hash = '1'.repeat(64)
  },
  'the operator stages the old generation and then the newest'(c) {
    const root = mkdtempSync(join(tmpdir(), 'velthrain-deletion-'))
    try {
      const dataDir = join(root, 'data')
      const backupDir = join(root, 'copies')
      const stageDir = join(root, 'recovery')
      for (const dir of [backupDir, stageDir]) mkdirSync(dir, { mode: 0o700 })
      const store = partyStore(dataDir)
      const room = store.realm()
      const hero = enter(room.world, 'p' + '1'.repeat(16), 'Oak')
      const profile = {
        version: 1, salt: 'a'.repeat(32), verifier: 'b'.repeat(64), friends: [], requests: [], blocked: [],
      }
      room.accounts.set(c.hash, { hero, profile, drops: [], cycle: room.world.cycle })
      store.save(room)
      const first = backup('create', { dataDir, backupDir })
      delete room.world.players[hero.id]
      room.accounts.delete(c.hash)
      store.save(room)
      const latest = backup('create', { dataDir, backupDir })
      const stage = snapshot => backup('stage', { snapshot, backupDir, stageDir })
      assert.throws(() => stage(first.snapshot), /newest/)
      c.afterRefusal = readdirSync(stageDir)
      c.result = stage(latest.snapshot)
      c.contents = readdirSync(stageDir)
      c.resurrected = partyStore(join(stageDir, 'worlds')).realm().accounts.has(c.hash)
    } finally {
      rmSync(root, { force: true, recursive: true })
    }
  },
  'only the latest world is ready and the removed account stays absent'(c) {
    assert.deepEqual(c.afterRefusal, [])
    assert.deepEqual(c.contents, ['worlds'])
    assert.equal(c.result.worlds, 1)
    assert.equal(c.result.verified, true)
    assert.equal(c.resurrected, false)
  },
}
