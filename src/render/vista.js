import * as T from 'three'
import { forkedLightning, weatherEffects } from './world/squall.js'
import { patina } from './patina.js'
import { escarpment } from './world/escarpment.js'
import { windOffsets } from './sky-clouds.js'
import { skyCycle } from './sky-cycle.js'
import { skyFragment } from './sky-shader.js'

// The sky is projected at infinity, so its angular size and the roundness of
// the eclipse survive portrait devices. Layers closer to the mage move in
// parallax. Mist covers the boundary of the streamed ground patch.
export function panorama(scene, key, settings = {}) {
  let ranges
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      uniforms: {
        lightDir: { value: new T.Vector3() },
        direct: { value: 0 },
        mist: { value: new T.Color() },
        crop: { value: new T.Vector2() },
        spin: { value: 0 },
        lunar: { value: 0 },
        twilight: { value: 0 },
        orientation: { value: new T.Matrix3() },
        cloudNoise: { value: patina() },
        flashMap: { value: forkedLightning() },
        front: { value: new T.Vector4() },
        electric: { value: new T.Vector2() },
        drift: { value: new Float32Array(14) },
        daylight: { value: 0 },
        eclipse: { value: 0 },
        singleCloudProbe: { value: false },
      },
      vertexShader: `
        uniform vec2 crop;
        uniform mat3 orientation;
        varying vec3 skyDirection;
        void main() {
          skyDirection=orientation*vec3((uv*2.-1.)*crop,-1.);
          gl_Position=vec4(position.xy,1.,1.);
        }
      `,
      fragmentShader: skyFragment,
    }),
  )
  const u = sky.material.uniforms
  sky.frustumCulled = false
  // Draw behind all opaque terrain but before transparent rain and mist.
  sky.renderOrder = 999
  sky.visible = false
  scene.add(sky)
  const moonTint = new T.Color(0x9fabcf),
    haze = new T.Color(0x324855),
    twilightMist = new T.Color(0x443b3c)
  const bloodMist = new T.Color(0x74303b)
  const rainMist = new T.Color(0x536879)
  const stormMist = new T.Color(0x364a5f)
  const snowMist = new T.Color(0x91aec2)
  const fogMist = new T.Color(0x647585)
  function update(camera, v, room, t, world, air) {
    sky.visible = v > 0.035 && room < 0
    if (sky.visible && !ranges) ranges = escarpment(scene, key)
    if (!sky.visible) ranges?.(false)
    if (room >= 0) return
    const { kind, intensity } = air
    const effects = weatherEffects(settings)
    const flash = air.flash * effects.flash
    const blood = kind === 'blood' ? intensity : 0
    const storm = kind === 'storm' ? intensity : 0
    const snow = kind === 'snow' ? intensity : 0
    const rain = kind === 'rain' ? intensity : 0
    const fog = kind === 'fog' ? intensity : 0
    const state = air.sky ?? skyCycle(world, air)
    const { cover, twilight } = state
    u.front.value.set(cover, storm, blood, 0.75 * fog + 0.57 * snow)
    const phase = Math.floor((world.time + 3) / 13)
    u.electric.value.set(flash, (phase % 2 === 0 ? -0.27 : 0.43) + 0.055 * Math.sin(phase * 1.59))
    windOffsets(u.drift.value, state.drift)
    u.lightDir.value.set(state.x, state.y, state.z)
    u.direct.value = state.direct
    u.lunar.value = Number(state.night)
    u.twilight.value = twilight
    u.spin.value = state.arc
    const scale = Math.tan((camera.fov * Math.PI) / 360)
    u.crop.value.set(scale * camera.aspect, scale)
    u.orientation.value.setFromMatrix4(camera.matrixWorld)
    u.eclipse.value = air.eclipse ?? 0
    u.daylight.value = state.day * (1 - state.eclipse)
    u.singleCloudProbe.value = effects.singleCloudProbe
    scene.fog.color.lerp(haze, v).lerp(twilightMist, v * twilight * 0.6)
    scene.fog.color
      .lerp(bloodMist, blood)
      .lerp(stormMist, storm * 0.93)
      .lerp(snowMist, snow * 0.86)
      .lerp(fogMist, fog * 0.79)
      .lerp(rainMist, rain * 0.71)
      .addScalar(flash * 0.11)
    if (u.eclipse.value > 0) scene.fog.color.lerp(moonTint, 0.047 * u.eclipse.value)
    scene.fog.near *= 1 - (0.62 * fog + 0.23 * storm + 0.32 * snow) * (0.18 + 0.82 * v)
    scene.fog.far *= 1 - (0.36 * fog + 0.17 * storm + 0.19 * snow) * (0.42 + 0.58 * v)
    u.mist.value.copy(scene.fog.color)
    if (!sky.visible) return
    ranges(true, cover + fog * 0.55, snow)
  }
  return { update, uniforms: u }
}
