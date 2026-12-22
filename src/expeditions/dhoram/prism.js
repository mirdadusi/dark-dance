import { AnimationMixer } from 'three'
import { bells, dhoramCenters } from './dhoram-plan.js'
import { dhoramHeight } from './dhoram-terrain.js'

// One reviewed, self-contained rigid model. No decoder or loader before the
// first visit. The quest, targeting and collision never wait for the metalwork.
async function loadPrism() {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
  const url = new URL('./prism-collar.glb', import.meta.url)
  return new GLTFLoader().loadAsync(url.href)
}

export function stationOffset() {
  const p = bells[1]
  return [p.x - dhoramCenters[p.zone], dhoramHeight(p.x, p.z) + 1.62, p.z]
}

export function prismSource(load = loadPrism, clock = () => performance.now()) {
  let asset, pending, retryAt = 0
  function prepare() {
    if (asset || clock() < retryAt) return
    pending ??= load().then(({ scene, animations }) => {
      const collar = scene.getObjectByName('PrismCollar')
      const clip = animations.find(c => c.name === 'PrismTilt')
      if (!collar || !clip?.duration) throw Error('Missing prism motion')
      const mixer = new AnimationMixer(scene)
      const action = mixer.clipAction(clip).play()
      asset = { collar, mixer, action, duration: clip.duration }
    }).catch(() => {
      // The stone and luminous crystal remain playable even if the request fails.
      pending = null
      retryAt = clock() + 30000
    })
    return pending
  }
  return {
    prepare,
    get() {
      if (!asset) prepare()
      return asset
    },
  }
}

// A fixed-size page cache owns the three materials, geometry and sampler.
// Only the live frame may attach a clone. A late response cannot resurrect
// an old character or attach a prop to a discarded room.
const source = prismSource()
export function prismMount(model = source, scale = 1, offset = [0, 0, 0]) {
  let instance
  return {
    update(parent, seconds) {
      if (!parent) {
        instance?.removeFromParent()
        instance = null
        return null
      }
      const cached = model.get()
      if (!cached) return null
      if (!instance) {
        instance = cached.collar.clone()
        instance.position.fromArray(offset)
        instance.scale.setScalar(scale)
      }
      if (instance.parent !== parent) parent.add(instance)
      cached.action.time = seconds % cached.duration
      cached.mixer.update(0)
      instance.quaternion.copy(cached.collar.quaternion)
      return instance
    },
  }
}
