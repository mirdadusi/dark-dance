import { bootClearance, riverPose, submersion } from '../src/render/motion/river-motion.js'
import assert from 'node:assert/strict'
import { cameraRig } from '../src/render/camera.js'
import { createWorld, join, step, saveWorld, loadWorld } from '../src/core/sim.js'
import { height, walkable } from '../src/world/land.js'
import { pathTo } from '../src/world/paths.js'
import { expeditionSpeed } from '../src/expeditions/expedition-state.js'
import { selkaCommand } from '../src/expeditions/selka/selka.js'
import { SELKA, reeds, cutter, waterPhase, waterLevel } from '../src/expeditions/selka/selka-plan.js'

const move = (p, { x, z }) => Object.assign(p, { x, z })
const act = (w, p, action) => step(w, { [p.id]: { action } })
function begin(c, altar, stage) {
  const w = (c.w = createWorld())
  c.p = move(join(w, 'me', 'Vale'), reeds[altar])
  c.p.selkaQuest = stage
  if (stage === 2) {
    c.partner = move(join(w, 'peer', 'Veil'), reeds[7])
    c.partner.selkaQuest = stage
  }
  act(w, c.p, selkaCommand(w, altar))
}
const use = (c, i, p = c.p) => act(c.w, move(p, reeds[i]), selkaCommand(c.w, i))
const pose = (rig) => rig.pose(SELKA, height(SELKA, 138), 138, 1, 1.8, 1, 0, 0, height, false, 1, true)
export const selkaSteps = {
  'a mage wading on the riverbank'(c) {
    c.depth = waterLevel(98) - height(SELKA + 9, 0)
  },
  'a boot swings forward at full depth'(c) {
    c.boot = [0, 0.5, 1].map((t) => bootClearance(c.depth, t))
  },
  'the boot clears higher than on dry land and settles without a lift'({ boot }) {
    assert.ok(boot[1] > bootClearance(0, 0.5) + 0.1)
    assert.equal(boot[0] + boot[2], 0)
  },
  'a player arriving late in Root Vault'(c) {
    c.fight = { phase: 'strike', remaining: 6 }
  },
  'the ford closes and six seconds of vulnerability begin'(c) {
    c.samples = [6, 5.79, 4].map((remaining) => {
      const pose = riverPose({ ...c.fight, remaining })
      assert.equal(pose.meridian.phase, 'dive')
      return submersion(remaining, pose.meridian.duration)
    })
  },
  'Hadrun dips before the reflection rises at the same place'({ samples }) {
    assert.equal(samples[0], 0)
    assert.ok(Math.abs(samples[1] - 0.5) < 1e-6)
    assert.equal(samples[2], 1)
  },
  'a traveller at the Gullwatch dock'(c) {
    c.w = createWorld()
    c.p = move(join(c.w, 'me', 'Vale'), cutter)
    c.stock = [...c.p.scrolls]
  },
  'the traveller boards the river cutter and sails back'({ w, p }) {
    act(w, p, 'river:0')
    assert.equal(p.x, SELKA)
    act(w, p, 'river:1')
  },
  'the traveller can return to Eirn without spending a scroll'({ p, stock }) {
    assert.equal(p.x, cutter.x)
    assert.equal(p.z, cutter.z)
    assert.deepEqual(p.scrolls, stock)
  },
  'a low bank and a raised trail on Selka'(c) {
    c.bank = { x: SELKA + 9, z: 0 }
    c.road = { x: SELKA, z: 0 }
  },
  'the same world clock rises from slack water to flood'(c) {
    c.speeds = [0, 80, 94, 120].map((time) => [c.bank, c.road].map((p) => expeditionSpeed(p, time)))
    assert.deepEqual([0, 80, 94, 120].map(waterPhase), ['low', 'rising', 'flood', 'low'])
  },
  'only the bank slows movement and the flood repeats after two minutes'({ speeds }) {
    assert.ok(speeds[2][0] < speeds[0][0])
    assert.equal(speeds[2][1], speeds[0][1])
    assert.deepEqual(speeds[0], speeds[3])
    assert.equal(waterLevel(86), waterLevel(206))
  },
  'the river journal and the two dungeon charts'(c) {
    c.routes = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 8],
      [8, 9],
      [9, 10],
      [4, 5],
      [5, 6],
      [6, 7],
      [11, 12],
      [12, 13],
      [13, 14],
      [16, 10],
      [0, 16],
    ]
  },
  'the player requests each route between adjacent objectives'(c) {
    c.paths = c.routes.map(([i, j]) => pathTo(reeds[i], reeds[j], 1.65))
  },
  'the guide stays within the current room and reaches every station'({ routes, paths }) {
    for (const [k, path] of paths.entries()) {
      const end = reeds[routes[k][1]]
      assert.ok(path?.length, end.name)
      assert.ok(path.every((v) => walkable(v.x, v.z)))
      assert.ok(Math.hypot(path.at(-1).x - end.x, path.at(-1).z - end.z) <= 1.65)
    }
    assert.equal(pathTo(reeds[3], reeds[4]), null)
  },
  'two mages at the wheel altar'(c) {
    begin(c, 5, 2)
  },
  'one mage opens the inlet and tries the other wheel before the partner'(c) {
    use(c, 6)
    use(c, 7)
  },
  'the ward holds until the partner drains the pit'(c) {
    assert.equal(c.w.selka.mill.phase, 'drain')
    use(c, 7, c.partner)
    assert.equal(c.w.selka.mill.phase, 'strike')
  },
  'one mage at the cedar shrine'(c) {
    begin(c, 12, 5)
  },
  'the mage crosses and drops the gate then crosses again'(c) {
    use(c, 13)
    use(c, 14)
    use(c, 13)
  },
  'Hadrun becomes vulnerable and the active window survives a save'({ w }) {
    assert.equal(w.selka.vault.phase, 'strike')
    const loaded = loadWorld(saveWorld(w))
    assert.equal(loaded.selka.vault.phase, 'strike')
    assert.equal(loaded.selka.vault.remaining, w.selka.vault.remaining)
  },
  'a camera in the landscape view at Reedcross'(c) {
    c.rig = cameraRig()
  },
  'the player tilts the lens all the way up'(c) {
    c.rig.orbit(0, -4, true)
    c.lens = pose(c.rig)
  },
  'the clear sightline reaches above seventy degrees with ground clearance'({ lens: p }) {
    assert.ok(Math.atan2(p.fy - p.eyeY, Math.hypot(p.fx - p.eyeX, p.fz - p.eyeZ)) > (70 * Math.PI) / 180)
    assert.ok(p.eyeY > height(p.eyeX, p.eyeZ) + 0.25)
  },
  'a camera turned to look above the city'(c) {
    c.rig = cameraRig()
    c.rig.orbit(1.2, -4, true)
  },
  'the player resets the compass'({ rig }) {
    rig.reset()
  },
  'the landscape looks north at the horizon again'({ rig }) {
    const p = pose(rig)
    assert.equal(rig.yaw, 0)
    assert.ok(p.eyeZ > p.fz && Math.abs(p.eyeY - p.fy) < 0.2)
  },
}
