import { othrysZone } from '../expeditions/othrys/othrys-plan.js'
import { mirethZone } from '../expeditions/mireth/mireth-plan.js'
import { avaraZone } from '../expeditions/avara/avara-plan.js'
import { lethraZone } from '../expeditions/lethra/lethra-plan.js'
import { dhoramZone } from '../expeditions/dhoram/dhoram-plan.js'
import { selkaZone } from '../expeditions/selka/selka-plan.js'
import { northZone } from '../expeditions/norrveil/norrveil-plan.js'
import { orsavaZone } from '../expeditions/orsava/orsava-plan.js'
import { onEirn } from '../expeditions/eirn/eirn-plan.js'
import { biome } from '../world/frontier.js'
import { weatherAmount } from '../world/climate.js'
import { caveAt } from '../world/caverns.js'
import { arenaZone } from '../world/arena.js'
import * as T from 'three'
import { SITES } from '../world/land.js'
import { interiorAt, INTERIORS } from '../world/places.js'
import { floorAt } from '../expeditions/abyss/abyss-plan.js'
import { precipitation, weatherEffects } from './world/squall.js'
import { lightshafts } from './lightshafts.js'
import { skyCycle } from './sky-cycle.js'

const indoors = { kind: 'clear', intensity: 0 }

// Keep the shadow target snapped to the same point as the renderer.
// The key sits halfway down the shadow frustum along the visible
// celestial direction, including when that direction is horizontal.
export function orientKey(scene, key, light) {
  const { x, y, z, day, night, direct } = light
  key.position.set(x, y, z).multiplyScalar(key.shadow.camera.far * 0.5).add(key.target.position)
  key.intensity = direct * (night ? 1.16 : 2.64 + day * 0.61)
  // The broad skylight in the prefiltered probe faces local north.
  scene.environmentRotation.y = Math.atan2(-x, -z)
}

