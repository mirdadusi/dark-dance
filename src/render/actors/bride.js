import { drawCurrent } from '../motion/river-motion.js'
// The Brine Bride wears one opaque suit. A second draw drapes the tulle
// over the same skeleton. Only its uniforms belong to an individual boss.
import * as T from 'three'
import { sculpt } from './features.js'
const { PI, sin, cos, abs, max, min } = Math
const tau = PI * 2
const { damp, smoothstep } = T.MathUtils
const chain = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n, i))
const gilt = [0xdcac65, 0.52]
const pearl = [0xffedc4, 0.24, 0.14]
const silver = [0xc1def0, 0.5]
const tarnish = [0x385566, 0.45]
const glass = [0x50fad8, 0.13, 1.77]
const abyss = [0x092336]
const silk = [0xb6cecd]
const skin = [0x8db5be, 0.03, -2]
const hair = [0x172935, 0.04, -8]
const portrait = {
  mage: 'woman',
  brine: true,
  skin: skin[0],
  hair: hair[0],
  iris: 0x7affeb,
  jaw: 0.87,
  brow: 1.09,
  age: 0.58,
  nose: 0.95,
}

function crown(g) {
  const at = sculpt(g, portrait, false)
  for (const s of [-1, 1]) {
    // Thin iridescent salt trails follow each hollow cheek.
    g.cord(
      tarnish,
      chain(14, (t) => {
        const x = s * (0.057 + 0.007 * sin(t * 4.1 + s) + 0.009 * t)
        const y = 1.973 - t * (s < 0 ? 0.083 : 0.064)
        return [x, y, at(x, y), 0.0007 + 0.0031 * (1 - t)]
      }),
    )
    g.bone = 'pupils'
    g.oval(glass, 0.05 * s, 1.983, 0.158, 0.0076, 0.006, 0.0038)
    g.bone = 'head'
    // Wet strands sweep behind the collar and cling to the shoulders.
    for (let i = 0; i < 19; i++) {
      const t = i / 18
      g.cord(
        i % 4 === 2 ? [0x324451, 0.04, -8] : hair,
        chain(14, (u) => {
          const a = 0.45 + 2.67 * t + 0.64 * smoothstep(u, 0, 0.31)
          const wave = 0.008 * sin(i * 35 + 17 * u)
          const fall = smoothstep(u, 0.1, 0.78)
          const depth = 0.17 * min(1, u * 4) + 0.038 * fall + wave
          return [
            s * (depth * sin(a) + 0.065 * fall + 0.025 * sin(u * 11 + i) * u),
            2.171 - (0.58 + 0.13 * cos(i * 2.16 + s)) * u,
            depth * cos(a) - 0.118 * fall + wave,
            0.001 + 0.031 * (1 - u) ** 0.81,
            0.74 + 0.21 * cos(i * 4),
            ['head', 'mantle', smoothstep(u, 0.61, 1) * 0.66],
          ]
        }),
        0.003,
        5,
      )
    }
    for (let i = 0; i < 3; i++)
      g.cord(
        hair,
        chain(16, (u) => [
          s * (0.08 + 0.082 * sin(u * 2.43) + 0.015 * sin(11 * u + i)),
          2.113 - (0.35 + i * 0.043) * u,
          0.083 + 0.052 * sin(u * 8 + i + s),
          0.00024 + 0.011 * (1 - u) ** 0.92,
        ]),
      )
  }
  g.shell(
    hair,
    0,
    -0.02,
    [
      [2.033, 0.14, 0.145],
      [2.148, 0.132, 0.161],
      [2.185, 0.08, 0.1],
      [2.202, 0.002],
    ],
    24,
  )
  // Scallop ribs swell from the diadem, streaked with dried gold.
  g.shell(
    tarnish,
    0,
    0,
    [
      [2.054, 0.18, 0.185],
      [2.117, 0.202, 0.188],
      [2.16, 0.162],
    ],
    36,
  )
  for (let j = 0; j < 2; j++)
    g.cord(
      gilt,
      chain(48, (t) => [
        (0.183 + 0.025 * j) * sin(tau * t),
        2.056 + 0.066 * j - 0.021 * cos(4 * tau * t),
        (0.198 - 0.004 * j) * cos(tau * t),
      ]),
      0.007,
    )
  for (let i = -8; i < 8; i++) {
    const a = (i * PI) / 8
    const rise = i === 0 ? 0.356 : i % 2 ? 0.167 : 0.281 + 0.042 * cos(7 * i)
    const petal = (t, u, off = 0) => {
      const ridge = cos(t * 16)
      const r = 0.185 + (0.146 - 0.065 * cos(a)) * u ** 1.6 + 0.016 * sin(PI * u) + 0.009 * ridge + off
      const angle = a + t * (0.039 + 0.228 * sin(PI * u * 0.94) ** 0.64)
      const y = 2.088 + rise * u - 0.005 * ridge - 0.044 * t * t * u
      return [r * sin(angle), y, r * cos(angle), 0.5 + 0.39 * u + 0.16 * ridge]
    }
    g.grid(i % 2 ? tarnish : silver, 20, 10, (u, t) => petal(2 * u - 1, t))
    g.cord(
      gilt,
      chain(9, (t) => [...petal(0, t, 0.007).slice(0, 3), 0.012 - 0.008 * t]),
    )
    const [x, y, z] = petal(0, 1, 0.006)
    g.oval(i % 2 ? pearl : glass, x, y, z, 0.009, 0.018, 0.009, 7, 4)
    g.oval(pearl, 0.194 * sin(a), 2.076, 0.207 * cos(a), 0.014, 0.012, 0.014)
  }
  g.oval(gilt, 0, 2.064, 0.212, 0.033, 0.058, 0.011)
  g.oval(glass, 0, 2.06, 0.219, 0.021, 0.039, 0.012)
}

