import assert from 'node:assert/strict'
import { BoxGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, Vector4 } from 'three'
import { advanceWalking, createWorld, join, step } from '../src/core/sim.js'
import { actorRadius, terrainHeight, walkable } from '../src/world/land.js'
import { instanceCover } from '../src/render/world/tree-sightlines.js'
import { masonryKit } from '../src/render/world/masonry.js'
import { contactRoute } from './contact-route.js'
import { lensClearance } from '../src/render/lens-clearance.js'
import { cameraRig } from '../src/render/camera.js'
import { VILLAGES } from '../src/world/places.js'
import { marketHouses } from '../src/world/plan.js'

function projection(item) {
  const { x, z, s, w, h, d } = item
  if (d) {
    const kit = masonryKit(() => null, () => null)
    const b = kit.region(0, 0)
    b.footprint(x, z, w, d)
    b.box('stone', 0x888888, x, 3, z, w, 6, d)
    const mesh = b.finish().group.children[0]
    return (eye, hero) => {
      kit.focus.value.copy(hero)
      kit.sightline(eye)
      return mesh.children[0].visible ? kit.opacities.value[1] : Number(kit.opacities.value[1] === 1)
    }
  }
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshStandardMaterial(), 1)
  mesh.setMatrixAt(0, new Matrix4().makeScale(s ?? w, s ?? h, s ?? w * .77)
    .setPosition(x, terrainHeight(x, z) - (s ? 0 : h * .115 + .025), z))
  const update = instanceCover(mesh, s ? true : undefined)
  return (eye, hero, boss) => {
    update(eye, hero, boss ? new Vector4(hero.x, hero.y, hero.z - .4, 1) : new Vector4(0, 0, 0, 0))
    const fade = mesh.children[0]
    const draw = fade.visible && fade.count ? fade : mesh
    return draw.geometry.attributes.instanceCover.getX(0)
  }
}

export const contactSteps = {
  'a shoulder camera looking toward a clear stretch of Rookhaven wall'(c) {
    const [x, z, , depth] = marketHouses[0][1]
    c.x = VILLAGES[0].x + x
    c.face = VILLAGES[0].z + z - depth * .5
    c.check = lensClearance()
  },
  'the mage walks all the way to the wall in both screen orientations'(c) {
    c.runs = []
    for (const aspect of [16 / 9, 3 / 4]) for (const zoom of [.8, 1, 1.25]) {
      const rig = cameraRig(c.check)
      const q = zoom * (aspect < 1 ? 1.13 : 1)
      const pose = (gap, jumped) => {
        const z = c.face - gap - .001 // the travel solver stops within 1 mm
        assert.ok(walkable(c.x, z))
        const p = rig.pose(c.x, 0, z, q, aspect, 1, 0, 0, () => 0, false, 1 / 60, jumped)
        return { range: Math.abs(p.eyeZ - z), shoulder: Math.abs(p.eyeX - c.x) }
      }
      rig.orbit(Math.PI, 0, true)
      const approach = Array.from({ length: 26 }, (_, i) => pose(actorRadius + (25 - i) * .04, i === 0))
      rig.orbit(Math.PI, 0, true)
      const blocked = pose(actorRadius, true)
      c.runs.push({ approach, blocked, aspect, q })
    }
  },
  'the camera holds its distance and shoulder offset until turned through the wall'({ runs }) {
    for (const { approach, blocked, aspect, q } of runs) {
      const desired = Math.min(7.65 * q, 10.8)
      for (const { range, shoulder } of approach) {
        assert.ok(Math.abs(range - desired) < 1e-6, `range ${range} expected ${desired}`)
        assert.ok(Math.abs(shoulder - desired * Math.min(.167, aspect * .118)) < 1e-6)
      }
      assert.ok(Math.abs(blocked.range - 4.35) < 1e-6)
    }
  },
  'a walking route to a Vale fir, a boulder and a Rookhaven wall'(c) {
    c.route = contactRoute()
  },
  'the mage presses against each obstacle and turns the camera'(c) {
    c.samples = []
    for (const item of c.route) {
      const { x, z, r } = item
      const draw = projection(item)
      for (const online of [false, true]) {
        const world = createWorld()
        world.publicRealm = online
        const p = join(world, 'me', 'Mira')
        const face = z - r
        Object.assign(p, { x, z: face - 1.5 })
        assert.ok(walkable(x, p.z))
        const press = direction => {
          for (let i = 0; i < 10; i++) step(world, { me: { z: direction } }, .05)
        }
        press(1)
        assert.ok(Math.abs(face - p.z - actorRadius) < .002, item.type)
        const predicted = { ...p }
        advanceWalking(predicted, { z: 1 }, .05, world.time)
        assert.ok(Math.abs(predicted.z - p.z) < .001)
        const slide = { ...p }
        advanceWalking(slide, { x: 1, z: 1 }, .05, world.time)
        assert.ok(slide.x > p.x && walkable(slide.x, slide.z), item.type)
        const hero = { x: p.x, z: p.z, y: terrainHeight(p.x, p.z) + 1.08 }
        const read = (offset, elevation, boss = false) => draw(
          { x, y: hero.y + elevation, z: hero.z + offset }, hero, boss,
        )
        const seen = [read(6, .35), read(6, .35, true), read(7, 9)]
        const clear = read(-7, .35)
        press(-1)
        c.samples.push({ type: item.type, online, clear, seen, retreat: hero.z - p.z })
      }
    }
  },
  'each contact remains visible from both sides and the mage can step away'({ samples }) {
    for (const row of samples) {
      const message = JSON.stringify(row)
      assert.ok(row.seen.every(a => a >= .08), message)
      assert.ok(row.seen[0] <= .4, message)
      assert.equal(row.clear, 1, message)
      assert.ok(row.retreat > 1, message)
    }
  },
}
