import { t as tr, message as systemText } from '../i18n/index.js'
import { expeditionCast } from './actors/expedition-cast.js'
import { orsavaArt } from '../expeditions/orsava/orsava-art.js'
import { othrysArt } from '../expeditions/othrys/othrys-art.js'
import { mirethArt } from '../expeditions/mireth/mireth-art.js'
import { avaraArt } from '../expeditions/avara/avara-art.js'
import { airLift } from '../expeditions/avara/avara-plan.js'
import { lethraArt } from '../expeditions/lethra/lethra-art.js'
import { prismMount } from '../expeditions/dhoram/prism.js'
import { dhoramArt } from '../expeditions/dhoram/dhoram-art.js'
import { selkaArt } from '../expeditions/selka/selka-art.js'
import { norrveilArt } from '../expeditions/norrveil/norrveil-art.js'
import { expeditionAt } from '../expeditions/regions.js'
import { eirnCoast } from '../expeditions/eirn/eirn-art.js'
import { castDuration } from '../core/spell-duration.js'
import { breakableArt } from './world/breakable-art.js'
import { rifts } from '../expeditions/rifts/rifts.js'
import { riftArt, riftEffects } from '../expeditions/rifts/rift-art.js'
import { prepareShadows } from './shadow-programs.js'
import { configureShadows, ensureShadowTarget } from './shadow-target.js'
import { yieldTurn, textureJobs, finishUploads, stagePrograms, previewPrograms, watchAssets } from './loading.js'
import { prepareVisages, uploadVisages } from './actors/visages.js'
import { present } from './presentation.js'
import { actorDestination } from './ground-sampling.js'
import { shadowClock, shadowSize, labelScale, lightBudget, lightingChanged, reducedActors, compactActors, initialZoom } from './frame-budget.js'
import { renderScale } from '../client/mobile-runtime.js'
import { vaultSigns } from '../expeditions/vaults/vault-signs.js'
import { floors, floorAt } from '../expeditions/abyss/abyss-plan.js'
import { directBoss, titleCard } from '../expeditions/abyss/abyss-film.js'
import { createWagon } from './world/wagon.js'
import { troves, caravan, hiddenDoors } from '../world/vigil.js'
import { ritualFX } from './spells/ritual-fx.js'
import { createSpray } from './spells/spray.js'
import { shockwave } from './spells/sorcery.js'
import { springs, shrines } from '../core/pilgrimage.js'
import { createGrotto } from './world/grotto.js'
import { CAVES, caveAt, fallAt, elders } from '../world/caverns.js'
import { conversation } from './conversation.js'
import { BUILDINGS } from '../world/houses.js'
import { speakers, speakerLabel, storyProps, storyMask, storyProgress } from '../world/stories.js'
import { streetPosition, streetPeople, passerby } from '../world/streets.js'
import { villagers, questLabel } from '../core/quests.js'
import { isFighter, opponent, siegeTarget } from '../core/siege.js'
import { turnTowards } from './motion/pose-transition.js'
import * as T from 'three'
import { hunts, ranks } from '../core/almanac.js'
import { scrolls } from '../core/rewards.js'
import { finishNow, runSlices } from './slices.js'
import { cinderRing } from './cinder-ring.js'
import { arenaZone } from '../world/arena.js'
import { boltHeight, liftAt, peak } from '../core/leap.js'
import { spellEffects, styleMissile } from './spells/spell-effects.js'
import { skyCycle } from './sky-cycle.js'
import { panorama } from './vista.js'
import { climate } from '../world/climate.js'
import { fauna } from './world/fauna.js'
import { film } from './motion/film.js'
import { atmosphere } from './weather.js'
import { prepareActor, dungeonColor, stageResident, fadedActorSample } from './actors/actors.js'
import { approachingActor } from './actors/approach.js'
import { elderPreview } from './actors/elder-preview.js'
import { VILLAGES, INTERIORS, entrance, interiorAt, buildingAt, bossPoint } from '../world/places.js'
import { hueColors, gearColors, castLight, spellColors } from './palette.js'
import { height, clearShot } from '../world/land.js'
import { waterLevel,selkaZone } from '../expeditions/selka/selka-plan.js'
import { riverPose } from './motion/river-motion.js'
import { riverLight } from './actors/river-finish.js'
import { cameraRig, terrainAim, companionFade, residentFade } from './camera.js'
import { lensClearance } from './lens-clearance.js'
import { createRealmAsync, halo, glowMap, glyph, surface, warmGround, startGround } from './realm.js'
export const assets = T.DefaultLoadingManager
export const observeImages = () => watchAssets(assets)
const { cos, sin, PI, random, hypot } = Math
const TAU = 2 * PI
const at = (x, z, h = 0) =>
  new T.Vector3(x, (interiorAt(x) < 0 ? Math.max(-0.43, height(x, z)) : height(x, z)) + h, z)
const circle = new T.RingGeometry(0.94, 1, 80).rotateX(-PI / 2)
const gem = new T.OctahedronGeometry(0.25)
function flat(geo, color, opacity = 1) {
  return new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      color,
      toneMapped: false,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
}
const cork = new T.CylinderGeometry(0.062, 0.066, 0.094, 8)
const flask = new T.LatheGeometry(
  [
    [0, -0.17],
    [0.13, -0.14],
    [0.18, -0.034],
    [0.15, 0.082],
    [0.067, 0.14],
    [0.072, 0.219],
    [0, 0.219],
  ].map(([x, y]) => new T.Vector2(x, y)),
  10,
)
const wrap = new T.CylinderGeometry(0.145, 0.145, 0.49, 9).rotateZ(-0.62)
const seal = new T.CylinderGeometry(0.158, 0.158, 0.108, 10).rotateZ(-0.62)
function dropMesh(slot, color) {
  if (slot !== 'potion' && slot !== 'scroll') return flat(gem, color)
  const potion = slot === 'potion'
  const obj = new T.Mesh(
    potion ? flask : wrap,
    new T.MeshStandardMaterial({
      color: potion ? 0xd31526 : 0xffdb9e,
      roughness: potion ? 0.18 : 0.72,
      emissive: potion ? 0xae0216 : 0x5b4123,
    }),
  )
  const band = new T.Mesh(potion ? cork : seal, new T.MeshBasicMaterial({ color: potion ? 0xf9d277 : color }))
  if (potion) band.position.y = 0.239
  obj.add(band)
  return obj
}
function destroy(scene, item) {
  scene.remove(item)
  item.traverse((o) => {
    o.material?.dispose()
    if (o.isInstancedMesh) o.dispose()
    if (o.userData.ownGeometry) o.geometry.dispose()
  })
}
function flashLine(points, color, width = 0.035) {
  const g = new T.TubeGeometry(new T.CatmullRomCurve3(points), points.length * 2, width, 5)
  const l = flat(g, color)
  l.userData.ownGeometry = true
  return l
}
const staffTint = new T.Color()