function gown(g) {
  g.bone = 'hips'
  // Bias cut and an asymmetric, threadbare hem. Dye darkens where
  // the skirt has dragged through water. The rear train rides the cape.
  const skirt = (a, v, d = 0) => {
    const wet = smoothstep(v, 0.64, 1)
    const gore = cos(17 * a + 0.83 * sin(5 * v + 2 * a))
    const fold = (0.021 * sin(9 * a + 4 * v) + 0.014 * gore + 0.005 * sin(35 * a - 7 * v)) * (0.33 + v)
    const radius = 0.158 + 0.064 * sin(PI * v) + 0.314 * v ** 2 + fold + d
    const back = (1 - cos(a)) * 0.5
    const drag = back ** 3 * smoothstep(v, 0.27, 0.91)
    return [
      radius * sin(a),
      1.183 - 1.11 * v + wet * (0.048 * sin(27 * a) + 0.026 * sin(51 * a) + 0.041 * sin(13 * a)),
      radius * cos(a) - 0.069 * v - 0.57 * v * v * back ** 3,
      (0.72 + 9 * fold - 0.14 * gore) * (1 - 0.59 * wet),
      ['hips', 'hem', drag * 0.79],
    ]
  }
  g.grid(silk, 128, 26, (u, v) => skirt(u * tau, v), true)
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    g.grid(i % 3 === 0 ? abyss : tarnish, 11, 19, (u, v) =>
      skirt(a + (2 * u - 1) * (0.216 - 0.192 * v ** 2), v * (i % 3 === 0 ? 0.97 : 0.66), 0.006),
    )
    for (const s of [-1, 1]) {
      g.grid(gilt, 1, 18, (u, v) =>
        skirt(a + s * (0.216 - 0.192 * v ** 2 + 0.023 * u), v * (i % 3 === 0 ? 0.97 : 0.66), 0.011),
      )
    }
  }
  g.bone = 'spine'
  g.shell(
    abyss,
    0,
    0,
    [
      [1.011, 0.23, 0.186],
      [1.174, 0.191, 0.171],
      [1.347, 0.191, 0.155],
      [1.481, 0.257, 0.206],
      [1.543, 0.272, 0.211],
      [1.646, 0.283, 0.155],
      [1.697, 0.26, 0.136],
      [1.747, 0.105, 0.109],
    ],
    32,
  )
  g.shell(
    skin,
    0,
    0,
    [
      [1.694, 0.169, 0.132],
      [1.749, 0.094, 0.1],
      [1.805, 0.082, 0.084],
      [1.94, 0.085, 0.081],
    ],
    18,
  )
  for (let j = 0; j < 4; j++) {
    const y = 1.011 + j * 0.056
    g.shell(
      j % 2 ? tarnish : gilt,
      0,
      0,
      [
        [y, 0.236 - 0.01 * j, 0.191 - 0.005 * j],
        [y + 0.021, 0.239 - 0.01 * j, 0.198 - 0.005 * j],
        [y + 0.059, 0.218 - 0.009 * j, 0.186 - 0.004 * j],
      ],
      28,
      (p, a) => [p[0], p[1] - 0.061 * cos(a) ** 6, p[2]],
    )
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      // Layered cuirass plates are fluted in the direction of their arch.
      const leaf = (u, v, d = 0) => {
        const a = 0.02 + (1.24 + 0.32 * v) * u
        const rise = 1.168 + 0.067 * j + 0.175 * u ** 1.45 + 0.119 * v
        const r = 0.203 + 0.013 * j + 0.021 * v + 0.018 * sin(PI * v) + 0.004 * sin(43 * u) + d
        return [s * sin(a) * r, rise, r * cos(a) * 0.87, 0.74 + 0.21 * cos(u * 43)]
      }
      g.grid(j === 4 ? silver : tarnish, 26, 6, (u, v) => leaf(u, v))
      g.grid(gilt, 26, 1, (u, v) => leaf(u, 0.958 + 0.04 * v, 0.006))
    }
    g.oval(silver, s * 0.255, 1.66, 0, 0.136, 0.096, 0.158)
    for (let j = 0; j < 3; j++)
      g.cord(
        gilt,
        chain(17, (t) => [
          s * t * (0.22 - 0.02 * j),
          1.45 + 0.048 * j + (0.23 - 0.033 * j) * t * t,
          0.258 - 0.111 * t * t,
          0.004,
        ]),
      )
  }
  for (const [j, y] of [1.71, 1.735, 1.761].entries())
    g.shell(
      j === 1 ? tarnish : gilt,
      0,
      0,
      [
        [y, 0.146 - 0.015 * j, 0.149 - 0.014 * j],
        [y + 0.026, 0.135 - 0.015 * j, 0.143 - 0.015 * j],
      ],
      24,
    )
  for (let i = -8; i <= 8; i++) {
    const t = i / 8
    g.oval(pearl, t * 0.21, 1.57 + 0.099 * t * t, 0.241 - 0.089 * t * t, 0.011, 0.011, 0.011, 7, 5)
  }
  g.oval(gilt, 0, 1.443, 0.239, 0.048, 0.095, 0.044)
  g.oval(glass, 0, 1.443, 0.271, 0.034, 0.064, 0.022)
}

