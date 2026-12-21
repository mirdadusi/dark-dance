import * as T from 'three'
import { LIMIT } from '../../world/geography.js'
import { patina } from '../patina.js'

// The belt starts beyond the corners of the playable square. Its two folds
// share a continuous height field, including across the north meridian.
function sample(x, z) {
  let n = Math.imul(x, 1640531513) ^ Math.imul(z, 373587883)
  n = Math.imul(n ^ (n >>> 16), 2246822519)
  return ((n ^ (n >>> 13)) >>> 0) / 2147483648 - 1
}
function ridge(x, z) {
  const i = Math.floor(x), j = Math.floor(z)
  const u = T.MathUtils.smoothstep(x - i, 0, 1)
  const v = T.MathUtils.smoothstep(z - j, 0, 1)
  const a = T.MathUtils.lerp(sample(i, j), sample(i + 1, j), u)
  const b = T.MathUtils.lerp(sample(i, j + 1), sample(i + 1, j + 1), u)
  return 1 - Math.abs(T.MathUtils.lerp(a, b, v))
}

export function mountainBelt(coarse) {
  const segments = coarse ? 384 : 768
  const rows = coarse ? 28 : 54
  const points = new Float32Array(segments * (rows + 1) * 3)
  const faces = new Uint16Array(segments * rows * 6)
  const radius = Math.SQRT2 * LIMIT + 51
  for (let i = 0; i < segments; i++) {
    const theta = i * 2 * Math.PI / segments
    const sx = Math.sin(theta), sz = -Math.cos(theta)
    // Keep an open pass towards the eclipse.
    const notch = T.MathUtils.smoothstep(Math.cos(theta - 0.145), 0.89, 0.995)
    const shoulder = 0.18 + ridge(12 * sx, 12 * sz) * 0.09
    const spine = 0.58 + ridge(7 * sx, 7 * sz) * 0.21
    for (let j = 0; j <= rows; j++) {
      const t = j / rows
      const x = sx * (radius + 360 * t), z = sz * (radius + 360 * t)
      const u = x / 107 + 0.26 * ridge(x / 68, z / 68)
      const v = z / 107 + 0.21 * ridge(z / 82, x / 82)
      const mass = ridge(u, v)
      const crags =
        0.53 * ridge(v * 2.3, u * 2.3) + 0.29 * ridge(u * 5, v * 5) + 0.18 * ridge(v * 11, u * 11)
      const fore = Math.max(0, 1 - 4.3 * Math.abs(t - shoulder))
      const back = Math.max(0, 1 - 3.3 * Math.abs(t - spine))
      const relief = (0.06 + mass * 0.55 + crags * 0.55) * (0.76 + 0.24 * crags)
      const y = (73 * fore + 224 * back) * relief * (1 - 0.54 * notch) - 18
      const a = j * segments + i
      points[3 * a] = x
      points[3 * a + 1] = y
      points[3 * a + 2] = z
      if (j === rows) continue
      const b = j * segments + ((i + 1) % segments)
      const k = 6 * a
      faces[k] = a
      faces[k + 1] = b
      faces[k + 2] = a + segments
      faces[k + 3] = a + segments
      faces[k + 4] = b
      faces[k + 5] = b + segments
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(points, 3))
  geo.setIndex(new T.BufferAttribute(faces, 1))
  geo.computeVertexNormals()
  return geo
}

export function escarpment(scene, key) {
  const uniforms = {
    grain: { value: patina() },
    mist: { value: scene.fog.color },
    sun: { value: new T.Vector3() },
    glow: { value: new T.Color() },
    cloud: { value: 0 },
    frost: { value: 0 },
  }
  const peaks = new T.Mesh(
    mountainBelt(matchMedia('(pointer:coarse)').matches),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `
        varying vec3 place, slope;
        void main(){
          place=position;
          slope=normal;
          gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
          // Reserve only the last sliver of depth for distant relief. The
          // near plane and precision of the combat camera are unchanged.
          gl_Position.z=gl_Position.w-.068;
        }
      `,
      fragmentShader: `
        varying vec3 place, slope;
        uniform sampler2D grain;
        uniform vec3 mist, sun, glow;
        uniform float cloud, frost;
        void main(){
          vec3 facet=normalize(cross(dFdx(place),dFdy(place)));
          vec3 n=normalize(mix(slope,facet,.35));
          vec2 uv=place.xz+place.y*vec2(.31,-.57);
          vec3 dust=texture2D(grain,uv*.012).rgb;
          vec3 beds=texture2D(grain,vec2(uv.x+uv.y*.37,place.y-.17*uv.x+16.*dust.r+9.*dust.g)*vec2(.013,.029)).rgb;
          float altitude=place.y+39.*(dust.r-.5)+23.*(beds.g-.5);
          float drift=smoothstep(42.-frost*29.,128.-frost*47.,altitude);
          float snow=drift*smoothstep(.19,.62,n.y+(dust.g-.5)*.8+(beds.r-.5)*.62);
          float ridge=smoothstep(-.16,.64,dot(n,sun)+.42*(dust.g-.5));
          float range=length(place-cameraPosition);
          float haze=.29+.31*smoothstep(230.,1120.,range)+.29*cloud;
          float basin=1.-smoothstep(-2.,117.,altitude);
          vec3 slate=vec3(.039,.042,.047)*(.42+.64*beds.r+.42*dust.g);
          vec3 albedo=mix(slate,vec3(.41,.46,.51),snow);
          vec3 bounce=mist*(.82+.53*n.y)+vec3(.021,.034,.062);
          vec3 rock=albedo*(bounce+glow*ridge*(.37+.66*beds.r));
          vec3 fog=mist*(.63+.61*smoothstep(510.,780.,length(place.xz)));
          float sunset=smoothstep(.04,.44,glow.r-glow.b);
          fog+=mix(vec3(.026,.017,.013),vec3(.064,.021,.011),sunset)*glow.r*basin;
          rock=mix(rock,fog,clamp(haze+basin*.28,0.,1.));
          gl_FragColor=vec4(mix(mist,rock,smoothstep(-7.,21.,place.y)),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    }),
  )
  peaks.name = 'Outer ranges'
  peaks.frustumCulled = false
  peaks.renderOrder = -19
  scene.add(peaks)
  return (visible, cloud, frost) => {
    peaks.visible = visible
    if (!visible) return
    uniforms.sun.value.subVectors(key.position, key.target.position).normalize()
    uniforms.glow.value.copy(key.color).multiplyScalar(key.intensity * 0.32)
    uniforms.cloud.value = cloud
    uniforms.frost.value = frost
  }
}
