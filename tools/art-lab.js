import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createActor } from '../src/render/actors/actors.js'
import { prepareVisages } from '../src/render/actors/visages.js'

const el = (id) => document.getElementById(id)
const stage = el('stage')
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
renderer.setPixelRatio(Math.min(2, devicePixelRatio))
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.domElement.setAttribute('aria-label', 'Orbit view of the mage and imported scene')
stage.append(renderer.domElement)

const scene = new T.Scene()
const camera = new T.PerspectiveCamera(36, 1, 0.01, 500)
const orbit = new OrbitControls(camera, renderer.domElement)
const render = () => renderer.render(scene, camera)
orbit.addEventListener('change', render)
const key = new T.DirectionalLight(0xffe6c8, 3)
key.position.set(3, 5, 4)
const rim = new T.DirectionalLight(0xbde8ff, 3)
rim.position.set(-4, 3, -4)
const grid = new T.GridHelper(40, 40, 0xb79e73, 0x47575c)
grid.position.y = -0.003
scene.add(grid, key, rim, new T.HemisphereLight(0xfff8ec, 0xb4c5cf, 1.6))

const mage = createActor('mage').root
scene.add(mage)
const reference = measure(mage)
const { box: mageBox, size: mageSize } = reference
let current

// Translate the comparison stands only. Preserve authored scale, pivots and root motion.
function frame() {
  const size = current?.size ?? new T.Vector3()
  const gap = current ? 0.5 : 0
  const height = Math.max(size.y, mageSize.y)
  const width = mageSize.x + size.x + gap
  const depth = Math.max(size.z, mageSize.z)
  mageBox.getCenter(mage.position).negate()
  mage.position.y = -mageBox.min.y
  mage.position.x -= (gap + size.x) / 2
  if (current) {
    const { box, stand } = current
    box.getCenter(stand.position).negate()
    stand.position.y = -box.min.y
    stand.position.x += (gap + mageSize.x) / 2
  }
  const span = Math.max(height + depth * 0.15, width / camera.aspect)
  const distance = depth / 2 + (0.62 * span) / Math.tan(T.MathUtils.degToRad(camera.fov / 2))
  camera.far = Math.max(500, distance * 10)
  camera.updateProjectionMatrix()
  orbit.target.set(0, height / 2, 0)
  camera.position.set(0, height / 2 + distance * 0.14, distance)
  orbit.update()
  render()
}

new ResizeObserver(() => {
  camera.aspect = stage.clientWidth / stage.clientHeight
  renderer.setSize(stage.clientWidth, stage.clientHeight, false)
  frame()
}).observe(stage)
el('frame').onclick = frame
prepareVisages().then(render)

// GLTFLoader can recover from a missing texture. Reject external references before
// parsing as well, so the preview never silently accepts an incomplete file.
const manager = new T.LoadingManager()
manager.setURLModifier((url) => {
  if (/^(blob|data):/i.test(url)) return url
  throw Error('External files are blocked. Embed all resources in the GLB.')
})
const loader = new GLTFLoader(manager)

async function readGLB(file) {
  if (file.size > 32 * 1024 ** 2) throw Error('File exceeds the 32 MiB limit.')
  const bytes = await file.arrayBuffer()
  const view = new DataView(bytes)
  const word = (offset) => view.getUint32(offset, true)
  if (
    !/\.glb$/i.test(file.name) || bytes.byteLength < 20 || word(0) !== 0x46546c67 ||
    word(4) !== 2 || word(8) !== bytes.byteLength || word(16) !== 0x4e4f534a
  ) throw Error('Choose a valid binary glTF 2.0 file (.glb).')
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, word(12))))
  for (const resource of [...(json.buffers ?? []), ...(json.images ?? [])]) {
    if (resource.uri != null && !/^data:/i.test(resource.uri))
      throw Error('External files are blocked. Embed all resources in the GLB.')
  }
  if (json.extensionsUsed?.some((name) => /draco|meshopt|basisu/i.test(name)))
    throw Error('Export without Draco, Meshopt or KTX2 compression.')
  if (json.nodes?.length > 10000 || json.accessors?.some((a) => a.count > 6000000))
    throw Error('Scene is too complex. Export a smaller selection.')
  return loader.parseAsync(bytes, '')
}

function measure(root) {
  let triangles = 0, draws = 0
  root.traverseVisible((object) => {
    if (!object.isMesh) return
    const geometry = object.geometry
    const count = geometry.index?.count ?? geometry.attributes.position.count
    triangles += Math.floor(count / 3) * (object.isInstancedMesh ? object.count : 1)
    draws += Array.isArray(object.material) ? geometry.groups.length : 1
  })
  const box = new T.Box3().setFromObject(root, true)
  const size = box.getSize(new T.Vector3())
  if (!triangles || box.isEmpty() || !Number.isFinite(size.length()) || !size.length())
    throw Error('The default scene needs a visible mesh with valid dimensions.')
  return { box, size, triangles, draws }
}

function inspect(gltf) {
  gltf.scene.traverse((object) => {
    if (object.isLight) object.visible = false
  })
  const stand = new T.Group()
  stand.add(gltf.scene)
  const clips = gltf.animations.filter((clip) => Number.isFinite(clip.duration) && clip.duration > 0)
  return { ...measure(gltf.scene), gltf, stand, clips, mixer: new T.AnimationMixer(gltf.scene) }
}