export async function createView(canvas, labels, settings) {
  const reduced = () => settings.mobile && settings.quality < 1
  const constrained = () => compactActors(settings)
  // WebGL fixes multisampling at context creation. Avoid extra color and
  // depth samples when entering on mobile Low or the adaptive default.
  const renderer = new T.WebGLRenderer({
    canvas, antialias: !settings.mobile || settings.quality > 1, powerPreference: 'high-performance',
  })
  // Count shadow and film passes with their world frame. Three otherwise
  // clears the counters before the last full-screen quad on desktop High.
  renderer.info.autoReset = false
  // Three's development diagnostics synchronize each program with the driver.
  if (import.meta.env?.PROD) renderer.debug.checkShaderErrors = false
  const uploads = textureJobs(renderer, reduced())
  startGround(settings)
  await yieldTurn()
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.13
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const lens = film(renderer, settings)
  const scene = new T.Scene()
  // The world root never moves. Avoid descending through every previously
  // visited (hidden) city and dungeon to refresh its matrices on each draw.
  scene.matrixWorldAutoUpdate = false
  function drawWorld(sample) {
    sample?.transforms()
    for (const root of scene.children) if (root.visible) root.updateMatrixWorld()
    ensureShadowTarget(renderer, moon)
    renderer.info.reset()
    if (!sample) return lens.render(scene, camera)
    sample.beginDraw(renderer.getContext())
    try {
      lens.render(scene, camera)
    } finally {
      sample.endDraw(renderer.info)
    }
  }
  const camera = new T.PerspectiveCamera(39, 1, 0.25, 92)
  const moon = new T.DirectionalLight(0xb9dbff, 2.7)
  const sky = new T.HemisphereLight(0xc2dcff, 0x664a41, 1.05)
  const staff = new T.PointLight(0x5dcdff, 6, 5)
  moon.castShadow = true
  const refreshShadow = shadowClock()
  const characterDepth = new Map()
  renderer.shadowMap.autoUpdate = false
  let shadowDirty = true
  Object.assign(moon.shadow.camera, { left: -22, right: 22, bottom: -22, top: 22, near: 0.5, far: 88 })
  moon.shadow.camera.updateProjectionMatrix()
  moon.shadow.bias = -0.00022
  moon.shadow.normalBias = 0.027
  moon.shadow.radius = 2
  scene.add(sky, moon, moon.target, staff)
  const sparks = Array.from({ length: lightBudget(settings).missiles }, () => new T.PointLight(0x87edff, 0, 8))
  scene.add(...sparks)
  scene.background = new T.Color(0x33485b)
  scene.fog = new T.Fog(0x42596b, 20, 45)
  const skyView = panorama(scene, moon, settings)
  const lightState = {}
  const arena = cinderRing(scene, camera)
  // Compile detached architecture against the live light set and colour
  // target while approaching the door, before the first indoor draw.
  await yieldTurn()
  let arrival = 0
  const warmPrograms = previewPrograms(renderer, group => lens.prepare(scene, camera, group))
  function warm(group, retained) {
    const session = arrival
    uploads.stage(group)
    return warmPrograms(group, () => session === arrival && (!retained || retained()))
  }
  const terrain = await createRealmAsync(scene, camera, skyView.uniforms, warm, settings)
  await yieldTurn()
  const grotto = createGrotto(scene, camera, warm)
  await yieldTurn()
  const wildlife = fauna(scene, camera)
  await yieldTurn()
  const wagon = createWagon(scene)
  const caches = troves.map(({ x, z }) => {
    const buried = new T.Group()
    const bronze = new T.MeshStandardMaterial({ color: 0xb48036, metalness: 0.65, roughness: 0.36 })
    const wood = new T.MeshStandardMaterial({ color: 0x49240e, roughness: 0.86 })
    const block = (mat, x, y, z, w, h, d) => {
      const part = new T.Mesh(new T.BoxGeometry(w, h, d), mat)
      part.position.set(x, y, z)
      part.castShadow = true
      buried.add(part)
    }
    block(wood, 0, 0.26, 0, 1.18, 0.48, 0.75)
    block(wood, 0, 0.65, 0, 1.19, 0.25, 0.76)
    for (const dx of [-0.47, 0.47]) block(bronze, dx, 0.42, 0, 0.087, 0.8, 0.785)
    block(bronze, 0, 0.54, 0.39, 0.17, 0.22, 0.07)
    block(bronze, 0, 0.52, 0, 1.21, 0.05, 0.79)
    const glint = halo(0xffcb55, 1.35)
    glint.position.set(0, 0.64, 0.41)
    buried.add(glint)
    const light = glyph(0xffc763, 1.88, 0.8)
    light.position.y = 0.056
    buried.add(light)
    scene.add(buried)
    buried.position.copy(at(x, z, 0.02))
    return { buried, light, glint }
  })
  const rig = cameraRig(lensClearance())
  let cinematic = false,
    tilt = 0
  const startingZoom = initialZoom(settings)
  let zoom = startingZoom,
    targetZoom = zoom,
    shake = 0,
    t = 0
  let panX = 0,
    panZ = 0
  let cx = 0,
    cz = 0,
    cy = 0.1
  const ctx = labels.getContext('2d')
  const actors = new Map(),
    loot = new Map(),
    shots = new Map(),
    numbers = [],
    effects = []
  const ray = new T.Raycaster(),
    aimPos = new T.Vector3()
  let portrait
  let lastWidth, lastHeight, lastDPR, lastQuality, lastShadow, lastScale, lastBuffer
  let lightingRevision = 0
  function resize(inSettings = false) {
    if (!innerWidth || !innerHeight) return
    if (lastWidth === innerWidth && lastHeight === innerHeight &&
        lastDPR === devicePixelRatio && lastQuality === settings.quality &&
        lastShadow === settings.shadow && lastScale === settings.resolution && lastBuffer === settings.bufferQuality) return
    const side = shadowSize(settings.quality, settings.mobile, settings.shadow)
    const relight = lightingChanged(lastQuality, renderer.shadowMap.enabled, settings.quality, !!side)
    lastWidth = innerWidth
    lastHeight = innerHeight
    lastDPR = devicePixelRatio
    lastQuality = settings.quality
    lastShadow = settings.shadow
    lastScale = settings.resolution
    lastBuffer = settings.bufferQuality
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    const ratio = renderScale(lastBuffer ?? settings.quality, innerWidth, innerHeight, devicePixelRatio, settings.mobile, lastScale)
    if (canvas.width !== Math.floor(innerWidth * ratio) || canvas.height !== Math.floor(innerHeight * ratio) ||
        renderer.getPixelRatio() !== ratio) renderer.setDrawingBufferSize(innerWidth, innerHeight, ratio)
    configureShadows(renderer, moon, side)
    portrait?.resizeShadows()
    if (!side && characterDepth.size) {
      for (const material of characterDepth.values()) material.dispose()
      characterDepth.clear()
    }
    shadowDirty = true
    lens.resize()
    if (relight) {
      const revision = ++lightingRevision, session = arrival
      if (inSettings) {
        // The current scene includes hidden city sectors. The waterfall
        // materials can still be detached. Never hold the menu or a draw
        // waiting for an optional driver task.
        const current = () => revision === lightingRevision && session === arrival
        warmPrograms(scene, current)
        for (const group of terrain.lightingSamples()) warmPrograms(group, current)
      }
    }
    const textScale = labelScale(innerWidth, innerHeight, devicePixelRatio, reduced())
    if (
      labels.width !== Math.floor(innerWidth * textScale) ||
      labels.height !== Math.floor(innerHeight * textScale)
    ) {
      labels.width = innerWidth * textScale
      labels.height = innerHeight * textScale
      ctx.setTransform(textScale, 0, 0, textScale, 0, 0)
    }
  }
  resize()
  await yieldTurn()
  let resizing = false
  window.addEventListener('resize', () => {
    if (resizing) return
    resizing = true
    requestAnimationFrame(() => { resizing = false; resize() })
  })
  function aim(mx, my) {
    ray.setFromCamera({ x: (mx * 2) / innerWidth - 1, y: 1 - (my * 2) / innerHeight }, camera)
    return terrainAim(ray.ray, height, { x: cx, z: cz, yaw: rig.yaw })
  }
  // Project the whole body into screen space. A ground ray alone passes
  // over distant feet, especially when looking up a slope or from the side.
  function target(mx, my, candidates, hero) {
    let pick,
      best = 1
    for (const p of candidates) {
      const actor = actors.get(p.id)
      if (!actor || p.hp <= 0 || !actor.seen) continue
      const here = actor.root.position
      const large = p.kind === 'warden'
      const [x0, y0] = project(aimPos.copy(here))
      aimPos.copy(here)
      aimPos.y += large ? 4.1 : 2.15
      const [x1, y1] = project(aimPos)
      if (!Number.isFinite(x0 + x1)) continue
      const dx = x1 - x0,
        dy = y1 - y0
      const u = T.MathUtils.clamp(((mx - x0) * dx + (my - y0) * dy) / (dx * dx + dy * dy || 1), 0, 1)
      const scale =
        innerHeight / (2 * Math.tan((camera.fov * PI) / 360) * Math.max(1, camera.position.distanceTo(here)))
      const radius = Math.max(13, scale * (large ? 1.14 : 0.76))
      const score = hypot(x0 + u * dx - mx, y0 + u * dy - my) / radius
      if (score < best && clearShot(hero, p)) {
        best = score
        pick = p
      }
    }
    return pick
  }
  function project(v) {
    v.project(camera)
    if (v.z < -1 || v.z > 1) return [-Infinity, -Infinity]
    return [((v.x + 1) * innerWidth) / 2, ((1 - v.y) * innerHeight) / 2]
  }
  function text(str, x, y, color, size = 14) {
    if (!Number.isFinite(x + y)) return
    ctx.font = '600 ' + size + 'px "Alegreya Sans", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillStyle = color
    ctx.shadowColor = '#030610'
    ctx.shadowBlur = 4
    ctx.fillText(str, x, y)
    ctx.shadowBlur = 0
  }
  const plates = []
  // Reserve each line before drawing. Stacks can share an exact world point,
  // and a boss may be standing on its minions' loot.
  function nameplate(str, x, y, color, size = 15) {
    if (x < 0 || x > innerWidth || y < 20 || y > innerHeight) return
    ctx.font = '600 ' + size + 'px "Alegreya Sans", sans-serif'
    const half = ctx.measureText(str).width / 2 + 6
    x = Math.max(half, Math.min(innerWidth - half, x))
    for (let i = 0; i < 9; i++) {
      const row = y - i * 20
      if (row < 20) return
      if (plates.some((p) => Math.abs(p.y - row) < 19 && Math.abs(p.x - x) < half + p.half + 1)) continue
      plates.push({ x, y: row, half })
      ctx.fillStyle = '#070b12c8'
      ctx.fillRect(x - half, row - 14, half * 2, 18)
      text(str, x, row, color, size)
      return
    }
  }
  // Crowded waystones can put 32 nameplates in a few square metres.
  // Reserve the local marker first, then prioritise downed and injured
  // allies. Healthy labels return as soon as the crowd spreads out.
  const companions = []
  function companionLabels(marker, player) {
    if (!companions.length) return
    let nearby = 0
    for (const { p } of companions) {
      if (hypot(p.x - player.x, p.z - player.z) < 5.5 && ++nearby > 3) break
    }
    const dense = nearby > 3
    if (dense && marker && player.hp > 0) {
      aimPos.copy(marker.root.position).y += 2.77
      const [x, y] = project(aimPos)
      plates.push({ x, y, half: 16 })
      ctx.save()
      ctx.shadowColor = '#080c11'
      ctx.shadowBlur = 6
      ctx.beginPath()
      ctx.moveTo(x, y + 3)
      ctx.lineTo(x - 8, y - 9)
      ctx.lineTo(x, y - 6)
      ctx.lineTo(x + 8, y - 9)
      ctx.closePath()
      ctx.fillStyle = '#ffda7c'
      ctx.fill()
      ctx.strokeStyle = '#65401c'
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.restore()
    }
    companions.sort((a, b) => a.priority - b.priority)
    for (const { p, x, y, clan, rival, aimed } of companions) {
      const down = p.hp <= 0
      const baseline = down ? y : y - 7
      if (x < 0 || x > innerWidth || baseline < 20 || baseline > innerHeight) continue
      const color = rival ? '#ff8a7d' : '#ffefcc'
      if (down) {
        const status =
          p.respawn > 0
            ? tr('status.returns',{seconds:Math.ceil(p.respawn)})
            : p.rescue
            ? tr('status.reviving',{progress:Math.min(100, Math.round(p.rescue * 40))})
            : tr('status.revive')
        nameplate(p.name + ' · ' + status, x, y, color, 15)
        continue
      }
      const label = p.name + ' · ' + p.level
      if (dense && !aimed && !rival && p.hp >= p.maxHp) {
        ctx.font = '600 14px "Alegreya Sans", sans-serif'
        const half = Math.max(36, ctx.measureText(label).width * 0.5 + 6)
        if (plates.some((q) => Math.abs(q.x - x) < q.half + half && Math.abs(q.y - y + 8) < 26))
          continue
      }
      const before = plates.length
      nameplate(label, x, y - 7, color, 14)
      if (plates.length === before) continue
      const placed = plates[before]
      ctx.fillStyle = '#080604e6'
      ctx.fillRect(placed.x - 34, placed.y + 4, 68, 6)
      ctx.fillStyle = p.frozen ? '#65dcff' : rival ? '#d34234' : '#47ead5'
      ctx.fillRect(placed.x - 32, placed.y + 5, (64 * p.hp) / p.maxHp, 3)
      if (clan && (!dense || aimed)) nameplate(clan.name, placed.x, placed.y - 20, clan.color, 14)
    }
  }

  function effect(obj, where, life, animate) {
    scene.add(obj)
    obj.position.copy(where)
    effects.push({ obj, start: t, life, animate })
    return obj
  }
  const spray = createSpray(effect, glowMap, random)
  function pulse(pos, color, r) {
    effect(halo(color, r * 2), pos, 0.39, (o, f) => {
      o.material.opacity = (1 - f) ** 2
    })
    effect(flat(circle, color), pos, 0.56, (o, f) => {
      o.scale.setScalar(r * (1 - (1 - f) ** 3))
      o.material.opacity = (1 - f) * 0.94
    })
    effect(glyph(color, 2 * r), pos, 0.72, (o, f) => {
      o.rotation.y = f * 0.52
      o.material.opacity = 1 - f
    })
    spray(pos, color, 90, r, 0.8)
  }
  const styles = spellEffects(effect, settings)
  const rubble = breakableArt(scene, spray, surface)
  const breaches = riftArt(scene, camera, settings)
  const surge = riftEffects({ at, pulse, spray, effect, flat, halo, glyph })
  const ritual = ritualFX({ effect, flashLine, flat, pulse, spray, at, halo })
  function respond(e, me) {
    const { id, x, z, type } = e,
      a = actors.get(id)
    const ground = at(x, z, 0.17),
      mid = at(x, z, 1.12)
    if (type === 'shatter') {
      rubble.hit(e)
      if (id === me && e.mana >= 1)
        numbers.push({ p: mid, str: '+' + Math.floor(e.mana) + ' mana', color: '#78f6ff', start: t })
      return
    }
    if (type === 'ward' || type === 'parry' || type === 'riposte') return styles.duel(type, a, mid, e.yaw)
    if (type === 'rift' || type === 'weave') return surge(e)
    if (['signature', 'chain', 'meteor'].includes(type)) return ritual(e, a, t)
    const tint = hueColors[e.hue]
    if (type === 'travel' || type === 'claim' || type === 'dungeon' || type === 'wing') {
      const color = scrolls[e.scroll]?.color ?? (type === 'travel' ? 0x81d0fa : 0xffc15d)
      pulse(ground, color, 2.4)
      spray(mid, color, 48, 2.1, 1.08)
      if (e.scroll != null) styles.portal(ground, color)
    }
    if (type === 'hunt' || type === 'hunted') {
      const color = hunts[e.hunt].color
      styles.portal(ground, color)
      pulse(ground, color, 3.8)
    }
    if (type === 'xp' && id === me) {
      const last = numbers.find((n) => n.xp && t - n.start < 0.29)
      if (last) {
        last.xp += e.value
        last.start = t
      } else numbers.push({ p: at(x, z, 2.55), color: '#95f2ef', xp: e.value, start: t })
    }
    if (type === 'gold' && id === me) {
      // An area spell can defeat a whole pack on one frame. Show one sum.
      const last = numbers.find((n) => n.gold && t - n.start < 0.29)
      if (last) {
        last.gold += e.value
        last.start = t
      } else numbers.push({ p: at(x, z, 2.55), color: '#ffdc80', gold: e.value, start: t })
    }
    if (type === 'cast') {
      if (a) {
        // Continue a predicted wind-up only on confirmation. Damage,
        // sound, particles and projectiles still originate in this event.
        a.cast = t - openingTime(e.spell, e.anticipatedAt)
        a.spell = e.spell
        a.windup = castDuration(e.spell)
        a.facing = e.yaw
      }
      // A spell starts at the current staff tip while the caster turns.
      const where = a ? a.tip.getWorldPosition(new T.Vector3()) : mid
      const color = tint || spellColors[e.spell]
      if (e.rune === 1) {
        // A charged rune burns a seal into the ground under its caster.
        effect(glyph(color, 3.8, 0.72), ground, 0.48, (o, f) => {
          o.rotation.y = -0.64 * f
          o.material.opacity = 0.8 * (1 - f)
        })
      } else if (e.rune === 2) {
        // Paired streaks spin out of a hasted cast.
        for (const sign of [-1, 1]) {
          const path = Array.from({ length: 16 }, (_, i) => {
            const r = 0.49 + i * 0.056
            return new T.Vector3(sign * r * cos(i * 0.22), 0.2 + i * 0.064, sign * r * sin(i * 0.22))
          })
          effect(flashLine(path, color, 0.027), ground, 0.29, (o, f) => {
            o.rotation.y = f * 3.4
            o.material.opacity = 1 - f
          })
        }
      }
      if (a && e.spell !== 3 && settings.quality >= 1) styles.sweep(a, color, a.windup)
      styles.cast(e.style, where, color)
      effect(halo(color, 3.7), where, 0.34, (o, f) => {
        o.material.opacity = 1 - f
      })
      spray(where, color, 12, 1, 0.3)
    }
    if (type === 'attack' && a) {
      a.cast = t
      a.windup = e.delay
      a.facing = Math.atan2(e.tx - e.x, e.tz - e.z)
      if (settings.quality >= 1 && (a.kind === 'knight' || a.kind === 'warden'))
        styles.sweep(a, a.aura?.material.color || 0xff9629, e.delay + 0.22)
    }
    if (type === 'hit' || type === 'potion') {
      const color = type === 'potion' ? 0x71ffa1 : id === me ? 0xff5422 : 0xffcb78
      if (a && type === 'hit') {
        a.hit = t
        const source = actors.get(e.source)?.root.position
        a.hitAngle = source ? Math.atan2(source.x - x, source.z - z) - a.root.rotation.y : 0
      }
      spray(mid, color, 13, 0.91, 0.39)
      numbers.push({
        p: at(x, z, 2.4),
        color: '#' + color.toString(16),
        str: (type === 'potion' ? '+' : '') + Math.ceil(e.value),
        start: t,
      })
      if (id === me && type === 'hit') shake = 0.12
    }
    if (type === 'death') {
      spray(mid, 0xff4d27, 64, 2.6, 0.89)
      if (a) a.died = t
    }
    if (type === 'blink') {
      const from = at(e.fromX, e.fromZ, 1)
      pulse(from, tint || 0x8248ff, 1.5)
      styles.blink(e.style, from, mid, tint || 0xb087ff)
      pulse(ground, tint || 0xa370ff, 1.5)
    }
    if (['fire', 'storm', 'nova', 'level', 'slam', 'revive', 'seal', 'summon'].includes(type)) {
      const color =
        tint ||
        {
          fire: 0xff5d16,
          storm: 0xd674ff,
          nova: 0x4eedff,
          level: 0xffd069,
          slam: 0xff2411,
          revive: 0x71eeff,
          seal: 0xf8ce83,
          summon: floors[e.abyss]?.color || 0xff1343,
        }[type]
      pulse(ground, color, e.radius ?? 2.3)
      styles.impact(e.style, type, ground, !e.style && type === 'nova' ? tint || 0xaeeeff : color, e.radius)
      if (type === 'level' || type === 'seal') {
        for (let i = 0; i < 6; i++) {
          const path = [new T.Vector3()]
          for (let j = 1; j <= 10; j++)
            path.push(new T.Vector3((random() - 0.5) * 1.25, j * 1.35, (random() - 0.5) * 1.2))
          const loc = ground.clone().add(new T.Vector3((random() - 0.5) * 4, 0, (random() - 0.5) * 4))
          effect(flashLine(path, color), loc, 0.31 + random() * 0.28, (o, f) => {
            o.material.opacity = (1 - f) * (0.54 + random())
          })
        }
      }
      if (type === 'fire' || type === 'storm') shake = 0.09
    }
  }

  const dustGeometry = new T.BufferGeometry()
  const dustPos = new T.Float32BufferAttribute(new Float32Array(3 * 480), 3)
  dustGeometry.setAttribute('position', dustPos)
  const dust = new T.Points(
    dustGeometry,
    new T.PointsMaterial({
      color: 0xb1deff,
      size: 0.113,
      map: glowMap,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      opacity: 0.81,
    }),
  )
  dust.frustumCulled = false
  scene.add(dust)
  await yieldTurn()
  const weather = atmosphere(scene, moon, sky, dust, settings)
  const shadowMat = new T.MeshBasicMaterial({
    map: glowMap,
    color: 0x000108,
    transparent: true,
    opacity: 0.93,
    depthWrite: false,
  })
  const shadeGeo = new T.PlaneGeometry(3.1, 2.21).rotateX(-PI / 2)
  const landscapes = []
  for (const build of [eirnCoast, orsavaArt, norrveilArt, selkaArt, dhoramArt, lethraArt, avaraArt, mirethArt, othrysArt]) {
    await yieldTurn()
    landscapes.push(build(scene, skyView.uniforms, () => new T.Mesh(shadeGeo, shadowMat), p => actors.get(p.id)?.root.position))
  }
  const targetRing = flat(circle, 0xff562e, 0.73)
  scene.add(targetRing)

  // Residents are skinned on demand. Distant buildings do not cause any
  // extra draws or bone updates outdoors.
  const indoorActors = new Map()
  const doorLight = glyph(0x74ffce, 2.1, 0.82)
  scene.add(doorLight)
  const entrances = BUILDINGS.map((b) => {
    const door = glyph(b.color, 1.55, 0.65)
    door.position.copy(at(b.x, b.z, 0.08))
    scene.add(door)
    return door
  })
  function citizens(hero, world, dt) {
    const index = buildingAt(hero.x)
    const speaker = speakers[index]
    const secret = hero.caches === 7 && hiddenDoors.find((d) => d.room === index)
    doorLight.visible = !!secret
    if (secret) {
      doorLight.position.copy(at(secret.x, secret.z, 0.13))
      doorLight.rotation.y = t * 0.66
      const [x, y] = project(at(secret.x, secret.z, 1.53))
      nameplate(secret.name, x, y, '#85ffce', 15)
    }
    for (const [id, actor] of indoorActors) actor.root.visible = id === index
    for (const [i, b] of BUILDINGS.entries()) {
      const portal = entrances[i]
      const d = hypot(cx - b.x, cz - b.z)
      portal.visible = d < 20
      if (!portal.visible) continue
      portal.rotation.y = t * 0.32
      portal.material.opacity = 0.61 + 0.16 * Math.sin(t * 2.7 + i)
      if (d < 14 && (d < 3 || clearShot(hero, b))) {
        const [x, y] = project(at(b.x, b.z, 2.74))
        nameplate(b.name, x, y, b.color, 16)
      }
    }
    if (index < 0 || index === 2 || index === 4) {
      const near = passerby(hero, world.time)
      if (near >= 0) {
        const p = streetPosition(near, world.time)
        if (residentFade(cx, cz, camera.position, p) < 3) {
          const [x, y] = project(at(p.x, p.z, 2.48))
          nameplate(streetPeople[near].name, x, y, '#b3dacc', 15)
        }
      }
      if (index < 0) return
    }
    let actor = indoorActors.get(index)
    if (!actor) {
      actor = prepared(speaker.kind)
      placeSpeaker(actor, speaker, index)
    }
    const distance = hypot(hero.x - speaker.x, hero.z - speaker.z)
    const angle = Math.atan2(hero.x - speaker.x, hero.z - speaker.z)
    const diff = (distance < 10 ? angle : 0) - actor.root.rotation.y
    actor.root.rotation.y += Math.atan2(sin(diff), cos(diff)) * Math.min(1, dt * 5.6)
    const fade = rig.landscapeMix(tilt) > 0.6 ? companionFade(cx, cz, camera.position, actor.root.position) : 0
    actor.animate(t, dt, { talking: distance < 3.4, fade })
    if (fade < 3) {
      const [x, y] = project(at(speaker.x, speaker.z, 2.76))
      nameplate(systemText(speakerLabel(hero, index)), x, y, speaker.color, 16)
    }
    const status = storyProgress(hero, index)
    if (status.taken && !status.ready) {
      const mask = storyMask(hero, index)
      for (const prop of storyProps) {
        if (prop.building !== index || mask & (1 << prop.index) || hypot(prop.x - cx, prop.z - cz) > 18)
          continue
        const [x, y] = project(at(prop.x, prop.z, 2.26))
        nameplate(prop.name, x, y, '#ffdea4', 14)
      }
    }
  }
  const residents = [...VILLAGES, ...villagers]
  const resident = kind => stageResident(kind, { reduced: reducedActors(settings), pressure: constrained })
  const merchants = []
  const stallKind = (v, i) => v.trader ? (i ? 'orin' : 'mara') : v.name.toLowerCase()
  // One partially tailored rig at a time. Prioritise stall keepers while
  // approaching a town and the indoor speaker when approaching a door.
  let tailoring
  function prepared(kind) {
    if (tailoring?.kind !== kind) return finishNow(resident(kind))
    const actor = finishNow(tailoring.job)
    tailoring = null
    return actor
  }
  function approach(heroBusy) {
    let candidate, nearest = 44
    for (let i = 0; i < residents.length; i++) {
      if (merchants[i]) continue
      const v = residents[i]
      const distance = hypot(cx - v.x, cz - v.z)
      if (distance < nearest) {
        candidate = { kind: stallKind(v,i), stall: i }
        nearest = distance
      }
    }
    for (let i = 0; i < BUILDINGS.length; i++) {
      if (indoorActors.has(i)) continue
      const door = BUILDINGS[i]
      const distance = 25 + hypot(cx - door.x, cz - door.z)
      if (distance < nearest) {
        candidate = { kind: speakers[i].kind, room: i }
        nearest = distance
      }
    }
    // The four permanent stalls are also fast-travel destinations.
    // Tailor one at a time in spare frames after the local doors.
    if (!candidate && !heroBusy) {
      const i = residents.findIndex((v, index) => !merchants[index])
      if (i !== -1) candidate = {kind:stallKind(residents[i], i), stall:i}
    }
    if (!candidate) {
      tailoring = null
      return
    }
    if (tailoring?.kind !== candidate.kind) tailoring = { ...candidate, job: resident(candidate.kind) }
    const next = tailoring.job.next()
    if (!next.done) return
    const a = next.value
    warm(a.root)
    a.root.visible = false
    if (candidate.stall != null) merchants[candidate.stall] = merchant(residents[candidate.stall], candidate.stall, a)
    else {
      const speaker = speakers[candidate.room]
      placeSpeaker(a, speaker, candidate.room)
    }
    tailoring = null
  }
  function placeSpeaker(actor, speaker, index) {
    actor.root.position.copy(at(speaker.x, speaker.z))
    const shade = new T.Mesh(shadeGeo, shadowMat)
    shade.position.y = 0.065
    actor.root.add(shade)
    indoorActors.set(index, actor)
    scene.add(actor.root)
  }
  function merchant(v, i, a = prepared(stallKind(v, i))) {
    a.root.position.copy(at(v.x, v.z))
    const shade = new T.Mesh(shadeGeo, shadowMat)
    shade.position.y = 0.065
    a.root.add(shade)
    scene.add(a.root)
    return a
  }
  const gateway = glyph(0xffcc88, 2.5, 0.7)
  scene.add(gateway)
  // One persistent capture rune. Its perimeter is the actual server capture radius.
  const goal = new T.Group()
  const magic = glyph(0xffc36a, 2.12, 0.94)
  const rim = flat(circle, 0xffc46a, 0.82)
  const flames = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * TAU
    const light = halo(0xffb536, 0.24, 0.9)
    light.position.set(cos(a), 0, sin(a))
    goal.add(light)
    return light
  })
  goal.add(magic, rim)
  scene.add(goal)
  const mentors = new Map()
  const riverElders = elderPreview(resident, warm)
  const oathSigns = vaultSigns(scene, glyph, halo)
  const collection = glyph(0xacffff, 2.1, 0.85)
  scene.add(collection)
  function riverSigns(hero, dt, world) {
    const i = fallAt(hero),
      c = caveAt(hero.x)
    riverElders.approach(hero)
    collection.visible = false
    for (const [j, a] of mentors) a.root.visible = j === i
    if (i >= 0) {
      const n = elders[i],
        gate = CAVES[i],
        s = springs[i],
        q = hero.pilgrimage[i]
      let actor = mentors.get(i)
      if (!actor) {
        actor = riverElders.arrive(i)
        actor.root.position.copy(at(n.x, n.z))
        const shade = new T.Mesh(shadeGeo, shadowMat)
        shade.position.y = 0.065
        actor.root.add(shade)
        mentors.set(i, actor)
        scene.add(actor.root)
      }
      const dx = hero.x - n.x,
        dz = hero.z - n.z,
        dist = hypot(dx, dz)
      const diff = (dist < 9 ? Math.atan2(dx, dz) : -0.72) - actor.root.rotation.y
      actor.root.rotation.y += Math.atan2(sin(diff), cos(diff)) * Math.min(1, dt * 6.4)
      const fade = rig.landscapeMix(tilt) > 0.6 ? companionFade(cx, cz, camera.position, actor.root.position) : 0
      actor.animate(t, dt, { talking: dist <= 3.8, fade })
      if (dist < 15 && fade < 3)
        nameplate(
          n.name + (q.phase === 0 ? ' · ' + tr('status.quest') : q.phase === 2 || q.phase === 5 ? ' · ' + tr('status.reward') : ''),
          ...project(at(n.x, n.z, 2.68)),
          n.color,
          16,
        )
      if (hypot(gate.x - cx, gate.z - cz) < 18)
        nameplate(
          gate.name + ' · Lv. ' + (gate.level + 4 * world.cycle),
          ...project(at(gate.x, gate.z, 3.55)),
          n.color,
          16,
        )
      if (q.phase === 1) {
        collection.visible = true
        collection.position.set(s.x, -0.32, s.z)
        collection.rotation.y = t * 0.58
        nameplate(tr('status.water'), ...project(at(s.x, s.z, 1.52)), '#bcf7ff', 16)
      }
    } else if (c >= 0) {
      const q = hero.pilgrimage[c]
      for (const [j, o] of shrines[c].entries()) {
        if (hypot(o.x - cx, o.z - cz) > 16 || q.mask & (1 << j)) continue
        nameplate(o.name, ...project(at(o.x, o.z, 2.62)), CAVES[c].color, 15)
      }
    }
  }
  function landmarks(hero, dt, world) {
    riverSigns(hero, dt, world)
    citizens(hero, world, dt)
    rubble.tick(world, hero, dt)
    residents.forEach((v, i) => {
      if ((cx - v.x) ** 2 + (cz - v.z) ** 2 >= 22 ** 2) {
        if (merchants[i]) merchants[i].root.visible = false
        return
      }
      const a = merchants[i] ??= merchant(v, i)
      a.root.visible = terrain.cover.draw(a.root.position, 3.2)
      const fade = residentFade(cx, cz, camera.position, a.root.position)
      a.animate(t, dt, { fade })
      a.root.rotation.y = T.MathUtils.clamp(
        Math.atan2(hero.x - v.x, Math.max(0.5, hero.z - v.z)),
        -0.65,
        0.65,
      )
      if (fade >= 3 || (cinematic && !clearShot(hero, v))) return
      const [x, y] = project(at(v.x, v.z, 2.7))
      nameplate(
        v.trader ? v.trader + '  ·  ' + tr('status.merchant') : systemText(questLabel(hero, i - VILLAGES.length)),
        x,
        y,
        v.trader ? '#ffe0a2' : v.color,
        16,
      )
    })
    const i = interiorAt(hero.x)
    const exit = i >= 2 && i < INTERIORS.length && world.dungeons[i - 2] ? bossPoint(i - 2) : null
    const returnRift = exit && hypot(exit.x - cx, exit.z - cz) < 18
    const door =
      i < 0 ? INTERIORS.find((g) => hypot(g.x - cx, g.z - cz) < 18) : returnRift ? exit : entrance(i)
    goal.visible = isFighter(world, hero)
    if (goal.visible) {
      const o = siegeTarget(world.war)
      goal.position.copy(at(o.x, o.z, 0.12))
      goal.scale.setScalar(o.radius)
      const tint = world.war.contested ? 0xff5642 : world.war.breached ? 0x7adfff : 0xffc259
      magic.material.color.set(tint)
      magic.rotation.y = t * 0.27
      rim.material.color.set(tint)
      rim.material.opacity = 0.67 + 0.19 * sin(t * 4)
      flames.forEach((f, j) => {
        f.material.color.set(tint)
        f.position.y = 0.12 + 0.1 * sin(t * 2.7 + j * 2)
      })
    }
    gateway.visible = !!door && !goal.visible && !arenaZone(hero.x) && !expeditionAt(hero.x)
    if (gateway.visible) {
      gateway.material.color.setHex(returnRift ? 0x55ffdc : 0xffcc88)
      gateway.position.copy(at(door.x, door.z, 0.09))
      gateway.rotation.y = t * 0.27
      gateway.material.opacity = 0.58 + 0.2 * sin(t * 2)
      if (hypot(door.x - cx, door.z - cz) > 4) {
        const [x, y] = project(at(door.x, door.z, 1))
        text(i < 0 ? tr('status.enter') : tr('status.exit'), x, y, '#ffe6b7', 16)
      }
    }
  }
  // A returning character can appear beside a stall or inside a room
  // without any approach frames. Reuse an existing partial job if possible.
  function* stageResidents() {
    function* build(kind) {
      if (tailoring?.kind !== kind) return yield* resident(kind)
      const work = tailoring.job
      tailoring = null
      return yield* work
    }
    const index = buildingAt(cx)
    if (index >= 0 && !indoorActors.has(index)) {
      const speaker = speakers[index]
      placeSpeaker(yield* build(speaker.kind), speaker, index)
    }
    for (const [i, v] of residents.entries()) {
      if (!merchants[i] && (cx - v.x) ** 2 + (cz - v.z) ** 2 < 22 ** 2)
        merchants[i] = merchant(v, i, yield* build(stallKind(v, i)))
    }
  }

  function actorStyle(p, rival, world) {
    const hunt = hunts[p.hunt]
    const rank = ranks[p.rank || 0]
    const look = expeditionCast(p)
    const abyss = look.abyss ?? p.abyss
    const origin = look.ward && world[expeditionAt(p.x)?.key]
    const ward = look.ward && origin?.[look.ward]
    const regionalBoss = p.sunBoss || p.northBoss || p.selkaBoss || p.dhoramBoss || p.lethraBoss || p.avaraBoss || p.mirethBoss || p.othrysBoss
    const regent = p.kind === 'warden' &&
      (p.abyss != null || p.dungeon != null || p.cave != null || p.riftBoss || p.vessa || regionalBoss)
    let accent = look.accent
    if (!accent && regent) {
      accent = floors[p.abyss]?.color ?? rifts[p.rift]?.color ?? CAVES[p.cave]?.color ?? dungeonColor(p.dungeon, p.wing)
    }
    accent ??= rival ? '#ff8a7d' : hunt?.color || (p.rank > 0 ? rank.color : undefined)
    return { hunt, rank, look, abyss, ward, regionalBoss, regent, accent }
  }

  const approaching = approachingActor()
  function distantMage(position, wasDistant = false) {
    const limit = (reduced() ? 12 : 21) - (wasDistant ? 3 : 0)
    return camera.position.distanceToSquared(position) > limit * limit
  }
  function mageOptions(p, remote = false, distant = false) {
    return {
      ...p, remote, distant, pressure: constrained,
      reduced: reducedActors(settings),
      heroFill: !remote && reduced(),
    }
  }
  function* stageArrivalActor(p, me, style) {
    if (p.kind) {
      return yield* prepareActor(p.kind, {
        reduced: reducedActors(settings), pressure: constrained,
        hunt: p.hunt, accent: style.accent, dungeon: p.dungeon, wing: p.wing, cave: p.cave,
        rift: p.riftBoss ? p.rift : undefined, abyss: style.abyss, rank: p.rank, variant: style.look.variant,
      })
    }
    const remote = p.id !== me
    const distant = remote && distantMage(at(p.x, p.z))
    const actor = yield* prepareActor('mage', mageOptions(p, remote, distant), remote ? undefined : firstMage)
    if (!remote) firstMage = null
    return actor
  }

  const actorTarget = new T.Vector3()
  function updateActor(p, me, dt, hover, clan, rival, world, network, style, staged, groundY) {
    const { hunt, rank, look, abyss, ward, regionalBoss, regent, accent } = style
    let a = actors.get(p.id)
    if (!a) {
      a = staged
      const shadow = new T.Mesh(shadeGeo, shadowMat)
      const warning = glyph(0xff351f, 1, 0.8)
      const frozen = halo(0x4eceff, 3.8, 0.66)
      a.root.add(shadow, frozen)
      shadow.position.y = 0.065
      frozen.position.y = 1
      a.root.position.copy(at(p.x, p.z))
      a.root.rotation.y = p.yaw
      scene.add(a.root, warning)
      Object.assign(a, { hit: -8, cast: -8, warning, frozen, shadow, kind: p.kind })
      if (!p.kind) {
        a.aura = halo(0xffffff, 2, 0)
        a.aura.position.y = 1.44
        a.root.add(a.aura)
        a.flare = halo(0xffffff, 1, 0)
        a.tip.add(a.flare)
      }
      if (accent && p.kind) {
        a.aura = halo(accent, hunt ? 5.3 : 2.55)
        a.aura.position.y = hunt ? 2.45 : 1.55
        a.root.add(a.aura)
        if (hunt || regent || p.rank === 2) {
          a.crest = glyph(accent, hunt || regent ? 3.7 : 2.3, 0.46)
          a.crest.position.y = 0.095
          a.root.add(a.crest)
        }
      }
      actors.set(p.id, a)
    }
    a.seen = true
    a.root.visible = true
    a.died = null
    const pos = !network ? p : p.id === me ? localPose ?? heroTrack :
      present(a.track ??= {}, p, world.time, dt, p.gust ? 9 : 3)
    const here = a.root.position,
      dest = actorDestination(actorTarget, pos, p, cx, cz, groundY)
    a.shadow.visible = !p.gust
    const lift = network ? liftAt(pos.time, p, p.id === me ? heroTrack.leap : pos.leap) : liftAt(world.time, p)
    const d = Math.hypot(dest.x - here.x, dest.z - here.z)
    const movingAngle = Math.atan2(dest.x - here.x, dest.z - here.z)
    const moveFraction = network || d > (p.gust ? 9 : 3) ? 1 : 1 - Math.exp(-dt * (p.gust ? 12 : 21))
    here.lerp(dest, moveFraction)
    if (lift || a.lift) here.y = dest.y + lift
    a.lift = lift
    a.shadow.position.y = 0.065 - lift
    // A monster may enter the visible area halfway through its wind-up.
    // Start a shortened gather if its original attack event was out of view.
    if (p.windup > 0 && !a.charging && t - a.cast > 0.15) {
      a.cast = t
      a.windup = p.windup
      a.facing = p.yaw
    }
    a.charging = p.windup > 0
    const windup = p.id === me && localCast && p.hp > 0 && !p.frozen && !p.gust ? localCast : null
    const spell = windup?.spell ?? a.spell
    const heading = t - a.cast < 0.2 ? a.facing : pos.yaw ?? p.yaw
    if (!(p.frozen > 0)) a.root.rotation.y = turnTowards(a.root.rotation.y, heading, dt)
    const duration = a.windup || 0.357
    const action = windup ? 1 - openingTime(spell, windup.start) / castDuration(spell) :
      Math.max(0, 1 - (t - a.cast) / duration)
    // Ease locally between snapshots and hold the last frame until
    // the server releases the blow or interrupts it with a freeze.
    const telegraph = a.charging ? Math.max(0.001, Math.min(action, p.windup / duration)) : 0
    const remote = !p.kind && p.id !== me
    // Hysteresis keeps armor detail stable while a player crosses the boundary.
    a.distant = remote && distantMage(here, a.distant)
    const fade = remote && !rival && p.hp > 0 && rig.landscapeMix(tilt) > 0.6 ? companionFade(cx, cz, camera.position, here) : 0
    a.animate(t, dt, {
      heroFill: p.id === me && reduced(),
      waterDepth: selkaZone(p.x) === 0 ? Math.max(0,waterLevel(world.time)-here.y) : 0,
      mill: p.selkaBoss === 1 ? world.selka?.mill : null,
      fade,
      distant: a.distant,
      yaw: heading,
      alert: p.kind ? p.aggro : p.combat > 0,
      movingAngle,
      moving: !p.gust && d > 0.008 && d <= 3,
      velocity: p.gust ? 0 : (d * moveFraction) / Math.max(0.001, dt),
      spell,
      hue: p.hues?.[spell],
      cast: p.frozen > 0 ? 0 : p.kind ? telegraph : action,
      frozen: p.frozen > 0,
      hitAngle: a.hitAngle,
      jump: lift / peak,
      ground: !p.gust && !lift && (p.id === me || camera.position.distanceToSquared(here) < 121) ? height : null,
      hit: Math.max(0, 1 - (t - a.hit) * 6),
      dead: p.hp <= 0,
      weapon: p.weapon,
      armor: p.armor,
      forged: p.forged,
      eirnQuest: p.eirnQuest,
      sunMantle: p.sunMantle,
      darkElf: p.darkElf,
      dwarf: p.dwarf,
      starMantle: p.starMantle,
      north: p.selkaBoss === 2 ? riverPose(world.selka?.vault) : world.norrveil,
      sun: p.sunBoss === 1 ? world.orsava?.kiln : p.sunBoss === 2 ? world.orsava?.court : undefined,
      abyss,
      foundry: p.dhoramBoss ? ward : null,
      lunar: p.lethraBoss ? ward : null,
      avara: p.avaraBoss ? ward : null,
      mireth: p.mirethBoss ? ward : null,
      othrys: p.othrysBoss ? ward : null,
      phase: p.act,
      unveiled: p.selkaBoss === 1 ? Number(world.selka?.mill.phase === 'strike') : p.unveiled,
      intro: p.intro,
      school: p.school,
      appearance: p.appearance,
      remote,
    })
    if (accent && p.kind) {
      if (p.vessa || look.ward) {
        const open = look.ward ? ward?.phase === 'strike' : p.unveiled > 0
        const hue = open ? 0xffc66b : 0x70ebda
        a.crest.material.color.set(hue)
        a.aura.material.color.set(hue)
      }
      a.aura.material.opacity = (hunt ? 0.63 : regionalBoss ? 0.21 : p.vessa ? 0.29 : p.rank * 0.092) * (0.88 + 0.12 * sin(t * 4.2))
      if (a.crest) a.crest.rotation.y = t * 0.66 - a.root.rotation.y
      if ((hunt || regent) && t > (a.scatter || 0)) {
        const angle = t * 5.4
        a.scatter = t + 0.17
        spray(
          here.clone().add(new T.Vector3(cos(angle) * 0.86, 1.82, sin(angle) * 0.8)),
          accent,
          9,
          1.68,
          0.78,
        )
      }
    }
    const glow = !p.kind && p.hp > 0 && !p.frozen && spell != null ? castLight(spell, action) : 0
    if (!p.kind) {
      const temper = p.forged?.armor?.[p.armor] || 0
      const honing = p.forged?.weapon?.[p.weapon] || 0
      a.aura.material.color.set(gearColors[p.armor])
      a.aura.material.opacity =
        p.hp > 0 ? (Math.max(0, p.armor - 1) + 0.52 * temper) * (0.113 + 0.024 * sin(t * 4)) : 0
      a.flare.material.color.set(gearColors[p.weapon])
      a.flare.scale.setScalar(0.52 + p.weapon * 0.093 + 0.031 * honing)
      a.flare.material.opacity = glow * Math.min(0.64, 0.071 * p.weapon + 0.034 * honing)
      a.aura.visible = !fade && a.aura.material.opacity > 0
      a.flare.visible = !fade && a.flare.material.opacity > 0
      if (!fade && (p.armor >= 4 || temper >= 3) && p.hp > 0 && t > (a.scatter || 0)) {
        a.scatter = t + 0.32
        spray(
          here.clone().add(new T.Vector3((random() - 0.5) * 0.81, 1.36, 0)),
          gearColors[p.armor],
          5,
          0.78,
          0.72,
        )
      }
    }
    if (p.id === me) {
      a.tip.getWorldPosition(staff.position)
      staff.intensity = p.weapon * 0.28
      staff.color.set(p.weapon >= 2 ? gearColors[p.weapon] : 0x5dcdff)
      if (glow > 0) {
        staff.color.lerp(staffTint.set(hueColors[p.hues?.[spell]] || spellColors[spell]), glow)
        staff.intensity += 18 * glow
      }
    }
    a.frozen.visible = p.frozen > 0
    a.warning.visible = p.windup > 0 && p.radius > 0
    if (a.warning.visible) {
      a.warning.position.copy(at(p.tx, p.tz, 0.13))
      a.warning.scale.setScalar(p.radius * 2.08)
      a.warning.rotation.y = t * 1.61
    }
    // Keep simulation, cloth, stance, sockets, aim, HUD and warnings live.
    // Only the visual root skips the final hierarchy and draw traversal.
    // Large encounters and extended effects have independent reach.
    if (p.id !== me && !rival && p.id !== hover && p.hp > 0 && !hunt && !regent &&
        p.kind !== 'warden' && !p.gust && !lift && !a.charging && !glow && !a.frozen.visible) {
      a.root.visible = terrain.cover.draw(here, p.kind ? 4.5 : 5.5, renderer.shadowMap.needsUpdate)
    }
    if (p.id === me || fade >= 3) return
    aimPos.copy(here).y += hunt || regent ? 4.92 : p.kind === 'warden' ? 4.3 : 2.55
    const [sx, sy] = project(aimPos)
    if (cinematic && p.kind && p.aggro && (sx < 0 || sx > innerWidth || sy > innerHeight || sy < -30)) {
      // Show the bearing of a pursuing enemy, including threats behind you.
      const angle = Math.atan2(p.x - cx, cz - p.z) - rig.yaw
      const radius = Math.min(innerWidth, innerHeight) * 0.292
      ctx.save()
      ctx.translate(innerWidth * 0.5 + radius * sin(angle), innerHeight * 0.5 - radius * cos(angle))
      ctx.rotate(angle)
      ctx.fillStyle = p.windup > 0 ? '#ffbe6b' : '#f15641'
      ctx.shadowBlur = 4
      ctx.shadowColor = '#280905'
      ctx.beginPath()
      ctx.moveTo(0, -8)
      ctx.lineTo(-8, 5)
      ctx.lineTo(0, 2)
      ctx.lineTo(8, 5)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }
    if (!Number.isFinite(sx)) return
    const aimed = p.id === hover
    if (aimed) {
      targetRing.visible = true
      targetRing.position.copy(here)
      targetRing.position.y += 0.087
    }
    if (
      p.kind === 'warden' &&
      sy < innerHeight * 0.15 &&
      Math.abs(sx - innerWidth / 2) < 315 &&
      innerWidth > 600
    )
      return
    if (!p.kind) {
      companions.push({
        p,
        x: sx,
        y: sy,
        clan,
        rival,
        aimed,
        priority: aimed ? -3 : p.hp <= 0 ? -2 : rival ? -1 : p.hp / p.maxHp,
      })
      return
    }
    const w = p.kind === 'warden' ? 125 : 43
    if (sx < -w / 2 - 2 || sx > innerWidth + w / 2 + 2 || sy < -5 || sy > innerHeight + 7) return
    if (p.aggro || p.hp < p.maxHp || aimed || (accent && (!cinematic || clearShot({ x: cx, z: cz }, p)))) {
      ctx.fillStyle = '#080604e6'
      ctx.fillRect(sx - w / 2 - 2, sy - 2, w + 4, 7)
      ctx.fillStyle = p.frozen ? '#65dcff' : '#d34234'
      ctx.fillRect(sx - w / 2, sy, (w * p.hp) / p.maxHp, 3)
      if (aimed || accent) {
        const desc = aimed || p.kind === 'warden' ? p.name + ' · ' + rank.name : rank.name
        nameplate(desc + ' · ' + p.level, sx, sy - 7, accent || '#ffefcc', 14)
      }
    }
  }
  function discardActor(a) {
    scene.remove(a.root)
    destroy(scene, a.warning)
    for (const obj of [a.aura, a.flare, a.frozen, a.crest]) obj?.material.dispose()
    a.dispose()
  }
  const prismCharm = prismMount(undefined, 0.17)
  function clearActors() {
    prismCharm.update(null)
    approaching.clear()
    riverElders.clear()
    grotto.cancel()
    terrain.cancelPreview()
    arrival++
    for (const a of actors.values()) discardActor(a)
    actors.clear()
    heroTrack = {}
    aimedDuel = null
    for (const m of [shots, loot]) {
      for (const o of m.values()) destroy(scene, o)
      m.clear()
    }
    for (const e of effects) destroy(scene, e.obj)
    effects.length = numbers.length = 0
    panX = panZ = 0
    cinematic = false
    tilt = 0
    rig.reset()
  }
  const pile = new Map()
  const arrowAxis = new T.Vector3(0, 1, 0), tangent = new T.Vector3()
  let heroTrack = {}
  let aimedDuel, firstMage, localPose, localCast
  function openingTime(spell, start) {
    return start == null ? 0 : Math.min(castDuration(spell) * .28, Math.max(0, performance.now() - start) / 1000)
  }
  function* assemble(world, me, dt, events, hover, network, loading = false, sample) {
    const hero = world.players[me]
    const match = hero.duel
    if (match?.phase !== 'fight') aimedDuel = null
    else if (match.mode === 'ring' && match.id !== aimedDuel && world.players[match.peer]) {
      // The ring puts one mage facing south. Frame both fighters on the cut,
      // then hand the camera straight back to the player.
      const other = world.players[match.peer]
      rig.orbit(Math.atan2(other.x - hero.x, hero.z - other.z) - rig.yaw, 0, cinematic)
      aimedDuel = match.id
    }
    t += dt
    for (const e of events)
      if ((match?.peer && e.id === match.peer) || hypot(e.x - hero.x, e.z - hero.z) < 31) respond(e, me)
    // Match the visible actor's XZ filtering. A teleport snaps all axes,
    // including small offsets, before testing the new surroundings.
    const jumped = (hero.x - cx) ** 2 + (hero.z - cz) ** 2 > (hero.gust ? 81 : 9) || !actors.has(me)
    if (network) present(heroTrack, hero, world.time, dt, hero.gust ? 9 : 3)
    const pos = network ? localPose ?? heroTrack : hero
    const follow = (v, d) => (jumped || network ? d : T.MathUtils.damp(v, d, 21, dt))
    cx = follow(cx, pos.x)
    cz = follow(cz, pos.z)
    const groundY = height(cx, cz)
    const elevation = groundY + airLift(hero)
    cy = jumped ? elevation : T.MathUtils.damp(cy, elevation, 12, dt)
    if (jumped) panX = panZ = 0
    zoom = T.MathUtils.damp(zoom, targetZoom, 9, dt)
    const q = zoom * (camera.aspect < 1 ? 1.13 : 1)
    // Pull a distant hunt into frame without shifting the terrain's fade
    // center away from the mage. Ease back as the two close for combat.
    const floor = floorAt(cx)
    const lord =
      floor && world.enemies.find((e) => e.abyss === floor.i && e.kind === 'warden' && hypot(e.x - cx, e.z - cz) < 18)
    const hunt = lord || world.enemies.find((e) => e.hunt != null && hypot(e.x - hero.x, e.z - hero.z) < 18)
    const focus = hunt || ((hero.northQuest >= 3 || hero.selkaQuest >= 2 || hero.dhoramQuest >= 2 || hero.lethraQuest >= 2 || hero.avaraQuest >= 2 || hero.mirethQuest >= 2 || hero.othrysQuest >= 2) && world.enemies.find(
      e => (e.northBoss || e.selkaBoss || e.dhoramBoss || e.lethraBoss || e.avaraBoss || e.mirethBoss || e.othrysBoss) && e.hp > 0 && hypot(e.x - hero.x, e.z - hero.z) < 18,
    ))
    const dx = focus ? focus.x - hero.x : 0,
      dz = focus ? focus.z - hero.z : 0
    const distance = hypot(dx, dz)
    const bias =
      (focus?.northBoss ? 0.44 : 0.35) * T.MathUtils.smoothstep(distance, 5, 10) * (1 - T.MathUtils.smoothstep(distance, 11, 18))
    const maxPan = 3.1 * q * camera.aspect
    panX = T.MathUtils.clamp(T.MathUtils.damp(panX, dx * bias, 8, dt), -maxPan, maxPan)
    panZ = T.MathUtils.damp(panZ, dz * bias, 8, dt)
    const region = expeditionAt(cx)
    const shore = region?.key === 'eirn'
    const zone = region?.key === 'orsava' ? region.zone : -1
    const north = region?.key === 'norrveil' ? region.zone : -1
    const highlands = region?.key === 'othrys' ? region.zone : -1
    const wetland = region?.key === 'mireth' ? region.zone : -1
    const steppe = region?.key === 'avara' ? region.zone : -1
    const plateau = region?.key === 'lethra' ? region.zone : -1
    const gorge = region?.key === 'dhoram' ? region.zone : -1
    const valley = region?.key === 'selka' ? region.zone : -1
    const room = region?.zone === 0 ? -1 : interiorAt(cx)
    tilt = T.MathUtils.clamp(tilt + (cinematic ? 1.28 : -2.94) * dt, 0, 1)
    const mode = T.MathUtils.smoothstep(tilt, 0, 1)
    const low = rig.landscapeMix(mode)
    const blend = (from, to) => T.MathUtils.lerp(from, to, low)
    const horizon = highlands >= 0 ? (highlands ? 124 : 274) : wetland >= 0 ? (wetland ? 120 : 198) : steppe >= 0 ? (steppe ? 126 : 305) : plateau >= 0 ? (plateau ? 122 : 260) : gorge === 0 ? 205 : valley === 0 ? 194 : north === 0 ? 160 : 92
    if (camera.fov !== blend(39, 55) || camera.far !== horizon) {
      camera.far = horizon
      camera.fov = blend(39, 55)
      camera.updateProjectionMatrix()
    }
    const water = valley === 0 ? waterLevel(world.time) : undefined
    const pose = rig.pose(cx, cy, cz, q, camera.aspect, mode, panX, panZ, height, room >= 0, dt, jumped, water)
    const entranceShot = lord?.intro > 0 && lord.act === 0 && hero.hp > 0 && hero.z < -117
    if (entranceShot) directBoss(pose, lord, cy, camera.aspect)
    camera.position.set(pose.eyeX + shake * (random() - 0.5), pose.eyeY, pose.eyeZ + shake * (random() - 0.5))
    camera.lookAt(pose.fx, pose.fy, pose.fz)
    camera.updateMatrixWorld()
    const roomId = room - INTERIORS.length
    scene.fog.near = caveAt(cx) >= 0 ? 11 : roomId >= 0 ? [20, 16][roomId] ?? 12 : blend(21 * q, 8)
    scene.fog.far =
      caveAt(cx) >= 0 ? 51 : roomId >= 0 ? [60, 55][roomId] ?? 38 : blend(21 * q + 22, room === -1 ? 35 : 42)
    if (room < 0) {
      // Let the towers emerge gradually above the mist on the approach.
      const distance = Math.min(
        ...[INTERIORS[0], INTERIORS[1], BUILDINGS[0]].map((g) => hypot(cx - g.x, cz - g.z)),
      )
      const skyline = low * (1 - T.MathUtils.smoothstep(distance, 18, 78))
      scene.fog.far = T.MathUtils.lerp(scene.fog.far, 74, skyline)
    } else if (room < 2 || room === 4 || floor) scene.fog.far = 59
    if (shore) {
      scene.fog.near = blend(22, 13)
      scene.fog.far = blend(58, 83)
    }
    if (zone >= 0) {
      scene.fog.near = zone ? 15 : 18
      scene.fog.far = zone ? 74 : 102
    }
    if (steppe >= 0) {
      scene.fog.near = steppe ? 13 : 34
      scene.fog.far = steppe ? 87 : 225
    }
    if (plateau >= 0) {
      scene.fog.near = plateau ? 12 : 22
      scene.fog.far = plateau ? 79 : 188
    }
    if (gorge >= 0) {
      scene.fog.near = gorge ? 12 : 20
      scene.fog.far = gorge ? 80 : 160
    }
    if (valley >= 0) {
      scene.fog.near = valley ? 13 : 20
      scene.fog.far = valley ? 72 : 145
    }
    if (north >= 0) {
      scene.fog.near = north ? 15 : 18
      scene.fog.far = north ? 79 : 122
    }
    shake *= Math.exp(-dt * 12)
    moon.position.set(Math.round(cx) - 16, 26, Math.round(cz) - 15)
    moon.target.position.set(Math.round(cx), Math.round(cy), Math.round(cz))
    if (loading) yield
    const air = climate(world, hero)
    if (highlands >= 0) {
      scene.fog.near = highlands ? 15 : air.near
      scene.fog.far = highlands ? 94 : air.far
    }
    if(wetland>=0){
      scene.fog.near=wetland?12:air.near
      scene.fog.far=wetland?78:air.far
    }
    if (room < 0) air.sky = skyCycle(world, air, lightState)
    riverLight(water,air)
    grotto(cx, cz, t, world, hero)
    weather(cx, cz, t, world, low, settings.quality, cy, air)
    if (arenaZone(cx)) {
      scene.fog.near = 14
      scene.fog.far = 63
    }
    arena(hero, t)
    skyView.update(camera, low, room, t, world, air)
    wildlife(hero, world, t, north >= 0 ? interiorAt(cx) : room, air)
    plates.length = companions.length = 0
    ctx.clearRect(0, 0, innerWidth, innerHeight)
    const localName = (point, rise, color) =>
      nameplate(point.name, ...project(at(point.x, point.z, rise)), color, 15)
    // Call inactive renderers too, so that a departure always hides their roots.
    let lamps
    for (const draw of landscapes) lamps = draw(hero, world, camera, t, dt, localName) ?? lamps
    if (loading) yield
    // Weather has placed the key light. Only update its transform on
    // frames that will refresh depth, or cached shadows would slide.
    if (renderer.shadowMap.enabled) {
      renderer.shadowMap.needsUpdate = refreshShadow(
        t, jumped || shadowDirty || !moon.shadow.map, settings.quality >= 2, moon.intensity,
      )
      shadowDirty = false
      if (renderer.shadowMap.needsUpdate) {
        moon.updateMatrixWorld()
        moon.target.updateMatrixWorld()
        moon.shadow.updateMatrices(moon)
      }
    }
    terrain(cx, cz, t, world, hunt, hero, air, lamps, groundY,
      renderer.shadowMap.enabled ? moon.shadow.getFrustum() : null)
    targetRing.visible = false
    breaches(hero, world, t, dt, (site) =>
      nameplate(site.name, ...project(at(site.x, site.z, 5.32)), site.color, 16),
    )
    oathSigns(hero, world, t, (a) =>
      nameplate(a.name + ' · ' + tr('status.oath'), ...project(at(a.x, a.z, 1.82)), '#ffda80', 16),
    )
    const cart = caravan(world)
    const byCart = hypot(cart.x - cx, cart.z - cz)
    wagon(
      cart.x,
      height(cart.x, cart.z),
      cart.z,
      cart.angle,
      world.time,
      cart.speed,
      cart.visible && byCart < 36,
    )
    if (cart.visible && byCart < 16) {
      const [x, y] = project(at(cart.x, cart.z, 3.04))
      nameplate(tr('game.theWayfarer'), x, y, '#f8da9c', 16)
    }
    for (const [i, { buried, light, glint }] of caches.entries()) {
      buried.visible = !(hero.caches & (1 << i)) && hypot(cx - buried.position.x, cz - buried.position.z) < 13
      if (!buried.visible) continue
      light.rotation.y = t * 0.38
      glint.material.opacity = 0.58 + 0.25 * sin(t * 3)
    }
    if (loading) {
      yield
      yield* stageResidents()
    }
    landmarks(hero, dt, world)
    if (room < 0 && !jumped && !region) approach(hero.combat || hero.hp <= 0)
    if (floor) for (const [j, point] of floor.points.entries()) {
      if (hypot(point.x - cx, point.z - cz) > 18 || j === 4 || (j === 2 && lord)) continue
      const state = world.abyss[floor.i]
      if (j < 2 && (state?.mask & (1 << j))) continue
      if (j === 3 && !state?.done) continue
      nameplate(point.name, ...project(at(point.x, point.z, 1.55)), floor.color, 16)
    }
    if (loading) yield
    sample?.actors()
    for (const a of actors.values()) a.seen = false
    const near = (p) => hypot(p.x - cx, p.z - cz) < 27
    approaching.begin()
    for (const group of [Object.values(world.players), world.enemies]) {
      for (const p of group) {
        const d2 = (p.x - cx) ** 2 + (p.z - cz) ** 2
        if (d2 >= 27 ** 2 && (d2 >= 29 ** 2 || !actors.has(p.id))) continue
        const rival = !p.kind && opponent(world, hero, p)
        const style = actorStyle(p, rival, world)
        let staged
        if (!actors.has(p.id)) {
          const build = () => stageArrivalActor(p, me, style)
          // Don't hold a nearby combatant, a duel opponent or an attack
          // cue behind background scenery. Arrival already runs in slices.
          const urgent = p.id === me || rival || p.aggro || p.windup > 0 || p.combat > 0 ||
            p.kind === 'warden' || d2 <= 15 ** 2
          staged = loading ? yield* build() : approaching.prepare(p.id, build, urgent)
          if (!staged) continue
        }
        updateActor(p, me, dt, hover, world.clans[p.clan], rival, world, network, style, staged, groundY)
        if (loading) yield
      }
    }
    approaching.end()
    // In Dhoram the unlocked instrument echoes on the local mage's staff.
    const prismBearer = gorge >= 0 && hero.dhoramQuest >= 1 && hero.hp > 0
    prismCharm.update(prismBearer ? actors.get(me)?.tip : null, world.time)
    companionLabels(actors.get(me), hero)
    for (const [id, a] of actors) {
      if (a.seen) continue
      a.warning.visible = false
      if (a.died != null && t - a.died < 1.6) {
        a.root.visible = true
        if (a.crest) a.crest.visible = false
        if (a.aura) a.aura.visible = false
        a.animate(t, dt, { dead: true, hitAngle: a.hitAngle })
        a.root.position.y -= dt * Math.max(0, (t - a.died - 0.6) * 2.5)
      } else {
        discardActor(a)
        actors.delete(id)
      }
    }
    sample?.effects()
    for (const m of [shots, loot]) for (const obj of m.values()) obj.visible = false
    let j = 0
    for (const l of sparks) l.intensity = 0
    for (const b of world.bolts) {
      if (!near(b)) continue
      const color =
        hueColors[b.hue] || { fire: 0xff6017, arcane: 0x36cfff, shadow: 0xff2b76, arrow: 0xff522d }[b.kind]
      let obj = shots.get(b.id)
      if (!obj) {
        obj = new T.Group()
        styleMissile(obj, b, color)
        // The simulation emits projectiles from the collision centre.
        // Bridge from a nearby bow or staff socket on the release frame,
        // then converge on its authoritative trajectory within 180 ms.
        const caster = actors.get(b.owner)
        if (caster && (!caster.kind || caster.kind === 'archer')) {
          const start = caster.root.position
          if (hypot(start.x - b.x, start.z - b.z) < 1.65) {
            obj.userData.launch = caster.tip.getWorldPosition(new T.Vector3()).sub(at(b.x, b.z, boltHeight(b)))
            obj.userData.fired = t
          }
        }
        scene.add(obj)
        shots.set(b.id, obj)
      }
      obj.visible = true
      const flight = network ? present(obj.userData.flight ??= {}, b, world.time, dt, 7) : b
      const remaining = network ? b.life + (world.time - flight.time) : b.life
      const altitude = boltHeight(b, remaining)
      obj.position.copy(at(flight.x, flight.z, altitude))
      if (b.kind === 'arrow') {
        const rise = (boltHeight(b, remaining - 0.01) - altitude) * 100
        obj.quaternion.setFromUnitVectors(arrowAxis, tangent.set(b.vx, rise, b.vz).normalize())
      }
      if (obj.userData.launch) {
        const f = (t - obj.userData.fired) / 0.18
        if (f < 1) obj.position.addScaledVector(obj.userData.launch, 1 - T.MathUtils.smoothstep(f, 0, 1))
        else obj.userData.launch = null
      }
      obj.userData.animate?.(t)
      if (j < sparks.length) {
        const l = sparks[j++]
        l.position.copy(obj.position)
        l.intensity = 21
        l.color.set(color)
      }
    }
    pile.clear()
    for (const d of world.drops) {
      if (d.owner !== me || !near(d)) continue
      let obj = loot.get(d.id)
      const key = d.x + ':' + d.z
      const index = pile.get(key) || 0
      pile.set(key, index + 1)
      const dx = (index % 2 ? -1 : 1) * Math.ceil(index * 0.5) * 0.51
      const color =
        d.slot === 'potion'
          ? '#ff676e'
          : d.slot === 'scroll'
          ? scrolls[d.tier].color
          : gearColors[d.tier] || '#ffc054'
      if (!obj) {
        obj = dropMesh(d.slot, color)
        const beam = halo(color, 2)
        beam.scale.set(0.76, 3.5, 1)
        beam.position.y = 0.65
        obj.add(beam)
        scene.add(obj)
        loot.set(d.id, obj)
      }
      obj.visible = true
      obj.position.copy(at(d.x + dx, d.z, 0.45 + 0.09 * sin(t * 3 + index)))
      obj.rotation.y = d.slot === 'scroll' ? sin(t) * 0.5 : t
      const [x, y] = project(at(d.x, d.z, 1.26))
      nameplate(d.name, x, y, color)
    }
    for (const m of [shots, loot])
      for (const [id, obj] of m)
        if (!obj.visible) {
          if (m === shots && hypot(obj.position.x - cx, obj.position.z - cz) < 25) styles.arcHit(obj)
          destroy(scene, obj)
          m.delete(id)
        }
    for (let k = effects.length - 1; k >= 0; k--) {
      const e = effects[k],
        f = (t - e.start) / e.life
      if (f >= 1) {
        destroy(scene, e.obj)
        effects.splice(k, 1)
      } else e.animate(e.obj, f)
    }
    for (let k = numbers.length - 1; k >= 0; k--) {
      const n = numbers[k],
        f = t - n.start
      if (f > 0.9) {
        numbers.splice(k, 1)
        continue
      }
      const [x, y] = project(n.p.clone())
      ctx.globalAlpha = Math.min(1, 2 - 2 * f)
      if (n.xp) nameplate('+' + n.xp + ' XP', x, y - 30 - f * 34, n.color, 16)
      else if (n.gold) nameplate('+' + tr('game.coins',{count:n.gold}), x, y - 6 - f * 34, n.color, 16)
      else text(n.str, x + sin(n.start * 8) * 11, y - 13 - f * 39, n.color, 21)
    }
    ctx.globalAlpha = 1
    if (dust.visible) {
      const count = Math.min(dustPos.count, dust.geometry.drawRange.count)
      for (let i = 0; i < count; i++) {
        const wrap = (v, span) => v - span * Math.floor(v / span + 0.5)
        dustPos.setXYZ(
          i,
          cx + wrap(i * 29.57 + 0.22 * t + sin(t * 0.4 + i) - cx, 38),
          cy + 4 + wrap(i * 13.7 - t * (room === 3 ? -1.36 : wetland === 0 ? 0.72 + (i % 7) * 0.067 : 0.27), 9),
          cz + wrap(i * 1.73 + 0.15 * t - cz, 30),
        )
      }
      dustPos.clearUpdateRanges()
      dustPos.addUpdateRange(0, count * 3)
      dustPos.needsUpdate = true
    }
    if (entranceShot) titleCard(ctx, floor, lord, innerWidth, innerHeight)
  }
  function render(world, me, dt, events, hover, network = false, pose, preview, sample) {
    localPose = pose
    localCast = preview
    finishNow(assemble(world, me, dt, events, hover, network, false, sample))
    localPose = localCast = undefined
    drawWorld(sample)
  }
  function prime(point) {
    const { x, z } = point
    return Promise.all([grotto.prime(x, z), terrain.prime(x, z), riverElders.prime(point)])
  }
  portrait = conversation(settings)
  return {
    portrait,
    prime,
    async prepare(spawn, imageBatches) {
      const tiles = terrain.prepare(spawn?.x, spawn?.z)
      const cave = spawn && caveAt(spawn.x) >= 0 ? grotto.prime(spawn.x, spawn.z) : null
      // Keep exactly one material instance per common missile variant.
      // This also keeps their GPU programs alive between casts. These
      // unplaced samples take part in compilation only, never drawing.
      const faces = prepareVisages()
      const samples = new T.Group()
      samples.visible = false
      // The last impact and flask can despawn between casts. Pin their
      // program variants to avoid linking again on the next hit or drop.
      samples.add(shockwave(0xff6017, 1, false, false), dropMesh('potion', 0xff676e), fadedActorSample())
      for (let style = 0; style < 3; style++) {
        const sample = new T.Group()
        styleMissile(sample, { kind: 'fire', style, vx: 0, vz: 1 }, 0xff6017)
        samples.add(sample)
      }
      scene.add(samples)
      const programs = lens.prepare(scene, camera)
      const mage = tiles.then(async () => {
        await yieldTurn()
        firstMage = await runSlices(prepareActor('mage', mageOptions(spawn)))
        return lens.prepare(scene, camera, firstMage.root)
      })
      await Promise.all([tiles, faces, cave])
      await imageBatches.settled()
      warmGround(uploads)
      uploadVisages(uploads)
      uploads.stage(scene)
      await Promise.all([programs, mage, uploads.drain({ retry: true })])
    },
    // The first real snapshot supplies the right wardrobe, enemies, lights
    // and camera. Compile them before drawing and yield between GPU batches.
    async arrive(world, me, network) {
      const session = ++arrival
      const current = () => session === arrival
      // The initial prepare may have run at (0,0) before sign-in or for
      // another slot. Prime the selected spawn on every new session.
      await prime(world.players[me])
      if (!current()) return
      await runSlices(assemble(world, me, 0.016, [], null, network, true), 3, current)
      if (!current()) return
      uploads.stage(scene)
      const shadows = prepareShadows(renderer, scene, moon)
      let drawn = false
      try {
        await Promise.all([uploads.drain({ retry: true }), lens.prepare(scene, camera), shadows?.ready])
        await runSlices(stagePrograms(renderer), 2, current)
        if (!current()) return
        await finishUploads(renderer.getContext())
        await yieldTurn()
        if (!current()) return
        drawWorld()
        drawn = true
      } finally {
        shadows?.release(drawn && renderer.shadowMap.enabled ? characterDepth : undefined)
      }
      await finishUploads(renderer.getContext())
    },
    render,
    renderInfo: renderer.info.render,
    aim,
    target,
    get elevation() {
      return Math.round(Math.asin(T.MathUtils.clamp(-camera.matrixWorld.elements[9], -1, 1)) * 180 / PI)
    },
    get yaw() {
      return rig.yaw
    },
    orbit(dx, dy) {
      rig.orbit(dx, dy, cinematic)
    },
    face(dx, dz, dt) {
      const diff = Math.atan2(dx, -dz) - rig.yaw
      rig.orbit(Math.atan2(sin(diff), cos(diff)) * (1 - Math.exp(-dt * 5)), 0, cinematic)
    },
    center() {
      rig.reset()
    },
    restoreView() {
      rig.reset()
      zoom = targetZoom = startingZoom
    },
    resize,
    clearActors,
    vista(enabled, instant = false) {
      cinematic = Boolean(enabled)
      if (instant) tilt = Number(cinematic)
      return cinematic
    },
    zoom(delta) {
      targetZoom = T.MathUtils.clamp(targetZoom + delta, 0.52, 1.24)
    },
  }
}