// The forest, river, graveyard and windward pass share a continuous sky.
// Light and shadows follow the shared world clock. The mist drifts on the
// local animation clock so network updates never make it jump.
export function atmosphere(scene, key, sky, dust, settings = {}) {
  const amberMist = new T.Color(0x98633e),
    emberMist = new T.Color(0x8c4438),
    peat = new T.Color(0x356760)
  const beams = lightshafts(scene)
  const particles = precipitation(scene)
  const bog = new T.Color(0x244643)
  const jade = new T.Color(0x72a891)
  const spore = new T.Color(0xd0ee85)
  const umbra = new T.Color(0xff5634)
  const bloodHaze = new T.Color(0xd26b62)
  const cloudLight = new T.Color(0xbbd8ff)
  const flash = new T.Color(0xd3ecff)
  const night = new T.Color(0x86b2ff)
  const sun = new T.Color(0xffeed2)
  const lowSun = new T.Color(0xffaf73)
  const nightSky = new T.Color(0x12213c)
  const highSky = new T.Color(0x5d849f)
  const horizon = new T.Color(0xd98068)
  const chalkMist = new T.Color(0xb9bace)
  const nightMist = new T.Color(0x233555)
  const daylight = new T.Color(0xc0e1fc)
  const ambient = new T.Color(0x98b7ef)
  const skyMist = new T.Color()
  const soil = new T.Color(0x756251)
  const duskSoil = new T.Color(0x483e46)
  const snowBounce = new T.Color(0xa6c0d7)
  const canopy = new T.Color(0x58674c)
  const blue = new T.Color(0x739aff)
  const fire = new T.Color(0xff9a5c)
  const river = new T.Color(0x59efea)
  const clouds = new T.Color(0x608498)
  const ice = new T.Color(0x739bba)
  const soot = new T.Color(0x573543)
  const eerie = new T.Color(0x40746d)
  const frost = new T.Color(0xcfe8ff)
  const sparks = new T.Color(0xff7115)
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 96
  const ctx = canvas.getContext('2d')
  // Many overlapping Gaussian wisps make a mottled strip with soft edges.
  for (let i = 0; i < 130; i++) {
    const u = (i * 0.618033) % 1
    const radius = 7 + 16 * ((i * 0.38203) % 1)
    const x = 24 + 208 * u,
      y = 45 + 13 * Math.cos(i * 13.47) + 7 * Math.cos(x * 0.089)
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius)
    const a = 0.27 * Math.sin(Math.PI * u)
    g.addColorStop(0, 'rgba(255,255,255,' + a + ')')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
  }
  const map = new T.CanvasTexture(canvas)
  const mistColour = new T.Color()
  const drift = new Float64Array(15)
  const lift = new Float64Array(15)
  const layers = Array.from({ length: 15 }, (_, i) => {
    drift[i] = 0.24 + 0.14 * Math.sin(i * 18.6)
    lift[i] = 0.36 * Math.sin(i * 2.35)
    const o = new T.Sprite(
      new T.SpriteMaterial({
        map,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        toneMapped: false,
      }),
    )
    o.scale.set(10 + 5 * Math.sin(i) * 0.78, 2.1 + Math.cos(i) * 0.6, 1)
    o.renderOrder = 1
    scene.add(o)
    return o
  })
  const wrap = (v, s) => v - s * Math.floor(v / s + 0.5)
  return (x, z, t, world = { time: 0 }, _vista = 0, quality = 1, ground = 0, air) => {
    const desert = orsavaZone(x)
    const north = northZone(x)
    const riverZone = selkaZone(x)
    const gorge = dhoramZone(x)
    const plateau = lethraZone(x)
    const steppe = avaraZone(x)
    const ridge = othrysZone(x)
    const grove = mirethZone(x)
    const room = ridge === 0 || grove === 0 || steppe === 0 || plateau === 0 || gorge === 0 || riverZone === 0 || north === 0 || onEirn(x) || desert === 0 ? -1 : interiorAt(x)
    const effects = weatherEffects(settings)
    const lightning = air.flash * effects.flash
    particles(x, z, t, ground, room < 0 ? air : indoors, quality, effects)
    beams(x, z, t, room, quality)
    // The spore fall forecasts Mireth's fog hazards even on Minimal.
    const motes = grove === 0 && (air.warning || air.spores > 0) ? 480 : effects.motes
    const wet = weatherAmount(air, 'rain') + weatherAmount(air, 'storm')
    const icefall = weatherAmount(air, 'snow')
    const dusk = weatherAmount(air, 'blood')
    const dustWeight = 1 - Math.min(1, wet + icefall + dusk)
    dust.visible = motes > 0 && (room >= 0 || dustWeight > .01)
    dust.geometry.setDrawRange(0, motes)
    for (let i = effects.wisps; i < layers.length; i++) layers[i].visible = false
    if (room >= 0) {
      scene.environmentIntensity = ridge > 0 || grove > 0 || steppe > 0 || plateau > 0 || gorge > 0 || riverZone > 0 || north > 0 || desert > 0 ? 0.29 : 0.165
      scene.environmentRotation.y = 0
      sky.groundColor.setHex(0x664a41)
      const building = room - INTERIORS.length
      const cave = caveAt(x)
      const civic = building >= 0 && cave < 0
      key.intensity = civic ? (building === 1 ? 2.06 : 1.79) : room < 2 ? 2.15 : 1.57
      sky.intensity = civic ? 1.22 : room < 2 ? 1.31 : 1.32
      scene.background.setHex(building === 1 ? 0x091427 : 0x080a10)
      const deep = floorAt(x)
      const arena = arenaZone(x)
      const hue = arena ? 0xffd9ab :
        ridge === 1 ? 0xffc898 : ridge === 2 ? 0xffe6bc :
        grove === 1 ? 0x9eeacf : grove === 2 ? 0xffcc88 :
        steppe === 1 ? 0xffc98d : steppe === 2 ? 0xffe6b8 :
        plateau === 1 ? 0xabedff : plateau === 2 ? 0xffc97f :
        gorge === 1 ? 0xadbeff : gorge === 2 ? 0xffc68b :
        riverZone === 1 ? 0xa2e1ed : riverZone === 2 ? 0x85e2ca :
        north === 1 ? 0xc3ebff : north === 2 ? 0x9cadff : desert === 1 ? 0xa2edff : desert === 2 ? 0xffc073 : deep ? parseInt(deep.color.slice(1), 16) : cave >= 0
          ? [0xa1e4ff, 0xd295ff][cave]
          : civic
            ? [0xffdea6, 0xb8deff, 0xffcb95, 0xffe6c1, 0xc0ebe4, 0xffbe86][building]
            : [0xbba3ed, 0xffddb5, 0x82e0d1, 0xff7755][room]
      scene.fog.color.setHex(
        arena ? 0x412432 : ridge === 1 ? 0x431d21 : ridge === 2 ? 0x13182c :
        grove === 1 ? 0x102e30 : grove === 2 ? 0x0e2839 :
        steppe === 1 ? 0x152832 : steppe === 2 ? 0x342739 :
        plateau === 1 ? 0x062938 : plateau === 2 ? 0x28213b :
        gorge === 1 ? 0x201e3a : gorge === 2 ? 0x431821 :
        riverZone === 1 ? 0x11232a : riverZone === 2 ? 0x0c2829 :
        north === 1 ? 0x12283d : north === 2 ? 0x101833 : desert === 1 ? 0x112e42 : desert === 2 ? 0x381722 : deep ? (deep.fire ? 0x321414 : 0x0d2535) : cave >= 0
          ? [0x071c2c, 0x22142c][cave]
          : civic
            ? [0x31273d, 0x112f53, 0x39211b, 0x302724, 0x172b32, 0x3f261b][building]
            : [0x2a233e, 0x392f2c, 0x0d2b2c, 0x31181b][room],
      )
      key.color.setHex(hue)
      sky.color.setHex(civic ? (building === 1 ? 0x909cef : 0x9d9ed6) : room < 2 ? 0xcad3ec : 0x8c9aaa)
      dust.material.opacity = 0.81
      dust.material.color.setHex(room === 3 || arena ? 0xff7c1c : hue)
      dust.material.size = room === 3 ? 0.154 : 0.126
      if (room < 2 || (!deep && building > 1)) {
        for (let i = 0; i < effects.wisps; i++) layers[i].visible = false
        return
      }
      for (let i = 0; i < effects.wisps; i++) {
        const o = layers[i]
        const dx = wrap(i * 9.217 + t * 0.29 - x, 36)
        const dz = wrap(i * 3.37 + Math.sin(t * 0.09 + i) - z, 24) - 4
        const d = Math.hypot(dx, dz)
        o.position.set(x + dx, ground + 0.41 + 0.16 * Math.cos(i + t * 0.48), z + dz)
        o.material.color.copy(key.color)
        o.material.opacity = 0.153 * T.MathUtils.smoothstep(d, 3, 7) * (1 - T.MathUtils.smoothstep(d, 12, 17))
        o.visible = o.material.opacity > 0.005
      }
      return
    }
    const light = air.sky ?? skyCycle(world, air)
    const { day, twilight, eclipse, direct, cover: cloud } = light
    const sunWarmth = light.night ? 0 : twilight
    orientKey(scene, key, light)
    // Let diffuse skylight fill the shaded side as direct sunlight fades.
    sky.intensity = 0.96 + day * 0.31 + (1 - direct) * 0.39
    scene.background
      .copy(nightSky)
      .lerp(highSky, day)
      .lerp(horizon, 0.36 * twilight)
    skyMist
      .copy(nightMist)
      .lerp(clouds, day)
      .lerp(horizon, 0.29 * twilight)
    const weight = (i) => T.MathUtils.smoothstep(29 - Math.hypot(SITES[i].x - x, SITES[i].z - z), 0, 24)
    const pass = Math.max(weight(3), T.MathUtils.smoothstep(ground, 4, 12)),
      cinder = weight(2),
      shore = Math.max(weight(1), T.MathUtils.smoothstep(Math.max(Math.abs(x), z), 106, 136) * 0.63)
    scene.fog.color
      .copy(skyMist)
      .lerp(ice, pass * 0.68)
      .lerp(soot, cinder)
      .lerp(eerie, shore)
    key.color
      .copy(night)
      .lerp(sun, day)
      .lerp(lowSun, sunWarmth)
      .lerp(blue, 0.21 * pass)
      .lerp(fire, 0.68 * cinder)
      .lerp(river, 0.19 * shore)
    sky.color
      .copy(ambient)
      .lerp(daylight, day)
      .lerp(blue, 0.58 * pass)
      .lerp(soot, 0.25 * cinder)
    const zone = biome(x, z)
    scene.fog.color
      .lerp(amberMist, zone.warmth * 0.54)
      .lerp(emberMist, zone.rust * 0.59)
      .lerp(peat, zone.marsh * 0.62)
      .lerp(ice, zone.ice * 0.63)
    sky.color
      .lerp(lowSun, zone.warmth * 0.29)
      .lerp(fire, zone.rust * 0.19)
      .lerp(river, zone.marsh * 0.25)
    key.color
      .lerp(lowSun, zone.warmth * 0.45)
      .lerp(fire, zone.rust * 0.44)
      .lerp(blue, zone.ice * 0.22)
    sky.color.lerp(bloodHaze, dusk * 0.63).lerp(cloudLight, 0.31 * cloud)
    // Direct light diffuses through overcast. Let the underside of armour
    // pick up warm soil, cool snow, or the olive of the fen as the hero moves.
    sky.intensity += cloud * 0.32 + icefall * 0.11 + lightning * 2.75
    const snowfield = Math.max(zone.ice, pass * 0.74, icefall * 0.69)
    sky.groundColor
      .copy(duskSoil)
      .lerp(soil, day)
      .lerp(canopy, Math.max(shore * 0.48, zone.marsh))
      .lerp(lowSun, 0.14 * twilight + 0.29 * zone.rust)
      .lerp(snowBounce, snowfield)
      .lerp(bloodHaze, 0.29 * dusk)
    scene.environmentIntensity = 0.21 + day * 0.13 + snowfield * 0.066 - cloud * 0.045 + lightning * 0.15
    if (north === 0) {
      scene.fog.color.copy(nightMist).lerp(ice, 0.17 + day * 0.53).lerp(horizon, 0.08 * twilight)
      sky.groundColor.copy(snowBounce).lerp(nightMist, 0.68 - day * 0.36)
      sky.color.copy(ambient).lerp(frost, day * 0.77)
      key.color.copy(night).lerp(frost, 0.38 + day * 0.57).lerp(lowSun, sunWarmth * 0.27)
      scene.environmentIntensity += 0.055
    }
    if (ridge === 0) {
      // The white cliff face bounces light into shadow. Dust catches the
      // rusty glow of the fragments before they reach the ridge.
      const dustLight = air.starGlow
      key.color.copy(night).lerp(sun, day).lerp(lowSun, 0.4 * sunWarmth + 0.2 * dustLight)
      scene.fog.color.copy(nightMist).lerp(chalkMist, 0.11 + 0.68 * day)
        .lerp(horizon, 0.23 * twilight + 0.19 * dustLight)
      sky.color.copy(ambient).lerp(daylight, 0.76 * day)
      sky.groundColor.copy(duskSoil).lerp(chalkMist, 0.15 + 0.52 * day).lerp(lowSun, 0.12 * dustLight)
      scene.environmentIntensity += 0.07
      dust.visible = false
    }
    if (grove === 0) {
      key.color.copy(night).lerp(sun,day).lerp(lowSun,0.42*sunWarmth)
      scene.fog.color.copy(nightMist).lerp(bog,.35).lerp(jade,day*.48).lerp(spore,air.intensity*(.07+.13*day))
      sky.color.copy(ambient).lerp(daylight,day*.66).lerp(jade,.13)
      sky.groundColor.copy(duskSoil).lerp(bog,.25+.54*day)
      scene.environmentIntensity+=.08
    }
    if (steppe === 0) {
      // Dust over ochre soil warms the horizon. Cool, diffuse light
      // remains in the ravine as the sun moves behind the cloud deck.
      key.color.copy(night).lerp(sun, day).lerp(lowSun, 0.58 * sunWarmth)
      scene.fog.color.copy(skyMist).lerp(amberMist, 0.23 * day + twilight * 0.17)
      sky.color.copy(ambient).lerp(daylight, day * 0.72)
      sky.groundColor.copy(duskSoil).lerp(soil, day * 0.82)
      scene.environmentIntensity += 0.06
    }
    if (plateau === 0) {
      key.color.copy(night).lerp(sun, day).lerp(lowSun, sunWarmth * 0.54).lerp(blue, eclipse)
      scene.fog.color.copy(skyMist).lerp(frost, 0.16).lerp(nightSky, eclipse * 0.88)
      sky.color.copy(ambient).lerp(daylight, 0.69 * day).lerp(blue, eclipse * 0.66)
      sky.groundColor.copy(snowBounce).lerp(nightMist, 0.84 - day * 0.43 + eclipse * 0.13)
      scene.environmentIntensity += 0.08 - eclipse * 0.095
    }
    if (gorge === 0) {
      // Ember bounce from the ravine, cooler shafts through the rain.
      scene.fog.color.copy(skyMist).lerp(emberMist, 0.39 + twilight * 0.14).lerp(cloudLight, cloud * 0.42)
      sky.groundColor.copy(duskSoil).lerp(fire, 0.24 + 0.11 * twilight)
      sky.color.lerp(daylight, 0.14)
      key.color.lerp(lowSun, 0.3 * day * (1 - cloud))
      scene.environmentIntensity += 0.064
    }
    if (riverZone === 0) {
      // Diffuse green light from the river canopy and a copper grazing light.
      scene.fog.color.copy(skyMist).lerp(peat, 0.23 + 0.14 * day).lerp(horizon, 0.14 * twilight)
      sky.groundColor.copy(canopy).lerp(duskSoil, 0.5 - day * 0.24)
      sky.color.lerp(daylight, 0.15 * day)
      key.color.lerp(lowSun, sunWarmth * 0.22)
      scene.environmentIntensity += 0.035
    }
    if (desert === 0) {
      // Saffron dust and the sun reflected back from the pale limestone.
      scene.fog.color.copy(skyMist).lerp(amberMist, 0.56 + 0.2 * day).lerp(lowSun, 0.12 * day + 0.15 * twilight)
      sky.groundColor.copy(duskSoil).lerp(lowSun, 0.19 + 0.18 * day)
      sky.color.copy(ambient).lerp(daylight, 0.36 + day * 0.6)
      key.color.copy(night).lerp(sun, day).lerp(lowSun, 0.25 + 0.24 * twilight)
      scene.environmentIntensity += 0.075
    }
    key.color
      .lerp(umbra, dusk * 0.98)
      .lerp(cloudLight, cloud)
      .lerp(flash, lightning)
    dust.material.color.copy(frost).lerp(lowSun, twilight).lerp(sparks, cinder)
    // Tiny airborne flecks must not resemble a second luminous disc near
    // the eye. Extinguish the foreground glints altogether at totality.
    dust.material.opacity = (0.18 + cinder * 0.21) * (1 - eclipse) * dustWeight
    dust.material.size = 0.063 + pass * 0.019 + cinder * 0.035
    if (grove === 0) {
      dust.material.color.copy(jade).lerp(spore,air.spores)
      dust.material.opacity=.19+air.spores*(air.warning?.7:.53)
      dust.material.size=.064+.045*air.spores
    }
    if (!effects.wisps) return
    // Sample the weather once per bank. Each sprite retains its original
    // offset, falloff and individual sort order against water and spells.
    mistColour.copy(ice)
      .lerp(skyMist, 0.53)
      .lerp(fire, 0.65 * cinder)
      .lerp(river, 0.49 * shore)
      .lerp(bloodHaze, dusk * 0.83)
      .lerp(cloudLight, 0.36 * cloud)
    if (grove === 0) mistColour.lerp(jade, 0.6)
    const fog = weatherAmount(air, 'fog')
    const opacity =
      (0.083 + pass * 0.14 + shore * 0.13 + .33 * fog + .05 * Math.max(0, cloud - .34 * fog)) *
      (1.13 - day * 0.32 + twilight * 0.43)
    for (let i = 0; i < effects.wisps; i++) {
      const o = layers[i]
      const dx = wrap(i * 9.17 + t * drift[i] - x, 37)
      const dz = wrap(i * 3.47 + Math.sin(t * 0.14 + i) - z, 29) - 5
      const d = Math.hypot(dx, dz)
      o.position.set(x + dx, ground + 0.89 + lift[i] + 0.14 * Math.sin(t * 0.7 + i), z + dz)
      o.material.color.copy(mistColour)
      o.material.opacity = opacity *
        T.MathUtils.smoothstep(d, 4, 8) *
        (1 - T.MathUtils.smoothstep(d, 11, 16))
      o.visible = o.material.opacity > 0.005
    }
  }
}
