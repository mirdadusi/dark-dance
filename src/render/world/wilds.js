import { instanceCover } from './tree-sightlines.js'
import { weatherAmount } from '../../world/climate.js'
import { contactFooting } from './contact.js'
import { riftSites } from '../../expeditions/rifts/rift-sites.js'
import { finishNow } from '../slices.js'
import { granite } from './granite.js'
import { biome } from '../../world/frontier.js'
import * as THREE from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { terrainHeight as height, trail, clear } from '../../world/land.js'
import { grove, stream, sectorSize } from '../../world/grove.js'
import { sceneryQuality } from '../frame-budget.js'
import { detailRanges, instanceBatch, lightScenery } from './visibility.js'

const V = THREE.Vector3
const PI2 = Math.PI * 2
const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))
const offset = (a, r, y = 0) => new V(Math.cos(a) * r, y, Math.sin(a) * r)

// Seamless striations. Bark uses the same noise field as the stone, stretched
// along the grain and folded into ridges with deep, dark cracks.
function* surface(wood) {
  const rand = stream(wood ? 10167 : 22388)
  const noise = new Float32Array(65536)
  for (let i = 0; i < noise.length; i++) noise[i] = rand()
  yield
  const lattice = (x, y, w, h) => {
    x *= w
    y *= h
    const ix = Math.floor(x),
      iy = Math.floor(y)
    const a = ix & (w - 1),
      b = (ix + 1) & (w - 1)
    const c = (iy & (h - 1)) * 256,
      d = ((iy + 1) & (h - 1)) * 256
    const fx = x - ix,
      fy = y - iy
    return (
      (noise[c + a] * (1 - fx) + noise[c + b] * fx) * (1 - fy) +
      (noise[d + a] * (1 - fx) + noise[d + b] * fx) * fy
    )
  }
  const size = 256
  const pixels = new Uint8ClampedArray(size * size * 4)
  for (let i = 0; i < size * size; ++i) {
    if (i % 8192 === 0) yield
    const x = (i % size) / size,
      y = Math.floor(i / size) / size
    const grain = rand()
    const fissure = lattice(x, y, 4, 8) * 0.6 + lattice(x, y, 16, 16) * 0.28 + lattice(x, y, 64, 32) * 0.12
    const u = x + fissure * (wood ? 0.105 : 0.17)
    const v = y + fissure * 0.07
    const bands = lattice(u, v, 32, wood ? 4 : 32) * 0.65 + lattice(u, v, 128, wood ? 16 : 128) * 0.35
    const grooves = Math.abs(bands - 0.45)
    const crack = clamp((0.07 - grooves) * 14)
    const lichen = clamp((lattice(u, v, 16, 16) * 0.53 + grain * 0.22 + fissure * 0.25 - 0.63) * 7)
    const light = wood
      ? 76 + 60 * bands + 42 * grain - 54 * crack - 26 * fissure
      : 68 + 55 * fissure + 33 * bands + 50 * grain + 28 * (Math.abs(fissure - 0.56) < 0.015) - 25 * crack
    pixels[i * 4] = light + (wood ? 9 : -5) + 10 * lichen
    pixels[i * 4 + 1] = light + 18 * lichen
    pixels[i * 4 + 2] = light - (wood ? 13 : 0) - 26 * lichen
    pixels[i * 4 + 3] = 255
  }
  const t = new THREE.DataTexture(new Uint8Array(pixels.buffer), size, size)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}