function dispose(gltf) {
  const resources = new Set()
  for (const root of gltf.scenes) root.traverse((node) => {
    if (node.isInstancedMesh) resources.add(node)
    if (node.geometry) resources.add(node.geometry)
    if (node.skeleton) resources.add(node.skeleton)
    for (const material of [node.material].flat()) {
      if (!material) continue
      resources.add(material)
      for (const value of Object.values(material)) if (value?.isTexture) resources.add(value)
    }
  })
  for (const resource of resources) {
    resource.dispose()
    if (resource.isTexture) resource.image?.close?.()
  }
}

const clip = el('clip')
const timeline = el('timeline')
const play = el('play')
let action, request, started
function pause() {
  cancelAnimationFrame(request)
  request = undefined
  play.textContent = 'Play'
}

// Drive both playback and manual inspection with the same absolute clip time.
// Sampling at duration must show the final pose, not loop to the first frame.
function sample(seconds) {
  timeline.value = seconds
  el('time').textContent = seconds.toFixed(2) + ' / ' + Number(timeline.max).toFixed(2) + ' s'
  if (action) {
    action.time = seconds
    current.mixer.update(0)
    render()
  }
}

function selectClip() {
  pause()
  action?.stop()
  const animation = current?.clips[clip.selectedIndex]
  action = animation ? current.mixer.clipAction(animation).play() : undefined
  timeline.max = animation?.duration ?? 0
  play.disabled = timeline.disabled = clip.disabled = !action
  sample(0)
}

function tick(now) {
  sample((Math.max(0, now - started) / 1000) % Number(timeline.max))
  request = requestAnimationFrame(tick)
}
play.onclick = () => {
  if (request !== undefined) return pause()
  started = performance.now() - timeline.valueAsNumber * 1000
  play.textContent = 'Pause'
  request = requestAnimationFrame(tick)
}
clip.onchange = selectClip
timeline.oninput = () => {
  pause()
  sample(timeline.valueAsNumber)
}

// The same dimensions and keys as the Blender exercise. Serialize the part alone
// so the example goes through exactly the same loader as a local file.
async function prismCollar() {
  const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js')
  const collar = new T.Mesh(
    new T.TorusGeometry(0.65, 0.035, 8, 32).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: 0xb7764a, metalness: 0.8, roughness: 0.45 }),
  )
  collar.name = 'PrismCollar'
  const axis = new T.Vector3(1, 0, 0)
  const keys = [0, 10, 0, -10, 0].flatMap(degrees =>
    new T.Quaternion().setFromAxisAngle(axis, T.MathUtils.degToRad(degrees)).toArray(),
  )
  const track = new T.QuaternionKeyframeTrack('PrismCollar.quaternion', [0, 0.5, 1, 1.5, 2], keys)
  const animations = [new T.AnimationClip('PrismTilt', 2, [track])]
  try {
    const bytes = await new GLTFExporter().parseAsync(collar, { binary: true, animations })
    return new File([bytes], 'prism.glb', { type: 'model/gltf-binary' })
  } finally {
    collar.geometry.dispose()
    collar.material.dispose()
  }
}

function show(next, name) {
  const link = el('download')
  if (link.hasAttribute('href')) URL.revokeObjectURL(link.href)
  link.removeAttribute('href')
  link.hidden = true
  if (current) {
    pause()
    action = undefined
    current.mixer.stopAllAction()
    current.mixer.uncacheRoot(current.gltf.scene)
    scene.remove(current.stand)
    dispose(current.gltf)
  }
  current = next
  if (next) scene.add(next.stand)
  el('fileName').textContent = name ?? 'Local preview'
  el('comparison').textContent = next ? '◆ Imported' : '1:1 scale'
  el('message').className = ''
  el('message').textContent = next ? 'Mage on the left · Import on the right' : 'Ready to compare with the mage.'
  const subject = next ?? reference
  el('subject').textContent = next ? 'Imported scene' : 'Reference mage'
  el('dimensions').textContent = subject.size.toArray().map((n) => n.toFixed(3)).join(' × ')
  for (const key of ['triangles', 'draws']) el(key).textContent = subject[key].toLocaleString('en')
  el('remove').disabled = !next
  clip.replaceChildren(new Option('No animation'))
  if (next?.clips.length) clip.replaceChildren(...next.clips.map((c, i) => new Option(c.name || 'Clip ' + (i + 1))))
  frame()
  selectClip()
}

const file = el('file')
el('open').onclick = () => file.click()
el('remove').onclick = () => show()
file.onchange = async () => {
  const chosen = file.files[0]
  file.value = ''
  if (chosen) load(chosen)
}
el('example').onclick = () => load(null)

async function load(file) {
  el('open').disabled = el('example').disabled = el('remove').disabled = true
  el('message').textContent = 'Reading local scene…'
  let gltf
  try {
    const chosen = file ?? await prismCollar()
    gltf = await readGLB(chosen)
    show(inspect(gltf), chosen.name)
    if (!file) {
      el('download').href = URL.createObjectURL(chosen)
      el('download').hidden = false
    }
  } catch (error) {
    if (gltf && gltf !== current?.gltf) dispose(gltf)
    el('message').className = 'error'
    el('message').textContent = error.message
  } finally {
    el('open').disabled = el('example').disabled = false
    el('remove').disabled = !current
  }
}
show()
el('open').disabled = el('example').disabled = false
