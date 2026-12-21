// Populate an isolated save through the production admission logic. No live network calls.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { admitCitizens, indexCitizens, PUBLIC_CODE, MAX_ACCOUNTS } from '../src/server/citizens.js'
import { partyStore, depart } from '../src/server/party-store.js'
const dir = mkdtempSync(join(tmpdir(), 'dark-dance-population-'))
try {
  const store = partyStore(dir)
  function restore() {
    const r = store.realm()
    indexCitizens(r)
    r.members = new Set()
    return r
  }
  const w = restore(),
    enter = admitCitizens()
  const count = 512,
    ids = new Map()
  assert.ok(MAX_ACCOUNTS >= count)
  const guest = (i) => ({ ip: '2001:db8::' + (i + 1).toString(16), ws: { readyState: 1 } })
  async function signup(i) {
    const name = 'Traveler' + i,
      password = randomUUID()
    const { id, hash, error } = await enter(w, guest(i), { action: 'register', conduct: true, name, password }, () => true)
    assert.ok(id, error)
    ids.set(i, { name, password, id })
    w.world.players[id].gold = 5000 + i
    depart(w, id, hash)
  }
  for (let i = 0; i < count; i += 2) {
    await Promise.all([signup(i), signup(i + 1)])
    if ((i + 2) % 64 === 0) store.save(w)
  }
  const start = performance.now()
  store.save(w)
  const written = performance.now()
  const reloaded = restore()
  const read = performance.now()
  assert.equal(reloaded.accounts.size, count)
  for (const [i, { id }] of ids) assert.equal(reloaded.byId.get(id).hero.gold, 5000 + i)
  for (const i of [0, 5, 124, 238, 371, 511]) {
    const { id, name, password } = ids.get(i)
    const login = await enter(reloaded, guest(i), { action: 'login', name, password }, () => false)
    assert.equal(login.id, id)
    assert.equal(reloaded.world.players[id].gold, 5000 + i)
  }
  console.log(
    'Restored',
    count,
    'independent accounts. Verified six new sign-ins and every balance.',
    statSync(join(dir, PUBLIC_CODE + '.dd-world.json')).size,
    'bytes. Save/load in ms:',
    Math.round(written - start),
    Math.round(read - written),
  )
} finally {
  rmSync(dir, { recursive: true, force: true })
}
