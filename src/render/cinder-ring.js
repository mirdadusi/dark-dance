import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ring, arenaZone } from '../world/arena.js'
import { surface, glyph, halo } from './realm.js'
import { flameAt } from './world/fire.js'

const tau = Math.PI * 2
const bays = 20
// A single carved arch is shared by the whole arcade. The near bays can
// disappear independently if the camera backs through the outside wall.
function arch() {
  const parts = []
  function piece(g, x, y, z, tint, angle = 0) {
    if (g.index) g = g.toNonIndexed()
    const rgb = new T.Color(tint)
    const colors = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, rgb.r, rgb.g, rgb.b)
    g.setAttribute('color', colors)
    parts.push(g.rotateZ(angle).translate(x, y, z))
  }
  const block = (x, y, z, w, h, d, c, a) => piece(new T.BoxGeometry(w, h, d), x, y, z, c, a)
  const granite = 0x9ca5af,
    ash = 0x6a7281,
    bronze = 0xf6b568
  const half = 20 * Math.tan(Math.PI / bays)
  for (let i = 0; i < 5; i++) {
    block(0, 0.1 + 0.335 * i, 2.1 - 0.79 * i, half * 1.8 + i * 0.27, 0.42, 0.99, i % 2 ? granite : ash)
  }
  for (const s of [-1, 1]) {
    const x = s * (half - 0.34)
    block(x, 2.3, 0, 0.98, 1.52, 1.3, ash)
    piece(new T.CylinderGeometry(0.33, 0.46, 4.35, 10), x, 5.1, 0, granite)
    for (const y of [2.78, 3.04, 6.99, 7.25, 10.8]) {
      piece(
        new T.CylinderGeometry(0.56, 0.59, 0.22, 10),
        x,
        y,
        0,
        y === 6.99 || y === 3.04 ? bronze : granite,
      )
    }
    block(x, 9, -0.08, 0.76, 3.52, 0.88, ash)
    piece(new T.ConeGeometry(0.56, 2, 6), x, 11.86, 0, granite)
    piece(new T.OctahedronGeometry(0.2), x, 12.97, 0, bronze)
    for (let j = 0; j < 7; j++) {
      const a = ((j + 0.5) * Math.PI) / 14
      block(
        s * 2.7 * Math.cos(a),
        7.25 + 3.1 * Math.sin(a),
        0,
        0.68,
        0.59,
        1.24,
        j === 6 ? bronze : granite,
        s * a,
      )
    }
  }
  block(0, 10.83, 0, half * 2, 0.46, 1.45, granite)
  block(0, 11.08, 0, half * 2, 0.1, 1.55, bronze)
  block(0, 11.35, 0, half * 2, 0.45, 1.35, ash)
  for (let i = -1; i <= 1; i++) block(2.12 * i, 12, 0, 0.84, 1.05, 1.25, granite)
  // The shadows behind each opening and the taller keep beyond it.
  block(0, 6, -5, half * 2.6, 13, 1, 0x383544)
  block(0.6, 10, -10, 5.8, 20, 5, ash)
  piece(new T.ConeGeometry(4, 9, 8), 0.6, 24, -10, 0x343646)
  block(0, 2.26, 1.6, 0.59, 2.88, 0.59, ash)
  piece(new T.CylinderGeometry(0.65, 0.27, 0.54, 10), 0, 3.7, 1.6, bronze)
  return mergeGeometries(parts)
}

