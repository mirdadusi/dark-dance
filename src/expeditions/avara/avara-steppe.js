import * as T from 'three'
import { stream } from '../../world/grove.js'
import { plants } from '../../render/world/wilds.js'
import { patina } from '../../render/patina.js'
import { prairie, grade, gorge, ramp, settlement, track } from './avara-terrain.js'
import { avaraWidth, avaraLots, sides } from './avara-obstacles.js'

const { abs, sin, cos, min, max, hypot, PI } = Math

// A belt of sandstone mesas rises above the far rim. Spines have flat
// tops where the hard upper bed survives. The folds below are narrower
// and run diagonally into the gullies rather than following the grid.
export function mesa(x, z) {
  const d = max(abs(x), abs(z) - 665)
  const valley = gorge(z)
  const gap = ramp(abs(x) - avaraWidth(0, z), 0, 7)
  const base = prairie(x, z) - 45 * valley * gap
  if (d <= 68) return base
  const shoulder = ramp(d, 68, 173)
  const fold = sin(0.048 * x + 0.029 * z) + 0.51 * cos(0.059 * z - 0.027 * x)
  const spine = 0.5 + 0.5 * cos(0.059 * x - 0.053 * z + 0.93 * fold)
  const ledge = ramp(spine + fold * 0.077, 0.37, 0.88)
  const split = sin(x * 0.28 - z * 0.086) * cos(0.19 * z + 0.17 * x) + 0.47 * sin(0.44 * z + 0.36 * x)
  const wash = 5.3 * sin(0.028 * z + 0.064 * x + spine) + 3.1 * cos(0.091 * z - 0.092 * x + fold)
  const ridge = 15 + 8.6 * fold + 16 * spine + 11 * ledge + split * (1.15 + 1.8 * ledge)
  return base + (grade(z) - base + ridge) * shoulder + wash * ramp(d, 68, 101)
}
const columns = [0]
for (let i = 1; i <= 88; i++) {
  const x = i <= 16 ? i : i <= 40 ? 16 + (i - 16) * 2 : 64 + (i - 40) * 4
  columns.push(x)
  columns.unshift(-x)
}
export function steppeGeometry(from, to) {
  const position = [],
    color = [],
    index = [],
    uv = []
  const stride = columns.length
  const nearby = avaraLots.filter(([, z]) => z >= from - 13 && z <= to + 13)
  for (let z = from; z <= to; z += 2) {
    const crossing = gorge(z),
      lane = track(z)
    const town = settlement(z)
    for (let i = 0; i < stride; i++) {
      const x = columns[i],
        y = mesa(x, z)
      position.push(x, y, z)
      uv.push(x * 0.276, z * 0.276)
      let shade = 1
      for (const [u, v, w, d] of nearby) {
        const distance = hypot(max(0, abs(x - u) - 0.5 * w), max(0, abs(z - v) - 0.5 * d))
        shade = min(shade, 0.42 + 0.58 * ramp(distance, 0, 4))
      }
      // Distance to the worn centre line and local settlement weight
      // interpolate between rows. Shading stays continuous across tiles.
      color.push(shade, min(abs(x - lane), 20), town * (1 - crossing))
      if (i && z > from) {
        const k = position.length / 3 - 1
        index.push(k - stride - 1, k - 1, k, k - stride - 1, k, k - stride)
      }
    }
  }
  const g = new T.BufferGeometry()
  for (const [k, v, n] of [
    ['position', position, 3],
    ['uv', uv, 2],
    ['color', color, 3],
  ])
    g.setAttribute(k, new T.Float32BufferAttribute(v, n))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

function soil(surface) {
  const m = new T.MeshStandardMaterial({
    map: surface('forest_ground_04'),
    normalMap: surface('forest_ground_04', true),
    vertexColors: true,
    roughness: 0.87,
  })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      grain: { value: patina() },
      paving: { value: surface('cobblestone_floor_08') },
      pavedN: { value: surface('cobblestone_floor_08', true) },
      stone: { value: surface('rock_wall_08') },
    })
    s.vertexShader =
      'varying vec3 site,slope;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n site=position; slope=normal;',
      )
    s.fragmentShader =
      'varying vec3 site,slope;uniform sampler2D grain,stone,paving,pavedN;\n' +
      s.fragmentShader
        .replace('#include <color_fragment>', '')
        .replace(
          '#include <map_fragment>',
          `
  vec2 location=site.xz+site.y*vec2(.55,-.81);
  vec2 noise=texture2D(grain,location*.041).rg;
  vec2 minor=texture2D(grain,location.yx*.19).rg;
  float speckle=noise.y+minor.x-1.;
  float road=vColor.g+.68*speckle;
  float bare=1.-smoothstep(2.24,3.8,road);
  float cobbles=vColor.b*(1.-smoothstep(12.,17.,road+speckle*4.));
  float rut=1.-smoothstep(.07,.36,abs(road-1.24));
  vec3 dust=texture2D(map,vMapUv).rgb;

  float fallow=.25*noise.g+.74*noise.r+.48*minor.g;
  vec3 hay=mix(vec3(.37,.43,.096),vec3(.99,.53,.105),smoothstep(.45,1.04,fallow));
  vec3 meadow=hay*(.18+dust*vec3(3.2,3.5,4.4))*(.45+.56*noise.g);
  vec3 soil=(dust*vec3(2.0,1.67,1.37)+vec3(.09,.058,.032))*(1.-.44*rut);
  vec3 city=texture2D(paving,vMapUv*.74).rgb*vec3(1.16,.94,.78);
  float basin=(1.-smoothstep(41.,98.,abs(site.z+161.)))*smoothstep(3.,11.,road);
  vec3 salt=mix(soil,vec3(.39,.28,.16),smoothstep(.2,.8,minor.r-.19*noise.g));
  vec3 ground=mix(mix(mix(meadow,salt,basin),soil,bare),city,cobbles);
  vec3 N=normalize(slope);
  vec3 weight=N*N;
  vec3 w=site*.086;
  vec3 rock=texture2D(stone,w.xy).rgb*weight.z+texture2D(stone,w.zy).rgb*weight.x+texture2D(stone,w.xz).rgb*weight.y;
  vec2 cuts=texture2D(grain,vec2(site.x+site.z*.73,site.y*.86)*.053).rg;
  float sediment=.38*sin(site.y*1.35+site.x*.12+cuts.x*6.)+.35*(cuts.y-.5)+.46*(noise.y-.5);
  vec3 cliff=rock*mix(vec3(.32,.23,.22),vec3(1.16,.83,.62),.56+.42*sediment+.16*speckle);
  cliff=mix(cliff,vec3(.047,.06,.085),1.-smoothstep(-36.,0.,site.y));
  float erosion=1.-smoothstep(.44,.92,N.y+.28*speckle+.35*(cuts.r-.5));
  float rim=smoothstep(79.,129.,abs(site.x));
  cliff*=.72+.75*cuts.g;
  erosion=max(erosion,rim*.88);
  diffuseColor.rgb*=mix(ground,cliff,erosion)*vColor.r*(.64+.42*noise.r+.32*minor.r);
`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
  vec3 bump=mix(texture2D(normalMap,vMapUv).xyz,texture2D(pavedN,vMapUv*.74).xyz,cobbles)*2.-1.;
  normal=normalize(tbn*vec3(bump.xy*(.61-.49*erosion),bump.z));
`,
        )
  }
  return m
}

// Shared texture atlas as the old Vale, but tall dry ears here sway in
// broad travelling waves. The rooted lower edge and tips move differently.
function reedsMaterial(texture, clock, gust) {
  const m = new T.MeshLambertMaterial({
    map: texture,
    alphaTest: 0.275,
    side: T.DoubleSide,
    vertexColors: true,
  })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { clock, gust })
    s.vertexShader =
      'uniform float clock,gust;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    vec2 bed=instanceMatrix[3].xz;
    float distanceToEye=length((modelMatrix*instanceMatrix[3]).xyz-cameraPosition);
    float density=1.-smoothstep(41.,98.,distanceToEye);
    transformed*=vec3(.69+density*.31,density,.69+density*.31);
    float ripple=dot(bed,vec2(.55,.21))-clock*2.7;
    float wind=.69+.39*sin(ripple)+.2*sin(2.37*ripple+.33*bed.x);
    float h=max(0.,transformed.y);
    transformed.x+=h*h*wind*(.19+.44*gust);
    transformed.y-=h*h*.19*gust*wind;
    transformed.z+=h*.076*sin(.5*ripple+clock*.45);
`,
      )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\n normal*=faceDirection;',
    )
  }
  return m
}
function reedsGeometry(tile) {
  const pos = [],
    uv = [],
    normals = [],
    colors = [],
    index = []
  for (let j = 0; j < 3; j++) {
    const a = (PI * j) / 3
    for (let i = 0; i <= 2; i++) {
      const h = i / 2,
        level = 0.56 + 0.76 * h
      for (const sign of sides) {
        const x = sign * (0.66 - 0.12 * h),
          z = h * h * 0.18
        pos.push(x * cos(a) + z * sin(a), h - 0.092, z * cos(a) - x * sin(a))
        uv.push(0.25 + sign * 0.233 + (tile === 1 ? 0.5 : 0), 0.518 + 0.463 * h - (tile === 2 ? 0.5 : 0))
        normals.push(sign * 0.35 * cos(a), 0.94, -sign * 0.35 * sin(a))
        colors.push(level * 1.35, level, level * 0.74)
      }
      const k = pos.length / 3 - 1
      if (i) index.push(k - 3, k - 2, k, k - 3, k, k - 1)
    }
  }
  const g = new T.BufferGeometry()
  for (const [k, v, n] of [
    ['position', pos, 3],
    ['normal', normals, 3],
    ['color', colors, 3],
    ['uv', uv, 2],
  ])
    g.setAttribute(k, new T.Float32BufferAttribute(v, n))
  g.setIndex(index)
  return g
}
function verge(root, from, to, geometries, material) {
  const random = stream(69471 + from)
  const sprigs = [[], [], []]
  const matrix = new T.Matrix4(),
    tint = new T.Color()
  for (let i = 0; i < 5300; i++) {
    const z = from + (to - from) * random()
    const u = (random() < 0.5 ? 1 : -1) * (2.35 + random() ** 1.62 * 64)
    const road = abs(u - track(z))
    const town = settlement(z)
    if (road < 2.31 + town * 13 || gorge(z) > 0.26) continue
    const shelter = 0.5 + 0.3 * sin(u * 0.18 + z * 0.13) + 0.2 * sin(0.33 * z - 0.23 * u)
    const outer = ramp(abs(u), 17, 66)
    if (random() < outer * outer * (0.83 + 0.47 * shelter)) continue
    const stripe = 0.5 + 0.3 * sin(u * 0.4 - z * 0.36) + 0.18 * cos(z * 0.083 + u * 0.52)
    const lake = 1 - ramp(abs(z + 161), 41, 98)
    if (random() < 0.18 + 0.26 * stripe + 0.51 * town + 0.61 * lake) continue
    const height =
      (0.65 + random() * 0.72) * (0.65 + 0.72 * stripe) * ramp(road, 2.1, 3.8) * (1 + 0.67 * outer)
    const tile = random() < 0.095 + 0.29 * outer ? (random() < 0.5 ? 1 : 2) : 0
    sprigs[tile].push([u, prairie(u, z), z, height, stripe])
  }
  const grass = []
  for (const [tile, list] of sprigs.entries()) {
    if (!list.length) continue
    const tuft = new T.InstancedMesh(geometries[tile], material, list.length)
    for (const [i, [x, y, z, h, c]] of list.entries()) {
      // Keep local X close to the global wind axis across the field.
      matrix
        .makeRotationY((random() - 0.5) * 0.81)
        .scale(new T.Vector3(h * 1.36, h, h * 1.28))
        .setPosition(x, y, z)
      tuft.setMatrixAt(i, matrix)
      tuft.setColorAt(i, tint.setRGB(1.1 + 0.6 * c, 0.93 + 0.42 * c, 0.64 + 0.24 * c))
    }
    tuft.receiveShadow = true
    root.add(tuft)
    grass.push({ tuft, from, to })
  }
  return grass
}

