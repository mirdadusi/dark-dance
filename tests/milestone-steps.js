import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createWorld, join, step, saveWorld, loadWorld } from '../src/core/sim.js'
import { createActor } from '../src/render/actors/actors.js'
import { likeness } from '../src/core/lineage.js'
import { realmBroadcast } from '../src/server/realm-stream.js'
import { readState } from '../src/net/stream.js'
import { expeditions, expeditionAt, regionKeys } from '../src/expeditions/regions.js'
import { journeys } from '../src/expeditions/expedition-ui.js'
import { ROOMS, interiorAt, entrance } from '../src/world/places.js'
import { ABBEY, MERIDIAN } from '../src/expeditions/norrveil/norrveil-plan.js'
import { KILN } from '../src/expeditions/orsava/orsava-plan.js'

function receive(c) {
  const packet = JSON.parse(realmBroadcast(c, [])(c.peer))
  c.view = readState(c.view, packet, c.peer.id)
  return c.view
}
function lobby(c) {
  c.world = createWorld()
  c.world.publicRealm = true
  c.peer = { id: 'me', packed: true }
  c.self = join(c.world, 'me', 'Jade')
}
export const milestoneSteps = {
  'a dark elf woman with the star mantle saved before the dwarf field existed'(c) {
    const world = createWorld()
    const p = join(world, 'me', 'Ember', {
      level: 25,
      version: 2,
      appearance: 'woman',
      darkElf: true,
      northQuest: 6,
    })
    c.power = p.power
    const saved = saveWorld(world)
    delete saved.world.players.me.dwarf
    c.world = loadWorld(saved)
    assert.equal(likeness(c.world.players.me), 'elf-woman')
  },
  'she chooses a dwarf man in the mirror and reloads the world'(c) {
    step(c.world, { me: { action: 'appearance:dwarf-man' } })
    c.hero = loadWorld(saveWorld(c.world)).players.me
  },
  'the dwarf keeps the mantle and power with exactly one lineage selected'({ hero, power }) {
    assert.equal(likeness(hero), 'dwarf-man')
    assert.ok(hero.dwarf && !hero.darkElf && hero.starMantle)
    assert.equal(hero.power, power)
  },
  'a dwarf with a private wallet and a companion on compact delivery'(c) {
    lobby(c)
    join(c.world, 'ally', 'Opal', { dwarf: true, version: 2, northQuest: 6, gold: 431, appearance: 'woman' })
    c.looks = [receive(c).players.ally]
  },
  'the dwarf switches to a dark elf and then a human'(c) {
    for (const action of ['appearance:elf-woman', 'appearance:woman']) {
      step(c.world, { ally: { action } })
      c.looks.push(receive(c).players.ally)
    }
  },
  'the companion sees three distinct looks and no wallet or quest record'({ looks }) {
    assert.deepEqual(looks.map(likeness), ['dwarf-woman', 'elf-woman', 'woman'])
    for (const p of looks) {
      assert.ok(p.starMantle)
      assert.ok(!('northQuest' in p || 'gold' in p))
    }
  },
  'a human woman wearing fitted armor and the star mantle'(c) {
    c.actor = createActor('mage')
    c.suit = { starMantle: true, armor: 6, weapon: 5, appearance: 'woman', portrait: true }
    c.actor.animate(0, 0.02, c.suit)
    c.model = c.actor.root.children[0]
    c.height = c.model.scale.y
  },
  'the mirror previews a dwarf woman and a dwarf man'(c) {
    c.frames = ['woman', 'man'].map((appearance, i) => {
      c.actor.animate((i + 1) * 0.02, 0.02, { ...c.suit, dwarf: true, appearance })
      const { scale, skeleton } = c.model
      return {
        y: scale.y,
        skeleton,
        parts: ['mageHead', 'forgeInlay'].map((name) => {
          const mesh = c.actor.root.getObjectByName(name)
          return { bound: mesh.skeleton, visible: mesh.visible }
        }),
      }
    })
  },
  'both shorter models keep their face and mantle bound to the equipped skeleton'({ frames, height }) {
    for (const { y, skeleton, parts } of frames) {
      assert.ok(y < height && skeleton)
      for (const p of parts) assert.ok(p.visible && p.bound === skeleton)
    }
  },
  'the room catalog for all open crossings'(c) {
    assert.deepEqual(regionKeys, ['eirn', 'orsava', 'norrveil', 'selka', 'dhoram', 'lethra', 'avara', 'mireth', 'othrys'])
    c.catalog = expeditions
  },
  'the map and the simulation look up every entrance'(c) {
    c.mapped = c.catalog.map((room) => {
      const i = interiorAt(room.cx)
      const location = entrance(i)
      const chart = journeys[room.key]
      return { room, chart, i, location }
    })
  },
  'each room has a distinct range, a matching chart and a stable save index'({ mapped }) {
    assert.deepEqual(
      mapped.slice(0, 22).map(({ room, i }) => [room.cx, i]),
      [
        [2600, 18],
        [2860, 19],
        [3100, 20],
        [3300, 21],
        [3560, 22],
        [3800, 23],
        [4000, 24],
        [4400, 25],
        [4700, 26],
        [4900, 27],
        [5200, 28],
        [5500, 29],
        [5700, 30],
        [6200, 31],
        [6500, 32],
        [6700, 33],
        [7100, 34],
        [7400, 35],
        [7600, 36],
        [8000, 37],
        [8300, 38],
        [8500, 39],
      ],
    )
    let end = 0
    for (const { room, chart, i, location } of mapped) {
      assert.equal(ROOMS[i], room)
      assert.equal(expeditionAt(location.x), room)
      assert.ok(room.cx - room.halfWidth > end)
      end = room.cx + room.halfWidth
      assert.equal(typeof chart.draw, 'function')
      assert.ok(chart.points.some((pt) => pt.x === location.x && pt.z === location.z))
    }
  },
  'a compact client in the abbey and nearby mages in two different dungeons'(c) {
    lobby(c)
    c.self.x = ABBEY
    for (const [id, x] of [
      ['choir', ABBEY],
      ['well', MERIDIAN],
      ['lens', KILN],
    ])
      join(c.world, id, id).x = x
    c.views = [receive(c)]
  },
  'the client crosses continents and reconnects in the Vale'(c) {
    for (const x of [KILN, 0]) {
      c.self.x = x
      c.views.push(receive(c))
    }
    c.peer.rows = null
    c.views.push(receive(c))
  },
  'each scene shows only local mages and clears the previous continent clock'({ views }) {
    assert.deepEqual(
      views.map((v) => Object.keys(v.players).sort()),
      [['choir', 'me'], ['lens', 'me'], ['me'], ['me']],
    )
    assert.deepEqual(
      views.map((v) => regionKeys.filter((key) => v[key])),
      [['norrveil'], ['orsava'], [], []],
    )
  },
  'the authoritative simulation and public replication entry points'(c) {
    c.roots = ['core/sim.js', 'server/realm-stream.js']
  },
  'their static module dependencies are traced'(c) {
    const check = fileURLToPath(new URL('./static-dependencies.mjs', import.meta.url))
    c.deps = JSON.parse(
      execFileSync(process.execPath, ['--no-warnings', '--experimental-vm-modules', check, ...c.roots], {
        encoding: 'utf8',
      }),
    )
  },
  'no reachable module imports a renderer or client interface'({ deps }) {
    // Only canonical quest and notice data enter the simulation. UI language
    // resolution and alternate catalogs stay on the browser side.
    assert.deepEqual(deps.filter(path => path.startsWith('i18n/')), ['i18n/en/notices.json', 'i18n/en/quests.json'])
    assert.ok(deps.includes('expeditions/expedition-combat.js') && deps.includes('server/region-stream.js'))
    assert.deepEqual(
      deps.filter((path) =>
        /^(?:three|@|\.\.)|(?:^|[-/])(?:chart|view|art|ui|actors|main|map|book|screen)\.js$|\.css$/.test(
          path,
        ),
      ),
      [],
    )
  },
}