function sleeve(g, s) {
  const arm = 0.318 * s
  g.bone = 'arm' + s
  g.shell(
    abyss,
    arm,
    0,
    [
      [1.258, 0.065],
      [1.35, 0.076],
      [1.527, 0.096],
      [1.68, 0.083],
    ],
    14,
  )
  g.oval(silver, arm, 1.633, 0, 0.144, 0.139, 0.166)
  for (let j = 0; j < 3; j++) {
    const y = 1.46 + 0.081 * j
    const r = 0.117 + 0.023 * j
    g.shell(
      j === 2 ? silver : tarnish,
      arm,
      0,
      [
        [y + 0.024, r * 0.52],
        [y, r],
        [y + 0.02, r + 0.012],
        [y + 0.107, r - 0.022],
        [y + 0.101, r * 0.5],
      ],
      22,
      (p, a) => [p[0], p[1] - 0.053 * sin(a) * s, p[2], 0.76 + 0.15 * cos(10 * a)],
    )
    g.cord(
      gilt,
      chain(24, (t) => [
        arm + (r + 0.013) * sin(tau * t),
        y + 0.013 - 0.053 * sin(tau * t) * s,
        (r + 0.013) * cos(tau * t),
      ]),
      0.009,
    )
  }
  g.oval(gilt, 0.327 * s, 1.3, 0, 0.076, 0.078, 0.073)
  g.bone = 'elbow' + s
  g.shell(
    silver,
    0.336 * s,
    0,
    [
      [1.005, 0.046, 0.048, 0.009 * s, 0.078],
      [1.116, 0.061, 0.061, 0.003 * s, 0.047],
      [1.23, 0.084, 0.085, 0, 0.019],
      [1.293, 0.061, 0.062, 0, 0],
    ],
    14,
  )
  for (const t of [0, 0.16, 0.71, 0.89]) {
    const y = 1.016 + 0.256 * t
    const r = 0.054 + 0.031 * t
    g.shell(
      gilt,
      0.341 * s,
      0.073 - 0.07 * t,
      [
        [y, r],
        [y + 0.014, r + 0.008],
        [y + 0.032, r],
      ],
      12,
    )
  }
  g.bone = 'hand' + s
  g.oval(skin, 0.346 * s, 0.963, 0.086, 0.049, 0.079, 0.049)
  g.oval(gilt, 0.386 * s, 0.967, 0.081, 0.013, 0.039, 0.037)
  g.oval(glass, 0.399 * s, 0.967, 0.081, 0.009, 0.021, 0.022)
  g.cord(skin, [
    [0.322 * s, 0.973, 0.112, 0.024],
    [0.294 * s, 0.953, 0.133, 0.018],
    [0.301 * s, 0.928, 0.137, 0.012],
  ])
  g.bone = 'digits' + s
  for (let i = 0; i < 4; i++) {
    const x = (0.316 + 0.022 * i) * s
    const z = 0.106 - i * 0.013
    const l = 0.088 - 0.007 * (i - 1) ** 2
    g.cord(skin, [
      [x, 0.943, z, 0.014],
      [x, 0.924, z + 0.009, 0.012],
      [x, 0.944 - 0.65 * l, z + 0.024, 0.01],
      [x + 0.004 * s, 0.938 - l, z + 0.051, 0.006],
    ])
    g.cord(gilt, [
      [x + 0.004 * s, 0.939 - l, z + 0.048, 0.007],
      [x + 0.004 * s, 0.926 - l, z + 0.061, 0.0004],
    ])
  }
}

