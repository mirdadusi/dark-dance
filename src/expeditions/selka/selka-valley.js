import * as T from 'three'
import { stream } from '../../render/world/grove.js'
import { plants } from '../../render/world/wilds.js'
import { patina } from '../../render/patina.js'
import { SELKA, waterLevel } from './selka-plan.js'
import { bankHeight, ramp } from './selka-terrain.js'
import { selkaWidth, selkaLots, cedars } from './selka-obstacles.js'
import { floodMesh, fallsAt, ripples, waterMaterial } from './selka-water.js'
import { riverCutter } from '../eirn/eirn-vessels.js'
import { barrel } from '../../render/world/village.js'
const { abs, min, max, sin, cos, PI } = Math

function landscape(x, z) {
  const margin = max(0, abs(x) - selkaWidth(0, z), -175 - z)
  const shore = bankHeight(x, z) - ramp(z, 170, 174) * 4 - ramp(z, 143, 161) * ramp(margin, 0.2, 3) * 5
  const rock =
    22 + 8 * sin(x * 0.21 + z * 0.074) + 9 * cos(x * 0.075 - z * 0.131) + 2 * sin(z * 1.14 + x * 0.537)
  const distance = max(0, abs(x) - 57, -z - 176, z - 180)
  return (
    shore +
    (1 - ramp(z, 141, 163)) * ramp(margin, 0, 9) * (3 + 2 * cos(z * 0.51) + sin(x * 0.6)) +
    ramp(distance, 0, 37) * rock
  )
}

