import * as T from 'three'

// One small, seamless texture for slow changes in pigment, speckles and
// grime. Using world-space coordinates carries the stains over masonry seams.
let texture
export function patina() {
  if (texture) return texture
  const n = 256
  let seed = 629163
  const noise = new Float32Array(n * n)
  for (let i = 0; i < noise.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    noise[i] = seed / 4294967296
  }
  // Every octave divides 64 exactly. Reuse its interpolation curve at
  // integer strides, keeping double precision until the final byte write.
  const weights = new Float64Array(64)
  for (let i = 0; i < weights.length; i++) weights[i] = T.MathUtils.smoothstep(i, 0, 64)
  const data = new Uint8Array(n * n * 4)
  const mix = T.MathUtils.lerp
  function at(i, j) {
    return noise[(i & 255) + n * (j & 255)]
  }
  function noiseAt(x, y, w) {
    const i = x & -w,
      j = y & -w
    const u = weights[(x - i) * (64 / w)]
    const v = weights[(y - j) * (64 / w)]
    return mix(mix(at(i, j), at(i + w, j), u), mix(at(i, j + w), at(i + w, j + w), u), v)
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (x + n * y) * 4
      const grain = noiseAt(x, y, 8)
      const cloud =
        0.43 * noiseAt(x, y, 64) +
        0.31 * noiseAt(x, y, 32) +
        0.16 * noiseAt(x, y, 16) +
        0.1 * grain
      const fleck = 0.47 * grain + 0.31 * noiseAt(x, y, 4) + 0.22 * noiseAt(x, y, 2)
      data[i] = 255 * cloud
      data[i + 1] = 255 * fleck
      data[i + 2] = 255 * at(x, y)
      data[i + 3] = 255
    }
  texture = new T.DataTexture(data, n, n)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
}

export function weathering(shader, type) {
  shader.uniforms.patina = { value: patina() }
  const cloth = type === 'cloth' || type === 'banner'
  const floor = type === 'tile' || type === 'cobble'
  const glass = type === 'glow'
  const plate = type === 'metal'
  const shading = cloth
    ? `
      float fold = sin(place.x*12.+place.y*1.41+patinaRGB.r);
      diffuseColor.rgb*=.72+.1*fold+.32*age;
    `
    : glass
      ? `
      // Leaded diamonds and tonal variation in vertical stained glass panes.
      vec2 lead = (place.xx + vec2(place.y,-place.y)*.74 + place.z*.49)*1.48;
      vec2 cell = abs(fract(lead)-.5);
      float rim = max(cell.x,cell.y);
      float lattice = 1.-.54*smoothstep(.457,.49,rim);
      float panes = .89+.18*sin(dot(floor(lead),vec2(71.37,58.4)));
      glassTint=mix(1.,lattice*panes,smoothstep(.91,2.1,place.y));
      glassTint*=.64+.68*patinaRGB.r+.19*age;
      diffuseColor.rgb*=glassTint;
    `
      : plate
        ? `
      diffuseColor.rgb*=.54+.77*patinaRGB.g+.2*patinaRGB.b;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.039,.071,.064),.51*age);
    `
        : floor
          ? `
      float wet = smoothstep(.57,.74,age);
      roughnessFactor=mix(roughnessFactor,.24,wet*.74);
      diffuseColor.rgb*=1.17-.46*age-.25*wet;
      diffuseColor.rgb*=mix(vec3(1.),vec3(.77,.84,.83),smoothstep(.59,.78,patinaRGB.r));
    `
          : `
      float soiling = (1.-smoothstep(-.05,1.28+patinaRGB.r,place.y));
      diffuseColor.rgb *= (.89+.25*patinaRGB.g)*(1.-.53*age*soiling);
      diffuseColor.rgb *= mix(vec3(1.),vec3(.64,.74,.56),age*age*.57);
    `
  shader.fragmentShader =
    'uniform sampler2D patina;\n' +
    shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      `
      #include <roughnessmap_fragment>
      vec3 place = (vec4(-vViewPosition,0.) * viewMatrix).xyz + cameraPosition;
      vec3 patinaRGB=texture2D(patina,(place.xz+place.y*vec2(.31,-.85))*.117).rgb;
      float age=smoothstep(.35,.68,dot(patinaRGB,vec3(.65,.25,.10)));
      float glassTint=1.;
      ${shading}
    `,
    )
  if (plate)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float polish = smoothstep(-.12,.93,reflected.y) + .43*pow(1.-abs(reflected.y),9.);
      outgoingLight+=diffuseColor.rgb*(.43-.13*age)*polish;
      #include <opaque_fragment>
  `,
    )
}
