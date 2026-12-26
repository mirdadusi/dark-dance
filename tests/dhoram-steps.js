import { expeditionCast } from '../src/render/actors/expedition-cast.js'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { documentGraph, reachable, runtimeAudit, sourceGraph } from '../tools/code-atlas.mjs'
import { join, createWorld, step } from '../src/core/sim.js'
import { appearanceChange, lineages, likeness } from '../src/core/lineage.js'
import {
  bells,
  cage,
  DHORAM,
  exposed,
  stormAt,
  stormSpans,
  flashTimes,
} from '../src/expeditions/dhoram/dhoram-plan.js'
import { dhoramCommand, dhoramLord } from '../src/expeditions/dhoram/dhoram.js'
import { shores } from '../src/client/atlas/far-shores.js'

function move(p, { x, z }) {
  return Object.assign(p, { x, z })
}
function begin(c, place, quest, partner = false) {
  c.w = createWorld()
  c.p = move(join(c.w, 'me', 'Rune'), place)
  c.p.dhoramQuest = quest
  if (partner) {
    c.other = move(join(c.w, 'peer', 'Veil'), bells[7])
    c.other.dhoramQuest = quest
  }
}
const act = (c, action, p = c.p) => step(c.w, { [p.id]: { action } })
function use(c, i, p = c.p) {
  move(p, bells[i])
  act(c, dhoramCommand(c.w, i), p)
}
let graph
const inventory = () => (graph ??= sourceGraph())
const dungeons = shores.find((s) => s.name === 'Dhoram').stops.filter((s) => s.boss)
export const dhoramSteps = {
  'a traveller at the Veyra cable house'(c) {
    begin(c, cage, 0)
    c.before = [c.p.gold, ...c.p.scrolls]
  },
  'the traveller rides to Karstwatch and immediately returns'(c) {
    act(c, 'cage:0')
    assert.equal(c.p.x, DHORAM)
    act(c, 'cage:1')
  },
  'the return berth in Veyra is reached at no cost'({ p, before }) {
    assert.deepEqual([p.x, p.z], [cage.x, cage.z])
    assert.deepEqual([p.gold, ...p.scrolls], before)
  },
  'three exposed bridge centres and a sheltered maintenance walk'(c) {
    c.bridges = stormSpans.map((z) => [
      { x: DHORAM, z },
      { x: DHORAM + 5, z },
    ])
    assert.equal(c.bridges.length, 3)
  },
  'the storm approaches each of its three flashes'(c) {
    c.cues = flashTimes.map((t) => [stormAt(t - 2.01), stormAt(t - 2)])
  },
  'the two second warning identifies the correct crossing and leaves the shelter clear'({ cues, bridges }) {
    for (const [i, [before, now]] of cues.entries()) {
      assert.ok(!before.warning && now.warning)
      assert.equal(now.index, i)
      assert.deepEqual(
        bridges[i].map((p) => exposed(p, now.index)),
        [true, false],
      )
    }
  },
  'two eligible players gathered at the organ'(c) {
    begin(c, bells[5], 2, true)
    use(c, 5)
    assert.equal(c.w.dhoram.choir.duo, true)
  },
  'the first player rings low and tries high before the partner'(c) {
    use(c, 6)
    c.stale = dhoramCommand(c.w, 7)
    use(c, 7)
  },
  'only the other player can answer high and a final low exposes the Cantor'(c) {
    const f = c.w.dhoram.choir
    assert.equal(f.phase, 'high')
    use(c, 7, c.other)
    assert.equal(f.phase, 'echo')
    act(c, c.stale, c.other)
    assert.equal(f.phase, 'echo')
    use(c, 6)
    assert.equal(f.phase, 'strike')
  },
  'one player at the casting bed'(c) {
    begin(c, bells[12], 5)
    use(c, 12)
  },
  'the player vents, quenches and vents without a partner'(c) {
    for (const expected of ['vent', 'quench', 'steam']) {
      assert.equal(c.w.dhoram.crucible.phase, expected)
      use(c, 14)
    }
  },
  'Inara opens for the time printed in the Atlas'({ w }) {
    const f = w.dhoram.crucible
    assert.equal(f.phase, 'strike')
    // The same step that operates the lever consumes the first simulation tick.
    assert.equal(f.remaining, dungeons[1].cues.at(-1).seconds - 1 / 60)
  },
  'a player with the fork at Torven’s frame'(c) {
    begin(c, bells[9], 4)
  },
  'the player misses a note then plays low high low'(c) {
    c.notes = [17, 17, 17, 18, 17].map((n) => {
      act(c, 'bell:' + n)
      return [c.p.tuning, c.p.dhoramQuest]
    })
  },
  'only the complete phrase opens the Crucible'({ notes }) {
    assert.deepEqual(notes, [
      [1, 4],
      [0, 4],
      [1, 4],
      [2, 4],
      [0, 5],
    ])
  },
  'the production modules in the source tree'(c) {
    c.graph = inventory()
  },
  'the browser and server entry points are followed'(c) {
    c.paths = ['src/main.js', 'server.js'].map(root => reachable(c.graph, root))
  },
  'the architecture inventory matches and neither path imports load tests or operator commands'({ paths, graph }) {
    const audit = runtimeAudit(graph)
    const guide = readFileSync(new URL('../vault/guide/stability.md', import.meta.url), 'utf8')
    const counts = guide.match(/found (\d+) source entries.*?browser reaches (\d+) and the host reaches (\d+), including (\d+) shared.*?simulation reaches (\d+)/)
    assert.deepEqual(counts?.slice(1).map(Number),
      [audit.total, audit.browser, audit.host, audit.shared, audit.simulation], 'Update the architecture inventory')
    for (const path of paths) {
      for (const file of path) assert.doesNotMatch(file, /^(tests|tools)\//)
      for (const cmd of ['moderate', 'diagnostic-review', 'realm-backup', 'realm-dashboard'])
        assert.ok(!path.has('src/server/' + cmd + '.js'), cmd)
    }
  },
  'the developer opens the generated source map'(c) {
    c.map = readFileSync(new URL('../vault/guide/source-map.md', import.meta.url), 'utf8')
  },
  'every runtime module has a working entry and no missing local import'({ map, graph }) {
    for (const file of graph.keys()) assert.ok(map.includes('(../../' + encodeURI(file) + ')'), file)
    assert.ok(map === documentGraph(graph), 'Refresh the source map with npm run guide:write')
  },
  'the simulation and its static dependencies'(c) {
    c.root = 'src/core/sim.js'
  },
  'the source graph is inspected from the simulation root'(c) {
    c.graph = inventory()
    c.rules = reachable(c.graph, c.root)
  },
  'rendering, client and host adapters are unreachable from the rules'({ graph, rules }) {
    const audit = runtimeAudit(graph)
    assert.deepEqual(audit.unreachable, [])
    for (const command of ['diagnostic-review', 'realm-backup', 'realm-dashboard'])
      assert.ok(audit.independent.includes('src/server/' + command + '.js'), command)
    assert.deepEqual(audit.cycles, [])
    assert.ok(rules.has('src/world/land.js'))
    // A forest sector samples terrain before any trees become colliders.
    assert.equal(reachable(graph, 'src/world/terrain.js').has('src/world/grove.js'), false)
    for (const file of rules) {
      assert.doesNotMatch(file, /^src\/(client|render|server|audio|net)\//)
      assert.equal(graph.get(file).packages.size, 0, file)
    }
    for (const file of reachable(graph, 'src/main.js'))
      assert.doesNotMatch(file, /^src\/(server\/|rooms\.js)/)
    for (const file of reachable(graph, 'src/rooms.js'))
      assert.doesNotMatch(file, /^src\/(client|render|audio)\//)
  },
  'the Dhoram entries and the mage appearance list'(c) {
    c.looks = lineages.flatMap((l) =>
      ['man', 'woman'].map((a) => likeness(appearanceChange('appearance:' + l.prefix + a))),
    )
  },
  'the two Dhoram encounters are matched to earlier designs'(c) {
    c.bosses = [5, 12].map((i, j) => {
      begin(c, bells[i], j ? 5 : 2)
      use(c, i)
      const boss = dhoramLord(c.w, j + 1)
      const model = expeditionCast(boss)
      for (const [key, value] of Object.entries(dungeons[j].rig)) assert.equal(model[key], value)
      assert.equal(model.ward, j ? 'crucible' : 'choir')
      assert.equal(boss.abyss, undefined)
      return boss.name
    })
  },
  'the Cantor and Inara return alongside the same six mage looks'({ looks, bosses }) {
    assert.deepEqual(looks, ['man', 'woman', 'elf-man', 'elf-woman', 'dwarf-man', 'dwarf-woman'])
    assert.deepEqual(
      bosses,
      dungeons.map((d) => d.boss),
    )
    assert.deepEqual(
      dungeons.map((d) => d.rig),
      [{ variant: 'cantor' }, { abyss: 4 }],
    )
  },
}
