import * as T from 'three'
import { hueColors, spellColors, castLight } from './palette.js'
import { createActor, npcEyes } from './actors/actors.js'
import { reflectionProbe } from './probe.js'
import { inspectionGeometry } from './inspection.js'

// Keep the studio neutral for dye comparisons. Dawn lights the face from
// above the horizon, while the forge has a low fire and a skylight behind.
const lights = {
  studio: { key: 0xfff1de, at: [2.4, 2.83, 2.46], sky: 0xc3deff, rim: 0xa2d7ff, power: 3.03, fire: 0.24 },
  dawn: { key: 0xffc28e, at: [-3.1, 1.69, 1.94], sky: 0xb2caff, rim: 0xffdb9c, power: 3.94, fire: 0.2 },
  forge: { key: 0xff8a50, at: [2.1, -0.75, 1.45], sky: 0x7d9de8, rim: 0x8dd2ff, power: 2.94, fire: 2.38 },
}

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
  const flare = new T.PointLight(0xffffff, 0, 3)
  const candle = new T.PointLight(0xff9d55, 1.4, 4)
  candle.position.set(-1.3, 1.35, 1.15)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.bias = -0.00023
  key.shadow.normalBias = 0.0026
  key.shadow.radius = 3
  key.shadow.intensity = 0.78
  Object.assign(key.shadow.camera, { near: 0.2, far: 7, left: -1.55, right: 1.55, top: 1.55, bottom: -1.55 })
  key.shadow.camera.updateProjectionMatrix()
  scene.add(key, key.target, fill, edge, candle, flare)
  let fire = 1.16
  function show(canvas, id, gear) {
    flare.intensity = 0
    display = gear
    started = performance.now()
    if (!canvas) return
    if (!renderer) {
      renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
      if (renderer.extensions.has('EXT_color_buffer_float')) reflectionProbe(scene)
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = T.PCFShadowMap
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
      renderer.setSize(456, 512, false)
      renderer.toneMapping = T.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.14
    } else if (canvas !== renderer.domElement) {
      // A Codex or Atlas preview has no ID. A journal uses #speaker to
      // size the same WebGL surface inside its portrait, including on rotation.
      if (canvas.id) renderer.domElement.id = canvas.id
      else renderer.domElement.removeAttribute('id')
      renderer.domElement.ariaLabel = canvas.ariaLabel || id
      canvas.replaceWith(renderer.domElement)
    }
    const rig = gear?.rig
    const modelKey = rig ? id + ':' + (rig.variant ?? rig.abyss) : id
    if (modelKey !== kind) {
      if (actor) {
        scene.remove(actor.root)
        actor.dispose()
      }
      kind = modelKey
      actor =
        gear?.study && id !== 'mage'
          ? createActor(
              id,
              undefined,
              true,
              undefined,
              undefined,
              undefined,
              undefined,
              rig?.abyss,
              2,
              rig?.variant,
            )
          : createActor(id)
      const eyes = id === 'mage' ? 1.45 : npcEyes(id)
      camera.position.set(0.12, eyes, 2.53)
      camera.lookAt(0, eyes - 0.105, 0)
      scene.add(actor.root)
    }
    const light = lights[gear?.light] || lights.studio
    fire = light.fire
    const focus = gear?.framing === 'face'
    const radius = rig ? 3.3 : focus ? 0.65 : 1.55
    Object.assign(key.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius })
    key.shadow.camera.updateProjectionMatrix()
    key.shadow.radius = focus ? 5 : 3
    key.shadow.normalBias = focus ? 0.00096 : 0.0026
    key.target.position.y = gear?.dwarf ? (focus ? 1.5 : 1.12) : focus ? 1.933 : 1.26
    key.position.set(...light.at).add(key.target.position)
    key.color.setHex(light.key)
    key.intensity = light.power
    fill.color.setHex(light.sky)
    fill.intensity = focus ? 0.64 : 0.77
    edge.position.set(light.at[0] > 0 ? -2.2 : 2.2, 1.3, -1.7)
    edge.color.setHex(light.rim)
    edge.intensity = focus ? 3.94 : 3.03
    scene.environmentIntensity = gear?.light === 'forge' ? 0.16 : focus ? 0.19 : 0.28
    renderer.toneMappingExposure = 1.03
    camera.far = rig ? 24 : 11
    camera.zoom = 1
    camera.updateProjectionMatrix()
    if (rig) {
      const [y, z] = {
        vessa: [2.28, 12.6],
        cantor: [1.93, 12.5],
        hadrun: [1.48, 12.35],
        kiln: [2.4, 14.4],
        azra: [2.84, 15.4],
      }[rig.variant] ?? [1.97, 11.6]
      key.target.position.y = y
      key.position.set(...light.at).add(key.target.position)
      camera.position.set(0, y + 0.56, z)
      camera.lookAt(0, y, 0)
    } else if (gear?.study && gear.raised) {
      // The Tempest reach clears the head by a full staff length.
      const y = gear.dwarf ? 1.36 : 1.62
      camera.position.set(0, y + 0.2, gear.dwarf ? 7.24 : 8.12)
      camera.lookAt(0, y, 0)
    } else if (gear?.study && gear.dwarf) {
      camera.position.set(0, 1.25, 6.43)
      camera.lookAt(0, 1.045, 0)
    } else if (gear?.study) {
      const wide = id === 'wraith' || id === 'mage'
      camera.position.set(0, 1.46, wide || id === 'knight' ? 6.95 : 6.02)
      camera.lookAt(0, wide ? 1.28 : 1.12, 0)
    } else if (id === 'mage' && gear?.dwarf) {
      const armor = gear.framing === 'armor'
      const center = focus ? (gear.appearance === 'woman' ? 1.425 : 1.47) : armor ? 1.12 : 0.93
      camera.position.set(0, center + (focus ? 0.08 : 0.22), focus ? 1.67 : armor ? 2.98 : 5.85)
      camera.lookAt(0, center, 0)
    } else if (id === 'mage') {
      if (gear?.framing === 'face') {
        const crown = gear.armor >= 4
        const height = (gear.appearance === 'woman' ? 1.864 : 1.912) - (crown ? 0 : 0.04)
        camera.position.set(0, height + 0.095, crown ? 1.58 : 1.426)
        camera.lookAt(0, height, 0)
      } else if (gear?.framing === 'armor') {
        camera.position.set(0.06, 1.66, 2.93)
        camera.lookAt(0, 1.444, 0)
      } else {
        const tall = gear?.weapon >= 6
        camera.position.set(0.13, 1.52, tall ? 6.5 : 6.24)
        camera.lookAt(0, tall ? 1.254 : 1.16, 0)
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
    candle.intensity = fire * (1 + 0.11 * Math.sin(10.73 * t) + 0.15 * Math.cos(3.43 * t))
    const zoom = T.MathUtils.clamp(display?.zoom || 1, 1, 1.55)
    if (camera.zoom !== zoom) {
      camera.zoom = zoom
      camera.updateProjectionMatrix()
    }
    if (display) actor.root.rotation.y = display.yaw ?? 2.84 + Math.sin((ms - started) * 0.0004) * 3.1
    const [mesh] = actor.root.children
    const inspect = display?.framing === 'face' || display?.framing === 'armor'
    if (display?.study) {
      const pose = display.study(t, dt)
      actor.animate(display.study.time, dt * display.study.rate, pose)
      if (pose.spell != null) {
        actor.tip.getWorldPosition(flare.position)
        flare.color.set(hueColors[pose.hue] || spellColors[pose.spell])
        flare.intensity = 2.2 * castLight(pose.spell, pose.cast)
      }
      return renderer.render(scene, camera)
    }
    actor.animate(
      t,
      dt,
      display
        ? {
            school: display.school,
            weapon: display.weapon,
            armor: display.armor,
            forged: inspect ? { armor: display.forged?.armor } : display.forged,
            eirnQuest: inspect ? undefined : display.eirnQuest,
            sunMantle: !inspect && display.sunMantle,
            appearance: display.appearance,
            darkElf: display.darkElf,
            dwarf: display.dwarf,
            starMantle: !inspect && display.starMantle,
            portrait: true,
            faceCamera: display.framing === 'face',
          }
        : { talking: true, gaze: -0.105 },
    )
    if (!inspect) return renderer.render(scene, camera)
    const full = mesh.geometry
    mesh.geometry = inspectionGeometry(full, display.framing)
    actor.tip.visible = false
    try {
      renderer.render(scene, camera)
    } finally {
      mesh.geometry = full
      actor.tip.visible = true
    }
  }
  return { show, update }
}
