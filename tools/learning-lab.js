import * as T from 'three'
import { createWorld, join, step } from '../src/core/sim.js'
import { walkGuide, followGuide } from '../src/world/paths.js'
import { height, walkable } from '../src/world/land.js'
import { relative } from '../src/render/camera.js'
import { DHORAM, stormSpans, flashTimes, exposed } from '../src/expeditions/dhoram/dhoram-plan.js'
import { deckHalfLength, deckHalfWidth } from '../src/expeditions/dhoram/dhoram-obstacles.js'

const el = (id) => document.getElementById(id)
const origin = { x: DHORAM, z: stormSpans[0] }
const hit = flashTimes[0]
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(43, 1, 0.1, 150)
const renderer = new T.WebGLRenderer({ antialias: true })
const stage = el('stage')
stage.append(renderer.domElement)
renderer.domElement.setAttribute('aria-label', 'Movable view of the south bridge, mage and strike zone')
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
renderer.setClearColor(0x0b141a)
scene.add(new T.HemisphereLight(0xfff9f2, 0x88afba, 1.9))
const sun = new T.DirectionalLight(0xffedcd, 2)
sun.position.set(-5, 9, 6)
scene.add(sun)
function mesh(geometry, color, x, y, z) {
  const object = new T.Mesh(geometry, new T.MeshStandardMaterial({ color }))
  object.position.set(x, y, z)
  scene.add(object)
  return object
}
// The simulation stays at world coordinates. Draw near the origin in local metres.
const baseY = height(origin.x, origin.z)
const colors = [0x213a43, 0x984938, 0x29716a]
const blocks = new T.InstancedMesh(
  new T.BoxGeometry(0.971, 0.55, 0.971),
  new T.MeshStandardMaterial(),
  Math.ceil(2 * deckHalfWidth) * 2 * deckHalfLength,
)
const matrix = new T.Matrix4()
let n = 0
for (let u = -Math.floor(deckHalfWidth); u < Math.floor(deckHalfWidth); u++) {
  for (let v = -deckHalfLength; v < deckHalfLength; v++) {
    const x = origin.x + u + 0.5,
      z = origin.z + v + 0.5
    if (!walkable(x, z)) continue
    blocks.setMatrixAt(n, matrix.makeTranslation(u + 0.5, height(x, z) - baseY - 0.275, v + 0.5))
    blocks.setColorAt(n++, new T.Color(colors[exposed({ x, z }, 0) ? 1 : Math.abs(v + 0.5) <= 15 ? 2 : 0]))
  }
}
blocks.count = n
scene.add(blocks)
const mage = mesh(new T.CapsuleGeometry(0.3, 1.15), 0xffcf72, 0, 0, 0)
const ring = mesh(new T.TorusGeometry(0.74, 0.04, 8, 48), 0xffcd6a, 0, 0, 0)
ring.rotation.x = Math.PI / 2
const forward = new T.ArrowHelper(new T.Vector3(0, 0, -1), new T.Vector3(), 3.4, 0xffcf72, 0.85, 0.66)
scene.add(forward)
let w, p, route, running, lastMove, input, trace
const keys = new Set()
const dt = 0.05
const angle = () => (Number(el('yaw').value) * Math.PI) / 180
const pair = (x, z) => x.toFixed(2) + ' / ' + z.toFixed(2)
function show() {
  const localX = p.x - origin.x,
    localZ = p.z - origin.z,
    y = height(p.x, p.z)
  const yaw = angle(),
    tilt = (Number(el('tilt').value) * Math.PI) / 180
  const distance = Math.max(24, 27 / camera.aspect)
  camera.position.set(
    -Math.sin(yaw) * Math.cos(tilt) * distance,
    Math.sin(tilt) * distance,
    Math.cos(yaw) * Math.cos(tilt) * distance,
  )
  camera.lookAt(0, 0, 0)
  mage.position.set(localX, y - baseY + 0.88, localZ)
  ring.position.set(localX, y - baseY + 0.085, localZ)
  forward.position.copy(ring.position)
  forward.setDirection(new T.Vector3(Math.sin(yaw), 0, -Math.cos(yaw)))
  renderer.render(scene, camera)
  const left = hit - w.time
  const status =
    (exposed(p, 0) ? 'Exposed' : 'Sheltered') +
    ' · ' +
    (left > 1e-6 ? 'Strike in ' + left.toFixed(2) + ' s' : 'Strike passed')
  for (const [id, value] of Object.entries({
    status,
    trace,
    angle: el('yaw').value + '°',
    pitch: el('tilt').value + '°',
    time: w.time.toFixed(2) + ' s',
    hp: p.hp + ' / ' + p.maxHp,
    world: pair(p.x, p.z),
    local: pair(localX, localZ),
    ground: y.toFixed(2) + ' m',
    input: pair(input.x, input.z),
    distance: lastMove.toFixed(3) + ' m',
    steps: route?.steps.length ?? 0,
    play: running ? 'Pause' : left <= 1e-6 ? 'Run again' : 'Run clock',
  }))
    el(id).textContent = value
}
function reset() {
  w = createWorld()
  p = join(w, 'me', 'Rune')
  Object.assign(p, origin)
  w.time = hit - 2
  w.dhoram.renew = [900, 900, 900]
  running = false
  route = null
  input = { x: 0, z: 0 }
  lastMove = 0
  trace = 'A 50 ms tick is split into two 25 ms substeps. Watch X reach 5205 before the clock reaches 72.'
  show()
}
function tick() {
  if (w.time >= hit - 1e-6) reset()
  const { x, z, hp } = p
  const pressed = (key) => Number(keys.has('Arrow' + key))
  if (keys.size) route = null
  const steer = followGuide(p, route, w.time * 1000)
  if (!steer) route = null
  input = steer ?? relative(pressed('Right') - pressed('Left'), pressed('Down') - pressed('Up'), angle())
  step(w, { me: input }, dt)
  lastMove = Math.hypot(p.x - x, p.z - z)
  if (w.time >= hit - 1e-6) {
    running = false
    trace =
      p.hp < hp
        ? 'Lightning hit. Lost ' + (hp - p.hp) + ' HP. Compare the next run from the green tiles.'
        : 'No damage. The mage was outside the strike when the clock crossed 72.'
  }
  show()
}
let previous = 0,
  remainder = 0
