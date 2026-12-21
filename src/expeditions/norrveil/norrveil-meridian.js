import * as T from 'three'
import { stream } from '../../render/world/grove.js'
import { patina } from '../../render/patina.js'
import { glyph, halo, surface } from '../../render/realm.js'
import { abbeyWidth } from './norrveil-obstacles.js'
import { MERIDIAN, beacons } from './norrveil-plan.js'
import { northLord } from './norrveil-encounters.js'
import { nightSky } from './norrveil-sky.js'
import { shard, glaze } from './norrveil-ice.js'
import { compass, lightbox, sides, brass, ink, slate, silver, polar } from './norrveil-masonry.js'

const { PI, cos, sin, abs } = Math

// Crack networks, shore foam and reflected ripples in two materials.
// The surface sits just below the floor, so falling lanes uncover the sea.
function tide(clock, water) {
  const mat = new T.MeshStandardMaterial({
    normalMap: surface('clay_plaster', true),
    roughness: water ? 0.18 : 0.47,
    metalness: 0.16,
  })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { grain: { value: patina() }, clock })
    s.vertexShader =
      'varying vec2 point;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      point=(modelMatrix*vec4(position,1.)).xz;
      point.x-=${MERIDIAN}.;`,
      )
    s.fragmentShader =
      'varying vec2 point;uniform sampler2D grain;uniform float clock;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      vec2 wind=vec2(.021,-.013)*clock;
      vec2 warp=texture2D(grain,point*.062).rg-.5;
      vec2 detail=texture2D(grain,point*.26).gb-.5;
      float fissure=abs(warp.x-.085*warp.y+.031*detail.x);
      float vein=(1.-smoothstep(.0,.012,fissure))*.48 + (1.-smoothstep(.0,.002,fissure))*.82;
      vec2 current=texture2D(grain,point*vec2(.07,.24)+wind).rg-.5;
      float ripple=sin(point.y*9.+current.x*32.+warp.y*1.6-clock*2.7);
      float wave=smoothstep(.15,.64,current.y+.26*current.x+.25*ripple);
      float edge=abs(sin(point.x*.42)+.57*sin(point.y*.55)+warp.x);
      float snow=smoothstep(.63,1.05,edge+.14*detail.x);
      vec3 floe=mix(vec3(.036,.16,.28),vec3(.39,.61,.77),snow)*(.81+.85*warp.x+.67*detail.x);
      diffuseColor.rgb=${water ? 'vec3(.005,.033,.052)' : 'floe'};`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      vec3 rippleN=texture2D(normalMap,point*.17${water ? '+wind' : ''}).xyz*2.-1.;
      rippleN.xy*=${water ? '1.24' : '.49'};
      normal=normalize(tbn*rippleN);`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float polish=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      outgoingLight+=vec3(.057,.61,.79)*(${water ? 'wave*.45+.32*polish' : '.38*vein+polish*.26'});
      outgoingLight+=diffuseColor.rgb*.14;
      #include <opaque_fragment>`,
        )
  }
  mat.customProgramCacheKey = () => (water ? 'meridian-tide' : 'meridian-ice')
  return mat
}

function frozenSurface(root, clock, random) {
  const water = new T.Mesh(new T.PlaneGeometry(125, 162).rotateX(-PI / 2), tide(clock, true))
  water.position.set(0, -0.055, -23)
  root.add(water)
  const ice = tide(clock, false)
  const floes = []
  // Narrow, irregular channels separate rows of sheets without interrupting
  // the traversal surface. Lanes lower together and resurface after the dive.
  function floe(x, z, w, d, lane) {
    const block = new T.BoxGeometry(w, 0.58, d, 7, 1, 7)
    const p = block.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i),
        v = p.getZ(i)
      const inset = 0.11 * (0.6 + cos(3.12 * v + x) + 0.41 * sin(u * 2.3))
      p.setXYZ(i, u - (inset * u) / w, p.getY(i), v - ((0.19 * v) / d) * (1 + sin(u * 2.1 + z)))
    }
    const mesh = new T.Mesh(block, ice)
    mesh.position.set(x, -0.19, z)
    mesh.receiveShadow = true
    root.add(mesh)
    if (lane !== null) floes.push({ mesh, lane })
  }
  for (let i = 0; i < 10; i++) {
    const z = 23.5 - 5 * i
    floe(0, z, 2 * abbeyWidth(2, z), 4.93, null)
  }
  for (let lane = 0; lane < 3; lane++) {
    const x = (lane - 1) * 16
    for (let i = 0; i < 5; i++) floe(x, -28.1 - i * 8.2, 15.87, 8.096, lane)
  }
  for (let i = 0; i < 16; i++) {
    const z = -60 + random() * 76
    floe(
      (i % 2 ? -1 : 1) * ((z < -23 ? 24 : 12) + 3 + random() * 5),
      z,
      2 + random() * 2,
      1.36 + random(),
      null,
    )
  }
  return (s, dt) => {
    const dive = s.phase === 'dive'
    for (const { mesh, lane } of floes)
      mesh.position.y = T.MathUtils.damp(mesh.position.y, dive && lane === s.lane ? -1.38 : -0.19, 7, dt)
  }
}

