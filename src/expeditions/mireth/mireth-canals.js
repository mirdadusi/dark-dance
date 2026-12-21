import * as T from 'three'
import { stream } from '../../world/grove.js'
import { patina } from '../../render/patina.js'
import { reflectSky } from '../../render/world/water-sky.js'
import { causeway, spans, grade } from './mireth-terrain.js'
import { cityPiers, cityCuts, sides } from './mireth-obstacles.js'
import { lantern, copper, timber, mint, brass, honey, needle } from './mireth-lanterns.js'
const { abs, PI } = Math

// A small surface of crossed travelling waves. At grazing angles show the
// moving cloud deck. At steep angles reveal the lanterns and drowned streets.
export function pool(root, sky, indoors = false) {
  const clock = { value: 0 }
  const material = new T.MeshBasicMaterial({ map: patina(), transparent: true, depthWrite: false })
  material.onBeforeCompile = (s) => {
    s.uniforms.clock = clock
    if (!indoors) reflectSky(s, sky)
    s.vertexShader =
      'varying vec3 ripplePoint;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
 #include <begin_vertex>
 ripplePoint=(modelMatrix*vec4(position,1.)).xyz;
 `,
      )
    s.fragmentShader =
      'varying vec3 ripplePoint;uniform float clock;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
 vec2 q=ripplePoint.xz;
 vec3 fine=texture2D(map,q*vec2(.081,.15)+vec2(.023,-.017)*clock).rgb-.5;
 vec3 crossWave=texture2D(map,q.yx*vec2(.13,.21)-.029*clock+.12*fine.rb).rgb-.5;
 vec2 slope=.24*fine.rg+.28*crossWave.rg;
 vec3 eye=normalize(ripplePoint-cameraPosition);
 vec3 ray=reflect(eye,normalize(vec3(slope.x,1.,slope.y)));
 float edge=pow(clamp(1.+eye.y,.0,1.),3.);
 vec3 colour=vec3(.007,.126,.118)*(.72+crossWave.x)*${indoors ? '0.85' : '(.35+.86*waterDay)'};
 vec3 sky=${indoors ? 'vec3(.029,.164,.157)' : 'skyOnWater(ray)*vec3(.89,1.,.88)'};
 ${
   indoors
     ? ''
     : 'sky+=mix(vec3(.33,.56,.94),vec3(1.,.89,.63),waterDay)*waterDirect*pow(max(0.,dot(ray,waterLight)),221.);'
 }
 float gleam=pow(clamp(.89*crossWave.g+.78*fine.r+.32,0.,1.),5.);
 diffuseColor=vec4(mix(colour,sky,.18+.66*edge)+gleam*vec3(.61,.85,.82),.5+.43*edge+.09*gleam);
 `,
      )
  }
  material.customProgramCacheKey = () => (indoors ? 'mireth-pool' : 'mireth-river')
  const water = new T.Mesh(
    new T.PlaneGeometry(indoors ? 70 : 320, indoors ? 132 : 1760).rotateX(-PI * 0.5),
    material,
  )
  water.position.set(0, indoors ? 0.052 : 0, indoors ? -21 : 0)
  root.add(water)
  return (t) => (clock.value = t)
}

