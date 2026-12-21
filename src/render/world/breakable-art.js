import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { breakables } from '../../core/breakables.js'
import { height } from '../../world/land.js'

const { PI, sin, cos } = Math
const iron = 0x57494a,
  brass = 0xe7ab5e,
  dark = 0x371f14
const oak = [0x9a5832, 0x874821, 0xa86847, 0xac6937, 0x69391f]
const scale = new T.Object3D()
const ceramic = (kind) => kind === 'urn' || kind === 'mana'
const clay = (kind) => (kind === 'mana' ? 0x1589ae : 0x9a4832)

// One baked, vertex-painted geometry per material family, shared by every
// visible instance regardless of floor. Surface maps are shared with the town.
function vessel(kind) {
  const pieces = []
  function add(shape, color, x = 0, y = 0, z = 0, angle = 0) {
    const geo = shape.index ? shape.toNonIndexed() : shape
    geo.rotateZ(angle).translate(x, y, z)
    const uv = geo.attributes.uv
    const vertical = shape.type === 'LatheGeometry' || shape.parameters?.height > shape.parameters?.width
    // Select one plank from the existing oak atlas per stave. Run grain
    // along the long axis of the brace, so it follows diagonal joinery too.
    if (!ceramic(kind))
      for (let j = 0; j < uv.count; j++) {
        const u = vertical ? uv.getY(j) : uv.getX(j)
        const v = vertical ? uv.getX(j) : uv.getY(j)
        uv.setXY(j, u * 0.68 + 0.07, 0.023 + 0.075 * v + 0.122 * (pieces.length % 8))
      }
    const tint = new T.Color(color)
    const rgb = new Float32Array(geo.attributes.position.count * 3)
    if (!ceramic(kind)) tint.multiply(new T.Color(3.55, 6.53, 12.41))
    for (let i = 0; i < rgb.length; i += 3) {
      tint.toArray(rgb, i)
      const bounce = 0.58 + 0.42 * Math.min(1, geo.attributes.position.getY(i / 3) * 3.1)
      for (let j = 0; j < 3; j++) rgb[i + j] *= bounce
    }
    geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
    pieces.push(geo)
  }
  const rim = (y, r, h, color) => add(new T.CylinderGeometry(r, r, h, 18), color, 0, y, 0)
  const plank = (x, y, z, w, h, d, color, angle) => add(new T.BoxGeometry(w, h, d), color, x, y, z, angle)
  if (kind === 'crate') {
    for (let j = -2; j <= 2; j++) plank(j * 0.192, 0.461, 0, 0.186, 0.91, 0.87, oak[j + 2])
    for (const s of [-1, 1]) {
      for (const y of [0.07, 0.855]) {
        plank(0, y, s * 0.469, 1.01, 0.117, 0.074, oak[3])
        plank(s * 0.49, y, 0, 0.056, 0.12, 0.893, oak[2])
      }
      plank(0, 0.46, s * 0.47, 1.005, 0.114, 0.065, oak[2], s * 0.624)
      for (const v of [-1, 1]) {
        plank(v * 0.39, 0.466, s * 0.473, 0.094, 0.909, 0.074, iron)
        for (const y of [0.073, 0.84]) plank(v * 0.39, y, s * 0.516, 0.042, 0.042, 0.015, brass)
      }
    }
  } else if (kind === 'cask') {
    for (let i = 0; i < 16; i++) {
      const curve = [
        [0.357, 0],
        [0.408, 0.28],
        [0.416, 0.56],
        [0.398, 0.79],
        [0.354, 1],
      ]
      const points = curve.map(([r, y]) => new T.Vector2(r, y))
      add(new T.LatheGeometry(points, 1, (i * PI) / 8, PI / 8 - 0.007), oak[i % 5])
    }
    for (const y of [0.109, 0.31, 0.71, 0.894]) rim(y, y < 0.2 || y > 0.8 ? 0.39 : 0.422, 0.061, iron)
    rim(0.962, 0.35, 0.042, oak[1])
    for (const z of [-0.19, -0.062, 0.062, 0.19])
      plank(0, 0.985, z, Math.abs(z) > 0.1 ? 0.57 : 0.681, 0.008, 0.008, dark)
    add(new T.CylinderGeometry(0.048, 0.049, 0.023, 8), dark, 0.027, 0.996, 0.14)
  } else {
    const curve = [
      [0.19, 0],
      [0.224, 0.06],
      [0.214, 0.14],
      [0.343, 0.39],
      [0.38, 0.55],
      [0.375, 0.63],
      [0.338, 0.707],
      [0.182, 0.839],
      [0.143, 0.943],
      [0.184, 1.04],
      [0.145, 1.043],
      [0.127, 0.94],
      [0.142, 0.88],
    ]
    add(
      new T.LatheGeometry(
        curve.map(([r, y]) => new T.Vector2(r, y)),
        24,
      ),
      clay(kind),
    )
    rim(0.08, 0.235, 0.034, brass)
    rim(0.638, 0.379, 0.032, brass)
    rim(0.568, 0.384, 0.012, brass)
    rim(0.92, 0.159, 0.034, brass)
    rim(1.034, 0.189, 0.038, brass)
    rim(1.055, 0.139, 0.013, kind === 'mana' ? 0x7affff : dark)
    for (const s of [-1, 1]) add(new T.TorusGeometry(0.15, 0.028, 6, 14), brass, s * 0.252, 0.795)
    for (let i = 0; i < 14; i++) {
      const a = (i * PI) / 7
      add(
        new T.OctahedronGeometry(0.044).scale(1, 2.4, 1),
        kind === 'mana' ? 0x6ffbff : brass,
        0.366 * sin(a),
        0.464,
        0.366 * cos(a),
      )
    }
  }
  return mergeGeometries(pieces)
}

