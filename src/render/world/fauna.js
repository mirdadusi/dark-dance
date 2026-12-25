import * as T from 'three'
import { stream } from '../../world/grove.js'
import { height } from '../../world/land.js'
import { patina } from '../patina.js'
import { meshFade, ruinVisibility } from './ruin-sightlines.js'

const { PI, sin, cos, atan2, hypot, max, min, acos } = Math
const smooth = T.MathUtils.smoothstep
const V = (...xyz) => new T.Vector3(...xyz)
const tau = 2 * PI

// Each animal is a single skinned draw. Make a bind-pose mesh in absolute
// coordinates so the many little pieces share a skeleton and one material.
function anatomy() {
  const pos = [],
    rgb = [],
    idx = [],
    weights = [],
    ids = [],
    joints = []
  const rand = stream(61521)
  function joint(parent, x, y, z) {
    return joints.push({ parent, base: V(x, y, z) }) - 1
  }
  function add(bone, geo, tint) {
    const { position: p } = geo.attributes
    const first = pos.length / 3
    const base = typeof tint === 'function' ? null : new T.Color(tint)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      pos.push(x, y, z)
      const color = base || tint(x, y, z)
      const k = 0.88 + 0.24 * rand()
      rgb.push(color.r * k, color.g * k, color.b * k)
      ids.push(bone, 0, 0, 0)
      weights.push(1, 0, 0, 0)
    }
    for (const i of geo.index.array) idx.push(first + i)
    geo.dispose()
  }
  function oval(bone, tint, x, y, z, w, h, d, pitch = 0, roll = 0, n = 9, yaw = 0) {
    const g = new T.SphereGeometry(1, n, Math.ceil(n * 0.7))
    g.scale(w, h, d).rotateX(pitch).rotateZ(roll).rotateY(yaw).translate(x, y, z)
    add(bone, g, tint)
  }
  function cord(bone, tint, arr, segments = 7) {
    const points = arr.map(([x, y, z]) => V(x, y, z))
    const path = new T.CatmullRomCurve3(points)
    const len = 2 * (points.length - 1)
    const g = new T.TubeGeometry(path, len, 1, segments)
    const { position: p, normal: n } = g.attributes
    for (let i = 0; i < p.count; i++) {
      const f = path.getUtoTmapping(Math.floor(i / (segments + 1)) / len) * (arr.length - 1)
      const k = Math.min(arr.length - 2, Math.floor(f))
      const r = 1 - T.MathUtils.lerp(arr[k][3], arr[k + 1][3], f - k)
      p.setXYZ(i, p.getX(i) - n.getX(i) * r, p.getY(i) - n.getY(i) * r, p.getZ(i) - n.getZ(i) * r)
    }
    add(bone, g, tint)
  }
  function finish() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
    geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.79 })
    const mesh = new T.SkinnedMesh(geo, material)
    const bones = joints.map(() => new T.Bone())
    for (const [i, { parent, base }] of joints.entries()) {
      bones[i].position.copy(base)
      if (parent === null) mesh.add(bones[i])
      else {
        bones[i].position.sub(joints[parent].base)
        bones[parent].add(bones[i])
      }
    }
    mesh.bind(new T.Skeleton(bones))
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    return { mesh, bones }
  }
  return { joint, oval, cord, finish }
}

