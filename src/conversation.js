import * as T from 'three'
import { createActor, npcEyes } from './actors.js'

// The conversation uses the actual character rig, with separate key and rim
// lights to keep a face readable in all six interiors and at midnight.
// Keep one portrait canvas through panel repaints and let the world run
// independently (including when a solo campaign has paused).
export function conversation() {
  let renderer,
    actor,
    display,
    started,
    kind,
    now = 0
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(26, 456 / 512, 0.2, 9)

  const key = new T.DirectionalLight(0xffdfb8, 2.47)
  key.position.set(1.7, 2.8, 2.5)
  const fill = new T.HemisphereLight(0xc9dcec, 0xe78052, 1.25)
  const edge = new T.DirectionalLight(0x9fe5ff, 3.8)
  edge.position.set(-2.2, 1.3, -1.7)
  const candle = new T.PointLight(0xff9d55, 1.4, 4)
  candle.position.set(-1.3, 1.35, 1.15)
  scene.add(key, fill, edge, candle)
  function show(canvas, id, gear) {
    display = gear
    started = performance.now()
    if (!canvas) return
    if (!renderer) {
      renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
      renderer.setSize(456, 512, false)
      renderer.toneMapping = T.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.14
    } else if (canvas !== renderer.domElement) {
      renderer.domElement.ariaLabel = canvas.ariaLabel || id
      canvas.replaceWith(renderer.domElement)
    }
    if (id !== kind) {
      if (actor) {
        scene.remove(actor.root)
        actor.dispose()
      }
      kind = id
      actor = createActor(id)
      const eyes = id === 'mage' ? 1.45 : npcEyes(id)
      camera.position.set(0.12, eyes, 2.53)
      camera.lookAt(0, eyes - 0.105, 0)
      scene.add(actor.root)
    }
    const portrait = gear?.framing === 'face'
    key.position.set(...(portrait ? [2.4, 2.1, 1.48] : [1.7, 2.8, 2.5]))
    key.intensity = portrait ? 3.6 : 2.47
    fill.intensity = portrait ? 0.51 : 1.25
    edge.intensity = portrait ? 5.7 : 3.8
    renderer.toneMappingExposure = portrait ? 1.02 : 1.14
    if (id === 'mage') {
      if (portrait) {
        const height = gear.appearance === 'woman' ? 1.755 : 1.798
        camera.position.set(0, height + 0.19, 2.13)
        camera.lookAt(0, height, 0)
      } else {
        camera.position.set(0.13, 1.52, 5.84)
        camera.lookAt(0, 1.16, 0)
      }
    }
    now = 0
  }
  function update(ms) {
    if (!renderer?.domElement.isConnected || ms - now < 33) return
    const dt = now ? Math.min(0.08, (ms - now) / 1000) : 1 / 30
    now = ms
    const t = ms * 0.001
    actor.root.rotation.y = 0.17 + Math.sin(t * 0.86) * 0.037
    candle.intensity =
      (display?.framing === 'face' ? 0.58 : 1.16) + 0.124 * Math.sin(10.73 * t) + 0.18 * Math.cos(3.43 * t)
    if (display) actor.root.rotation.y = display.yaw ?? 2.84 + Math.sin((ms - started) * 0.0004) * 3.1
    actor.animate(
      t,
      dt,
      display
        ? {
            school: display.school,
            weapon: display.weapon,
            armor: display.armor,
            appearance: display.appearance,
            portrait: true,
          }
        : { talking: true, gaze: -0.105 },
    )
    renderer.render(scene, camera)
  }
  return { show, update }
}