function material(surface, stage) {
  const m = new T.MeshStandardMaterial({
    map: surface('cobblestone_floor_08'),
    normalMap: surface('cobblestone_floor_08', true),
    roughness: 0.79,
  })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      stage,
      grain: { value: patina() },
      loam: { value: surface('forest_ground_04') },
      ridge: { value: surface('rock_wall_08') },
      loamN: { value: surface('forest_ground_04', true) },
    })
    s.vertexShader =
      `attribute float contact;varying vec4 land;varying float tiltBank;\n` +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     land=vec4(position,contact);
     tiltBank=normal.y;
   `,
      )
    s.fragmentShader =
      `uniform sampler2D grain,loam,ridge,loamN;uniform float stage;varying vec4 land;varying float tiltBank;\n` +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
     vec2 groundUV=land.xz*.194;
     vec2 mosaic=texture2D(grain,groundUV*.142).rg-.5;
     vec2 clover=texture2D(grain,groundUV*.7+.081*mosaic).rg-.5;
     float x=abs(land.x),z=land.z;
     float side=min(abs(z-138.),min(abs(z-112.),abs(z-126.)));
     float table=min(abs(z+124.),min(abs(z+111.),abs(z+141.)));
     float trail=min(x,max(abs(z)>91.?min(side,table):abs(z-42.),x-29.));
     float pavers=1.-smoothstep(1.3,3.8,trail+mosaic.x*2.+clover.x*1.8);
     float cliff=1.-smoothstep(.42,.88,tiltBank+.21*mosaic.y);
     float moss=smoothstep(.04,.64,.51+mosaic.x+clover.x*.51-.62*cliff);
     vec3 stone=texture2D(ridge,.58*groundUV+land.y*vec2(.02,.13)).rgb*vec3(.39,.46,.48);
     vec3 soil=texture2D(loam,groundUV).rgb*mix(vec3(.94,.84,.69),vec3(.28,.92,.35),moss);
     vec3 cobble=texture2D(map,vMapUv).rgb*vec3(.63,.71,.67);
     float wet=1.-smoothstep(.0,.63,land.y-stage+mosaic.x*.31);
     diffuseColor.rgb=mix(mix(soil,cobble,pavers),stone,cliff)*(.81+.55*clover.r+.53*mosaic.y-.31*wet);
     diffuseColor.rgb*=mix(.48,1.,land.w);
   `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      vec3 n=mix(texture2D(loamN,groundUV).rgb,texture2D(normalMap,vNormalMapUv).rgb,pavers)*2.-1.;
      normal=normalize(tbn*n);
   `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
      float roughnessFactor=mix(.93,.27,wet);
   `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      outgoingLight+=.084*diffuseColor.rgb;
      #include <opaque_fragment>
   `,
        )
  }
  return m
}

function floor(z0) {
  const g = new T.PlaneGeometry(208, 52, 174, 52).rotateX(-PI / 2).translate(0, 0, z0)
  const { position: p, uv } = g.attributes
  const shade = new Float32Array(p.count)
  const plots = selkaLots.filter(([, z]) => abs(z - z0) < 41)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i)
    const top = landscape(x, z)
    p.setY(i, top)
    uv.setXY(i, x / 4.4, -z / 4.4)
    let distance = 4
    for (const [u, v, w, d] of plots) {
      const delta = max(abs(u - x) - w / 2, abs(v - z) - d / 2)
      distance = min(distance, delta)
    }
    shade[i] = ramp(distance, -0.31, 3.1)
  }
  g.setAttribute('contact', new T.BufferAttribute(shade, 1))
  g.computeVertexNormals()
  return g
}

// Reuse the Vale's procedural fern and pine-cutout atlas. Near cedars
// have drooping folded sprays. Distant crowns use one face per bough.
function canopyGeometry(random, near) {
  const pos = [],
    uv = [],
    colors = [],
    ix = []
  const append = (x, y, z, u, v, light) => {
    pos.push(x, y, z)
    uv.push(0.516 + 0.468 * u, 0.018 + v * 0.464)
    colors.push(0.63 * light, 1.29 * light, 1.14 * light)
  }
  const rows = near ? 13 : 7
  for (let i = 0; i < rows; i++) {
    const top = 0.24 + (0.76 * i) / rows
    for (let j = 0; j < 7; j++) {
      const a = i * 2.39 + j * 0.91 + random() * 0.46,
        r = (1.16 - top) * (0.23 + 0.14 * random())
      const dx = r * cos(a),
        dz = r * sin(a),
        h = top - r * (0.14 + random() * 0.49),
        bright = 0.34 + 0.78 * top + 0.54 * random()
      const k = pos.length / 3
      append(0, top, 0, 0, 0.5, bright * 0.43)
      append(dx, h, dz, 1, 0.5, bright)
      for (const side of [-1, 1]) {
        append(
          dx * 0.51 + side * 0.4 * dz,
          h - r * 0.27,
          dz * 0.51 - side * 0.4 * dx,
          0.48,
          (side + 1) / 2,
          bright * 0.7,
        )
        ix.push(k, k + 1, k + (side === 1 ? 3 : 2))
      }
      if (near) {
        append(dx * 0.5, h + r * 0.22, dz * 0.5, 0.41, 0.92, bright * 0.81)
        ix.push(k, k + 4, k + 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  for (const [key, data, n] of [
    ['position', pos, 3],
    ['uv', uv, 2],
    ['color', colors, 3],
  ])
    g.setAttribute(key, new T.Float32BufferAttribute(data, n))
  g.setIndex(ix)
  g.computeVertexNormals()
  return g
}

function woodland(root, clock) {
  const random = stream(49801)
  const needled = canopyGeometry(random, true),
    pine = canopyGeometry(random, false)
  const bark = new T.MeshLambertMaterial({ color: 0x492f20 })
  const trunk = new T.CylinderGeometry(0.004, 0.036, 1, 6).translate(0, 0.42, 0)
  const target = { value: new T.Vector3() }
  const leaves = new T.MeshLambertMaterial({
    map: plants(),
    alphaTest: 0.32,
    side: T.DoubleSide,
    vertexColors: true,
  })
  leaves.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { target, clock })
    s.vertexShader =
      `uniform float clock;uniform vec3 target;\n` +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    vec3 loc=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
    float breeze=sin(clock*1.61+loc.z*.3+loc.x*.23);
    transformed.x+=.0068*breeze*position.y;
   `,
      )
    s.fragmentShader =
      `uniform vec3 target;\n` +
      s.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `
    #include <clipping_planes_fragment>
    vec3 eye=(viewMatrix*vec4(target,1.)).xyz;
    if(vViewPosition.z<-eye.z && length(vViewPosition.xy+eye.xy)<1.69) discard;
   `,
      )
  }
  const frond = new T.PlaneGeometry(1.4, 1).translate(0, 0.44, 0)
  const { uv } = frond.attributes
  for (let k = 0; k < uv.count; k++) uv.setXY(k, 0.516 + 0.468 * uv.getX(k), 0.516 + 0.468 * uv.getY(k))
  frond.setAttribute(
    'color',
    new T.Float32BufferAttribute([0.78, 1.39, 0.94, 0.78, 1.39, 0.94, 0.33, 0.51, 0.28, 0.33, 0.51, 0.28], 3),
  )
  const matrix = new T.Object3D()
  function batch(g, m, list, shadow = false) {
    if (!list.length) return
    const mesh = new T.InstancedMesh(g, m, list.length)
    list.forEach(([x, z, scale, angle], i) => {
      matrix.position.set(x, landscape(x, z) - 0.06, z)
      matrix.scale.setScalar(scale)
      matrix.rotation.y = angle
      matrix.updateMatrix()
      mesh.setMatrixAt(i, matrix.matrix)
    })
    mesh.castShadow = shadow
    root.add(mesh)
  }
  for (let z0 = -200; z0 < 180; z0 += 40) {
    const near = cedars
      .filter(([, z]) => z >= z0 && z < z0 + 40)
      .map(([x, z]) => [x, z, 12 + random() * 9, random() * 6.28])
    const far = [],
      ferns = []
    for (let i = 0; i < 86; i++) {
      const z = z0 + random() * 40
      const x = (i % 2 ? 1 : -1) * (2 + selkaWidth(0, z) + random() * 27)
      if (z > 144 && abs(x) < 45) continue
      far.push([x, z, 7 + random() * 22, random() * 6.28])
    }
    for (let i = 0; i < 520; i++) {
      const x = (i % 2 ? 1 : -1) * (5.2 + random() * 47)
      const z = z0 + random() * 40
      if (
        z > 141 ||
        abs(z + 112) < 3 ||
        abs(z + 124) < 3 ||
        abs(z - 42) < 3 ||
        abs(z - 112) < 3 ||
        landscape(x, z) < 0.06
      )
        continue
      const size = (0.32 + random() ** 3 * 1.07) * (abs(z) > 93 ? 0.63 : 1)
      ferns.push([x, z, size, random() * 6.28], [x, z, size, random() * 6.28])
    }
    batch(needled, leaves, near, true)
    batch(trunk, bark, near, true)
    batch(pine, leaves, far)
    batch(trunk, bark, far)
    batch(frond, leaves, ferns)
  }
  return (x, y, z) => target.value.set(x, y + 1, z)
}

