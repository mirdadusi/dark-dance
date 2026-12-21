import * as T from 'three'
import { expeditionArt } from '../expedition-art.js'
import { glyph, halo } from '../../render/realm.js'
import { beacons, northZone, northCenters } from './norrveil-plan.js'
import { northAction, GLYPHS } from './norrveil.js'
import { encounter } from './norrveil-encounters.js'
import { fjordHeight } from './norrveil-obstacles.js'
import { fjord } from './norrveil-fjord.js'
import { ports } from './norrveil-cities.js'
import { tiltedAbbey } from './norrveil-abbey.js'
import { blackMeridian } from './norrveil-meridian.js'
import { amber, polar } from './norrveil-masonry.js'

const { sin, hypot } = Math
const roster = [
  ['yrsa', 1],
  ['torven', 3],
  ['armorer', null, 7, 48],
  ['weaver', null, -6, 57],
  ['mara', null, -3, 54, 1.3, 10],
  ['elderTide', null, 3, 49, 1.4, 6],
  ['chronicler', null, -15, 62],
  ['innkeeper', null, 18, 60],
  ['scribe', null, 1, 69, 3, 2],
  ['sister', null, -4, -49],
  ['astronomer', null, 5, -53, 1, 8],
  ['elderCoal', null, -15, -50, 7, 1.64],
  ['armorer', null, 15, -51, 7, 1.36],
  ['chronicler', null, -22, -60],
  ['scribe', null, 23, -60],
]

function waymarks(zone, root) {
  const targets = []
  const gem = new T.OctahedronGeometry(0.16)
  const gold = new T.MeshBasicMaterial({ color: 0xffe6a3, toneMapped: false })
  beacons.forEach((p, i) => {
    if (p.zone !== zone) return
    const x = p.x - northCenters[zone],
      y = zone ? 0.1 : fjordHeight(p.x, p.z)
    const ring = glyph(polar, 3.54, 0.8)
    const marker = new T.Mesh(gem, gold)
    const glow = halo(i === 2 ? polar : amber, i === 2 ? 3.48 : 2.05, 0.74)
    root.add(ring, marker, glow)
    ring.position.set(x, y + 0.086, p.z)
    marker.position.set(x, y + (i === 2 ? 1.02 : 3.37), p.z)
    glow.position.copy(marker.position)
    targets.push({ p, i, ring, marker, glow })
  })
  return (hero, world, camera, t, dt, label) => {
    const north = world.norrveil
    for (const { p, i, ring, marker, glow } of targets) {
      const d = hypot(hero.x - p.x, hero.z - p.z)
      const active = !!northAction(world, hero, i)
      const npc = i === 1 || i === 3
      const pipe = i >= 6 && i <= 8
      const door = i === 0 || i === 4 || i === 5 || i === 10 || i === 11
      const star = i === 2 && hero.northQuest <= 1
      const played = pipe && GLYPHS.indexOf(i) < north.organ
      const summon = i === 9 || i === 15
      ring.visible = d < 31 && (active || door || pipe || star)
      ring.material.opacity = active ? 0.74 + 0.16 * sin(t * 3.1) : played ? 0.91 : 0.29
      ring.material.color.setHex(played ? amber : polar)
      ring.rotation.y = t * 0.23
      glow.visible = marker.visible =
        d < 38 && (star || (active && d > 3 && !pipe && (!door || i === 4 || i === 10)))
      marker.rotation.y = t * 1.94
      marker.scale.set(star ? 2 : 1, 2 + sin(t * 3) * 0.28, star ? 2 : 1)
      if (
        !npc &&
        d < (summon || door ? 20 : 14) &&
        (active || door || pipe || star || (i >= 12 && !summon))
      ) {
        label(p, door ? 2.54 : pipe ? 2.9 : 2.27, active || played ? '#ffe5ac' : '#b4d7e8')
      }
    }
  }
}

function exterior(root, piece, surface, sky) {
  const updateFjord = fjord(root, piece, surface, sky)
  const towns = ports(piece)
  const planes = new T.Frustum(),
    projection = new T.Matrix4()
  // The bounding sphere of a broad, shallow street can cover most of the
  // world. Cull entire material batches using immutable city bounds instead.
  const lots = towns.map((group) => {
    const bounds = new T.Box3()
    for (const child of group.children)
      if (child.isMesh) {
        child.geometry.computeBoundingBox()
        bounds.union(child.geometry.boundingBox)
      }
    bounds.translate(root.position).expandByScalar(6)
    return { group, bounds }
  })
  return (world, hero, t, dt, camera) => {
    planes.setFromProjectionMatrix(
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    for (const lot of lots) lot.group.visible = planes.intersectsBox(lot.bounds)
    updateFjord(world.time, hero)
  }
}

// The same bounds as the combat lanes. A sharp rim communicates the exact
// boundary, while animated stripes stay visible below spells and ice foam.
function hazard(root) {
  const clock = { value: 0 },
    lost = { value: 0 }
  const mesh = new T.Mesh(
    new T.PlaneGeometry(16, 41).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: { clock, lost },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 p;
      void main(){
        p=position.xz;
        gl_Position=projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
      fragmentShader: `varying vec2 p;uniform float clock,lost;
      void main(){
        float edge=min(8.-abs(p.x),20.5-abs(p.y));
        float bar=1.-smoothstep(.0,.125,edge);
        float slash=smoothstep(.72,.79,cos(p.y*4.+abs(p.x)*3.-clock*4.));
        float pulse=.35+.095*sin(clock*11.7);
        float alpha=bar+mix(pulse,.065,lost)+slash*mix(.24,.09,lost)+.39*exp(-2.*edge);
        gl_FragColor=vec4(mix(vec3(1.,.026,.007),vec3(1.,.14,.005),bar),alpha);
        #include <colorspace_fragment>
      }`,
    }),
  )
  mesh.visible = false
  root.add(mesh)
  return (state, t) => {
    mesh.visible = state.phase === 'chord' || state.phase === 'wake' || state.phase === 'dive'
    if (!mesh.visible) return
    mesh.position.set(16 * (state.lane - 1), 0.167, -44.5)
    lost.value = state.phase === 'dive' ? 1 : 0
    clock.value = t
  }
}

function interior(zone, root, piece) {
  const danger = hazard(root)
  const current = zone === 2 ? blackMeridian(root, piece) : tiltedAbbey(piece)
  return (world, hero, t, dt) => {
    danger(encounter(world, zone), t)
    current?.(world, t, dt)
  }
}

export function norrveilArt(scene, sky, shade) {
  return expeditionArt(scene, shade, {
    zoneAt: northZone,
    centers: northCenters,
    height: fjordHeight,
    stops: beacons,
    roster,
    exterior: (root, piece, surface) => exterior(root, piece, surface, sky),
    interior,
    waymarks,
  })
}
