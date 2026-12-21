import * as T from 'three'
import { NORTH } from './norrveil-plan.js'
import { fjordWidth, fjordHeight, northObstacles, hummocks } from './norrveil-obstacles.js'
import { forest } from './norrveil-firs.js'
import { shard, glaze } from './norrveil-ice.js'
import { nightSky } from './norrveil-sky.js'
import { patina } from '../../render/patina.js'
import { stream } from '../../world/grove.js'

const { PI, sin, cos, abs, max, min, hypot } = Math
const floor = (u, z) => fjordHeight(u + NORTH, z)

// Frost, scoured ice and worn paving share a single surface and depth buffer.
// A baked foundation-distance channel keeps soft shadows at lower quality.
function snowfield(root, surface, clock) {
  const geo = new T.PlaneGeometry(154, 194, 154, 194).rotateX(-PI / 2)
  const { position: p, uv } = geo.attributes
  const shade = new T.BufferAttribute(new Float32Array(p.count), 1)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i)
    let d = 8
    for (const o of northObstacles) {
      if (abs(z - o.z) > 14) continue
      const u = max(0, abs(x + NORTH - o.x) - (o.halfX || 0))
      const v = max(0, abs(z - o.z) - (o.halfZ || 0))
      if (u < 7) d = min(d, hypot(u, v) - o.r)
    }
    const edge = max(0, z - 83.6, abs(x) - fjordWidth(z) - 0.7)
    p.setY(i, max(-8, floor(x, z) - 0.57 * edge * edge))
    shade.setX(i, T.MathUtils.smoothstep(d, -0.45, 3.8))
    uv.setXY(i, x / 4.5, -z / 4.5)
  }
  geo.setAttribute('foundation', shade)
  geo.computeVertexNormals()
  const mat = new T.MeshStandardMaterial({
    map: surface('cobblestone_floor_08'),
    normalMap: surface('cobblestone_floor_08', true),
  })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      grain: { value: patina() },
      snow: { value: surface('clay_plaster', true) },
      clock,
    })
    s.vertexShader =
      'attribute float foundation;varying float contact; varying vec2 point;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    contact=foundation;
    point=position.xz;`,
      )
    s.fragmentShader =
      'varying float contact; varying vec2 point;uniform sampler2D grain,snow;uniform float clock;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      vec2 n=texture2D(grain,point*.046).rg-.5;
      vec2 u=point*.23+.042*n;
      vec2 noise=texture2D(grain,u).gb-.5;
      float fissure=abs(n.x-.16*n.y+.023*noise.x);
      float vein=(1.-smoothstep(.0,.012,fissure))*.48 + (1.-smoothstep(.0,.002,fissure))*.82;
      float town=smoothstep(22.,32.,abs(point.y)+3.*n.x);
      float crossroad=min(abs(point.y-55.),abs(point.y+51.));
      float side=min(abs(point.x-26.),abs(point.x+26.));
      float road=min(abs(point.x),min(crossroad,side));
      float path=town*(1.-smoothstep(1.7,3.15,road+2.7*n.x+1.4*noise.x));
      vec3 cobble=texture2D(map,vMapUv).rgb;
      float drift=.3+.45*n.x+.34*noise.x+.18*n.y+.18*noise.y;
      float ice=1.-smoothstep(.06,.64,.59+1.3*n.x+n.y*.31-drift+town+.085*(abs(point.x)-11.));
      ice*=1.-smoothstep(.04,.97,town);
      vec3 lake=vec3(.014,.092,.146)*(.48+drift+vein*1.76);
      vec3 powder=vec3(.75,.86,.92)*(.46+drift);
      diffuseColor.rgb=mix(mix(powder,lake,ice),cobble*vec3(.56,.64,.71)+.071*drift,path);
      diffuseColor.rgb*=mix(.42,1.,contact);`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
      float roughnessFactor=mix(.88-.28*path,.15,ice);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      vec3 rockN=texture2D(normalMap,vNormalMapUv).xyz;
      vec3 iceN=texture2D(snow,u).xyz;
      vec3 w=mix(iceN,rockN,path)*2.-1.;
      w.xy*=.47+.41*path-.38*ice;
      normal=normalize(tbn*w);`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float polish=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      float trail=.65+.35*sin(.54*clock+point.x*.8+2.4*n.x);
      outgoingLight+=vec3(.059,.46,.54)*ice*(vein*.24+.55*polish*trail);
      outgoingLight+=diffuseColor.rgb*.102;
      #include <opaque_fragment>`,
        )
  }
  const mesh = new T.Mesh(geo, mat)
  mesh.receiveShadow = true
  root.add(mesh)
}

