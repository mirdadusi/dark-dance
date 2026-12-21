import * as T from 'three'
import { INTERIORS, wingPoint, bossPoint } from '../world/places.js'
import { height } from '../world/land.js'

// The haze in each shaft is a fan of translucent strips in world space.
// They follow the day's light direction in the forest and rake down through
// high windows underground. All visible shafts share one dynamic buffer.
const shader = {
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  side: T.DoubleSide,
  forceSinglePass: true,
  vertexShader: `
    attribute vec4 haze;
    varying vec2 coord;
    varying vec4 tint;
    void main() {
      coord=uv;
      tint=haze;
      vec4 view=modelViewMatrix*vec4(position,1.);
      tint.a*=smoothstep(3.,7.,-view.z);
      gl_Position=projectionMatrix*view;
    }
  `,
  fragmentShader: `
    varying vec2 coord;
    varying vec4 tint;
    void main(){
      float r=coord.x*2.-1.;
      float shape=1.-r*r;
      float stripes=.69+.17*sin(r*7.4)+.09*sin(r*16.1)+.05*cos(r*29.);
      float gradient=smoothstep(.0,.32,coord.y)*(1.-smoothstep(.55,1.,coord.y));
      gl_FragColor=vec4(tint.rgb,tint.a*shape*shape*stripes*gradient);
    }
  `,
}

function buffer(width, n) {
  return new T.BufferAttribute(new Float32Array(width * n), width).setUsage(T.DynamicDrawUsage)
}

export function lightshafts(scene) {
  const capacity = 72
  const mesh = new T.BufferGeometry()
  const pos = buffer(3, capacity * 4)
  const haze = buffer(4, capacity * 4)
  const uv = [],
    idx = []
  for (let i = 0; i < capacity; i++) {
    const j = i * 4
    idx.push(j, j + 1, j + 2, j + 2, j + 1, j + 3)
    uv.push(0, 0, 1, 0, 0, 1, 1, 1)
  }
  mesh.setAttribute('position', pos)
  mesh.setAttribute('haze', haze)
  mesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  mesh.setIndex(idx)
  const group = new T.Mesh(mesh, new T.ShaderMaterial(shader))
  group.frustumCulled = false
  group.renderOrder = 1
  scene.add(group)
  let count = 0
  const tint = new T.Color()
  function beam(x, y, z, dx, dy, dz, radius, power, t) {
    for (let i = 0; i < 3 && count < capacity; i++) {
      const j = count++ * 4
      const phase = t * 0.53 + x * 1.52 + z * 0.74 + i * 2.7
      const shift = i === 0 ? 0 : (i === 1 ? -0.34 : 0.61) + Math.sin(phase) * 0.07
      const w = radius * (i === 0 ? 1 : i === 1 ? 0.27 : 0.13)
      const distance = shift * radius
      const strength = power * (i === 0 ? 1 : 0.66) * (0.89 + 0.11 * Math.sin(phase))
      for (let k = 0; k < 4; k++) {
        const right = k % 2 ? 1 : -1
        const rise = k > 1
        const spread = rise ? 0.67 : 1.13
        pos.setXYZ(
          j + k,
          x + (rise ? dx : 0) + (distance + w * right) * spread,
          y + (rise ? dy : 0),
          z + (rise ? dz : 0),
        )
        haze.setXYZW(j + k, tint.r, tint.g, tint.b, strength)
      }
    }
  }
  const sin = Math.sin
  return (x, z, t, room, moon, vista, quality) => {
    group.visible = quality >= 1 && room < INTERIORS.length
    if (!group.visible) return
    count = 0
    const scale = 1 - 0.5 * vista
    if (room === -1) {
      tint.copy(moon.color).convertLinearToSRGB()
      const rise = moon.position.y - moon.target.position.y
      const xSlope = (moon.position.x - moon.target.position.x) / rise
      const zSlope = (moon.position.z - moon.target.position.z) / rise
      const transmission = T.MathUtils.smoothstep(moon.intensity, 0.4, 3.2)
      const spacing = 11
      for (let i = Math.floor(x / spacing) - 2; i < Math.floor(x / spacing) + 3; i++) {
        for (let j = Math.floor(z / spacing) - 2; j < Math.floor(z / spacing) + 2; j++) {
          const px = i * spacing + 2.4 + sin(i * 31.7 + j * 3) * 3
          const pz = j * spacing - 2.1 + sin(j * 12.7 - i * 17) * 2.8
          const dist = Math.hypot(x - px, z - pz)
          if (dist > 23 || pz > z + 10) continue
          const gain = 1 - T.MathUtils.smoothstep(dist, 10, 23)
          const strength = (0.12 + 0.043 * sin(i * 1.77 + j * 1.37)) * scale
          beam(
            px,
            height(px, pz) - 0.19,
            pz,
            xSlope * 10,
            10,
            zSlope * 10,
            3.8 + 1.15 * sin(i * 3.35 + j),
            strength * gain * transmission,
            t,
          )
        }
      }
    } else {
      tint.setHex([0xc3a3ff, 0xffdf8d, 0x68c8d8, 0xff8840][room]).convertLinearToSRGB()
      const opening = (center, z0, h, span) => {
        if (Math.hypot(center - x, z - z0) > 30) return
        for (const side of [-1, 1]) {
          beam(center + side * span, 0.09, z0 + 4, side * 2.7, h, -10.6, 4.2, 0.193, t)
          beam(center + side * (span + 4), 0.09, z0 + 2, side * 1.9, h, -8.8, 2.7, 0.122, t)
        }
      }
      if (room < 2) opening(INTERIORS[room].cx, -4, 9, 2.2)
      else {
        const d = room - 2,
          cx = INTERIORS[room].cx
        const throne = bossPoint(d)
        opening(cx, throne.z, 9.3, 4.5)
        for (let k = 0; k < 2; k++) {
          const wing = wingPoint(d, k)
          opening(wing.x, wing.z, 6.65, 2.54)
        }
        for (const pz of [-38, -18, -3, 14, 24]) {
          const side = pz % 3 ? -1 : 1
          if (Math.hypot(cx - x, z - pz) < 23)
            beam(cx + side * 1.8, 0.07, pz, side * 5.2, 9.4, -5.2, 3.66, 0.196, t)
        }
      }
    }
    mesh.setDrawRange(0, count * 6)
    for (const attr of [pos, haze]) {
      attr.clearUpdateRanges()
      if (count) attr.addUpdateRange(0, count * 4 * attr.itemSize)
      attr.needsUpdate = true
    }
  }
}