function hart(stag, pale) {
  const { joint, oval, cord, finish } = anatomy()
  const body = joint(null, 0, 1.08, 0)
  const neck = joint(body, 0, 1.24, 0.39)
  const skull = joint(neck, 0, 1.8, 0.74)
  const tail = joint(body, 0, 1.29, -0.68)
  const tawny = pale ? 0xadadac : stag ? 0x8e552c : 0xb87342
  const coffee = pale ? 0x787777 : 0x67412a
  const dark = 0x241914,
    cream = 0xead8b9
  const coat = (x, y, z) => {
    const color = new T.Color(tawny)
    if (y < 1.07) color.lerp(new T.Color(cream), 0.67 * (1 - smooth(y, 0.92, 1.07)))
    color.lerp(new T.Color(coffee), smooth(y, 1.26, 1.52) * 0.69)
    if (!stag && y > 1.16 && sin(z * 52 + y * 31) * cos(y * 53 - z * 12) > 0.84)
      color.lerp(new T.Color(cream), 0.78)
    return color
  }
  oval(body, coat, 0, 1.179, 0.01, 0.256, 0.337, 0.716, -0.061, 0, 28)
  oval(body, coat, 0, 1.194, -0.434, 0.265, 0.321, 0.326, 0.04, 0, 21)
  oval(body, cream, 0, 1.22, -0.67, 0.164, 0.198, 0.087)
  oval(tail, coffee, 0, 1.228, -0.78, 0.057, 0.056, 0.134, -0.78)
  oval(tail, cream, 0, 1.218, -0.759, 0.061, 0.059, 0.127, -0.79)
  oval(body, coat, 0, 1.17, 0.394, 0.25, 0.355, 0.318, 0.43, 0, 19)
  const ruff = (x, y, z) => new T.Color(tawny).lerp(new T.Color(coffee), smooth(y, 1.26, 1.62) * 0.89)
  cord(
    neck,
    ruff,
    [
      [0, 1.13, 0.36, 0.19],
      [0, 1.36, 0.476, 0.248],
      [0, 1.624, 0.652, 0.146],
      [0, 1.81, 0.73, 0.11],
    ],
    15,
  )
  oval(neck, ruff, 0, 1.416, 0.587, 0.157, 0.34, 0.147, 0.48, 0, 16)
  oval(neck, cream, 0, 1.639, 0.779, 0.096, 0.166, 0.057, 0.57)
  oval(skull, tawny, 0, 1.807, 0.775, 0.128, 0.145, 0.186, 0.33, 0, 18)
  oval(skull, tawny, 0, 1.745, 0.939, 0.088, 0.084, 0.173, 0.417, 0, 15)
  oval(skull, cream, 0, 1.663, 0.953, 0.074, 0.04, 0.131, 0.32)
  oval(skull, 0x211c1a, 0, 1.692, 1.082, 0.071, 0.047, 0.061, 0.47, 0, 12)
  const legs = [],
    ears = []
  for (const s of [-1, 1]) {
    const ear = joint(skull, 0.08 * s, 1.874, 0.71)
    ears.push(ear)
    oval(ear, tawny, 0.168 * s, 1.962, 0.688, 0.053, 0.155, 0.037, -0.22, -s * 0.85, 10)
    oval(ear, cream, 0.176 * s, 1.974, 0.71, 0.041, 0.105, 0.019, -0.22, -s * 0.85)
    oval(skull, cream, 0.104 * s, 1.817, 0.865, 0.026, 0.037, 0.057, 0.15)
    oval(skull, 0x0e0a09, 0.119 * s, 1.809, 0.877, 0.02, 0.027, 0.031)
    oval(skull, 0xf6e8c1, 0.134 * s, 1.821, 0.883, 0.005, 0.006, 0.007)
    if (stag) {
      const branch = (points) =>
        cord(
          skull,
          (x, y) => new T.Color(0x755338).lerp(new T.Color(0xfce6b8), smooth(y, 1.97, 2.48)),
          points.map(([x, y, z, r]) => [x * s, y, z, r]),
          6,
        )
      branch([
        [0.054, 1.923, 0.77, 0.038],
        [0.113, 2.036, 0.76, 0.032],
        [0.236, 2.147, 0.626, 0.027],
        [0.381, 2.307, 0.541, 0.026],
        [0.44, 2.436, 0.568, 0.015],
        [0.403, 2.59, 0.66, 0.001],
      ])
      branch([
        [0.103, 2.01, 0.761, 0.026],
        [0.142, 2.061, 0.879, 0.018],
        [0.155, 2.2, 0.96, 0.001],
      ])
      branch([
        [0.249, 2.164, 0.628, 0.023],
        [0.273, 2.247, 0.772, 0.017],
        [0.243, 2.411, 0.824, 0.001],
      ])
      branch([
        [0.369, 2.291, 0.557, 0.022],
        [0.386, 2.403, 0.483, 0.015],
        [0.361, 2.523, 0.471, 0.001],
      ])
      branch([
        [0.432, 2.41, 0.572, 0.016],
        [0.493, 2.478, 0.561, 0.012],
        [0.516, 2.57, 0.571, 0.001],
      ])
    }
    for (const front of [true, false]) {
      const x = 0.148 * s,
        y = front ? 1.14 : 1.161,
        z = front ? 0.436 : -0.453,
        kneeZ = front ? 0.51 : -0.646,
        footZ = z + (front ? 0 : -0.02)
      const top = joint(body, x, y, z),
        knee = joint(top, x, 0.53, kneeZ),
        hoof = joint(knee, x, 0.095, footZ)
      legs.push({
        top,
        knee,
        hoof,
        x,
        y,
        z,
        footZ,
        kneeZ,
        front,
        phase: (s > 0 ? PI : 0) + (front ? 0 : PI * 0.5),
      })
      oval(
        top,
        tawny,
        x,
        1.043,
        z,
        front ? 0.103 : 0.134,
        front ? 0.254 : 0.271,
        front ? 0.135 : 0.181,
        front ? 0.31 : -0.39,
        0,
        16,
      )
      cord(top, tawny, [
        [x, y, z, 0.107],
        [x, 0.901, z + (front ? -0.044 : 0.061), front ? 0.073 : 0.123],
        [x, 0.72, (z + kneeZ) * 0.5, 0.052],
        [x, 0.53, kneeZ, 0.037],
      ])
      oval(knee, coffee, x, 0.526, kneeZ, 0.046, 0.071, 0.043)
      cord(knee, coffee, [
        [x, 0.53, kneeZ, 0.034],
        [x, 0.382, T.MathUtils.lerp(kneeZ, footZ, 0.3), 0.032],
        [x, 0.151, footZ - 0.023, 0.026],
        [x, 0.078, footZ, 0.032],
      ])
      oval(hoof, dark, x, 0.057, footZ + 0.019, 0.044, 0.058, 0.076, 0.31)
    }
  }
  const { mesh, bones } = finish()
  for (const { hoof } of legs) bones[hoof].name = 'Hoof'
  const scale = stag ? 1 : 0.82
  mesh.scale.setScalar(scale)
  // Fine guard hairs stay mapped to the bind pose as the neck bends.
  mesh.material.onBeforeCompile = (shader) => {
    shader.uniforms.pelt = { value: patina() }
    shader.vertexShader =
      'varying vec3 coat;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncoat=position;')
    shader.fragmentShader =
      'varying vec3 coat;uniform sampler2D pelt;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        vec2 uvHair=vec2(coat.z+.32*coat.x,coat.y+coat.x*.45-.23*coat.z);
        vec3 hair=texture2D(pelt,uvHair*vec2(.54,3.8)).rgb;
        float fibres=dot(hair,vec3(.22,.38,.4));
        diffuseColor.rgb*=.65+.74*fibres;
        diffuseColor.rgb*=1.-.19*smoothstep(1.34,1.48,coat.y)*(1.-smoothstep(.01,.14,abs(coat.x)));
      `,
      )
  }
  const shadeGeo = new T.PlaneGeometry(1.45, 2.48, 5, 7).rotateX(-PI * 0.5)
  const shadeMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 coord;
    void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 coord;
    void main(){gl_FragColor=vec4(.003,.006,.008,.43*(1.-smoothstep(.0,.48,length(coord-.5))));}`,
  })
  const contact = new T.Mesh(shadeGeo, shadeMat)
  mesh.add(contact)
  const fade = meshFade(mesh)
  const bounds = new T.Box3()
  const focus = new T.Vector3()
  function pose(t, stride, travel, alert, hero, eye) {
    const ground = shadeGeo.attributes.position
    const yaw = mesh.rotation.y,
      origin = mesh.position
    // Follow the moving shoulders without resampling the skinned vertices.
    if (eye) {
      const w = scale * (.4 + .75 * Math.abs(sin(yaw)))
      const d = scale * (.4 + .75 * Math.abs(cos(yaw)))
      bounds.min.set(-w, 0, -d).add(origin)
      bounds.max.set(w, 2.62 * scale, d).add(origin)
      focus.set(hero.x, height(hero.x, hero.z) + 1.08, hero.z)
      fade(ruinVisibility(eye, focus, bounds))
    }
    for (let i = 0; i < ground.count; i++) {
      const x = ground.getX(i),
        z = ground.getZ(i)
      const floor = height(
        origin.x + scale * (x * cos(yaw) + z * sin(yaw)),
        origin.z + scale * (z * cos(yaw) - x * sin(yaw)),
      )
      ground.setY(i, (floor - origin.y + 0.033) / scale)
    }
    ground.needsUpdate = true
    const bob = 0.024 * stride * sin(2 * travel) + 0.008 * sin(3 * t)
    bones[body].position.y = 1.08 + bob
    const graze = (1 - alert) * (1 - stride) * smooth(cos(t * 0.93), -0.34, 0.51)
    bones[neck].rotation.x = 2.37 * graze + 0.058 * sin(t * 2.7) + 0.043 * stride * sin(2 * travel)
    bones[skull].rotation.x = -1.24 * graze + sin(t * 1.6) * 0.086
    bones[skull].rotation.y = sin(t * 0.71) * 0.285 + alert * 0.42
    bones[tail].rotation.y = sin(t * 8.15) * max(0, sin(t * 0.9)) * 0.54
    for (const [i, e] of ears.entries()) bones[e].rotation.z = 0.34 * max(0, sin(t * 4.4 + i)) ** 6
    // Solve in the sagittal plane, sampling terrain under every hoof. Fore
    // knees fold forward and the rear hocks fold back during the swing.

    for (const { top, knee, hoof, x, y, z, footZ, kneeZ, front, phase } of legs) {
      const angle = travel + phase
      const foot = footZ + stride * 0.201 * cos(angle)
      const lift = 0.112 * stride * max(0, -sin(angle))
      const ground = height(
        origin.x + scale * (x * cos(yaw) + foot * sin(yaw)),
        origin.z + scale * (foot * cos(yaw) - x * sin(yaw)),
      )
      const dz = foot - z,
        dy = y - 0.095 + bob - lift - (ground - origin.y) / scale
      const a = hypot(y - 0.53, kneeZ - z),
        b = hypot(0.435, footZ - kneeZ)
      const length = max(0.54, min(a + b - 0.0001, hypot(dy, dz)))
      const side = front ? -1 : 1
      const upper =
        atan2(-dz, dy) +
        side * acos((length * length + a * a - b * b) / (2 * length * a)) -
        atan2(z - kneeZ, y - 0.53)
      const lower =
        atan2(-dz, dy) -
        side * acos((length * length + b * b - a * a) / (2 * length * b)) -
        atan2(kneeZ - footZ, 0.435)
      bones[top].rotation.x = upper
      bones[knee].rotation.x = lower - upper
      bones[hoof].rotation.x = -lower + lift * 3.1
    }
  }
  return { mesh, pose }
}