function trident(g) {
  g.bone = 'hand1'
  const x = 0.346,
    z = 0.119
  g.cord(
    tarnish,
    [
      [x, -0.137, z, 0.002],
      [x, 0.048, z, 0.027],
      [x, 0.93, z, 0.021],
      [x, 1.09, z, 0.027],
      [x, 1.937, z, 0.019],
      [x, 2.127, z, 0.032],
      [x, 2.47, z, 0.001],
    ],
    0.025,
    10,
  )
  for (const side of [-1, 1]) {
    g.cord(
      gilt,
      chain(48, (t) => [
        x + 0.023 * sin(5 * tau * t + side * PI * 0.5),
        0.041 + 1.79 * t,
        z + 0.023 * cos(5 * tau * t + side * PI * 0.5),
      ]),
      0.004,
      4,
    )
    g.cord(
      silver,
      [
        [x, 1.741, z, 0.034],
        [x + side * 0.112, 1.846, z, 0.029],
        [x + side * 0.214, 1.982, z, 0.037],
        [x + side * 0.177, 2.127, z, 0.021],
        [x + side * 0.155, 2.305, z, 0.0002],
      ],
      0.025,
      8,
    )
    g.cord(gilt, [
      [x, 1.687, z, 0.028],
      [x + side * 0.185, 1.86, z, 0.023],
      [x + side * 0.26, 1.998, z, 0.003],
    ])
    g.cord(glass, [
      [x + side * 0.158, 2.002, z, 0.002],
      [x + side * 0.114, 2.084, z, 0.014],
      [x + side * 0.12, 2.195, z, 0.001],
    ])
  }
  for (const y of [0.041, 0.843, 1.078, 1.636, 1.709, 1.848, 1.916, 2.178]) {
    g.shell(gilt, x, z, [
      [y - 0.023, 0.024],
      [y, 0.042],
      [y + 0.026, 0.023],
    ])
  }
  g.oval(glass, x, 2.038, z, 0.058, 0.131, 0.057, 8, 7)
}
export function brideSuit(g) {
  gown(g)
  for (const s of [-1, 1]) sleeve(g, s)
  trident(g)
  crown(g)
}