export function valley(root, piece, surface, sky) {
  const stage = { value: 0 },
    clock = { value: 0 }
  const { wakes, step } = ripples(),
    water = waterMaterial(surface, sky, stage, clock, wakes)
  const land = material(surface, stage)
  const trees = woodland(root, clock)
  for (let i = 0; i < 8; i++) {
    const terrain = floor(-182 + i * 52)
    const mesh = new T.Mesh(terrain, land)
    mesh.receiveShadow = true
    root.add(mesh)
    const pools = floodMesh(terrain)
    if (!pools.index.count) continue
    const river = new T.Mesh(pools, water)
    river.receiveShadow = true
    river.renderOrder = -2
    root.add(river)
  }
  const boat = piece(riverCutter, 9, 167)
  const floating = piece(
    (b) => {
      barrel(b, 0, 0, 1.38)
      barrel(b, 0.81, 0.72, 1.1)
      barrel(b, -0.78, -0.56, 0.94)
    },
    12,
    52,
  )
  const falls = [
    [-15, 10.6, 26, 4.2, 3.9, 0.05],
    [-13.3, 10.4, 26, 3.2, 4.6, 0.05],
    [18, 13.4, -51, 9, 5.5, 0.1],
    [24, 13.4, -51, 6, 6, 0.1],
    [-19, 13.4, -51, 7.1, 5.2, 0.1],
    [31, 17.1, 152, 6, 4, 0.1],
  ]
  fallsAt(root, falls, clock, stage)
  return (time, hero) => {
    clock.value = time
    stage.value = waterLevel(time)
    const x = hero.x - SELKA,
      z = hero.z,
      y = bankHeight(x, z)
    if (y < stage.value) step(x, z, time)
    trees(hero.x, y, z)
    boat.position.y = stage.value - 0.31 + 0.09 * sin(time * 1.4)
    boat.rotation.z = 0.039 * sin(time * 1.23)
    floating.position.y = stage.value - 0.57
    floating.rotation.z = 1.5 + 0.09 * sin(time)
    floating.position.x = 12 + sin(time * 0.24)
  }
}