function raven() {
  const { joint, oval, finish } = anatomy()
  const root = joint(null, 0, 0, 0)
  const wings = []
  const ink = 0x191827,
    blue = 0x2d3449
  oval(root, ink, 0, 0, 0, 0.098, 0.103, 0.288, 0.09)
  oval(root, blue, 0, 0.011, 0.227, 0.098, 0.105, 0.124)
  oval(root, 0x181416, 0, 0.015, 0.356, 0.049, 0.043, 0.115, 0.09)
  for (let j = -3; j <= 3; j++)
    oval(root, ink, j * 0.029, -0.006, -0.304, 0.042, 0.016, 0.178, 0.034, 0, 7, -j * 0.12)
  for (const s of [-1, 1]) {
    const elbow = joint(root, 0.063 * s, 0.039, 0.096)
    const wrist = joint(elbow, 0.379 * s, 0.054, 0.107)
    wings.push({ elbow, wrist, s })
    oval(elbow, blue, 0.208 * s, 0.033, 0.047, 0.226, 0.038, 0.157)
    for (let j = 0; j < 7; j++) {
      oval(elbow, ink, s * (0.092 + j * 0.044), 0.037, -0.089, 0.046, 0.012, 0.162, -0.06, 0, 7, -s * 0.192)
      oval(
        wrist,
        j % 2 ? ink : blue,
        s * (0.462 + j * 0.027),
        0.062,
        0.129 - j * 0.041,
        0.233 - j * 0.006,
        0.014,
        0.042,
        0.11,
        0,
        7,
        s * (0.026 - j * 0.13),
      )
    }
  }
  const { mesh, bones } = finish()
  function pose(t, phase) {
    const beat = t * (11.7 + 0.25 * phase) + phase
    const flap = sin(beat)
    const glide = smooth(sin(t * 1.54 + phase) + 0.29 * sin(t * 0.72 + phase), -0.1, 0.64)
    for (const { elbow, wrist, s } of wings) {
      bones[elbow].rotation.z = s * (0.11 + flap * glide * 0.89)
      bones[wrist].rotation.z = s * (-0.23 - 0.67 * cos(beat) * glide)
    }
  }
  return { mesh, pose }
}

