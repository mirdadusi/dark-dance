import * as T from 'three'
import { masonryKit } from '../../render/world/masonry.js'
import { EIRN, onEirn, ports, shoreHeight, tideLevel } from './eirn-plan.js'
import { portAction } from './eirn.js'
import { createActor } from '../../render/actors/actors.js'
import { residentFade } from '../../render/camera.js'
import { halo, glyph, surface } from '../../render/realm.js'
import { coastline } from './eirn-sea.js'
import { portVillage, outcrops } from './eirn-villages.js'
import { cutter } from '../selka/selka-plan.js'
import { fleet, riverCutter } from './eirn-vessels.js'
import { cathedral } from './eirn-cathedral.js'

const { PI, sin, cos, hypot } = Math
const copper = 0xd6aa65,
  iron = 0x32383d,
  wood = 0x725031
const amber = 0xffbf42,
  tide = 0x64ffe6

function capstan({ drum, box }) {
  drum('stone', 0x757674, 0, 0.13, 0, 1.05, 1.17, 0.29, 10)
  drum('metal', iron, 0, 0.44, 0, 0.41, 0.81, 0.41)
  for (let i = 0; i < 6; i++) drum('wood', 0xb79c75, 0, 0.64 + 0.076 * i, 0, 0.42, 0.42, 0.071)
  for (let i = 0; i < 4; i++) box('wood', wood, 0, 1.11, 0, 2.52, 0.092, 0.098, (i * PI) / 4)
  drum('wood', wood, 0, 1.14, 0, 0.56, 0.58, 0.21)
  drum('metal', copper, 0, 1.3, 0, 0.44, 0.55, 0.13)
  drum('metal', iron, 0, 1.4, 0, 0.16, 0.19, 0.19)
}
function logbook(b) {
  b.box('wood', wood, 0, 0.52, 0, 1, 0.99, 0.86)
  b.box('metal', copper, 0, 0.88, 0, 1.07, 0.08, 0.91)
  for (const s of [-1, 1]) {
    b.box('wood', 0x8e291c, s * 0.25, 1.13, 0, 0.51, 0.092, 0.72, 0, s * 0.14)
    b.box('cloth', 0xffda8a, s * 0.25, 1.21, 0, 0.48, 0.12, 0.66, 0, s * 0.14)
  }
}
function ropeCoil(b) {
  for (let i = 0; i < 5; i++) {
    b.drum('wood', 0xce995a, 0.066 * sin(i), 0.53 + i * 0.092, 0, 0.5, 0.5, 0.089)
  }
  b.drum('metal', iron, 0, 0.63, 0, 0.11, 0.15, 1.25)
  b.drum('metal', copper, 0, 1.17, 0, 0.21, 0.23, 0.16)
}

function townFolk(root, shade) {
  const people = [
    [1, 'linn'],
    [3, 'maera'],
    [null, 'armorer', 6.3, 46],
    [null, 'chronicler', -5, 51],
    [null, 'mara', 26, 15],
  ].map(([i, kind, x, z]) => {
    const p = ports[i] || { x: EIRN + x, z }
    return { i, kind, p, where: new T.Vector3(p.x, shoreHeight(p.x, p.z), p.z) }
  })
  return (hero, camera, t, dt, label) => {
    for (const person of people) {
      const { i, kind, p, where } = person
      const d = hypot(hero.x - p.x, hero.z - p.z)
      if (d > 22) {
        if (person.actor) person.actor.root.visible = false
        continue
      }
      if (!person.actor) {
        const a = (person.actor = createActor(kind))
        const shadow = shade()
        shadow.position.y = 0.054
        a.root.add(shadow)
        a.root.position.set(p.x - EIRN, where.y, p.z)
        root.add(a.root)
      }
      const actor = person.actor
      const yaw = d < 7 ? Math.atan2(hero.x - p.x, hero.z - p.z) : i === 1 ? 0 : -1.35
      const offset = yaw - actor.root.rotation.y
      actor.root.visible = true
      actor.root.rotation.y += Math.atan2(sin(offset), cos(offset)) * Math.min(1, dt * 4.2)
      const fade = residentFade(hero.x, hero.z, camera.position, where)
      actor.animate(t + p.z, dt, { fade, talking: d < 3.25 })
      if (i && d < 15 && fade < 3) label(p, 2.69, '#ffdea4')
    }
  }
}

