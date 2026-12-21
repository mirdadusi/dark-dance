import * as T from 'three'
import { masonryKit } from './masonry.js'
import { ORSAVA, sunCenters, stops, orsavaZone } from './orsava-plan.js'
import { desertHeight } from './orsava-obstacles.js'
import { stopAction, guideSafe } from './orsava.js'
import { glassRoad } from './orsava-glass.js'
import { cities } from './orsava-cities.js'
import { temples } from './orsava-temples.js'
import { createActor } from './actors.js'
import { residentFade } from './camera.js'
import { halo, glyph, surface } from './realm.js'

const { sin, cos, atan2, hypot, min } = Math

function residents(root, shade) {
  // Townsfolk circulate along short loops under the market shades. They use
  // world time for foot velocity, and turn independently to greet a visitor.
  const list = [
    ['iven', 1],
    ['nima', 2],
    ['sada', 3],
    ['innkeeper', null, -7, 54],
    ['weaver', null, 6.6, 53],
    ['armorer', null, 7, 45],
    ['mara', null, -2.8, 53, 1.1, 10],
    ['sister', null, 4, 50, 1, 7],
    ['chronicler', null, -6, -52],
    ['astronomer', null, 3.8, -44, 1, 7],
    ['elderTide', null, 17, -53, 7, 1.4],
    ['scribe', null, -17, -53, 6, 1.7],
    ['elderCoal', null, -5, -60],
    ['armorer', null, 5, -58],
  ].map(([kind, i, u, v, r = 0, h = 0], n) => ({
    kind,
    i,
    x: stops[i]?.x ?? u + ORSAVA,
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
      let yaw = dx || dz ? atan2(dx, dz) : x > ORSAVA ? -1 : 1
      if (d < 6 && !a.r) yaw = atan2(hero.x - x, hero.z - z)
      if (!a.actor) {
        const actor = (a.actor = createActor(a.kind))
        const shadow = shade()
        shadow.position.y = 0.052
        actor.root.add(shadow)
        root.add(actor.root)
        actor.root.rotation.y = yaw
      }
      const y = desertHeight(x, z)
      const body = a.actor.root
      body.visible = true
      body.position.set(x - ORSAVA, y, z)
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

function waymarks(zone, root) {
  const marks = []
  const gem = new T.OctahedronGeometry(0.183)
  const gold = new T.MeshBasicMaterial({ color: 0xffdd8f, toneMapped: false })
  stops.forEach((p, i) => {
    if (p.zone !== zone) return
    const x = p.x - sunCenters[zone],
      y = zone ? 0.1 : desertHeight(p.x, p.z)
    const ring = glyph(0xffcc79, 3.25)
    const beacon = new T.Mesh(gem, gold)
    const light = halo(0xffad48, 1.73, 0.75)
    const rise = i === 12 || i === 13 ? 4.26 : i === 6 || i === 7 ? 4.45 : 3.35
    root.add(beacon, light, ring)
    ring.position.set(x, y + 0.122, p.z)
    light.position.set(x, y + rise, p.z)
    beacon.position.copy(light.position)
    marks.push({ p, i, ring, beacon, light })
  })
  return (hero, world, camera, t, dt, label) => {
    for (const { p, i, ring, beacon, light } of marks) {
      const d = hypot(p.x - hero.x, p.z - hero.z)
      const active = !!stopAction(world, hero, i) || (i === 2 && !guideSafe(world) && hero.sunQuest === 1)
      const anchor = i >= 12
      const keeper = i >= 1 && i <= 3
      const portal = i === 4 || i === 9
      const door = portal || i === 5 || i === 10 || i === 0
      ring.visible = !anchor && d < 26 && (active || door)
      ring.material.opacity = active ? 0.7 + 0.11 * sin(t * 3) : 0.24
      ring.rotation.y = t * 0.15
      light.visible = beacon.visible = active && d > 3 && d < 35 && (!door || portal)
      beacon.rotation.y = t * 1.72
      beacon.scale.set(1, 1.9 + 0.3 * sin(t * 4.4), 1)
      if (!keeper && d < (portal ? 21 : anchor ? 25 : 14) && (active || door || i === 6 || i === 7)) {
        label(p, door ? 2.45 : i === 6 || i === 7 ? 3.72 : anchor ? 3.5 : 2.6, active ? '#ffe9b7' : '#9db6c6')
      }
    }
  }
}

// Build only the region being visited. The three roots are cached across
// crossings, and share the fixed light pool with the Vale and Eirn.
function build(root, zone, kit, shade) {
  const lamps = [],
    nearby = []
  function piece(draw, x = 0, z = 0) {
    const b = kit.region(sunCenters[zone] + x, z, zone !== 0)
    draw(b)
    const result = b.finish()
    result.group.position.x = x
    lamps.push(...result.lamps)
    root.add(result.group)
    return result.group
  }
  const ground = !zone && glassRoad(root, piece, surface)
  if (!zone) cities(piece)
  const locals = !zone && residents(root, shade)
  const dungeon = zone && temples(zone, root, piece)
  const marks = waymarks(zone, root)
  return (hero, world, camera, t, dt, label) => {
    const { x, z } = hero
    kit.focus.value.set(x, (zone ? 0.1 : desertHeight(x, z)) + 1.08, z)
    kit.inHouse.value = zone ? 1 : 0
    kit.sightline(camera.position)
    if (!zone) {
      ground(world.time, camera)
      locals(hero, world, camera, t, dt, label)
    } else dungeon(world, hero, t, dt, camera)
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
export function orsavaArt(scene, sky, shade) {
  const kit = masonryKit(surface, halo)
  const areas = sunCenters.map((x) => {
    const root = new T.Group()
    root.visible = false
    root.position.x = x
    scene.add(root)
    return { root }
  })
  return (hero, world, camera, t, dt, label) => {
    const zone = orsavaZone(hero.x)
    for (let i = 0; i < areas.length; i++) areas[i].root.visible = i === zone
    if (zone < 0) return
    const area = areas[zone]
    area.render ??= build(area.root, zone, kit, shade)
    return area.render(hero, world, camera, t, dt, label)
  }
}