// Sheltered trails in the fir woods, the glacier and the outer forests.
// Each follows a walkable corridor away from doors, the river and roadblocks.
export const deerRuns = [
  [0, -5, 6.6, -5.7],
  [-144.5, 42.5, -130.5, 42.9],
  [-139, 45, -131, 44],
  [-65, -141, -53, -141],
  [-65, -143, -56, -143],
  [105.5, -136, 116.5, -136],
  [-126.5, 106.5, -119.5, 105.5],
  [-139, 24, -133, 30],
  [-92.5, 139.5, -82.5, 135.5],
  [-56.5, -106.5, -48.5, -107.5],
  [85, 137, 89.2, 142.17],
  [131, 60, 134, 70],
  [125.5, -68, 133.5, -73],
  [133, -42, 139, -42],
  [-102.5, -120.5, -95.5, -120.5],
  [-110, -77.5, -102, -77.5],
  [-120, -48.5, -114, -46.5],
  [-88.5, 91, -81.5, 95],
  [-252, 153, -258.5, 167.5],
  [-208, 86, -224, 87],
  [193, 139, 207, 132],
  [243, 88, 247.5, 80],
  [-141, -233, -155, -241.91],
  [86, -238, 100, -231.27],
  [-28, 262, -14, 264.71],
]
// Migrating rooks fly through fixed stretches of country. Each passage gets
// a new bearing, crosswind, formation and speed on the shared realm clock.
export function rookPass(ix, iz, time) {
  const seed = Math.imul(ix + 121, 78233) ^ Math.imul(iz + 87, 7717)
  const rand = stream(seed)
  const interval = 56 + rand() * 44
  const local = time + (ix === -1 && iz === -2 ? 0 : rand() * interval)
  const passage = Math.round(local / interval)
  const age = local - passage * interval
  if (Math.abs(age) > 20) return []
  const next = stream(seed ^ Math.imul(passage, 391417))
  const bearing = tau * next()
  const speed = 5.3 + next() * 2.2
  const bend = 6 + 13 * next()
  const wave = 0.18 + next() * 0.14
  const phase = tau * next()
  const count = ix === -1 && iz === -2 && passage === 0 ? 3 : 1 + Math.floor(next() * 3)
  const group = []
  for (let k = 0; k < count; k++) {
    const lag = k * (0.55 + next() * 0.19)
    const s = age - lag
    const a = wave * s + phase
    const along = speed * s
    const cross = bend * Math.sin(a) + 2.4 * sin(s * 0.39 + k) + (k === 1 ? -4 : k * 1.6)
    const drift = bend * wave * cos(a) + 0.936 * cos(s * 0.39 + k)
    const x = ix * 92 + 33 + sin(bearing) * along + cos(bearing) * cross
    const z = iz * 92 + 46 + cos(bearing) * along - sin(bearing) * cross
    group.push({
      x,
      z,
      yaw: bearing + atan2(drift, speed),
      bank: 0.42 * sin(a) + 0.12 * sin(0.39 * s + k),
      pitch: -0.092 * cos(a + k),
      lift: 10 + 3.1 * next() + 1.37 * sin(a + k),
      phase: next() * tau,
      speed,
    })
  }
  return group
}