// Wind-bent junipers grow beyond the playable ground, in small sheltered
// groves. One shared branch crown and trunk are instanced per terrain tile.
// The boughs use the Vale's pine atlas, avoiding a separate canopy texture.
function juniper() {
  const pos = [],
    normals = [],
    uv = [],
    color = [],
    index = []
  const random = stream(36012)
  for (let tier = 0; tier < 9; tier++) {
    const t = tier / 9,
      width = 2.27 * (1 - t * 0.84),
      y = 1.96 + 6.78 * t
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3 + 2.403 * tier + random() * 0.25
      const length = width * (0.72 + random() * 0.58)
      for (let j = 0; j <= 2; j++) {
        const d = j * 0.5
        for (const s of sides) {
          const spread = s * width * (0.49 - 0.27 * d),
            h = y + d * 0.68 - s * 0.26 * width + 0.42 * sin(a * 3.1)
          pos.push(0.18 * y + length * d * cos(a) + spread * sin(a), h, length * d * sin(a) - spread * cos(a))
          normals.push(0.55 * cos(a), 0.84, 0.55 * sin(a))
          uv.push(0.517 + 0.46 * d, 0.25 + 0.224 * s)
          const light = 0.56 + 0.55 * t + 0.39 * d
          color.push(0.88 * light, light, 0.87 * light)
        }
        const k = pos.length / 3 - 1
        if (j) index.push(k - 3, k - 2, k, k, k - 1, k - 3)
      }
    }
  }
  const geo = new T.BufferGeometry()
  for (const [name, v, n] of [
    ['position', pos, 3],
    ['normal', normals, 3],
    ['uv', uv, 2],
    ['color', color, 3],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(v, n))
  geo.setIndex(index)
  return geo
}
function copses(root, from, geometry, bark, foliage, trunk) {
  const random = stream(38195 + from)
  const trees = []
  for (const side of sides) {
    for (let i = 0; i < 5; i++) {
      const origin = from + 70 * random()
      const base = 59 + random() * 30
      for (let n = 0; n < 8; n++) {
        const z = origin + 14 * random() - 7,
          x = side * (base + random() * 19 - 8)
        if (abs(x) < avaraWidth(0, z) + 4 || gorge(z) > 0.2 || random() < 0.24) continue
        const y = mesa(x, z)
        if (abs(y - mesa(x + 1.5, z)) > 1.3) continue
        trees.push([x, y - 0.5, z, 0.38 + random() * 0.95, random()])
      }
    }
  }
  if (!trees.length) return []
  const crown = new T.InstancedMesh(geometry, foliage, trees.length)
  const timber = new T.InstancedMesh(bark, trunk, trees.length)
  const matrix = new T.Matrix4(),
    tint = new T.Color()
  for (const [i, [x, y, z, h, c]] of trees.entries()) {
    matrix.makeScale(h, h * (0.78 + c * 0.49), h).setPosition(x, y, z)
    crown.setMatrixAt(i, matrix)
    timber.setMatrixAt(i, matrix)
    crown.setColorAt(i, tint.setRGB(0.78 + 0.46 * c, 0.78 + 0.53 * c, 0.91 + 0.19 * c))
  }
  root.add(crown, timber)
  return [crown, timber]
}

