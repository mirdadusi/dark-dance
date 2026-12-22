import * as T from 'three'
import { stream } from '../../world/grove.js'
import { OTHRYS, impactsAt, starfallAt } from './othrys-plan.js'
import { chalk, ramp } from './othrys-terrain.js'
const { abs, sin, cos, PI, max, min } = Math

// A fractured satellite fixed to a distant direction. Its displacement
// is continuous across the longitude seam. The cut exposes incandescent
// material on the jagged inside edge instead of a second light source.
function satellite(root, surface) {
  const moon = new T.Group()
  root.add(moon)
  const body = new T.SphereGeometry(16, 80, 48)
  const p = body.attributes.position
  const rand = stream(16853)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const grain = sin(x * 1.6 - y * 0.72) * cos(z * 2.15 - y * 0.16) + 0.89 * sin(y * 2.18 + z * 0.91)
    const strength = 0.14 + 0.46 * ramp(x, -12, 4),
      f = (grain * strength + 16) / 16
    p.setXYZ(i, x * f, y * f, z * f)
  }
  body.computeVertexNormals()
  const crust = new T.MeshStandardMaterial({
    map: surface('rock_wall_08'),
    fog: false,
    roughness: 0.93,
    color: 0xbb7760,
  })
  crust.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 rockSite;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n rockSite=position;')
    s.fragmentShader =
      'varying vec3 rockSite;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
   vec3 stone=texture2D(map,vMapUv*vec2(4.,2.)).rgb;
   float bed=sin(rockSite.y*1.71+rockSite.z*.84)*.7+sin(rockSite.y*.59)+1.4*stone.r;
   float cut=rockSite.x-.33*rockSite.y+bed;
   if(cut>2.) discard;
   float rim=smoothstep(.72,2.,cut);
   float craters=texture2D(map,vMapUv*vec2(2.,1.)).g;
   float seam=smoothstep(.21,.56,craters)*(.13+.74*stone.r);
   vec3 norm=normalize(rockSite);
   float dark=smoothstep(-.4,.74,dot(norm,vec3(-.69,.61,.29)));
   float ledge=pow(1.-clamp(norm.z,.0,1.),2.);
   float ground=.23+.31*sin(rockSite.x*.41+bed*.57)+.38*cos(rockSite.y*.72+rockSite.x*.19);
   diffuseColor.rgb*=stone*.94;
   totalEmissiveRadiance+=vec3(.034,.024,.048)+vec3(.72,.33,.18)*dark*(.09+.26*ground+1.88*stone.r)+vec3(1.,.24,.047)*(ledge*.46+rim*1.83+seam);
  `,
      )
  }
  const orb = new T.Mesh(body, crust)
  moon.add(orb)
  // Debris follows a tilted orbit. Bands of incomplete rock dissolve into
  // isolated fragments on the side opposite the intact hemisphere.
  const glint = new T.MeshStandardMaterial({
    color: 0xb3745e,
    emissive: 0x792911,
    fog: false,
    roughness: 0.88,
  })
  const field = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), glint, 116)
  const m = new T.Matrix4(),
    v = new T.Vector3(),
    c = new T.Color()
  for (let i = 0; i < field.count; i++) {
    const angle = i * 2.4,
      r = 4 + rand() ** 1.48 * 23,
      h = (rand() ** 3 * 2.8 + 0.27) * (1 - r * 0.018)
    const x = 6 + abs(r * cos(angle)) + 0.31 * r * sin(angle),
      y = r * sin(angle),
      z = 18 * (rand() - 0.5)
    field.setMatrixAt(
      i,
      m
        .makeRotationZ(angle)
        .scale(v.set(h * 0.86, h * 1.36, h))
        .setPosition(x, y, z),
    )
    field.setColorAt(i, c.setRGB(0.86 + 0.84 * rand(), 0.48 + 0.38 * rand(), 0.36))
  }
  moon.add(field)
  return (p, time) => {
    moon.position.set(p.x - OTHRYS + 36, chalk(p.x - OTHRYS, p.z) + 55, p.z - 173)
    field.rotation.z = 0.12 * sin(time * 0.079)
    field.position.y = 1.41 * sin(time * 0.2)
    orb.rotation.z = 0.025 * cos(time * 0.123)
  }
}
function warningRing() {
  const head = new T.Group()
  const ring = (color, width) => {
    const geometry = new T.RingGeometry(1 - width, 1, 80).rotateX(-PI * 0.5)
    const m = new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.91,
      depthWrite: false,
      side: T.DoubleSide,
    })
    const mesh = new T.Mesh(geometry, m)
    head.add(mesh)
    return mesh
  }
  const warning = ring(0xff431b, 0.048),
    inside = ring(0xffdc87, 0.039)
  const lump = new T.Mesh(new T.IcosahedronGeometry(0.66, 1), new T.MeshBasicMaterial({ color: 0xfff0a3 }))
  const wake = new T.Mesh(
    new T.ConeGeometry(0.68, 11, 12).translate(0, 5.5, 0),
    new T.MeshBasicMaterial({
      color: 0xff451a,
      transparent: true,
      opacity: 0.83,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  lump.add(wake)
  head.add(lump)
  const fill = new T.Mesh(
    new T.CircleGeometry(1, 48).rotateX(-PI / 2),
    new T.MeshBasicMaterial({
      color: 0xff4520,
      depthWrite: false,
      transparent: true,
      opacity: 0.12,
      side: T.DoubleSide,
    }),
  )
  head.add(fill)
  // Each triangle touches the actual undulating road, including the
  // eastern shoulder where a flat ring would disappear into the slope.
  function drape(mesh, x, y, z, r) {
    const pos = mesh.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, chalk(x + r * pos.getX(i), z + r * pos.getZ(i)) - y + 0.126)
    }
    pos.needsUpdate = true
    mesh.scale.set(r, 1, r)
  }
  return {
    head,
    show({ x, z, r, remaining }) {
      const u = x - OTHRYS,
        y = chalk(u, z)
      if (head.position.x !== u || head.position.z !== z || !head.visible) {
        drape(warning, u, y, z, r)
        drape(fill, u, y, z, r)
      }
      head.visible = true
      head.position.set(u, y, z)
      const after = remaining <= 0
      drape(inside, u, y, z, max(0.07, r * (after ? -remaining * 1.5 : remaining / 3)))
      fill.material.opacity = after ? 0.73 * (1 + remaining / 0.68) : 0.14
      warning.visible = !after
      inside.material.opacity = after ? max(0, 1 + remaining / 0.68) : 0.91
      lump.visible = !after
      lump.rotation.z = 0.24
      lump.position.set(-5.4 * remaining, 22 * remaining, 0)
    },
  }
}
export function starfall(root, surface) {
  const moon = satellite(root, surface)
  const active = Array.from({ length: 7 }, warningRing)
  for (const a of active) root.add(a.head)
  const n = 428,
    arr = new T.Float32BufferAttribute(new Float32Array(3 * n), 3)
  const g = new T.BufferGeometry()
  g.setAttribute('position', arr)
  const dust = new T.Points(
    g,
    new T.PointsMaterial({
      color: 0xffdc9c,
      size: 0.068,
      transparent: true,
      opacity: 0.73,
      depthWrite: false,
    }),
  )
  dust.frustumCulled = false
  root.add(dust)
  const wrap = (v, p) => v - p * Math.floor(v / p + 0.5)
  return (world, p) => {
    const time = world.time,
      { t, warning, falling } = starfallAt(time)
    moon(p, time)
    // Dust rises twice as quickly during warning and falls in the clear
    // phase. Integrate both speeds before wrapping so no particle jumps.
    const day = Math.floor(time / 180)
    const phase = -time * 0.44 + (day * 12 + min(12, max(t - 132, 0))) * 1.58
    const x = p.x - OTHRYS,
      y = chalk(x, p.z)
    dust.material.color.setHex(falling ? 0xff844a : warning ? 0xffbc5a : 0xe6d7b6)
    dust.material.size = warning ? 0.106 : 0.059
    for (let i = 0; i < n; i++)
      arr.setXYZ(
        i,
        x + wrap(i * 8.341 + time * 0.41 - x, 44),
        y + 5 + wrap(i * 1.842 + phase * (0.68 + (i % 6) * 0.09) - y, 15),
        p.z + wrap(i * 3.467 - p.z, 48),
      )
    arr.needsUpdate = true
    let count = 0
    const draw = (m) => {
      if (abs(m.z - p.z) < 128 && count < active.length) active[count++].show(m)
    }
    for (const m of impactsAt(time)) draw(m)
    if (time > 0.68)
      for (const m of impactsAt(time - 0.68))
        if (m.remaining <= 0.68) draw({ ...m, remaining: m.remaining - 0.68 })
    for (; count < active.length; count++) active[count].head.visible = false
  }
}