// A 10 Hz realm timestamp can be displayed many times. Keep only the
// current grid's immutable flight samples. Wing motion uses the frame clock.
export function rookFlights(pass = rookPass) {
  let cellX, cellZ, stamp
  const flights = []
  return (ix, iz, time) => {
    if (time === stamp && ix === cellX && iz === cellZ) return flights
    cellX = ix
    cellZ = iz
    stamp = time
    flights.length = 0
    for (let x = ix - 2; x <= ix + 2; x++)
      for (let z = iz - 2; z <= iz + 2; z++)
        for (const f of pass(x, z, time)) flights.push(f)
    return flights
  }
}

export function fauna(scene, camera) {
  const flights = rookFlights()
  const herd = new Map()
  const targets = []
  const ravens = Array.from({ length: 3 }, () => raven())
  for (const bird of ravens) scene.add(bird.mesh)
  return (hero, world, t, room, air) => {
    for (const a of herd.values()) a.mesh.visible = false
    for (const b of ravens) b.mesh.visible = false
    if (room >= 0) return
    // Shared time determines the route. Listen for nearby players even
    // when another mage is the closest one to an animal.
    targets.length = 0
    for (let i = 0; i < deerRuns.length; i++) {
      const [a, b, c, d] = deerRuns[i]
      const len = hypot(c - a, d - b)
      const distance = hypot(hero.x - (a + c) * 0.5, hero.z - (b + d) * 0.5)
      if (distance > 24) continue
      const span = len / 0.83,
        wait = 4.97,
        half = span + wait
      const sec = (world.time + 2.25 + i * 7.137) % (half * 2)
      const phase = sec % half
      const outward = sec < half
      const u = min(1, phase / span)
      const h = outward ? u : 1 - u
      const x = T.MathUtils.lerp(a, c, h),
        z = T.MathUtils.lerp(b, d, h)
      if (hypot(hero.x - x, hero.z - z) > 22) continue
      const key = i === 3 ? 'white' : i === 2 || i === 4 || (i > 4 && i % 3 === 0) ? 'doe' : 'stag'
      targets.push({
        key,
        distance: hypot(hero.x - x, hero.z - z),
        i,
        x,
        z,
        a,
        b,
        c,
        d,
        phase,
        half,
        span,
        outward,
      })
    }
    targets.sort((a, b) => a.distance - b.distance)
    for (const { key, i, x, z, a, b, c, d, phase, half, span, outward } of targets) {
      if (herd.get(key)?.mesh.visible) continue
      if (!herd.has(key)) {
        const actor = hart(key !== 'doe', key === 'white')
        scene.add(actor.mesh)
        herd.set(key, actor)
      }
      const deer = herd.get(key)
      deer.mesh.visible = true
      deer.mesh.position.set(x, height(x, z), z)
      const turn = smooth(phase, half - 1.42, half)
      deer.mesh.rotation.y = atan2(c - a, d - b) + (outward ? turn : 1 + turn) * PI
      const stride = smooth(phase, 0, 0.41) * (1 - smooth(phase, span - 0.48, span))
      let alert = smooth(turn, 0, 0.2)
      for (const p of Object.values(world.players)) {
        alert = max(alert, 1 - smooth(hypot(p.x - x, p.z - z), 3.7, 5.6))
      }
      deer.pose(t + i, stride, phase * tau * 0.91, alert, hero, camera?.position)
    }
    if (air.kind === 'storm') return
    const ix = Math.round((hero.x - 33) / 92),
      iz = Math.round((hero.z - 46) / 92)
    let used = 0
    for (const f of flights(ix, iz, world.time)) {
      const d = hypot(hero.x - f.x, hero.z - f.z)
      if (d >= 52) continue
      if (used === ravens.length) {
        const extra = raven()
        ravens.push(extra)
        scene.add(extra.mesh)
      }
      const bird = ravens[used++]
      // Look ahead over slopes, smoothing the climb across ridgelines.
      const dx = sin(f.yaw) * 6,
        dz = cos(f.yaw) * 6
      const base = height(f.x, f.z)
      const grade = 0.25 * (height(f.x + dx, f.z + dz) + height(f.x - dx, f.z - dz)) + 0.5 * base
      bird.mesh.position.set(f.x, max(base + 4.5, grade + f.lift), f.z)
      bird.mesh.rotation.set(f.pitch, f.yaw, f.bank, 'YXZ')
      bird.mesh.scale.setScalar(1 - smooth(d, 38, 52))
      bird.mesh.visible = true
      bird.pose(t, f.phase)
    }
  }
}