function animate(now) {
  if (!running) return
  remainder += Math.min(0.2, (now - previous) / 1000)
  previous = now
  while (running && remainder >= dt) {
    remainder -= dt
    tick()
  }
  if (running) requestAnimationFrame(animate)
}
function run() {
  if (running) return
  if (w.time >= hit - 1e-6) reset()
  running = true
  previous = performance.now()
  remainder = 0
  show()
  requestAnimationFrame(animate)
}
el('play').onclick = () => {
  if (running) {
    running = false
    show()
  } else run()
}
el('tick').onclick = () => {
  running = false
  tick()
}
el('safe').onclick = () => {
  if (w.time >= hit - 1e-6) reset()
  route = walkGuide(p, { x: origin.x + 6, z: origin.z }, 0.15, 'Covered walk')
  run()
}
el('reset').onclick = reset
el('yaw').oninput = el('tilt').oninput = show
window.addEventListener('keydown', (e) => {
  if (e.key.startsWith('Arrow') && e.target.tagName !== 'INPUT') {
    e.preventDefault()
    keys.add(e.key)
    if (!e.repeat) run()
  }
})
window.addEventListener('keyup', (e) => keys.delete(e.key))
window.addEventListener('blur', () => {
  keys.clear()
  running = false
  show()
})
new ResizeObserver(() => {
  camera.aspect = stage.clientWidth / stage.clientHeight
  camera.updateProjectionMatrix()
  renderer.setSize(stage.clientWidth, stage.clientHeight, false)
  show()
}).observe(stage)
reset()