const lifetime = 3.8
const capacity = 192
export function breakableArt(scene, spray, surface) {
  const batches = new Map()
  function batch(geometry, instances, vertexColors) {
    const mat = new T.MeshStandardMaterial({
      roughness: 0.74,
      metalness: 0.13,
      vertexColors,
      side: T.DoubleSide,
    })
    const mesh = new T.InstancedMesh(geometry, mat, instances)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    mesh.count = 0
    mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  }
  const props = breakables.map((prop) => {
    const { x, z, kind, scale: size, slot } = prop
    if (!batches.has(kind)) {
      const mesh = batch(vessel(kind), breakables.length, true)
      mesh.castShadow = true
      mesh.userData.slots = []
      const m = mesh.material
      if (surface) {
        const map = ceramic(kind) ? 'clay_plaster' : 'wood_planks'
        if (!ceramic(kind)) m.map = surface(map)
        m.normalMap = surface(map, true)
        m.normalScale.setScalar(ceramic(kind) ? 0.18 : 0.72)
      }
      if (ceramic(kind)) {
        m.roughness = 0.37
        if (kind === 'mana') m.emissive.setHex(0x003850)
      }
      batches.set(kind, mesh)
    }
    scale.position.set(x, height(x, z), z)
    scale.rotation.set(0, 0.39 * sin(43 * slot), 0)
    scale.scale.setScalar(size)
    scale.updateMatrix()
    return { ...prop, matrix: scale.matrix.clone(), batch: batches.get(kind) }
  })
  // One bounded instance pool for all debris. No per-particle GPU resources.
  const beams = batch(new T.BoxGeometry(), capacity, false)
  const chips = batch(new T.TetrahedronGeometry(0.87), capacity, false)
  const debris = []
  let cursor = 0
  function hit(event) {
    const prop = props[event.slot]
    if (!prop) return
    const { x, z, kind, scale: size } = prop
    const ceramicHit = ceramic(kind)
    const y = prop.matrix.elements[13]
    spray(new T.Vector3(x, y + size * 0.56, z), kind === 'mana' ? 0x6fffff : 0xffc478, 16, 1.83, 0.49)
    for (let i = 0; i < 16; i++) {
      const ring = i % 5 === 0
      const angle = i * 2.399 + 0.15 * event.slot
      const speed = 1.33 + Math.random() * 2.9
      const r = size * 0.25
      const wood = !ceramicHit && !ring
      debris[cursor++ % capacity] = {
        mesh: wood ? beams : chips,
        tint: new T.Color(ring ? brass : wood ? oak[i % 5] : clay(kind)),
        x: x + r * sin(angle),
        y: y + size * (0.2 + Math.random() * 0.74),
        z: z + r * cos(angle),
        vx: speed * sin(angle) + 1.62 * sin(event.yaw),
        vz: speed * cos(angle) + 1.62 * cos(event.yaw),
        vy: 1.75 + Math.random() * 4.6,
        spin: (4 + Math.random() * 6) * (i % 2 ? 1 : -1),
        yaw: angle,
        w: wood ? 0.088 : 0.17,
        h: 0.045 + Math.random() * 0.04,
        d: wood ? 0.21 + Math.random() * 0.43 : ring ? 0.054 : 0.15,
        age: 0,
        rest: false,
      }
    }
  }
  function tick(world, hero, dt) {
    for (const mesh of batches.values()) mesh.count = 0
    for (const prop of props) {
      if (
        Math.abs(prop.x - hero.x) > 32 ||
        Math.abs(prop.z - hero.z) > 32 ||
        world.broken?.[prop.slot] > world.time
      )
        continue
      const mesh = prop.batch
      const index = mesh.count++
      // A stationary camera and an unchanged scene need no matrix upload.
      if (mesh.userData.slots[index] !== prop.slot) {
        mesh.userData.slots[index] = prop.slot
        mesh.setMatrixAt(index, prop.matrix)
        mesh.instanceMatrix.needsUpdate = true
      }
    }
    beams.count = chips.count = 0
    for (const d of debris) {
      if (d.age >= lifetime) continue
      d.age += dt
      if (!d.rest) {
        d.x += d.vx * dt
        d.z += d.vz * dt
        d.vy -= 15 * dt
        d.y += d.vy * dt
        const ground = height(d.x, d.z) + d.h * 0.49
        if (d.y <= ground) {
          d.y = ground
          d.vy *= -0.34
          d.vx *= 0.57
          d.vz *= 0.57
          d.rest = d.vy < 0.77
        }
      }
      scale.position.set(d.x, d.y, d.z)
      scale.rotation.set(d.rest ? 0 : d.spin * d.age, d.yaw, d.rest ? 0 : d.spin * d.age * 0.51)
      scale.scale.set(d.w, d.h, d.d).multiplyScalar(Math.max(0, Math.min(1, (lifetime - d.age) * 2.5)))
      scale.updateMatrix()
      d.mesh.setColorAt(d.mesh.count, d.tint)
      d.mesh.setMatrixAt(d.mesh.count++, scale.matrix)
    }
    for (const mesh of [beams, chips])
      if (mesh.count) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
  }
  return { hit, tick }
}
