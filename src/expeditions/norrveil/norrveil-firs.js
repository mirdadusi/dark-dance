import * as T from 'three'
import { stream } from '../../render/world/grove.js'
import { firs, fjordWidth } from './norrveil-obstacles.js'
import { NORTH } from './norrveil-plan.js'

const { PI, cos, sin, abs } = Math

// Draw individual sprays of needles once into a cutout, lit in the scene.
// A forked bough uses the whole stamp, the trunk samples just its centre.
function spray() {
  const image = document.createElement('canvas'),
    random = stream(117)
  image.width = image.height = 256
  const ctx = image.getContext('2d')
  ctx.lineCap = 'round'
  function line(x, y, u, v, tint, size) {
    ctx.strokeStyle = tint
    ctx.lineWidth = size
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(u, v)
    ctx.stroke()
  }
  line(128, 256, 128, 18, '#2c3630', 6)
  for (let i = 0; i < 38; i++) {
    const s = i % 2 ? 1 : -1,
      k = i / 38
    const x = 128,
      y = 249 - k * 201
    const dx = s * (0.64 + 0.35 * random()) * (92 - 61 * k),
      dy = -23 - random() * 31
    line(x, y, x + dx, y + dy, '#264344', 6)
    for (let j = 0; j < 20; j++) {
      const u = x + (dx * j) / 20,
        v = y + (dy * j) / 20
      const a = s * (0.38 + random() * 0.91),
        r = 18 + random() * 11
      const X = u + sin(a) * r,
        Y = v - cos(a) * r
      line(u, v, X, Y, '#2e4c47', 5.3)
      for (let n = 0; n < 8; n++) {
        const w = n / 8,
          az = a + (n % 2 ? 1 : -1) * random() * 0.89
        const l = 9 + random() * 9
        const p = u + (X - u) * w,
          q = v + (Y - v) * w
        line(p, q, p + sin(az) * l, q - cos(az) * l, random() > 0.5 ? '#527468' : '#183939', 1.8)
      }
      if (random() > 0.23) {
        line(u, v, X, Y, '#79919f', 5 + random() * 5)
        line(u, v - 3, X, Y - 4, random() > 0.37 ? '#d8ecff' : '#a6c4ca', 3 + random() * 6)
      }
    }
  }
  ctx.clearRect(0, 0, 256, 2)
  ctx.clearRect(0, 254, 256, 2)
  const map = new T.CanvasTexture(image)
  map.colorSpace = T.SRGBColorSpace
  return map
}

function spruce(random, rows) {
  const pts = [],
    uv = [],
    colors = [],
    tint = new T.Color()
  function triangle(a, b, c, shade, light, trunk = false) {
    pts.push(...a, ...b, ...c)
    tint.set(shade).multiplyScalar(light)
    for (let j = 0; j < 3; j++) colors.push(tint.r, tint.g, tint.b)
    if (trunk) uv.push(0.5, 0.4, 0.5, 0.4, 0.5, 0.4)
    else uv.push(-0.17, 0.04, 1.17, 0.04, 0.5, 1.065)
  }
  const rim = (angle, r, y) => [sin(angle) * r, y, cos(angle) * r]
  for (let j = 0; j < 7; j++) {
    const a = (2 * j * PI) / 7
    triangle(rim(a, 0.033, -0.18), rim(a + (2 * PI) / 7, 0.033, -0.18), [0, 0.83, 0], 0x725441, 1, true)
  }
  for (let i = 0; i < rows; i++) {
    const y = 0.23 + (i * 0.81) / rows
    for (let j = 0; j < 9; j++) {
      const a = i * 2.7 + j * 0.698 + random() * 0.39
      const reach = (1.15 - y) * (0.21 + random() * 0.127)
      const tip = rim(a, reach, y - 0.055 * random() - reach * 0.34)
      const left = rim(a - 1.42, reach * 0.57, y + 0.027),
        right = rim(a + 1.42, reach * 0.57, y + 0.027)
      const light = 0.37 + 0.61 * y + random() * 0.45
      triangle(left, right, tip, 0xffffff, light)
      if (rows > 7) {
        triangle([0, y + 0.061, 0], rim(a, reach * 0.21, y - 0.13), tip, 0xd2e5e9, light)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  return geo
}

// Split the tree line into spatial batches. Near branches have a second
// vertical spray to keep their volume at eye level. Distant trees cost
// one face per branch and are culled a quarter of the valley at a time.
export function forest(root, floor) {
  const random = stream(84724)
  const sites = [firs, [], [], [], []]
  function place(x, z) {
    sites[1 + Number(x > 0) + 2 * Number(z > 0)].push([x, z])
  }
  for (let i = 0; i < 580; i++) {
    const a = random() * 2 * PI,
      r = 1 + random() * 0.38
    const x = 66 * sin(a) * r,
      z = 86 * cos(a) * r
    if (z > 71 && abs(x) < 33) continue
    if (abs(x) < fjordWidth(z) + 2 && abs(z) < 86) continue
    place(x, z)
  }
  for (let i = 0; i < 100; i++) {
    const z = random() * 64 - 32
    place((i % 2 ? 1 : -1) * (fjordWidth(z) + 2 + random() * 11), z)
  }
  const target = { value: new T.Vector3() }
  const matrix = new T.Object3D()
  const mat = new T.MeshStandardMaterial({
    map: spray(),
    alphaTest: 0.39,
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.93,
  })
  mat.onBeforeCompile = (s) => {
    s.uniforms.focal = target
    s.fragmentShader =
      'uniform vec3 focal;\n' +
      s.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `
      #include <clipping_planes_fragment>
      vec3 here=(viewMatrix*vec4(focal,1.)).xyz;
      if(vViewPosition.z < -here.z && length(vViewPosition.xy+here.xy) < 1.48) discard;`,
      )
  }
  const far = spruce(random, 6)
  sites.forEach((batch, k) => {
    const trees = new T.InstancedMesh(k === 0 ? spruce(random, 13) : far, mat, batch.length)
    let count = 0
    for (const [x, z] of batch) {
      const h = (k ? 6 : 4) + random() * (k ? 11 : 5)
      const r = h * (0.89 + random() * 0.42)
      matrix.scale.set(r, h, r)
      matrix.position.set(x, floor(x, z) - (k ? 0.55 : 0), z)
      matrix.rotation.y = random() * 6.28
      matrix.updateMatrix()
      trees.setMatrixAt(count++, matrix.matrix)
    }
    trees.receiveShadow = true
    trees.castShadow = !k
    root.add(trees)
  })
  return (hero) => target.value.set(hero.x, floor(hero.x - NORTH, hero.z) + 1, hero.z)
}
