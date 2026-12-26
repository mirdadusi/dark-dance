import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join, step } from '../src/core/sim.js'
import { questXP, xpFor } from '../src/core/ascent.js'
import { ports } from '../src/expeditions/eirn/eirn-plan.js'
import { logbook } from '../src/expeditions/eirn/eirn-ui.js'
import { stops } from '../src/expeditions/orsava/orsava-plan.js'
import { compassBook } from '../src/expeditions/orsava/orsava-ui.js'
import { beacons } from '../src/expeditions/norrveil/norrveil-plan.js'
import { starBook } from '../src/expeditions/norrveil/norrveil-ui.js'
import { vaults } from '../src/expeditions/vaults/vaults.js'
import { vaultJournal } from '../src/expeditions/vaults/vault-ui.js'
import { finishVigil } from '../src/world/vigil.js'
import { CAVES, elders } from '../src/world/caverns.js'
import { chapters, shrines } from '../src/core/pilgrimage.js'

for (const [action, book, target, progress, gold, budget, level] of [
  ['coast:3', logbook, ports[3], { eirnQuest: 2 }, 120, 260, 16],
  ['coast:7', logbook, ports[7], { eirnQuest: 3 }, 80, 210, 18],
  ['coast:1', logbook, ports[1], { eirnQuest: 5 }, 300, 450, 20],
  ['sun:3', compassBook, stops[3], { sunQuest: 2 }, 160, 330, 19],
  ['sun:1', compassBook, stops[1], { sunQuest: 5 }, 400, 610, 23],
  ['north:3', starBook, beacons[3], { northQuest: 2 }, 180, 360, 21],
  ['north:3', starBook, beacons[3], { northQuest: 5 }, 450, 700, 25],
  ['vow:4', vaultJournal, vaults[0].places[4], { vows: [7, 0, 0] }, 224, 336, 8],
]) {
  test(action + ' at level ' + level + ' · the journal, XP award and receipt agree', () => {
    for (const [rank, xp] of [[level, 0], [1, 0], [99, xpFor(99) - 7], [100, 0]]) {
      const w = createWorld()
      const p = join(w, 'me', 'Mara', { level: rank, xp })
      Object.assign(p, { x: target.x, z: target.z }, structuredClone(progress))
      w.eirn.mask = 7
      const amount = questXP(p, budget, level)
      const preview = book(w, p)
      const initial = p.gold
      const events = step(w, { me: { action } })
      assert.equal(p.gold - initial, gold)
      assert.deepEqual(events.filter((e) => e.type === 'xp').map((e) => e.value), amount ? [amount] : [])
      const receipt = events.find((e) => e.type === 'quest')
      assert.ok(receipt)
      for (const text of [preview, receipt.name + ' ' + receipt.message]) {
        if (amount) assert.match(text, new RegExp('\\b' + amount + ' XP\\b'))
        else assert.doesNotMatch(text, /\d+ XP/)
      }
    }
  })
}

test('the rope remains unpaid between the skiff and Maera', () => {
  const w = createWorld()
  const p = join(w, 'me', 'Mara', { level: 16 })
  Object.assign(p, { x: ports[2].x, z: ports[2].z, eirnQuest: 2 })
  const preview = logbook(w, p)
  assert.ok(preview.includes('120 gold · ' + questXP(p, 260, 16) + ' XP'))
})

test('each elder grants the completed chapter’s XP before advancing to the next offer', () => {
  for (const [i, cave] of CAVES.entries()) {
    const w = createWorld()
    const p = join(w, 'me', 'Mara', { level: cave.level + 2 })
    for (const [j, phase] of [2, 3, 5].entries()) {
      p.pilgrimage[i] = { phase, mask: phase === 2 ? 0 : phase === 3 ? 1 : 7 }
      const { x, z } = phase === 3 ? shrines[i][1] : elders[i]
      Object.assign(p, { x, z })
      const action = phase === 3 ? 'awaken:' + i + ':1' : 'pledge:' + i
      const earned = questXP(p, chapters[i][j].xp, cave.level + j)
      const events = step(w, { me: { action } })
      assert.equal(events.find((e) => e.type === 'xp')?.value, earned)
      assert.ok(events.find((e) => e.type === 'quest')?.message.includes('+' + earned + ' XP'))
    }
  }
})

test('one caravan rescue awards each participant according to their own remaining capacity', () => {
  const w = createWorld()
  w.vigil = { type: 'road', outcome: 'active' }
  const gains = []
  for (const level of [1, 4, 99, 100]) {
    const p = join(w, String(level), 'Mara', { level, xp: level === 99 ? xpFor(99) - 3 : 0 })
    Object.assign(p, { x: 40, z: 24 })
  }
  const events = []
  finishVigil(w, { raid: 'road', x: 40, z: 24 }, events,
    (p, amount) => gains.push([p.level, amount]), () => {}, Object.values(w.players))
  assert.deepEqual(gains, [[1, xpFor(1)], [4, questXP(w.players[4], 90, 4)], [99, 3]])
  assert.doesNotMatch(events.find((e) => e.id === '100').message, /XP/)
  assert.equal(w.players[100].gold, 25 + 65)
})