export function steppe(root, surface, texture = plants()) {
  const mat = soil(surface),
    clock = { value: 0 },
    gust = { value: 0 },
    groups = [],
    grass = []
  const foliage = new T.MeshLambertMaterial({
    map: texture,
    alphaTest: 0.16,
    side: T.DoubleSide,
    vertexColors: true,
  })
  const trunk = new T.MeshLambertMaterial({ color: 0x49332b })
  const crown = juniper(),
    bark = new T.CylinderGeometry(0.055, 0.25, 9.2, 5).rotateZ(-0.175).translate(0.68, 3.54, 0)
  const blades = reedsMaterial(texture, clock, gust)
  const geometries = [0, 1, 2].map(reedsGeometry)
  for (let z = -840; z < 840; z += 70) {
    const bed = new T.Mesh(steppeGeometry(z, z + 70), mat)
    bed.receiveShadow = true
    groups.push(bed, ...copses(root, z, crown, bark, foliage, trunk))
    root.add(bed)
    if (z >= -700 && z < 700) grass.push(...verge(root, z, z + 70, geometries, blades))
  }
  return {
    groups,
    update(t, p, wind) {
      clock.value = t
      gust.value = wind
      for (const { tuft, from, to } of grass) tuft.visible = p.z > from - 99 && p.z < to + 99
    },
  }
}