// Four cutout textures share one drawing surface. Each blade, leaflet,
// berry and spray of needles is drawn once at startup.
let plantAtlas
export function plants() {
  return (plantAtlas ??= drawPlants())
}
function drawPlants() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const ctx = canvas.getContext('2d')
  const rand = stream(83811)
  const stroke = (x, y, cx, cy, ex, ey, w, col) => {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(cx, cy, ex, ey)
    ctx.lineWidth = w
    ctx.strokeStyle = col
    ctx.stroke()
  }
  const leaf = (x, y, dx, dy, w, col) => {
    const d = Math.max(0.1, Math.hypot(dx, dy))
    const vx = (-dy / d) * w,
      vy = (dx / d) * w
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + dx * 0.36 + vx, y + dy * 0.36 + vy, x + dx, y + dy)
    ctx.quadraticCurveTo(x + dx * 0.4 - vx, y + dy * 0.4 - vy, x, y)
    ctx.fillStyle = col
    ctx.fill()
  }
  const tile = (a, b) => {
    ctx.restore()
    ctx.save()
    ctx.translate(16 + a * 512, 16 + b * 512)
    ctx.beginPath()
    ctx.rect(0, 0, 480, 480)
    ctx.clip()
    ctx.scale(480 / 512, 480 / 512)
  }
  tile(0, 0)
  for (let i = 0; i < 145; ++i) {
    const x = 68 + rand() * 376
    const bend = (x - 256) * 0.43 + (rand() - 0.52) * 145
    const h = (rand() * 0.86 + 0.14) * (489 - Math.abs(bend) * 1.15)
    const tip = x + bend
    const gradient = ctx.createLinearGradient(0, 512, 0, 512 - h)
    gradient.addColorStop(0, '#30291c')
    gradient.addColorStop(0.74, ['#a59968', '#79794e', '#696d42', '#8d8054', '#b09960'][i % 5])
    gradient.addColorStop(1, '#e8d59c')
    ctx.beginPath()
    ctx.moveTo(x - 6, 512)
    ctx.quadraticCurveTo(x + bend * 0.12 - 6, 496 - h * 0.75, tip, 512 - h)
    ctx.quadraticCurveTo(x + bend * 0.12 + 5, 510 - h * 0.75, x + 5, 512)
    ctx.fillStyle = gradient
    ctx.fill()
    if (i % 10 === 0) {
      for (let k = 0; k < 8; ++k) {
        leaf(tip - bend * k * 0.02, 512 - h + k * 4, (k % 2 ? -7 : 7) + bend * 0.04, -19, 5, '#d6ba7c')
      }
    }
  }

  tile(1, 0)
  for (let i = 0; i < 8; ++i) {
    const tx = 36 + i * 61,
      ty = rand() * 112 + Math.abs(tx - 258) * 0.92 + 35
    const bx = 240 + rand() * 30
    const bend = rand() * 0.4
    const point = (t) => [bx + (tx - bx) * (t * (1 - bend) + t * t * bend), 512 - (512 - ty) * t * (2 - t)]
    for (let k = 0; k < 20; ++k) {
      const t = k / 20
      const [x, y] = point(t),
        [x2, y2] = point(t + 0.05)
      stroke(x, y, x, y, x2, y2, 6 - 4 * t, '#888c49')
      if (k < 3) continue
      const angle = Math.atan2(y2 - y, x2 - x)
      for (let sign of [-1, 1]) {
        const a = angle + sign * (1.35 - t * 0.55)
        const l = Math.sin(t * 3.08) * (42 + rand() * 28) + 10
        leaf(
          x,
          y,
          Math.cos(a) * l,
          Math.sin(a) * l,
          6 + 9 * (1 - t),
          `hsl(${71 + rand() * 18} 33% ${22 + t * 30 + rand() * 10}%)`,
        )
      }
    }
  }

  tile(0, 1)
  // Stems, copper leaves and a few heather flowers.
  for (let i = 0; i < 37; ++i) {
    const x = 244 + (rand() - 0.5) * 180
    const tx = 44 + rand() * 424,
      ty = 47 + Math.abs(tx - 247) * 0.63 + rand() * 233
    stroke(x, 512, x, ty + 89, tx, ty, 5, '#594531')
    for (let k = 0; k < 13; ++k) {
      const t = k / 12
      const px = x + (tx - x) * t * t,
        py = 512 * (1 - t) ** 2 + 2 * t * (1 - t) * (ty + 89) + t * t * ty
      const col =
        i % 4 === 0 && k > 9 ? '#ce8576' : `hsl(${12 + rand() * 25} 50% ${16 + t * 26 + rand() * 14}%)`
      leaf(px, py, (k % 2 ? -1 : 1) * (13 + rand() * 28), -12 - rand() * 25, 11 + rand() * 12, col)
    }
  }

  tile(1, 1)
  // A full pine branch, growing from the left-hand side of the tile.
  stroke(0, 256, 200, 262, 480, 248, 12, '#604734')
  for (let j = 0; j < 37; j++) {
    const t = j / 37
    const x = t * 454
    const y = 255 + (rand() - 0.5) * 45
    const dx = 42 + (1 - t) * (rand() * 69 + 58)
    const dy = (j % 2 ? -1 : 1) * (1 - t * t) * (97 + rand() * 128)
    stroke(x, y, x + dx * 0.3, y + dy * 0.72, x + dx, y + dy, 7, '#454735')
    for (let k = 0; k < 55; ++k) {
      const u = k / 55
      const px = x + dx * u * (0.6 + u * 0.4),
        py = y + dy * u * (1.44 - u * 0.44)
      const angle = Math.atan2(dy, dx) + (rand() - 0.5) * 2.45
      const l = rand() * 25 + 9
      leaf(
        px,
        py,
        l * Math.cos(angle),
        l * Math.sin(angle),
        4.5,
        `hsl(${89 + rand() * 38} 18% ${17 + rand() * 19 + 10 * u + 8 * t}%)`,
      )
    }
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function shape() {
  const positions = [],
    uv = [],
    colors = [],
    indices = []
  return {
    add(point, u, v, light, tint) {
      positions.push(point.x, point.y, point.z)
      uv.push(u, v)
      if (tint) colors.push(tint.r * light, tint.g * light, tint.b * light)
      else colors.push(light, light, light)
      return positions.length / 3 - 1
    },
    tip(start, end, sides) {
      for (let j = 0; j < sides; ++j) indices.push(start + j, start + j + 1, end)
    },
    quad(a, b, c, d) {
      indices.push(a, b, c, a, c, d)
    },
    card(a, b, c, d, tile, light, tint, root = 0.38) {
      const u = (tile % 2) * 0.5 + 0.016
      const v = tile < 2 ? 0.516 : 0.016
      const base = this.add(a, u, v, light * root, tint)
      this.add(b, u + 0.468, v, light * root, tint)
      this.add(c, u + 0.468, v + 0.468, light, tint)
      this.add(d, u, v + 0.468, light, tint)
      this.quad(base, base + 1, base + 2, base + 3)
      return base
    },
    geometry() {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
      g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
      g.setIndex(indices)
      g.computeVertexNormals()
      return g
    },
  }
}

// A crooked, tapering tube. Transport the ring along the changing tangent
// rather than turning every segment into an independent cylinder.
function woodTube(mesh, points, radii, sides, rand, brightness = 1, keep = true) {
  let prev = -1,
    distance = rand(),
    u = null
  const phase = rand() * PI2
  // Select fewer sides of each existing ring. Every bend and branch joint
  // still meets the same trunk, and the random stream and leaf positions
  // don't depend on the live graphics setting.
  function bridge(index, n, start, tip) {
    for (let j = 0; j < n; j++) {
      const a = Math.round(j * sides / n)
      const b = Math.round((j + 1) * sides / n)
      if (tip) index.push(prev + a, prev + b, start)
      else index.push(prev + a, prev + b, start + b, prev + a, start + b, start + a)
    }
  }
  function compact(start, tip) {
    if (!mesh.compact || prev < 0) return
    bridge(mesh.compact.wood, sides > 5 ? 5 : 3, start, tip)
    if (keep) bridge(mesh.compact.lightWood, sides > 5 ? 4 : 3, start, tip)
  }
  for (let i = 0; i < points.length; ++i) {
    const curr = points[i]
    const axis = points[Math.min(i + 1, points.length - 1)]
      .clone()
      .sub(points[Math.max(0, i - 1)])
      .normalize()
    if (i) distance += curr.distanceTo(points[i - 1])
    if (!u) u = Math.abs(axis.y) > 0.9 ? new V(1, 0, 0) : new V(0, 1, 0)
    const v = new V().crossVectors(axis, u).normalize()
    u = new V().crossVectors(v, axis).normalize()
    if (i === points.length - 1 && radii[i] < 0.02) {
      const end = mesh.add(curr, 0.5, distance * 0.41, brightness)
      mesh.tip(prev, end, sides)
      compact(end, true)
      break
    }
    let start
    for (let j = 0; j <= sides; ++j) {
      const t = j / sides
      const a = t * PI2 + phase
      const r = radii[i] * (1 + Math.cos(a * 5 + phase + distance * 0.29) * 0.12)
      const p = curr
        .clone()
        .addScaledVector(u, r * Math.cos(a))
        .addScaledVector(v, r * Math.sin(a))
      const light = clamp(0.52 + p.y * 0.38, 0.2, 1.05) * brightness * (0.74 + rand() * 0.46)
      const n = mesh.add(p, t * Math.min(1, radii[0] * 2.8), distance * 0.41, light)
      if (!j) start = n
      if (j && i) mesh.quad(prev + j - 1, prev + j, n, n - 1)
    }
    compact(start, false)
    prev = start
  }
}

function tree(seed, pine, coarse, compact) {
  const rand = stream(seed)
  const wood = shape(),
    sprays = shape()
  wood.compact = compact
  const turn = rand() * PI2
  const foot = 0.35 + rand() * 0.16
  const length = pine ? 8.9 : 5.7
  const stem = [new V(0, -0.53, 0), new V()]
  const radii = [foot * 1.59, foot * 1.48]
  for (let i = 1; i <= 11; ++i) {
    const t = i / 11
    const radius = foot * Math.pow(1.02 - t, pine ? 0.95 : 1.14)
    const bend = (pine ? 0.11 : 0.68) * (rand() * 0.59 + 0.41)
    const p = stem
      .at(-1)
      .clone()
      .add(offset(turn + Math.sin(t * 11) * 2 + rand(), bend, length / 11))
    if (i === 1) p.multiplyScalar(0.63)
    stem.push(p)
    radii.push(radius)
  }
  woodTube(wood, stem, radii, 9, rand)
  for (let i = 0; i < 9; i++) {
    const a = turn + (i * PI2) / 9
    const r = foot * (2.1 + rand() * 2.9)
    const base = foot * (rand() * 0.27 + 0.31)
    const roots = [
      offset(a, foot * 0.4, 0.56 + rand() * 0.61),
      offset(a + 0.22, foot * 0.81, 0.31),
      offset(a, r * 0.59, 0.09),
      offset(a - 0.34 + rand() * 0.62, r, -0.03),
      offset(a + 0.12, r * 1.45, -0.6),
    ]
    woodTube(wood, roots, [base * 0.3, base, base * 0.71, base * 0.34, 0.018], 5, rand, 0.78, i % 2 === 0)
  }

  const branch = (origin, azimuth, span, slope, radius, depth) => {
    const n = depth ? depth + 2 : 1
    const knots = [origin],
      widths = [radius]
    let a = azimuth
    for (let i = 1; i <= n; ++i) {
      a += (rand() - 0.47) * 1.3
      const rise = slope + (rand() - 0.42) * 0.83 + (i / n) ** 2 * 0.38
      const step = offset(a, 1, rise)
        .normalize()
        .multiplyScalar(span / n)
      knots.push(knots.at(-1).clone().add(step))
      widths.push(radius * (1 - (0.96 * i) / n))
    }
    // The tightest tier keeps the fir's main branches and needles but
    // drops its tiny inner twigs. Ash twigs support the leaf cards.
    woodTube(wood, knots, widths, depth + 3, rand, 1, !pine || depth > 0)
    if (!depth) {
      // Gather foliage around the actual tips of the crooked ash limbs.
      const tip=knots.at(-1)
      const tint={r:1.75,g:1.17,b:.62}
      for(let j=0;j<3;j++){
        const yaw=azimuth+j*2.09
        const u=offset(yaw,.78,.18*Math.cos(azimuth*8))
        const v=offset(yaw+1.57,.48,.42+j*.094)
        const k = sprays.card(tip.clone().sub(u).sub(v),tip.clone().add(u).sub(v),
          tip.clone().add(u).add(v),tip.clone().sub(u).add(v),1,1.4,tint,.67)
        if (compact && j < 2) compact.crown.push(k, k+1, k+2, k, k+2, k+3)
        if (compact && !pine && j === 0) compact.lightCrown.push(k, k+1, k+2, k, k+2, k+3)
      }
      return
    }
    const sign = rand() > 0.5 ? 1 : -1
    for (let i = 1; i < n; ++i) {
      const fork = azimuth + (i % 2 ? 1 : -1) * sign * (0.68 + rand() * 0.91)
      const spread = span * (0.25 + 0.28 * rand()) * (1.25 - (i / n) * 0.48)
      branch(knots[i], fork, spread, rand() * 1.38 - 0.19, widths[i] * 0.68, depth - 1)
    }
  }

  if (!pine) {
    for (let i = 0; i < 9; ++i) {
      const k = 4 + Math.floor(i * 0.87)
      const azimuth = turn + i * 2.4 + rand() * 0.57
      const span = (2 + 2.1 * rand()) * (1.18 - k * 0.039)
      branch(stem[k], azimuth, span, rand() * 0.93 - 0.12, radii[k] * 0.63, 2)
    }
  } else {
    for (let i = 0; i < 12; ++i) {
      const k = 3 + Math.floor(rand() * 5)
      branch(stem[k], turn + i * 2.4, rand() * 1.28 + 0.51, rand() * 0.49 - 0.31, radii[k] * 0.28, 1)
    }
    const start = 2.21 + rand() * 0.64
    // Keep the same branch placements on touch, with one fewer span
    // per branch in both the colour and shadow passes.
    const sections = coarse ? 2 : 3
    const rings = 13
    for (let i = 0; i < rings; i++) {
      const t = i / rings
      const y = start + t * (length - start)
      const k = clamp((y * 11) / length + 1.38, 1, 11.99)
      const center = stem[Math.floor(k)].clone().lerp(stem[Math.ceil(k)], k % 1)
      const count = 9 - Math.floor(3 * t)
      for (let j = 0; j < count; ++j) {
        const a = turn + (PI2 * j) / count + i * 0.93 + rand() * 0.44
        const span = (2.57 - 1.85 * t) * (rand() * 0.39 + 0.72)
        const spread = (rand() * 0.28 + 0.27) * span
        const rise = -0.61 + 1.06 * t + (rand() - 0.5) * 0.88
        const tip = center.clone().add(offset(a, span, rise))
        const light = (0.51 + t * 0.67) * (0.83 + rand() * 0.42)
        // A folded, trailing bough with a rising tip. The crease runs
        // down the stem of the actual needle spray, not across the branch.
        const tipSlope = rand() * 0.31
        for (let section = 0; section <= sections; section++) {
          const u = section / sections
          const rib = center.clone().lerp(tip, u)
          rib.y -= Math.sin(u * Math.PI) * (0.19 + tipSlope)
          const width = spread * (0.55 + 0.71 * Math.sin(u * 3.04))
          const down = width * (0.61 + tipSlope * 0.56)
          const shade = light * (0.34 + 0.87 * u)
          for (let side = -1; side <= 1; side++) {
            const edge = offset(a + Math.PI / 2, width * side, side ? -down : 0)
            const ix = sprays.add(rib.clone().add(edge), 0.516 + 0.468 * u, 0.25 + 0.234 * side, shade)
            if (section && side > -1) sprays.quad(ix - 4, ix - 3, ix, ix - 1)
            if (compact && section === sections && side === 1) {
              // Fold each spray along its own spine. Keep the wide middle
              // ribs, so even a two-triangle bough spans the canopy.
              const tip = ix - 1, root = tip - sections * 3
              const mid = root + Math.round(sections / 2) * 3
              compact.crown.push(root, tip, tip-1, root, tip-1, mid-1,
                root, mid+1, tip+1, root, tip+1, tip)
              compact.lightCrown.push(root, tip, mid-1, root, mid+1, tip)
            }
          }
        }
      }
    }
  }
  return [wood.geometry(), sprays.geometry()]
}

function rock(seed, detail) {
  const rand = stream(seed)
  const geom = new THREE.IcosahedronGeometry(1, detail)
  geom.rotateX(rand() * PI2)
  geom.rotateY(rand() * PI2)
  const pos = geom.getAttribute('position')
  const uv = geom.getAttribute('uv')
  const chisel = Array.from({ length: 10 }, () => ({
    normal: new V(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(),
    limit: rand() * 0.31 + 0.56,
  }))
  const colors = []
  const p = new V()
  const phase = rand() * PI2
  for (let i = 0; i < pos.count; ++i) {
    p.fromBufferAttribute(pos, i)
    for (const { normal, limit } of chisel) {
      const cut = normal.dot(p) - limit
      if (cut > 0) p.addScaledVector(normal, -cut)
    }
    const r = 0.96 + 0.11 * Math.sin(phase + 7 * p.x) * Math.sin(5 * p.y + p.z)
    const strata =
      detail > 2 ? Math.sin(17 * p.y + 5 * p.z + 8 * p.x + phase) * Math.cos(8 * p.x + 3 * p.y) * 0.048 : 0
    p.multiplyScalar(r + strata)
    p.x += p.y * 0.24
    pos.setXYZ(i, p.x, p.y, p.z)
    const moss = clamp((p.y * 1.4 + Math.sin(3 * p.x + 7 * p.z) * 0.64 - 0.58) * 2.7)
    const shade =
      clamp(0.45 + p.y * 0.97, 0.11, 1.21) * (0.98 + 0.13 * Math.cos(p.x * 6 + p.y * 14 - p.z * 7))
    colors.push(shade * (1 - moss * 0.39), shade * (1 - moss * 0.21), shade * (1 - moss * 0.62))
  }
  geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geom.computeVertexNormals()
  const normal = geom.getAttribute('normal')
  // Project each face along its dominant axis to keep granite grain crisp
  // on the sides as well as over the rounded, mossy top.
  for (let i = 0; i < pos.count; ++i) {
    const ax = Math.abs(normal.getX(i)),
      ay = Math.abs(normal.getY(i)),
      az = Math.abs(normal.getZ(i))
    const u = ax > ay && ax > az ? pos.getY(i) : pos.getX(i)
    const v = az > ay && az > ax ? pos.getY(i) : pos.getZ(i)
    uv.setXY(i, u * 0.75, v * 0.75)
  }
  return detail ? toCreasedNormals(geom, 0.93) : geom
}

function clump(tile, seed) {
  const rand = stream(seed)
  const g = shape()
  const count = tile === 0 ? 4 : 6
  const mint = new THREE.Color(0xbde2e4)
  const ochre = new THREE.Color(0xffdaae)
  for (let i = 0; i < count; i++) {
    const a = rand() * 0.65 + i * 2.414
    const h = 0.6 + rand() * 0.47
    const w = h * 0.64
    const lean = tile === 1 ? 0.29 + rand() * 0.39 : -0.07 + rand() * 0.39
    const d = tile === 1 ? 0 : rand() * 0.08 - 0.04
    const root = offset(a, d, -0.115)
    const tip = root.clone().add(offset(a, lean, h * (1.0 - 0.25 * lean)))
    const spread = offset(a + Math.PI / 2, w)
    const tint = tile === 0 ? mint.clone().lerp(ochre, rand()) : null
    g.card(
      root.clone().sub(spread),
      root.clone().add(spread),
      tip.clone().add(spread),
      tip.clone().sub(spread),
      tile,
      (0.88 + rand() * 0.52) * (tile === 1 ? 0.74 : 1),
      tint,
    )
  }
  const geom = g.geometry()
  // Keep the leaf lighting diffuse across the clump, irrespective of how
  // the individual cards are facing.
  const norm = geom.getAttribute('normal')
  const pos = geom.getAttribute('position')
  for (let i = 0; i < norm.count; ++i) {
    const dir = new V(pos.getX(i) * 0.65, 1, pos.getZ(i) * 0.65).normalize()
    norm.setXYZ(i, dir.x, dir.y, dir.z)
  }
  return geom
}

function litter() {
  const rand = stream(74213),
    g = shape()
  const tints = [0x9b491f, 0x7d361c, 0xc47a38, 0x6a5425, 0xcca55c].map((c) => new THREE.Color(c))
  for (let i = 0; i < 13; ++i) {
    const p = offset(rand() * PI2, rand() * 0.63)
    const a = rand() * PI2
    const l = 0.038 + rand() * 0.076
    const direction = offset(a, l, rand() * 0.028)
    const across = offset(a + Math.PI * 0.5, 0.47 * l, -0.009)
    const color = tints[i % tints.length]
    const n = g.add(p.clone().add(direction), 0, 0, 0.82, color)
    g.add(p.clone().sub(across), 0, 0, 1, color)
    g.add(p.clone().sub(direction), 0, 0, 0.42, color)
    g.add(p.clone().add(across), 0, 0, 0.64, color)
    g.quad(n, n + 1, n + 2, n + 3)
  }
  return g.geometry()
}

function softShade() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, 'rgba(0,0,0,.81)')
  grad.addColorStop(0.35, 'rgba(0,0,0,.46)')
  grad.addColorStop(0.7, 'rgba(0,0,0,.14)')
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 64, 64)
  return new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
}

