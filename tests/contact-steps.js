import assert from 'node:assert/strict'
import { BoxGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, Vector4 } from 'three'
import { advanceWalking, createWorld, join, step } from '../src/core/sim.js'
import { actorRadius, terrainHeight, walkable } from '../src/world/land.js'
import { instanceCover } from '../src/render/world/tree-sightlines.js'
import { masonryKit } from '../src/render/world/masonry.js'
import { contactRoute } from './contact-route.js'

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