// The split front and the train share UVs in the rig's finish attribute.
// Their roots stay sewn under the diadem as the veil tears open.
let lace
export function brideVeil(model, g) {
  if (!lace) {
    for (const s of [-1, 1]) {
      g.grid([0xc3ffed, s, 0, 'veil'], 32, 24, (u, v) => {
        const a = s * (u * 1.52 - 0.004)
        const r = 0.221 + 0.049 * sin(v * PI) + 0.147 * v * v + 0.013 * cos(24 * u + 4 * v)
        const t = smoothstep(v, 0.4, 1)
        return [
          r * sin(a),
          2.061 - 0.631 * v + (0.071 * cos(u * 21) + 0.046 * sin(u * 51)) * v ** 5,
          r * cos(a) + 0.045 * sin(v * PI) + 0.026 * v,
          0.69 + 0.26 * cos(24 * u + 4 * v),
          ['head', 'spine', t],
        ]
      })
      g.grid([0xa3eadc, s, 1, 'veil'], 38, 32, (u, v) => {
        const a = 1.11 + 2.03 * u
        const rise = sin(PI * v)
        const r = 0.193 + 1.084 * v + 0.095 * sin(u * 20 + 5 * v) * v
        const weight = smoothstep(v, 0.4, 0.9)
        const y =
          2.106 -
          1.752 * v +
          0.22 * rise * sin(u * 4) -
          0.16 * sin(u * 43 + s) * v ** 5 -
          0.089 * sin(u * 71 + s) * v ** 7
        return [
          s * r * sin(a),
          y,
          r * cos(a) - 0.84 * v - 0.18 * rise,
          0.76 + 0.21 * cos(u * 37 + 3 * v),
          v < 0.4 ? ['head', 'mantle', smoothstep(v, 0.03, 0.4)] : ['mantle', 'train' + s, weight],
        ]
      })
    }
    lace = g.geometry()
  }
  const clock = { value: 0 },
    rent = { value: 0 }
  const material = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexColors: true,
  })
  material.forceSinglePass = true
  material.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock
    shader.uniforms.rent = rent
    shader.vertexShader =
      'attribute vec4 finish; uniform float clock, rent; varying vec3 vLace;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
       float side = finish.x;
       float train = finish.y;
       vLace=finish.zwy;
       float v = vLace.y;
       float wind=sin(10.*v+7.*vLace.x-2.7*clock+side);
       float loose=v*(.025+train*.132);
       transformed.y+=loose*wind;
       transformed.z+=loose*sin(7.*v-2.*clock);
       float tear = rent*(1.-train)*smoothstep(0.,.31,v);
       transformed.x+=side*(v*train*rent*.29 + tear*(.16+.86*v));
       transformed.z-=tear*.66*v;
       transformed.y+=tear*v*.46;`,
      )
    shader.fragmentShader =
      'varying vec3 vLace; uniform float rent;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
       vec2 weave=vLace.xy*mix(vec2(34.,50.),vec2(91.,140.),vLace.z);
       weave=mat2(.707,.707,-.707,.707)*weave;
       vec2 stitch=abs(fract(weave)-.5);
       float fade=smoothstep(.22,1.,fwidth(weave.x));
       float thread=(1.-smoothstep(.043,.043+max(fwidth(stitch.x),.064),min(stitch.x,stitch.y)))*(1.-fade);
       float rim = min(vLace.x,1.-vLace.x);
       float edge = 1.-smoothstep(.008,.015,min(rim,1.-vLace.y));
       float filigree=1.-smoothstep(.018,.056,abs(sin(53.*vLace.x)+cos(vLace.y*94.)));
       vec2 curl=fract(vLace.xy*vec2(12.,17.))-.5;
       float petal=abs(length(curl)-.29-.081*cos(5.*atan(curl.y,curl.x)));
       float blossom=1.-smoothstep(.012,.012+max(.048,fwidth(petal)),petal);
       float embroidery=max(edge, max(blossom,filigree)*smoothstep(.72,.93,vLace.y));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.72,.35),max(embroidery,rent*.72));
       diffuseColor.a*=.189+.13*thread+.46*embroidery;
       diffuseColor.a*=1.-rent*(1.-vLace.z);
       if(diffuseColor.a<.01) discard;`,
      )
  }
  const mesh = new T.SkinnedMesh(lace, material)
  mesh.name = 'brideVeil'
  model.add(mesh)
  mesh.bind(model.skeleton, model.bindMatrix)
  mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 1, -0.65), 3.1)
  return {
    material,
    update(time, open, death) {
      rent.value = open
      clock.value = time
      material.opacity = (1 - 0.7 * open) * (1 - death)
    },
  }
}