function wildMaterial(parameters, wind, grass = false, surfaceMap = null) {
  const Material = surfaceMap ? THREE.MeshStandardMaterial : THREE.MeshLambertMaterial
  const material = new Material({ vertexColors: true, ...parameters })
  material.customProgramCacheKey = () => (surfaceMap ? 'dd-granite' : grass ? 'dd-grass' : 'dd-canopy')
  material.onBeforeCompile = (shader) => {
    shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
      vec2 site=instanceMatrix[3].xz;
      float gold=smoothstep(148.,216.,-site.x)*smoothstep(-112.,0.,site.y);
      float scar=smoothstep(148.,212.,site.x)*smoothstep(-127.,-24.,site.y);
      float fen=smoothstep(158.,224.,site.y)*(1.-smoothstep(107.,177.,abs(site.x+9.)));
      float fleck=.5+.5*sin(dot(site,vec2(.31,.746)));
      vColor.rgb*=mix(vec3(1.),vec3(2.4+fleck,.54+.73*fleck,.27),gold);
      vColor.rgb*=mix(vec3(1.),vec3(1.47,.72,.57),scar);
      vColor.rgb*=mix(vec3(1.),vec3(.69,1.24,1.04),fen);
    `)
    shader.uniforms.ddTime = wind
    shader.uniforms.ddGale = wind.gale
    shader.uniforms.ddPrecip = wind.precip
    shader.fragmentShader = 'uniform vec2 ddPrecip;\n' + shader.fragmentShader
    if (grass) {
      shader.vertexShader =
        'uniform float ddTime,ddGale;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float phase = dot(instanceMatrix[3].xz, vec2(0.71, 0.58)) + ddTime * 1.76;
          transformed.x += (sin(phase) * 0.097 + sin(phase * 2.67) * 0.027) * max(0.0, position.y) * (1.+ddGale*1.93);
          transformed.z+=max(0.,position.y)*ddGale*(.08+.08*cos(phase*.83));
        `,
        )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\nnormal *= faceDirection;',
      )
      shader.vertexShader = shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        float ice=smoothstep(123.,186.,-site.y);
        float base=clamp(position.y*1.14,0.,1.);
        vColor.rgb*=mix(vec3(.63,.61,.46),vec3(.93,.88,.86),base);
        vColor.rgb=mix(vColor.rgb,vec3(1.62,1.48,1.34),ice*base);
        `,
      )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 place=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;
        float drift=max(smoothstep(144.,197.,-place.z),ddPrecip.y*.72);
        drift*=smoothstep(.043,.21,diffuseColor.g);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.43,.48),drift*.75);
        `,
      )
    } else {
      // A restrained bow near the top keeps the roots anchored to terrain.
      if (!surfaceMap) {
        shader.vertexShader =
          'uniform float ddTime,ddGale;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            float phase = dot(instanceMatrix[3].xz, vec2(.32,.43)) + ddTime*1.07;
            float gust = (.64*sin(phase) + .24*sin(phase*1.73 - position.y*.67))*(1.+ddGale*1.25);
            gust+=ddGale*(.61+.28*cos(phase*1.83));
            transformed.x += gust * smoothstep(1.1,7.8,position.y)*.19;
            transformed.z += .071*cos(phase*1.4) * smoothstep(2.1,6.8,position.y);
            `,
          )
      }
      // Keep snow on the shoulders of high crags and upward-facing
      // spruce boughs, with patches of bare rock beneath the ridges.
      shader.vertexShader =
        'varying float ddSnow; uniform vec2 ddPrecip;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `#include <project_vertex>
        float shelf = smoothstep(7.,13.,instanceMatrix[3].y+position.y*instanceMatrix[1].y*.55);
        shelf=max(shelf,max(ddPrecip.y*.81,smoothstep(125.,185.,-site.y)));
        ddSnow = shelf * smoothstep(.16,.88,objectNormal.y);`,
        )
      shader.fragmentShader =
        'varying float ddSnow;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
        float bank=ddSnow;
        float deposit=bank*smoothstep(.012,.124,diffuseColor.g);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.395,.47)+diffuseColor.rgb*.43,deposit);`,
        )
      if (surfaceMap) granite(shader, surfaceMap)
      if (parameters.alphaTest) {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <normal_fragment_begin>',
          `#include <normal_fragment_begin>
          // Light filters through both sides of the fine needles.
          normal=normalize(normal*faceDirection+viewMatrix[1].xyz*.32);
          `,
        )
      }
      // Crags and tall crowns emerge from a low fog bank. Preserve some
      // detail above the cloud line rather than a solid sky-coloured cutout.
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <fog_fragment>',
        `
        #ifdef USE_FOG
          float high=smoothstep(.04,.44,dot(-normalize(vViewPosition),viewMatrix[1].xyz));
          float distanceFog=smoothstep(fogNear,fogFar*(1.+high*.38),vFogDepth);
          float detail=(1.-.52*high)*distanceFog;
          gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,detail);
        #endif`,
      )
      // Cut transparent texels out of the leaf atlas first. Then blend
      // the entire surface, so it never becomes a screen-door of dots.
      shader.vertexShader =
        'attribute float instanceCover; varying float instanceKeep;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          instanceKeep = instanceCover;
          if (instanceKeep <= 0.) { gl_Position = vec4(0.,0.,2.,1.); return; }`)
      shader.uniforms.contactFocus = wind.focus
      shader.fragmentShader =
        'varying float instanceKeep; uniform vec3 contactFocus;\n' + contactFooting +
        shader.fragmentShader.replace('#include <opaque_fragment>', `
          #ifndef OPAQUE
            vec3 relativeToMage = cameraPosition - contactFocus - vViewPosition * mat3(viewMatrix);
            ${parameters.alphaTest ? `
              float crown = smoothstep(.5, 1.5, (mat3(viewMatrix) * relativeToMage).y);
              float close = 1. - smoothstep(1., 5., dot(relativeToMage.xz, relativeToMage.xz));
              float leaves = instanceKeep * (1. - close * (1. - crown) * (1. - smoothstep(.7, 1., instanceKeep)));
              diffuseColor.a = 1. - sqrt(1. - clamp(leaves, 0., 1.));
            ` : 'diffuseColor.a = footing(instanceKeep, relativeToMage);'}
          #endif
          #include <opaque_fragment>`)
    }
  }
  return material
}

