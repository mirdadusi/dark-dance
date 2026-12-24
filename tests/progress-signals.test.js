import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as pathJoin } from 'node:path'
import test from 'node:test'
import { createWorld, join, step } from '../src/core/sim.js'
import { beacons } from '../src/expeditions/norrveil/norrveil-plan.js'
import { bells } from '../src/expeditions/dhoram/dhoram-plan.js'
import { dials } from '../src/expeditions/lethra/lethra-plan.js'
import { lines } from '../src/expeditions/avara/avara-plan.js'
import { roots } from '../src/expeditions/mireth/mireth-plan.js'
import { stations } from '../src/expeditions/othrys/othrys-plan.js'
import { appendProgress, commitProgress } from '../src/server/progress-commit.js'
import { enterParty, partyStore } from '../src/server/party-store.js'

function fixture() {
  const world = createWorld()
  world.publicRealm = true
  const mage = join(world, 'mage', 'Hale', { level: 61 })
  const room = { world, members: new Set() }
  const act = action => step(world, { mage: { action } }, .05)
  function saves(events) {
    let count = 0
    assert.ok(commitProgress(room, events, () => Boolean(++count)))
    return count
  }
  return { world, mage, act, saves }
}

function at(mage, { x, z }, fields) {
  Object.assign(mage, { x, z }, fields)
}

test('Only unchanged puzzle feedback avoids the save and keeps the original private message', () => {
  const { mage, act, saves } = fixture()
  for (const [place, fields, action] of [
    [dials[2], { lethraQuest: 1 }, 'dial:18'],
    [dials[9], { lethraQuest: 4, bearing: 0 }, 'dial:23'],
    [lines[2], { avaraQuest: 1 }, 'line:25'],
    [roots[9], { mirethQuest: 4 }, 'root:26'],
    [stations[9], { othrysQuest: 4 }, 'cog:29'],
  ]) {
    at(mage, place, fields)
    const events = act(action)
    const clue = events.find(e => e.type === 'quest')
    assert.equal(clue?.id, mage.id, action)
    assert.deepEqual(Object.keys(clue), ['type', 'id', 'x', 'z', 'name', 'message'])
    assert.equal(saves(events), 0, action)
    // Unknown quest events default to durable, even with identical text.
    assert.equal(saves([structuredClone(clue)]), 1)
    assert.equal(saves([...events, { type: 'gold', id: mage.id }]), 1)
  }
})

test('A wrong note that resets a sequence still saves, repeating it from zero does not', () => {
  const { world, mage, act, saves } = fixture()
  for (const [place, fields, state, key, wrong] of [
    [beacons[7], { northQuest: 3 }, world.norrveil, 'organ', 'north:7'],
    [bells[9], { dhoramQuest: 4 }, mage, 'tuning', 'bell:18'],
    [lines[9], { avaraQuest: 4 }, mage, 'knots', 'line:30'],
    [lines[22], { avaraQuest: 5 }, mage, 'drill', 'line:22'],
    [roots[21], { mirethQuest: 2 }, mage, 'drill', 'root:21'],
    [stations[21], { othrysQuest: 2 }, mage, 'drill', 'cog:21'],
  ]) {
    at(mage, place, fields)
    state[key] = key === 'tuning' || key === 'drill' ? 2 : 1
    const reset = act(wrong)
    assert.equal(state[key], 0, wrong)
    assert.equal(saves(reset), 1, wrong)
    const repeat = act(wrong)
    assert.ok(repeat.some(e => e.type === 'quest'), wrong)
    assert.equal(saves(repeat), 0, wrong)
  }
})

test('Catch-up holds a silent choice in any of four steps and still sends only the clues', () => {
  const { mage, act, saves } = fixture()
  at(mage, stations[9], { othrysQuest: 4 })
  for (let choice = 0; choice < 4; choice++) {
    let batch
    for (let i = 0; i < 4; i++) {
      const events = act(i === choice ? 'talent:0' : 'cog:27')
      if (i === choice) assert.deepEqual(events, [])
      batch = appendProgress(batch, events)
    }
    assert.deepEqual(batch.map(e => e.type), ['quest', 'quest', 'quest'])
    assert.equal(saves(batch), 1)
  }
  assert.equal(saves(appendProgress(act('cog:27'), act('cog:29'))), 0)
  assert.equal(saves(appendProgress(act('talent:1'), act('mastery:0:1'))), 1)
  assert.equal(mage.mastery[0], 1)
  assert.equal(saves(act('mastery:0:2')), 0)
})

test('A party can restore both choices before any movement or shutdown save', t => {
  const dir = mkdtempSync(pathJoin(tmpdir(), 'velthrain-choices-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const store = partyStore(dir)
  const room = store.create()
  const { id, token } = enterParty(room, { name: 'Hale' })
  Object.assign(room.world.players[id], { level: 4, points: 3 })
  store.save(room)
  const act = action => step(room.world, { [id]: { action } }, .05)
  const events = appendProgress(act('talent:0'), act('mastery:0:1'))
  assert.deepEqual(events, [])
  assert.ok(commitProgress(room, events, current => {
    store.saveProgress(current)
    return true
  }))
  const restored = partyStore(dir).read(room.code)
  assert.equal(enterParty(restored, { token }).id, id)
  const mage = restored.world.players[id]
  assert.deepEqual([mage.talents[0], mage.mastery[0], mage.points], [1, 1, 2])
})