function astrolabe(b, x, y, z) {
  for (const [r, tilt] of [
    [12, 0],
    [10, 0.73],
    [8, -0.81],
  ]) {
    const at = (i) => [
      x + sin((i * PI) / 32) * r * cos(tilt),
      y + cos((i * PI) / 32) * r,
      z + sin((i * PI) / 32) * r * sin(tilt),
    ]
    for (let i = 0; i < 64; i++) {
      b.beam('metal', brass, ...at(i), ...at(i + 1), 0.23)
      if (i % 8 === 0) b.sphere('glow', polar, ...at(i), 0.34)
    }
  }
  compass(b, x, y, z - 0.32, 9, polar, false, 'glow')
  b.sphere('dark', 0x090d14, x, y, z, 4.52, 4.52, 4.52, true)
  b.sphere('glow', polar, x, y, z - 0.85, 4.75, 4.75, 4.75, true)
  for (const s of sides) b.beam('stone', slate, x + 12 * s, y, z, x + 14 * s, -3, z, 1.51)
}

function channel(b, random) {
  for (const s of sides) {
    for (let i = 0; i < 44; i++) {
      const z = 28 - 2.13 * i
      const x = s * ((z <= -23 ? 24 : 9) + 7 + random() * 8)
      const y = 2 + random() * 14
      b.sphere('stone', 0x334062, x, 1, z, 5.4, y, 4.9)
      shard(b, x - s * 3, 0, z, 1 + random() * 2, 4 + random() * 13, s * 1.57, random)
      if (i % 4 === 0) b.sphere('dark', 0xabcddd, x, 1 + y * 0.64, z, 4.8, y * 0.4, 4.57)
    }
    for (let i = 0; i < 8; i++) {
      const z = 22 - 6 * i,
        x = s * (abbeyWidth(2, z) + 0.89)
      b.drum('stone', ink, x, 1.55, z, 0.52, 0.85, 5.86, 7)
      b.drum('metal', brass, x, 4.28, z, 0.83, 0.66, 0.54, 7)
      b.drum('glow', polar, x, 5.01, z, 0.034, 0.36, 1.45, 7)
      lightbox(b, x, 1.69, z + 0.53, polar)
    }
    for (let i = 0; i < 11; i++) {
      const z = -24 - i * 4.25
      shard(b, s * 26, 0, z, 1.28, 5 + random() * 9, s * 1.57, random)
    }
  }
  for (let i = 0; i < 18; i++) shard(b, i * 3.4 - 29, 0, -71, 2.1, 3 + random() * 11, PI, random)
  astrolabe(b, 0, 13, -68)
  for (const p of beacons.slice(12, 15)) {
    const x = p.x - MERIDIAN
    b.drum('metal', brass, x, 0.17, p.z, 0.49, 0.79, 0.19, 8)
    b.drum('stone', slate, x, 0.68, p.z, 0.27, 0.39, 0.87, 8)
    b.drum('metal', silver, x, 1.12, p.z, 0.45, 0.26, 0.23, 8)
  }
}

function lantern(root) {
  const beacon = new T.Mesh(
    new T.OctahedronGeometry(0.245),
    new T.MeshBasicMaterial({ color: 0xffe399, toneMapped: false }),
  )
  beacon.scale.set(1, 1.54, 1)
  const glow = halo(0xffaf39, 3.8, 0.89)
  root.add(beacon, glow)
  return (world, t) => {
    const { carrier, stand } = world.norrveil.lantern
    const p = carrier ? world.players[carrier] : beacons[12 + stand]
    glow.visible = beacon.visible = !!p
    if (!p) return
    beacon.rotation.y = t * 1.88
    beacon.position.set(p.x - MERIDIAN, (carrier ? 2.54 : 1.75) + sin(t * 3) * 0.07, p.z)
    glow.position.copy(beacon.position)
  }
}

export function blackMeridian(root, piece) {
  const clock = { value: 0 },
    random = stream(573151)
  const restored = nightSky(root, clock, true)
  const tideLevel = frozenSurface(root, clock, random)
  glaze(piece((b) => channel(b, random)))
  const light = lantern(root)
  const wake = [0, 1, 2].map(() => {
    const ring = glyph(polar, 5)
    root.add(ring)
    return ring
  })
  return (world, t, dt) => {
    clock.value = t
    const state = world.norrveil.meridian
    restored.value = state.until > world.time
    tideLevel(state, dt)
    light(world, t)
    const boss = state.phase === 'dive' && northLord(world, 2)
    for (let i = 0; i < wake.length; i++) {
      const ring = wake[i]
      ring.visible = !!boss
      if (!boss) continue
      const k = (t * 0.47 + i / 3) % 1
      ring.position.set(boss.x - MERIDIAN, 0.157, boss.z)
      ring.rotation.y = t * 0.27
      ring.scale.setScalar(3 + k * 5.7)
      ring.material.opacity = 1 - k
    }
  }
}