function build(scene) {
  const root = new T.Group()
  root.position.set(ring.cx, 0.1, 0)
  scene.add(root)
  const stone = new T.MeshStandardMaterial({
    map: surface('rock_wall_08'),
    normalMap: surface('rock_wall_08', true),
    vertexColors: true,
    roughness: 0.84,
  })
  const pavement = new T.MeshStandardMaterial({
    map: surface('marble_tiles'),
    normalMap: surface('marble_tiles', true),
    color: 0x787585,
    roughness: 0.59,
  })
  function tile(geometry, material, y) {
    geometry.rotateX(-Math.PI / 2)
    const uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8, uv.getY(i) * 8)
    const mesh = new T.Mesh(geometry, material)
    mesh.receiveShadow = true
    mesh.position.y = y
    root.add(mesh)
    return mesh
  }
  tile(new T.CircleGeometry(19, 100), pavement, 0)
  const brass = new T.MeshStandardMaterial({
    color: 0xf4ba67,
    metalness: 0.57,
    roughness: 0.42,
    emissive: 0x532208,
  })
  const coals = new T.MeshBasicMaterial({ color: 0xff9a47 })
  for (const r of [2.94, 3.18, 7.15, 14.95, 15.72, 16.98]) {
    tile(new T.RingGeometry(r - (r === 15.72 ? 0.19 : 0.05), r, 140), r === 16.98 ? coals : brass, 0.012)
  }
  const teeth = new T.InstancedMesh(new T.BoxGeometry(1, 0.018, 1), brass, 120)
  const stamp = new T.Object3D()
  for (let i = 0; i < 120; i++) {
    const a = (i * tau) / 120
    stamp.position.set(15.27 * Math.sin(a), 0.017, 15.27 * Math.cos(a))
    stamp.rotation.y = a + (i % 3 ? 0 : Math.PI / 4)
    stamp.scale.set(i % 3 ? 0.055 : 0.29, 1, i % 3 ? 0.21 : 0.29)
    stamp.updateMatrix()
    teeth.setMatrixAt(i, stamp.matrix)
  }
  root.add(teeth)
  const seal = glyph(0xff9d42, 6, 0.86)
  seal.position.y = 0.044
  root.add(seal)
  const bay = arch()
  const silk = new T.MeshStandardMaterial({ color: 0x951d29, side: T.DoubleSide, roughness: 0.97 })
  const banner = new T.PlaneGeometry(2.16, 5.7, 12, 8)
  const points = banner.attributes.position
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      y = points.getY(i)
    points.setXYZ(i, x, y + (y < -2.8 ? Math.abs(x) * 1.15 : 0), 0.14 * Math.sin(x * 8 + y * 0.32))
  }
  banner.computeVertexNormals()
  const sectors = []
  for (let i = 0; i < bays; i++) {
    const a = (i * tau) / bays
    const mesh = new T.Mesh(bay, stone)
    mesh.position.set(-20 * Math.sin(a), 0, -20 * Math.cos(a))
    mesh.rotation.y = a
    mesh.receiveShadow = true
    root.add(mesh)
    if (i % 2 === 0 || i === 1 || i === bays - 1) {
      const flag = new T.Mesh(banner, silk)
      flag.position.set(0, 6.79, -0.56)
      mesh.add(flag)
      const sun = glyph(0xffb345, 1.65, 0.88)
      sun.position.set(0, 7.68, -0.31)
      sun.rotation.x = Math.PI / 2
      mesh.add(sun)
    }
    if (i === 0) {
      const gate = new T.Mesh(
        new T.BoxGeometry(5, 9, 0.5),
        new T.MeshStandardMaterial({ color: 0x261a21, metalness: 0.6 }),
      )
      gate.position.set(0, 5, -1.7)
      mesh.add(gate)
      for (let j = -4; j <= 4; j++) {
        const bar = new T.Mesh(new T.BoxGeometry(0.091, 8.7, 0.3), brass)
        bar.position.set(j * 0.55, 4.95, -1.34)
        mesh.add(bar)
      }
    }
    flameAt(mesh, 0, 3.89, 1.6, 58)
    const light = halo(0xff690d, 5, 0.88)
    light.position.set(0, 4.5, 1.91)
    mesh.add(light)
    sectors.push({ mesh, light })
  }
  return { root, sectors, seal }
}

export function cinderRing(scene, camera) {
  let art
  return (p, time) => {
    if (!arenaZone(p.x)) {
      if (art) art.root.visible = false
      return
    }
    art ??= build(scene)
    art.root.visible = true
    art.seal.rotation.y = time * 0.036
    const dx = camera.position.x - p.x,
      dz = camera.position.z - p.z
    for (const [i, { mesh, light }] of art.sectors.entries()) {
      const x = ring.cx + mesh.position.x - p.x,
        z = mesh.position.z - p.z
      mesh.visible = x * dx + z * dz < 0.6 * (x * x + z * z)
      light.material.opacity = 0.76 + 0.12 * Math.sin(i + time * 7)
    }
  }
}
