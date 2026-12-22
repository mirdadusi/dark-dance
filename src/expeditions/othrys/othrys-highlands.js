import * as T from 'three'
import { stream } from '../../world/grove.js'
import { plants } from '../../render/world/wilds.js'
import { patina } from '../../render/patina.js'
import { chalk, district, ramp, track } from './othrys-terrain.js'
import { othrysLots } from './othrys-obstacles.js'

const { abs, sin, cos, min, max, PI } = Math
// Fault line along a ledge. West fractures rise above the covered road,
// east fractures drop into the caldera. Give the opposite rim a distinct
// skyline cut by the older striations, then carve the two terminal valleys.
export function highland(x, z) {
  const base = chalk(x, z),
    d = max(abs(z) - 748, abs(x))
  const edge = 16 + 13 * district(z) + 2.5 * (1 + sin(z * 0.076))
  if (d <= edge) return base
  const u = x + 0.79 * z,
    v = z - 0.58 * x
  const wall = ramp(d, edge, edge + 8 + 3 * cos(0.14 * v)),
    outer = ramp(d, edge + 29, edge + 73)
  const a = sin(0.099 * v + 0.86 * sin(0.21 * u)),
    b = cos(0.128 * u + 0.71 * cos(0.22 * v))
  const fault = cos(0.44 * v + 0.91 * sin(0.41 * u)) + 0.42 * sin(0.61 * u - 0.73 * v)
  const crest = abs(sin(0.059 * u + cos(0.023 * v))) ** 3
  const strata = 4.3 * abs(a) + 2.3 * b + 2.3 * fault
  const peak = 13 + 29 * crest + 14 * a + 12 * b + strata + 7.5 * sin(0.046 * v - 0.039 * x)
  const side = x < 0 || abs(z) > 748 ? 1 : -1
  const trench = side < 0 ? -50 + 7 * a + strata : 17 + 12 * b + 8 * crest + strata
  return base + wall * (trench * (1 - outer) + peak * outer)
}
const cols = [0]
for (let i = 1; i <= 88; i++) {
  const x = i <= 35 ? i : i <= 62 ? 35 + (i - 35) * 2 : 89 + (i - 62) * 4
  cols.push(x)
  cols.unshift(-x)
}
export function escarpment(from, to) {
  const xyz = [],
    uv = [],
    color = [],
    index = []
  const n = cols.length,
    near = othrysLots.filter(([, z]) => z > from - 18 && z < to + 18)
  for (let z = from; z <= to; z += 2) {
    const city = district(z),
      lane = track(z)
    for (const [j, x] of cols.entries()) {
      const y = highland(x, z)
      xyz.push(x, y, z)
      uv.push(x * 0.21, z * 0.21)
      let shade = 1
      for (const [u, v, w, d] of near) {
        const dist = max(abs(u - x) - w / 2, abs(v - z) - d / 2)
        if (dist < 5) shade = min(shade, 0.27 + 0.73 * ramp(dist, -0.4, 5))
      }
      const road = min(abs(x - lane), abs(x + 12) + 0.4)
      color.push(shade, road, city)
      if (j && z > from) {
        const k = xyz.length / 3 - 1
        index.push(k - n - 1, k - 1, k, k - n - 1, k, k - n)
      }
    }
  }
  const g = new T.BufferGeometry()
  for (const [name, array, size] of [
    ['position', xyz, 3],
    ['uv', uv, 2],
    ['color', color, 3],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(array, size))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
function chalkSurface(surface) {
  const m = new T.MeshStandardMaterial({
    map: surface('forest_ground_04'),
    normalMap: surface('forest_ground_04', true),
    vertexColors: true,
    roughness: 0.89,
  })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      grain: { value: patina() },
      rock: { value: surface('rock_wall_08') },
      paved: { value: surface('cobblestone_floor_08') },
      pavedNormal: { value: surface('cobblestone_floor_08', true) },
    })
    s.vertexShader =
      'varying vec3 land, angle;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nland=position;angle=normal;',
      )
    s.fragmentShader =
      'varying vec3 land, angle; uniform sampler2D grain,rock,paved,pavedNormal;\n' +
      s.fragmentShader
        .replace('#include <color_fragment>', '')
        .replace(
          '#include <map_fragment>',
          `
  vec3 n=normalize(angle);
  vec2 seed=texture2D(grain,land.xz*.033).rg;
  vec2 fine=texture2D(grain,land.xz*.18).rg;
  float noise=seed.g+fine.x-1.;
  float lane=vColor.g+.68*noise;
  float path=1.-smoothstep(2.23,3.8,lane);
  float cart=1.-smoothstep(.056,.25,abs(lane-1.09));
  float city=vColor.b*(1.-smoothstep(16.,28.,abs(land.x)+3.*noise));
  vec3 inlay=texture2D(paved,vMapUv).rgb*vec3(1.48,1.36,1.3);
  vec3 dirt=texture2D(map,vMapUv).rgb;
  vec3 road=(.13+dirt*2.8)*vec3(1.09,.86,.71)*(.91-.39*cart+.23*noise);
  vec3 grass=mix(vec3(.12,.15,.09),vec3(.39,.21,.115),smoothstep(.21,.89,seed.x+fine.g*.29))*(.34+5.8*dirt);
  vec3 earth=mix(mix(grass,road,path),inlay,city);
  vec3 freq=land*vec3(.075,.099,.075);
  vec3 rel=n*n;
  vec3 base=texture2D(rock,freq.xy).rgb*rel.z+texture2D(rock,freq.zy).rgb*rel.x+texture2D(rock,freq.xz).rgb*rel.y;
  vec2 bed=texture2D(grain,vec2(land.z+land.x*.26,land.y*1.7)*.043).rg;
  float stepY=land.y-.036*land.z+1.9*bed.r+.23*noise;
  float split=abs(fract(stepY*.35)-.5);
  float layer=mix(.48,1.,smoothstep(.03,.16,split))*(.85+.22*sin(.85*stepY)+.26*bed.g);
  vec3 limestone=mix(vec3(.48,.27,.25),vec3(1.04,.98,.89),smoothstep(.18,.92,bed.x+seed.g*.32));
  vec3 cliff=limestone*layer*(.11+1.72*base);
  cliff=mix(vec3(.047,.031,.072),cliff,smoothstep(-21.,11.,land.y));
  float face=max(smoothstep(19.,33.,abs(land.x)-.5*noise),1.-smoothstep(.46,.93,n.y+.18*noise));
  diffuseColor.rgb*=mix(earth,cliff,face)*vColor.r*(.64+.51*seed.r+.21*fine.r);
  `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
   vec3 tangentN=mix(texture2D(normalMap,vMapUv).rgb,texture2D(pavedNormal,vMapUv).rgb,city)*2.-1.;
   normal=normalize(tbn*vec3(tangentN.xy*(.48-.37*face),tangentN.z));`,
        )
  }
  return m
}
// Silky oat clusters lean downwind at the exposed lip and grow much
// shorter in the rain shadow of the colonnade.
function oats(atlas, clock) {
  const g = new T.PlaneGeometry(1.3, 1, 1, 2).translate(0, 0.41, 0)
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.017 + 0.466 * uv.getX(i), 0.518 + 0.463 * uv.getY(i))
  const m = new T.MeshLambertMaterial({ map: atlas, alphaTest: 0.28, side: T.DoubleSide })
  m.onBeforeCompile = (s) => {
    s.uniforms.clock = clock
    s.vertexShader =
      'uniform float clock;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   vec2 rootpos=instanceMatrix[3].xz;
   float t=dot(rootpos,vec2(.4,.25))-clock*2.4;
   float h=max(0.,position.y);
   transformed.x+=h*h*(.219+.153*sin(t)+.083*sin(1.96*t-rootpos.x));
   transformed.y*=1.-smoothstep(51.,95.,length((modelMatrix*instanceMatrix[3]).xyz-cameraPosition));`,
      )
  }
  return function (group, from) {
    const rand = stream(48843 + from),
      blades = []
    for (let i = 0; i < 1980; i++) {
      const z = from + rand() * 72,
        x = -9 + rand() * 28
      const gap = abs(x - track(z))
      if (district(z) > 0.36 || gap < 2.66 || abs(x + 8.5) < 0.9) continue
      const patch = 0.44 + 0.28 * sin(0.33 * z - 0.29 * x) + 0.21 * cos(0.68 * x + z * 0.067)
      if (rand() > 0.36 + patch) continue
      const h = (0.38 + 0.53 * rand()) * ramp(gap, 2.4, 3.9) * (0.74 + 0.7 * patch)
      blades.push([x, highland(x, z), z, h, patch])
    }
    if (!blades.length) return
    const mesh = new T.InstancedMesh(g, m, blades.length * 2),
      matrix = new T.Matrix4(),
      tint = new T.Color(),
      size = new T.Vector3()
    for (const [i, [x, y, z, h, c]] of blades.entries()) {
      const yaw = rand() * PI
      for (let j = 0; j < 2; j++) {
        mesh.setMatrixAt(
          i * 2 + j,
          matrix
            .makeRotationY(yaw + j * 1.53)
            .scale(size.set(h * 1.38, h, h * 1.38))
            .setPosition(x, y, z),
        )
        mesh.setColorAt(i * 2 + j, tint.setRGB(1.35 + 0.81 * c, 0.56 + 0.42 * c, 0.36 + 0.14 * c))
      }
    }
    mesh.receiveShadow = true
    group.add(mesh)
  }
}
export function highlands(root, surface, atlas = plants()) {
  const terrain = chalkSurface(surface),
    clock = { value: 0 },
    plant = oats(atlas, clock),
    groups = []
  const rock = new T.IcosahedronGeometry(1, 1),
    shale = new T.MeshStandardMaterial({ roughness: 0.81, map: surface('rock_wall_08') })
  for (let z = -936; z < 936; z += 72) {
    const bed = new T.Mesh(escarpment(z, z + 72), terrain),
      group = new T.Group()
    bed.receiveShadow = true
    root.add(group)
    group.add(bed)
    groups.push(group)
    if (z >= 792 || z < -792) continue
    plant(group, z)
    const rand = stream(37593 + z),
      rocks = []
    for (let i = 0; i < 317; i++) {
      const v = z + 72 * rand(),
        x = rand() > 0.42 ? 3 + 16 * rand() : -19 + 15 * rand()
      if (district(v) > 0.23 || abs(x + 12) < 3.45 || abs(x - track(v)) < 3) continue
      const s = (0.08 + rand() ** 3 * 0.49) * (abs(x) > 16 ? 4 : 0.61)
      rocks.push([x, v, s])
    }
    const bank = new T.InstancedMesh(rock, shale, rocks.length)
    const mat = new T.Matrix4(),
      scale = new T.Vector3(),
      color = new T.Color()
    for (const [j, [x, v, s]] of rocks.entries()) {
      bank.setMatrixAt(
        j,
        mat
          .makeRotationY(rand() * 6)
          .scale(scale.set(s * 1.25, s * 0.66, s * 0.92))
          .setPosition(x, highland(x, v), v),
      )
      const shade = 0.46 + 0.64 * rand()
      bank.setColorAt(j, color.setRGB(shade, 0.86 * shade, 0.75 * shade))
    }
    bank.receiveShadow = true
    group.add(bank)
  }
  return { groups, clock }
}