function build(root, sky, shade) {
  const kit = masonryKit(surface, halo)
  const lamps = []
  function piece(x, z, make) {
    const b = kit.region(EIRN + x, z)
    make(b)
    const result = b.finish()
    result.group.position.x = x
    lamps.push(...result.lamps)
    root.add(result.group)
    return result
  }
  const sea = coastline(root, surface, sky)
  portVillage(piece)
  outcrops(piece)
  const sail = fleet(piece)
  const ferry = piece(41,cutter.z,riverCutter).group
  const boarding=glyph(0xbdeaa2,2.4)
  boarding.position.set(cutter.x-EIRN,shoreHeight(cutter.x,cutter.z)+0.07,cutter.z)
  root.add(boarding)
  const nave = cathedral(root, piece)
  const actors = townFolk(root, shade)
  const prism = new T.OctahedronGeometry(0.2)
  const markers = ports.map(({ x, z, i }) => {
    const u = x - EIRN,
      y = shoreHeight(x, z)
    const ring = glyph(tide, 2.86)
    const diamond = new T.Mesh(prism, new T.MeshBasicMaterial({ color: amber, toneMapped: false }))
    diamond.position.set(u, Math.max(0.6, y) + (i >= 9 ? 5.43 : i === 1 || i === 3 ? 3.48 : 2.86), z)
    root.add(diamond)
    const flare = halo(amber, 1.57, 0.82)
    root.add(ring, flare)
    ring.position.set(u, y + 0.081, z)
    flare.position.set(u, i ? diamond.position.y : y + 1.75, z)
    const make = i === 2 ? ropeCoil : i >= 4 && i <= 6 ? capstan : i === 7 ? logbook : null
    const prop = make ? piece(u, z, make).group : null
    if (prop) prop.position.y = y
    return { ring, flare, prop, diamond }
  })
  const nearby = []
  return (hero, world, camera, t, dt, label) => {
    const { x, z } = hero,
      s = world.eirn
    const y = shoreHeight(x, z)
    kit.focus.value.set(x, y + 1.08, z)
    kit.sightline(camera.position)
    sea(world.time, t, hero)
    sail(world.time, t, s, dt)
    ferry.position.y=tideLevel(world.time)+0.12+0.07*sin(t*1.6)
    ferry.rotation.z=0.045*sin(t*1.3)
    if (hypot(x-cutter.x,z-cutter.z)<18) label(cutter,2.9,'#c8ffcc')
    nave(s, t)
    actors(hero, camera, t, dt, label)
    for (const p of ports) {
      const { i } = p
      const { ring, flare, prop, diamond } = markers[i]
      const d = hypot(x - p.x, z - p.z)
      const active = i === 0 || !!portAction(world, hero, i)
      const signal = i >= 9 && s.fighting && s.exposed <= 0 && i === 9 + s.bell
      const winch = i >= 4 && i <= 6 && s.mask & (1 << (i - 4))
      if (prop) {
        if (i === 2) prop.visible = hero.eirnQuest < 2
        if (i === 7) prop.visible = s.mask === 7
        if (i >= 4 && i <= 6) prop.rotation.y = T.MathUtils.damp(prop.rotation.y, winch ? 2 * PI : 0, 3.8, dt)
      }
      ring.visible = d < 26 && (active || !!winch)
      diamond.visible = d > 2.8 && d < 34 && active && i !== 0 && (i < 9 || signal)
      if (diamond.visible) {
        diamond.rotation.y = t * 1.74
        diamond.scale.set(1, 1.67 + 0.26 * sin(t * 4.4), 1)
      }
      flare.visible = ring.visible && (i === 0 || diamond.visible)
      if (ring.visible) {
        ring.position.y = Math.max(shoreHeight(p.x, p.z) + 0.081, tideLevel(world.time) + 0.061)
        ring.rotation.y = t * 0.27
        ring.material.color.setHex(signal ? amber : winch ? 0x659587 : tide)
        ring.material.opacity = winch ? 0.41 : 0.8 + 0.13 * sin(t * 3)
        flare.scale.setScalar((signal ? 4.3 : i === 0 ? 1.06 : 2.38) + 0.26 * sin(t * 4.4))
      }
      if (i === 1 || i === 3 || d > (signal ? 27 : 13)) continue
      if (i !== 8 || !s.fighting)
        label(p, i >= 9 ? 3.72 : 2.08, signal ? '#ffd966' : active ? '#98f8eb' : '#b0c9d1')
    }
    nearby.length = 0
    for (const l of lamps) {
      const near = hypot(x - l.x, z - l.z) < 24
      l.glow.visible = (near || l.y > 12) && (!l.plot || kit.opacities.value[l.plot] > 0.5)
      if (near) nearby.push(l)
    }
    return nearby
  }
}

export function eirnCoast(scene, sky, shade) {
  const root = new T.Group()
  root.position.x = EIRN
  scene.add(root)
  let render
  return (hero, world, camera, t, dt, label) => {
    root.visible = onEirn(hero.x)
    if (!root.visible) return
    render ??= build(root, sky, shade)
    return render(hero, world, camera, t, dt, label)
  }
}
