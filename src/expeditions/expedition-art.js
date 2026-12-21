import * as T from 'three'
import { masonryKit } from '../render/world/masonry.js'
import { residentFade } from '../render/camera.js'
import { createActor } from '../render/actors/actors.js'
import { surface, halo } from '../render/realm.js'

const { sin, cos, atan2, hypot, min } = Math

// Residents are shared rigs on short, deterministic routes around the city.
// An indexed stop supplies its coordinates and name instead of a patrol.
function residents(root, shade, { roster, stops, height, centers }) {
  const origin = centers[0]
  const list = roster.map(([kind, i, u, v, r = 0, h = 0], n) => ({
    kind,
    i,
    x: stops[i]?.x ?? u + origin,
    z: stops[i]?.z ?? v,
    r,
    h,
    rate: 1.55 / Math.max(r, h, 1),
    offset: n * 2.39,
    where: new T.Vector3(),
  }))
  return (hero, world, camera, t, dt, label) => {
    for (const a of list) {
      const theta = a.offset + world.time * a.rate
      const x = a.x + a.r * cos(theta),
        z = a.z + a.h * sin(theta)
      const d = hypot(hero.x - x, hero.z - z)
      if (d > (a.i ? 29 : 18)) {
        if (a.actor) a.actor.root.visible = false
        continue
      }
      const dx = -a.r * sin(theta),
        dz = a.h * cos(theta)
      let yaw = dx || dz ? atan2(dx, dz) : x > origin ? -1 : 1
      if (d < 6 && !a.r) yaw = atan2(hero.x - x, hero.z - z)
      if (!a.actor) {
        const actor = (a.actor = createActor(a.kind))
        const shadow = shade()
        shadow.position.y = 0.052
        actor.root.add(shadow)
        root.add(actor.root)
        actor.root.rotation.y = yaw
      }
      const y = height(x, z)
      const body = a.actor.root
      body.visible = true
      body.position.set(x - origin, y, z)
      const delta = yaw - body.rotation.y
      body.rotation.y += atan2(sin(delta), cos(delta)) * min(1, dt * 4.3)
      const fade = residentFade(hero.x, hero.z, camera.position, a.where.set(x, y, z))
      a.actor.animate(t + a.offset, dt, {
        fade,
        moving: !!a.r,
        velocity: hypot(dx, dz) * a.rate,
        talking: d < 3.5 && !a.r,
      })
      if (a.i && d < 15 && fade < 3) label(stops[a.i], 2.65, '#ffe9b7')
    }
  }
}

// One material set per expedition with a single camera and culling state.
// Build geometry once per room and wake only the active scene on transfers.
export function expeditionArt(scene, shade, plan) {
  const { zoneAt, centers, height, exterior, interior, waymarks } = plan
  const kit = masonryKit(surface, halo)
  const areas = centers.map((x) => {
    const root = new T.Group()
    root.visible = false
    root.position.x = x
    scene.add(root)
    return { root }
  })
  function build(root, zone) {
    const lamps = [],
      nearby = []
    function piece(draw, x = 0, z = 0) {
      const b = kit.region(centers[zone] + x, z, zone !== 0)
      draw(b)
      const result = b.finish()
      result.group.position.x = x
      lamps.push(...result.lamps)
      root.add(result.group)
      return result.group
    }

    const draw = zone ? interior(zone, root, piece) : exterior(root, piece, surface)
    const locals = !zone && residents(root, shade, plan)
    const marks = waymarks(zone, root)
    return (hero, world, camera, t, dt, label) => {
      const { x, z } = hero
      kit.focus.value.set(x, (zone ? 0.1 : height(x, z)) + 1.08, z)
      kit.inHouse.value = zone ? 1 : 0
      kit.sightline(camera.position)

      draw(world, hero, t, dt, camera)
      if (locals) locals(hero, world, camera, t, dt, label)
      marks(hero, world, camera, t, dt, label)
      nearby.length = 0
      for (const l of lamps) {
        const near = hypot(x - l.x, z - l.z) < 24
        const visible = !l.plot || kit.opacities.value[l.plot] > 0.5
        l.glow.visible = (near || l.y > 10) && visible
        if (l.flame) l.flame.visible = near && visible
        if (near) nearby.push(l)
      }
      return nearby
    }
  }
  return (hero, world, camera, t, dt, label) => {
    const zone = zoneAt(hero.x)
    for (let i = 0; i < areas.length; i++) areas[i].root.visible = i === zone
    if (zone < 0) return
    const area = areas[zone]
    area.render ??= build(area.root, zone)
    return area.render(hero, world, camera, t, dt, label)
  }
}