// The bell tears the veil first. The clavicles yield, the head follows
// and the arms open. Latch only the opening edge, even on a short update.
export function bridalMotion(b, veil, magic, gaze, brine, sun) {
  let open = 0,
    reel = 0,
    broken = false
  const pose = new T.Quaternion(),
    angles = new T.Euler()
  return (time, dt, params, fall, impact, turn, speed, look, strike) => {
    const rupture = params.unveiled > 0
    if (rupture && !broken) reel = 1
    broken = rupture
    reel = damp(reel, 0, 4.7, dt)
    open = damp(open, broken ? 1 : 0, broken ? 6.7 : 3.9, dt)
    const wind = strike.wind,
      push = strike.swing
    const sway = sin(1.71 * time),
      breath = cos(2.11 * time)
    const flinch = impact.flinch + 0.73 * reel * open
    const alive = 1 - fall
    const recoil = impact.recoil + reel * 0.63
    b.hips.position.set(
      0.03 * sway,
      0.175 + alive * (0.914 + 0.037 * breath + 0.083 * wind - 0.056 * push - 0.035 * recoil),
      0.121 * push - 0.092 * wind - 0.103 * recoil,
    )
    b.hips.rotation.set(-1.584 * fall, 0.13 * sway + 0.17 * wind - 0.22 * push, 0.063 * turn)
    b.spine.rotation.set(
      0.053 * speed - 0.185 * wind + 0.217 * push - 0.272 * recoil,
      -0.23 + 0.417 * wind - 0.228 * push + 0.11 * turn,
      0.158 * impact.lateral - 0.034 * sway,
    )
    b.head.rotation.set(
      0.172 - 0.123 * wind - 0.137 * push - 0.279 * flinch,
      0.182 - 0.56 * wind + 0.329 * push + 0.52 * look,
      0.079 * sway + 0.131 * flinch,
    )
    b.jaw.rotation.x = 0.021 + 0.073 * wind + 0.136 * push + 0.211 * flinch
    b.brow.position.y = 0.21 - 0.005 * wind + 0.007 * push
    b.lids.scale.y = alive * (1 - 0.5 * flinch) + 0.025 * fall
    b.pupils.position.x = 0.0026 * look
    // Draw the left hand high, palm up. Rotate the forearm and reach
    // out with the open hand as the tide is released.
    const left = b['arm-1']
    left.rotation.set(
      -0.227 - 0.091 * sway - 0.591 * wind - 1.25 * push + 0.37 * recoil,
      0.23 - 0.14 * push,
      -0.39 - 0.081 * breath - 1.069 * wind + 0.32 * push - 0.61 * flinch,
    )
    b['elbow-1'].rotation.set(
      -0.672 - 0.541 * wind + 0.556 * push,
      -0.064 - 0.46 * wind,
      0.037 - 0.321 * wind,
    )
    b['hand-1'].rotation.set(
      0.206 - 0.378 * wind + 0.738 * push,
      0.318 + 0.416 * wind - 0.948 * push,
      0.13 * sway + 0.617 * wind - 0.416 * push,
    )
    b['digits-1'].rotation.z = 0.34 * wind - 0.41 * push + 0.052 * breath
    // Counter-rotate the wrist so the shaft stays upright until release.
    b.arm1.rotation.set(
      -0.094 + 0.097 * breath - 0.417 * wind - 0.29 * push,
      0,
      0.599 + 0.322 * wind + 0.061 * sway + 0.276 * flinch,
    )
    b.elbow1.rotation.set(-0.767 - 0.28 * wind + 0.218 * push, 0, -0.196)
    pose.setFromEuler(
      angles.set(0.108 - 0.355 * wind + 0.747 * push, 0.216 * wind, -0.168 - 0.17 * wind + 0.065 * push),
    )
    b.hand1.quaternion.multiplyQuaternions(b.arm1.quaternion, b.elbow1.quaternion).invert().multiply(pose)
    b.digits1.rotation.x = -0.57
    b['digits-1'].rotation.x=0
    if(params.mill) drawCurrent(b,params.mill.phase,params.mill.remaining,alive)
    veil.update(time, open, fall)
    magic.material = gaze.material = broken ? sun : brine
    magic.scale.setScalar(0.81 + 0.107 * breath + 1.276 * wind + 0.37 * push)
    gaze.scale.setScalar(0.214 + 0.172 * wind + 0.031 * breath)
    magic.visible = gaze.visible = !params.dead
  }
}