export function createWilds(scene, camera, surfaceMap, settings) {
  return finishNow(wildsSteps(scene, camera, surfaceMap, settings))
}

export function* wildsSteps(scene, camera, surfaceMap, settings) {
  const focus = { value: new V() },
    hunt = { value: new THREE.Vector4(0, 0, 0, 0) },
    wind = { value: 0, focus, gale: { value: 0 }, precip: { value: new THREE.Vector2() } }
  const plantsMap = plants()
  const leafOptions = { map: plantsMap, alphaTest: 0.31, side: THREE.DoubleSide }
  const bark = wildMaterial({ map: yield* surface(true) }, wind)
  const stone = wildMaterial({}, wind, false, surfaceMap)
  // Pine boughs are often viewed almost edge-on. Isolate that tile to
  // prevent high mip levels from picking up the adjacent gold grass tips.
  const pineCanvas = document.createElement('canvas')
  pineCanvas.width = pineCanvas.height = 512
  pineCanvas.getContext('2d').drawImage(plantsMap.image, -512, -512)
  const pineMap = new THREE.CanvasTexture(pineCanvas)
  pineMap.colorSpace = THREE.SRGBColorSpace
  pineMap.anisotropy = 4
  pineMap.repeat.set(2, 2)
  pineMap.offset.set(-1, 0)
  const foliage = wildMaterial({ ...leafOptions, map: pineMap }, wind)
  const blades = wildMaterial(leafOptions, wind, true)
  const autumn = wildMaterial(leafOptions, wind)
  const batches = []
  const batchIds = new Map()
  function batch(geometry, material, name, size, shadow = false) {
    const mesh = new THREE.InstancedMesh(geometry, material, size)
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    mesh.name = name
    mesh.castShadow = shadow
    mesh.receiveShadow = !material.transparent
    mesh.count = 0
    // Instances are preculled in camera-relative sectors below.
    mesh.frustumCulled = false
    scene.add(mesh)
    batchIds.set(mesh, batches.length)
    batches.push(instanceBatch(mesh))
    return mesh
  }
  const coarse = matchMedia('(pointer:coarse)').matches
  const trees = []
  const blockers = []
  const detail = []
  for (const [i, pine] of [false, false, true, true].entries()) {
    yield
    const compact = settings ? { wood: [], lightWood: [], crown: [], lightCrown: [] } : null
    const [trunk, crown] = tree(120538 + i * 28537, pine, coarse, compact)
    if (compact) {
      detail.push(detailRanges(trunk, compact.wood, compact.lightWood))
      detail.push(detailRanges(crown, compact.crown, compact.lightCrown))
    }
    trees.push([
      batch(trunk, bark, pine ? 'Fir' : 'Ash', 165, true),
      batch(crown, pine?foliage:autumn, pine?'Needles':'Ash leaves', 165, true),
    ])
    for (const mesh of trees[i]) blockers.push(instanceCover(mesh, pine))
  }
  // Chisel the same rock from smaller icospheres. The instance transforms,
  // scales and collision footprints are identical across tiers.
  function rockBatch(seed, ridge) {
    const original = rock(seed, ridge ? 7 : 2)
    const mesh = batch(original, stone, ridge ? 'Granite ridge' : 'Outcrop', ridge ? 90 : 240, true)
    if (settings) {
      const low = rock(seed, ridge ? 4 : 1)
      const light = rock(seed, ridge ? 3 : 0)
      detail.push((q) => { mesh.geometry = q < 0.75 ? light : q === 0.75 ? low : original })
      blockers.push(instanceCover(mesh, undefined, [low, light], ridge))
    } else blockers.push(instanceCover(mesh, undefined, [], ridge))
    return mesh
  }
  const spires = []
  for (const n of [19271, 22843, 28074]) {
    yield
    spires.push(rockBatch(n, true))
  }
  yield
  const rocks = [6327, 9714, 7731].map((n) => rockBatch(n, false))
  const chips = batch(
    rock(2136, 0),
    new THREE.MeshLambertMaterial({ map: yield* surface(false), vertexColors: true }),
    'Shale',
    2700,
  )
  const grass = batch(clump(0, 9237), blades, 'Tufts', 7600)
  const ferns = batch(clump(1, 35216), blades, 'Bracken', 1350)
  const heather = batch(clump(2, 5758), blades, 'Heather', 1350)
  for (const { geometry } of [grass, ferns, heather]) {
    detail.push((q) => geometry.setDrawRange(0, q < 0.75 ? geometry.index.count / 2 : geometry.index.count))
  }
  const leaves = batch(
    litter(),
    new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
    'Leaf litter',
    1200,
  )
  const shade = batch(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), softShade(), 'Ground shade', 4200)

  // Each sector has its own random stream. Changing the order in which the
  // player discovers the forest never changes its layout.
  const sectors = new Map()
  const position = new V(), slope = new V(), size = new V()
  const spin = new THREE.Quaternion(), tilt = new THREE.Quaternion()
  const matrix = new THREE.Matrix4(), sphere = new THREE.Sphere()
  const up = new V(0, 1, 0)
  // Four possible placements per sample (plant, its shadow, shale, litter).
  // Reuse a single work buffer. Retain only the populated prefix per sector,
  // at GPU matrix precision and full world precision for culling.
  const coverReach = 26
  // The host's trees, rocks and shrubs come first. Only the decorative
  // ground cover grid depends on quality. Allow one sector of lead time
  // before a distant sector needs its fine pass while walking.
  const coverDensity = (distance, reduced) => !reduced ? 21 : distance > (coverReach + sectorSize) ** 2 ? 0 : 15
  let capacity = 0, ids, bounds, matrices
  function grow({ sx, sz }, density) {
    const sector = grove(sx, sz)
    const { grid, rand } = sector
    const limit = 4 * density ** 2 + 3 * sector.trees.length + sector.shrubs.length + 2 * sector.rocks.length
    if (!capacity || limit > capacity) {
      capacity = limit + 128
      ids = new Uint8Array(capacity)
      bounds = new Float64Array(4 * capacity)
      matrices = new Float32Array(16 * capacity)
    }
    let count = 0
    function place(mesh, x, y, z, az, w, h = w, d = w, follow = false) {
      spin.setFromAxisAngle(up, az)
      if (follow) {
        const dx = height(x - 0.35, z) - height(x + 0.35, z)
        const dz = height(x, z - 0.35) - height(x, z + 0.35)
        spin.premultiply(tilt.setFromUnitVectors(up, slope.set(dx, 0.7, dz).normalize()))
      }
      matrix.compose(position.set(x, y, z), spin, size.set(w, h, d)).toArray(matrices, count * 16)
      const canopy = mesh.material === bark || mesh.material === foliage || mesh.material === autumn
      const base = count * 4
      bounds[base] = x
      bounds[base + 1] = canopy ? y + 3.8 * h : y
      bounds[base + 2] = z
      bounds[base + 3] = canopy ? 4.65 * h + 1.22 : 1.29 + Math.max(w, h, d)
      ids[count++] = batchIds.get(mesh)
    }
    function shadow(x, y, z, width) {
      place(shade, x, y + 0.038, z, 0, width, 1, width, true)
    }
    for (const { x, z, kind, a, s } of sector.trees) {
      const y = height(x, z)
      const [trunk, crown] = trees[kind]
      place(trunk, x, y, z, a, s)
      if (kind>=2 || biome(x,z).warmth>.32) place(crown, x, y, z, a, s)
      shadow(x, y, z, 5.3 * s)
    }
    for (const { x, y, z, fern, a, s } of sector.shrubs) {
      place(fern ? ferns : heather, x, y, z, a, s)
    }
    for (const { x, z, w, h, a, variant, crag } of sector.rocks) {
      const boulder = crag ? spires[variant] : w > 0.43 ? rocks[variant % rocks.length] : chips
      const y = height(x, z)
      const rise=variant===0 ? 1+biome(x,z).rust*1.93 : 1
      place(boulder, x, y - h * 0.115 - 0.025, z, a, w, h*rise, w * 0.77)
      shadow(x, y, z, (crag ? 2.16 : 3.36) * w)
    }
    const coverStart = count
    const gate = riftSites.find(({ x, z }) => Math.abs(x - sx * sectorSize) < 23 && Math.abs(z - sz * sectorSize) < 23)
    grid(density, (x, z) => {
      // Worn ground around the seal leaves a clear view of incoming strikes.
      const distance = gate ? Math.hypot(x - gate.x, z - gate.z) : Infinity
      if (distance < 4.7 + 0.35 * Math.sin(x + z * 1.3)) return
      const road = trail(x, z)
      const y = height(x, z, road)
      if (y < -0.43 || x * x + z * z < 11.6) return
      const edge = clamp((road - 1.55) * 1.15)
      const patch = Math.sin(x * 1.14 + 0.79 * z) * Math.cos(z * 1.22 - 0.54 * x)
      if (road > 1.7 && rand() < 0.76 + patch * 0.32 - clamp((y - 6) / 5)) {
        const inTown = clear(x, z) < 0
        if(inTown && Math.abs(x)>180 && (patch < .13 || rand()<.4)) return
        const s = (gate ? 0.18 + 0.82 * clamp((distance - 6) / 4) : 1) * (0.22 + rand() * 0.45) * (0.82 + edge * 0.33 + patch * 0.29) * (inTown ? 0.56 : 1)
        const g = rand()
        const kind = inTown || road < 2.11 ? grass : g > 0.9 ? ferns : g < 0.071 ? heather : grass
        const wet = z>158 ? biome(x,z).marsh : 0
        if(x>148 && g<biome(x,z).rust*.8) return
        const reed=wet*clamp((.55-y)*2)
        place(kind, x, y, z, rand() * PI2, s * 1.27, s * (0.74 + rand() * 0.33+1.75*reed), s * 1.27)
        if (s > 0.44) shadow(x, y, z, 1.89 * s)
      }
      if (rand() < (road < 2 ? 0.22 : 0.12)) {
        const s = (0.047 + rand() ** 3 * 0.17) * (0.56 + edge * 0.77)
        place(chips, x, y, z, rand() * PI2, s, s * 0.54, s * 0.79)
      }
      if (y < 9 && rand() < 0.052 + 0.064 * (road > 1.4 && road < 2.72)) {
        place(leaves, x, y + 0.048, z, rand() * PI2, 0.84 + rand() * 0.61, 1, 1, true)
      }
    })
    return {
      density, coverStart,
      ids: ids.slice(0, count),
      bounds: bounds.slice(0, count * 4),
      matrices: matrices.slice(0, count * 16),
    }
  }

  const frustum = new THREE.Frustum(),
    view = new THREE.Matrix4()
  const lastEye = new V(Infinity, Infinity, Infinity)
  const lastAxis = new V()
  const axis = new V()
  const reach = 43
  let patchX = Infinity, patchZ = Infinity, stamp = 0, pending = false
  const active = []
  function cellAt(sx, sz, mx, mz) {
    const key = sx + ',' + sz
    let cell = sectors.get(key)
    if (cell) sectors.delete(key)
    else {
      const bounds = new THREE.Sphere(new V(mx, height(mx, mz) + 5, mz), 17)
      cell = { sx, sz, bounds }
    }
    sectors.set(key, cell)
    return cell
  }
  function trim() {
    for (const [key, cell] of sectors) {
      if (sectors.size <= 84) break
      if (cell.stamp !== stamp) sectors.delete(key)
    }
  }
  function plan(x, z) {
    stamp++
    patchX = x
    patchZ = z
    active.length = 0
    const radius = reach + 11
    for (let sx = Math.floor((x - radius) / sectorSize); sx <= Math.floor((x + radius) / sectorSize); sx++) {
      for (let sz = Math.floor((z - radius) / sectorSize); sz <= Math.floor((z + radius) / sectorSize); sz++) {
        const mx = (sx + 0.5) * sectorSize, mz = (sz + 0.5) * sectorSize
        const distance = (mx - x) ** 2 + (mz - z) ** 2
        if (distance > radius * radius) continue
        const cell = cellAt(sx, sz, mx, mz)
        cell.stamp = stamp
        cell.distance = distance
        active.push(cell)
      }
    }
    active.sort((a, b) => a.distance - b.distance)
    trim()
  }
  let previousQuality, previousAspect = 0,
    previousFov = 0
  const lastSight = new V(), lastTarget = new V(), lastBoss = new THREE.Vector4()
  function sightlines(eye, rebuilt) {
    if (!camera || (!rebuilt && lastSight.equals(eye) && lastTarget.equals(focus.value) && lastBoss.equals(hunt.value))) return
    lastSight.copy(eye)
    lastTarget.copy(focus.value)
    lastBoss.copy(hunt.value)
    for (const cover of blockers) cover(eye, focus.value, hunt.value)
  }
  function update(x, z, time, boss, air, groundY = height(x, z)) {
    const storm = weatherAmount(air, 'storm'), rain = weatherAmount(air, 'rain'), snow = weatherAmount(air, 'snow')
    wind.gale.value = storm + .45 * rain + .33 * snow + .34 * weatherAmount(air, 'blood')
    wind.precip.value.set(storm + rain, snow)
    wind.value = time
    focus.value.set(x, groundY + 1.08, z)
    if (boss) {
      const reveal = 1 - THREE.MathUtils.smoothstep(Math.hypot(x - boss.x, z - boss.z), 13, 18)
      hunt.value.set(boss.x, height(boss.x, boss.z) + 1.85, boss.z, reveal)
    } else hunt.value.w = 0
    const eye = camera?.position || focus.value
    const quality = sceneryQuality(settings)
    const reduced = quality <= 0.75
    // Both reduced tiers share the same cached sectors. Adapt by fading
    // distant decorations, without resampling terrain or rebuilding cells.
    const reachCover = quality < 0.75 ? 16 : coverReach
    const fadeCover = quality < 0.75 ? 8 : 14
    if (camera) axis.setFromMatrixColumn(camera.matrixWorld, 2)
    const moved = Math.abs(x - patchX) > 1 || Math.abs(z - patchZ) > 1
    let dirty =
      moved ||
      quality !== previousQuality ||
      previousAspect !== camera?.aspect ||
      previousFov !== camera?.fov ||
      axis.distanceToSquared(lastAxis) >= 0.0004 ||
      eye.distanceToSquared(lastEye) >= 0.42
    if (!dirty && !pending) return sightlines(eye, false)
    if (moved) plan(x, z)
    if (camera)
      frustum.setFromProjectionMatrix(
        view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      )

    // Warm the full circle over successive frames, nearest visible cells
    // first. Turning around no longer forces an entire new bank of foliage
    // through terrain sampling and matrix construction in a single frame.
    let budget = reduced ? 1 : 2
    pending = false
    let preload
    for (const cell of active) {
      cell.visible = !camera || frustum.intersectsSphere(cell.bounds)
      const density = coverDensity(cell.distance, reduced)
      if (cell.props && (!density || cell.props.density === density)) continue
      // Replacing an existing sector after a settings change can always
      // wait. Only unprepared arrivals may bypass the per-frame budget.
      if (camera && (cell.props || cell.distance > 20 * 20) && (!cell.visible || budget <= 0)) {
        pending = true
        preload ??= cell
        continue
      }
      cell.props = grow(cell, density)
      dirty ||= cell.visible
      budget--
    }
    if (budget > 0 && preload) preload.props = grow(preload, coverDensity(preload.distance, reduced))
    if (!dirty) return sightlines(eye, false)
    if (quality !== previousQuality) for (const select of detail) select(quality)
    previousQuality = quality
    previousAspect = camera?.aspect
    previousFov = camera?.fov
    lastAxis.copy(axis)
    lastEye.copy(eye)
    for (const batch of batches) batch.begin()
    for (const cell of active) {
      if (!cell.visible || !cell.props) continue
      const { ids, bounds, matrices, coverStart } = cell.props
      const count = reduced && cell.distance > (reachCover + sectorSize) ** 2 ? coverStart : ids.length
      for (let i = 0; i < count; ++i) {
        const base = i * 4
        const distance = (bounds[base] - x) ** 2 + (bounds[base + 2] - z) ** 2
        const cover = reduced && i >= coverStart
        if (distance > reach * reach || (cover && distance >= reachCover ** 2)) continue
        if (camera) {
          sphere.center.fromArray(bounds, base)
          sphere.radius = bounds[base + 3]
          if (!frustum.intersectsSphere(sphere)) continue
        }
        const scale = cover && distance > fadeCover ** 2
          ? 1 - THREE.MathUtils.smoothstep(distance, fadeCover ** 2, reachCover ** 2) : 1
        batches[ids[i]].append(matrices, i * 16, scale)
      }
    }
    for (const batch of batches) batch.commit()
    sightlines(eye, true)
  }
  update.prepare = function* (x, z) {
    if (stamp) return
    plan(x, z)
    for (const cell of active) {
      if (stamp !== 1 || cell.distance > 20 * 20) break
      cell.props ??= grow(cell, coverDensity(cell.distance, lightScenery(settings)))
      yield
    }
  }
  update.prime = function* (x, z) {
    // Populate only detached sectors. The frame loop owns active cell
    // visibility, wind and instance buffer updates throughout the preview.
    const radius = 20
    for (let sx = Math.floor((x - radius) / sectorSize); sx <= Math.floor((x + radius) / sectorSize); sx++) {
      for (let sz = Math.floor((z - radius) / sectorSize); sz <= Math.floor((z + radius) / sectorSize); sz++) {
        const mx = (sx + 0.5) * sectorSize, mz = (sz + 0.5) * sectorSize
        if ((mx - x) ** 2 + (mz - z) ** 2 > radius ** 2) continue
        const cell = cellAt(sx, sz, mx, mz)
        if (cell.stamp === stamp || cell.props?.density) continue
        cell.props = grow(cell, coverDensity(0, lightScenery(settings)))
        trim()
        yield
      }
    }
  }
  if (!camera) update(0, 0, 0)
  return update
}