// Concentric ridged relief. Surface normals determine which faces hold snow.
// Rock grain darkens the shadowed ravines between adjacent buttresses.
function mountains(root, surface, random) {
  const n = 360,
    m = 33
  const geo = new T.PlaneGeometry(1, 1, n, m)
  const { position: p, uv } = geo.attributes
  const color = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
  const c = new T.Color(),
    dark = new T.Color(0x485a6f),
    bright = new T.Color(0xd2e7fa)
  for (let i = 0; i <= m; i++) {
    const a = i / m
    for (let j = 0; j <= n; j++) {
      const th = (j * 2 * PI) / n
      const ridge = sin(9 * th + 0.35 * a) + 0.52 * cos(19 * th + a) + 0.21 * sin(53 * th - 2 * a)
      const u = sin(th),
        v = cos(th)
      const radius = 1.04 + 1.45 * a + 0.049 * ridge + 0.045 * random()
      const x = u * 71 * radius,
        z = v * 93 * radius
      const rough = abs(0.83 * sin(5 * th) + 0.46 * cos(14 * th - 0.4 * a)) + 0.24 * ridge
      const y =
        -4 + min(a * 1.98, 1) * max(0.8, 2.1 - a * 1.6) * (12 + 35 * rough + 8 * random()) + 3.5 * random()
      const k = i * (n + 1) + j
      const inlet = v > 0 ? T.MathUtils.smoothstep(abs(u), 0.04, 0.47) : 1
      p.setXYZ(k, x, (y + 4) * inlet - 4, z + (1 - inlet) * 47)
      uv.setXY(k, j / 4, (y + 8 * a) / 11)
    }
  }
  geo.computeVertexNormals()
  for (let i = 0; i < p.count; i++) {
    const dust = abs(geo.attributes.normal.getY(i)) * 0.86 + p.getY(i) * 0.005 + random() * 0.15
    c.copy(dark).lerp(bright, T.MathUtils.smoothstep(dust, 0.42, 0.71))
    color.setXYZ(i, c.r, c.g, c.b)
  }
  geo.setAttribute('color', color)
  root.add(
    new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ vertexColors: true, map: surface('clay_plaster'), side: T.DoubleSide }),
    ),
  )
}

export function fjord(root, piece, surface, sky) {
  const clock = { value: 0 },
    random = stream(87845)
  const restored = nightSky(root, clock, false, sky)
  mountains(root, surface, random)
  const needles = forest(root, floor)
  snowfield(root, surface, clock)
  const shore = piece((b) => {
    // Broken blue ice on the sound and wind-polished boulders on the shore.
    for (const [x, z] of hummocks) {
      const y = floor(x, z)
      b.sphere('dark', 0x375469, x, y - 0.21, z, 2.8, 1.3, 1.87)
      for (let i = 0; i < 7; i++) {
        const a = i * 2.39
        shard(b, x + sin(a), y, z + cos(a), 0.25 + random() * 0.6, 1 + random() * 3, a, random)
      }
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 98; i++) {
        const z = 71 - i * 1.62,
          x = side * (fjordWidth(z) + 2 + random() * 5)
        const h = 1 + random() * 6,
          y = floor(x, z) - 1.4
        b.sphere('stone', 0x546476, x, y, z, 4.7, h, 4.5)
        b.sphere('dark', 0xd8eff3, x, y + h * 0.51, z, 4.55, h * 0.59, 4.45)
      }
    }
    b.box('dark', 0x082638, 0, -0.8, 99, 208, 0.16, 99)
    for (let i = 0; i < 80; i++) {
      b.sphere(
        'dark',
        0x98c9d8,
        (random() - 0.5) * 140,
        -0.9,
        82 + random() * 31,
        2 + random() * 5,
        0.22 + random(),
        2 + random() * 3,
      )
    }
  })
  glaze(shore)
  return (time, hero) => {
    restored.value = hero.northQuest >= 5
    needles(hero)
    clock.value = time
  }
}