// Arched decks share their seam positions with the world height field.
// The thin sides are part of the same mesh so the rise reads in profile.
export function decking(sections) {
  const pos = [],
    uv = [],
    index = [],
    colour = []
  for (const [x, w, from, to] of sections) {
    const n = Math.ceil((to - from) * 2)
    let first = pos.length / 3
    for (let k = 0; k <= n; k++) {
      const z = from + ((to - from) * k) / n,
        y = causeway(x, z)
      for (const [offset, h, light] of [
        [-1, -0.4, 0.15],
        [-1, 0, 0.7],
        [-0.9, 0, 1],
        [0.9, 0, 1],
        [1, 0, 0.7],
        [1, -0.4, 0.15],
      ]) {
        const u = x + w * 0.5 * offset
        pos.push(u, y + h, z)
        uv.push((u + h) * 0.32, z * 0.32)
        colour.push(light, light, light)
        const i = pos.length / 3 - 1
        if (k && (i - first) % 6) index.push(i - 7, i - 1, i, i - 7, i, i - 6)
      }
    }
  }
  const g = new T.BufferGeometry()
  for (const [key, arr, size] of [
    ['position', pos, 3],
    ['uv', uv, 2],
    ['color', colour, 3],
  ])
    g.setAttribute(key, new T.Float32BufferAttribute(arr, size))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
export function bridgePanels(south, north) {
  const panels = [
    [0, 9.82, north, south],
    [-12, 5.25, north, south],
    [12, 5.25, north, south],
  ]
  for (const s of sides) {
    panels.push([s * 7.143, 4.466, north, north + 3.82], [s * 7.143, 4.466, south - 3.82, south])
  }
  return panels
}

function boards(surface) {
  const m = new T.MeshStandardMaterial({
    map: surface('wood_planks'),
    normalMap: surface('wood_planks', true),
    vertexColors: true,
    roughness: 0.72,
  })
  m.onBeforeCompile = (s) => {
    s.uniforms.moss = { value: patina() }
    s.vertexShader =
      'varying vec3 road;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n road=position;')
    s.fragmentShader =
      'varying vec3 road; uniform sampler2D moss;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
 #include <map_fragment>
 vec2 displaced=road.xz;
 vec3 shade=texture2D(moss,.068*displaced).rgb;
 vec3 grit=texture2D(moss,.51*displaced).rgb;
 float x=abs(road.x);
 float seam=min(abs(x-4.42),abs(abs(x-12.)-2.18));
 float wet=clamp(.65*grit.y+.63*shade.x-.45,0.,1.);
 float lichen=smoothstep(.57,.74,.5*(shade.x+grit.x)+.31*(1.-smoothstep(.0,1.56,seam)));
 vec3 grain=diffuseColor.rgb*(.81+.55*shade.b)*(1.-wet*.51);
 vec3 mossy=grain*vec3(.43,.88,.25)+vec3(.017,.041,.013)*grit.g;
 diffuseColor.rgb=mix(grain,mossy,lichen);
 float inlay=1.-smoothstep(.03,.057,seam);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.21,.07)*(.32+grit.x),inlay);
 `,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=.77-.36*wet;')
  }
  return m
}

// Lotus pads sit just above the waterline in pockets of still water.
// The divided petals tint the water green between the half-sunken roofs.
function lilies(b, x, z, random) {
  for (let i = 0; i < 8; i++) {
    const u = x + random() * 2 - 1,
      v = z + random() * 4 - 2,
      r = 0.23 + 0.38 * random()
    const shade = i % 2 ? 0x5d974f : 0x245d36
    b.drum('cloth', shade, u, 0.048, v, r, r, 0.03, 8)
    if (i % 4 === 0) {
      for (let j = 0; j < 6; j++) {
        const a = (j * PI) / 3
        b.beam('cloth', 0xf3bacc, u, 0.09, v, u + 0.16 * Math.cos(a), 0.28, v + 0.16 * Math.sin(a), 0.093)
      }
      b.sphere('glow', honey, u, 0.26, v, 0.064)
    }
  }
  for (let i = 0; i < 18; i++) {
    const a = (i * PI) / 9,
      v = z + random() * 2 - 1,
      h = 1 + 1.6 * random()
    const top = [x + 0.5 * Math.cos(a), h, v + 0.6 * Math.sin(a)]
    b.beam('cloth', 0x759442, x, -0.1, v, ...top, 0.054)
    if (i % 3 === 0) b.drum('cloth', 0x9e5e29, ...top, 0.071, 0.071, 0.39, 6)
  }
}
function number(b, x, y, z, n) {
  const digits = String(n)
  b.box('wood', timber, x, y, z, 1.02, 0.91, 0.17)
  const segments = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg']
  for (let i = 0; i < digits.length; i++) {
    const X = x + (i - (digits.length - 1) / 2) * 0.433
    for (const part of segments[digits[i]]) {
      const [dx, dy] = [
        [0, 0.3],
        [0.15, 0.15],
        [0.15, -0.15],
        [0, -0.3],
        [-0.15, -0.15],
        [-0.15, 0.15],
        [0, 0],
      ][part.charCodeAt(0) - 97]
      b.box('glow', honey, X + dx, y + dy, z + 0.116, dx ? 0.051 : 0.254, dx ? 0.257 : 0.048, 0.054)
    }
  }
}
function walk(b, from, to) {
  const n = Math.round((to - from) / 6)
  for (let i = 1; i < n; i++) {
    const z = from + (i * (to - from)) / n
    for (const x of [-14.45, -9.6, -4.75, 4.75, 9.6, 14.45]) {
      const y = causeway(x, z)
      const rise = abs(x - 12) < 3
      b.drum('wood', timber, x, y * 0.5 - 0.53, z, 0.18, 0.27, y + 2.4, 6)
      b.drum('metal', copper, x, y + 0.51, z, 0.21, 0.21, 0.12, 6)
      if (i < n - 1) {
        const Z = z + (to - from) / n,
          Y = causeway(x, Z)
        b.beam('wood', timber, x, y + 0.58, z, x, Y + 0.58, Z, 0.115)
        if (rise) b.beam('wood', timber, x, y - 0.38, z, x, Y - 2.3, Z, 0.23)
      }
    }
    if (i % 3 === 1) {
      const x = -14.45,
        y = grade(z)
      lantern(b, x, y + 1.65, z, honey, 0.7, true)
      number(b, x, y + 0.77, z + 0.23, 1 + Math.floor((555 - z) / 18))
      b.drum('metal', brass, x, y + 0.99, z, 0.09, 0.115, 1)
      // A line of inlaid bronze discs points down the lantern canal.
      for (let j = 0; j <= Math.min(3, i / 3); j++)
        b.drum('glow', honey, -12 + j * 0.42 - 0.63, y + 0.018, z, 0.104, 0.11, 0.015, 8)
    }
  }
  for (const s of sides) {
    const z = s === 1 ? from + 5 : to - 5
    // Brass leaf with a visible midrib on the elevated east walk.
    needle(b, 12, causeway(12, z) + 0.045, z, s)
  }
}
// Roof ridges, arcades and paired green lamps of the streets below.
function drowned(b, x, z, h, k) {
  const wall = 0x536e65
  b.drum('stone', wall, x, h - 5, z, k, k + 0.64, 9, 8)
  b.drum('stone', 0x46746d, x, h - 0.14, z, k + 0.58, k + 0.22, 0.79, 8)
  b.drum('roof', 0x225d5e, x, h + 1.14, z, 0.31, k + 0.6, 2.4, 8)
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3,
      X = x + Math.sin(a) * k,
      Z = z + Math.cos(a) * k
    b.box('glow', 0x4bddab, X, h - 2.2, Z, 0.6, 1.48, 0.46, a)
    b.box('stone', wall, X, h - 2.24, Z, 0.11, 1.63, 0.65, a)
  }
  b.drum('metal', copper, x, h + 2.54, z, 0.06, 0.24, 0.84, 6)
}
export function cityPanels(from, to, width) {
  const cuts = cityCuts.filter(([, z]) => from < z && z < to)
  const seams = [...new Set([from, to, ...cuts.flatMap(([, z, , d]) => [z - d, z + d])])].sort(
    (a, b) => a - b,
  )
  const out = []
  for (let i = 1; i < seams.length; i++) {
    const a = seams[i - 1],
      b = seams[i],
      edge = width + 0.4
    let start = -edge
    for (const [x, z, w, d] of cuts
      .filter(([, z, , d]) => Math.abs((a + b) / 2 - z) < d)
      .sort((a, b) => a[0] - b[0])) {
      out.push([(start + x - w) / 2, x - w - start, a, b])
      start = x + w
    }
    out.push([(start + edge) / 2, edge - start, a, b])
  }
  return out
}
export function canals(root, piece, surface, sky) {
  const groups = [],
    mat = boards(surface),
    random = stream(69471)
  function deck(sections) {
    const g = new T.Mesh(decking(sections), mat)
    g.receiveShadow = true
    root.add(g)
    groups.push(g)
  }
  for (const pier of cityPiers) deck(cityPanels(...pier))
  groups.push(
    piece((b) => {
      for (const [x, z, w, d] of cityCuts) {
        const y = grade(z)
        for (const s of sides) {
          const u = x + s * w
          b.box('metal', copper, u, y, z, 0.14, 0.12, d * 2)
          b.box('wood', timber, x, y, z + d * s, w * 2, 0.24, 0.14)
          for (const k of [-0.92, 0, 0.92])
            b.drum('wood', timber, u, y * 0.5, z + k * d, 0.195, 0.22, y + 1.49, 7)
        }
        for (const s of sides) lilies(b, x, z + s * d * 0.69, random)
      }
    }),
  )
  for (const [south, north] of spans) {
    deck(bridgePanels(south, north))
    groups.push(piece((b) => walk(b, north, south)))
  }
  for (let z = -700; z < 700; z += 100) {
    groups.push(
      piece((b) => {
        b.box('stone', 0x112421, 0, -6.2, z + 50, 190, 0.4, 100)
        for (const s of sides) {
          for (let j = 0; j < 4; j++)
            drowned(
              b,
              s * (29 + random() * 15),
              z + j * 25 + random() * 6,
              random() * 11 - 2,
              3 + random() * 4,
            )
          for (let j = 0; j < 4; j++) {
            const a = z + 25 * j + 5
            if (cityPiers.some(([u, v]) => a >= u - 4 && a <= v + 4)) continue
            lilies(b, s * 15.95, a, random)
            lilies(b, s * 7.2, a + 5, random)
          }
          for (let j = 0; j < 7; j++) {
            const Z = z + j * 14
            if (cityPiers.some(([a, e]) => Z >= a && Z <= e)) continue
            drowned(b, s * 7.2, Z, -2.62 + random() * 0.23, 1.63)
          }
        }
      }),
    )
  }
  return { groups, flow: pool(root, sky) }
}
