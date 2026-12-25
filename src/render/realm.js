import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { height, SITES } from '../world/land.js'
import { patina } from './patina.js'
import { groundTiles } from './ground-tiles.js'
import { flameAt, fireTime } from './world/fire.js'
import { wildsSteps } from './world/wilds.js'
import { coverRuins, ruinSections } from './world/ruin-sightlines.js'
import { createArchitecture } from './world/architecture.js'
import { terrainData, terrainIndices } from './terrain-data.js'
import { prepareOnDevice } from '../client/world-jobs.js'
import { cataracts, surfaceCurrent } from './world/cascade.js'
import { WAYPOINTS, VILLAGES, LIMIT, interiorAt } from '../world/places.js'
import { terrainCache } from './terrain-cache.js'
import { finishNow, runSlices } from './slices.js'
import { waystones } from './world/waystones.js'
import { lightBudget, sceneryQuality, weatherQuality } from './frame-budget.js'
import { compactDrum, detailRanges, lightScenery, sceneryFrustum, stageVisibility } from './world/visibility.js'

const { sin, cos, PI, abs } = Math,
  TAU = 2 * PI
function pattern(draw, size = 512) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')
  ctx.translate(size / 2, size / 2)
  ctx.scale(size / 512, size / 512)
  draw(ctx)
  return new T.CanvasTexture(c)
}
export const glowMap = pattern((ctx) => {
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 256)
  for (const [k, v] of [
    [0, 1],
    [0.06, 0.93],
    [0.16, 0.52],
    [0.33, 0.24],
    [0.55, 0.09],
    [1, 0],
  ])
    g.addColorStop(k, 'rgba(255,255,255,' + v + ')')
  ctx.fillStyle = g
  ctx.fillRect(-256, -256, 512, 512)
}, 128)

export function halo(color, size, opacity = 1) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: glowMap,
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: T.AdditiveBlending,
      toneMapped: false,
    }),
  )
  sprite.scale.setScalar(size)
  return sprite
}
const sigil = pattern((c) => {
  c.lineWidth = 2
  c.strokeStyle = c.fillStyle = 'white'
  function ring(r, w = 1) {
    c.lineWidth = w
    c.beginPath()
    c.arc(0, 0, r, 0, TAU)
    c.stroke()
  }
  for (const r of [69, 76, 144, 157, 166, 212, 219, 241]) ring(r, r === 219 ? 4 : 1.75)
  for (let i = 0; i < 96; i++) {
    c.rotate(TAU / 96)
    c.fillRect(-1, 224, 1.5, i % 4 === 0 ? 16 : 6)
    if (i % 12 === 0) {
      c.beginPath()
      c.moveTo(0, 248)
      c.lineTo(-16, 211)
      c.lineTo(0, 139)
      c.lineTo(16, 211)
      c.closePath()
      c.stroke()
      c.fillRect(-2, 190, 4, 26)
      c.beginPath()
      c.moveTo(0, 149)
      c.lineTo(110, -110)
      c.lineTo(-110, -110)
      c.closePath()
      c.stroke()
    } else if (i % 2 === 0) {
      c.save()
      c.translate(0, 188)
      c.beginPath()
      c.moveTo(-6, -11)
      c.lineTo(5, 2)
      c.lineTo(-3, 9)
      c.moveTo(-3, 12)
      c.lineTo(-3, -8)
      if (i % 3) c.lineTo(5, -11)
      c.stroke()
      c.restore()
    }
  }
}, 1024)

const plane = new T.PlaneGeometry(1, 1).rotateX(-PI / 2)
export function glyph(color, size, opacity = 1) {
  const p = new T.Mesh(
    plane,
    new T.MeshBasicMaterial({
      map: sigil,
      color,
      transparent: true,
      depthWrite: false,
      opacity,
      blending: T.AdditiveBlending,
      toneMapped: false,
    }),
  )
  p.scale.setScalar(size)
  return p
}
export const { surface, warmGround, start: startGround } = groundTiles(
  new T.ImageLoader(), typeof __TILE_REVISIONS__ === 'undefined' ? {} : __TILE_REVISIONS__,
)
function* landscape(scene, sky, warm, settings, camera) {
  const guide = yield* waystones(scene, surface, glyph, halo, camera)
  yield
  // Separate, tileable normal and albedo maps joined along the road network.
  const dirt = surface('forest_ground_04'),
    soil = surface('forest_ground_04', true)
  const ground = new T.MeshStandardMaterial({
    map: surface('cobblestone_floor_08'),
    normalMap: surface('cobblestone_floor_08', true),
    roughness: 0.72,
    normalScale: new T.Vector2(1.3, 1.3),
  })
  const wind = { value: 0 }
  const age = { value: patina() }
  const weather = { value: new T.Vector3() }
  ground.onBeforeCompile = (s) => {
    s.uniforms.veil = age
    s.uniforms.wind = wind
    s.uniforms.weather = weather
    s.uniforms.dirt = { value: dirt }
    s.uniforms.soil = { value: soil }
    s.vertexShader =
      'attribute vec4 terrain; varying vec4 vBlend;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBlend=terrain;')
    s.fragmentShader =
      'varying vec4 vBlend;uniform sampler2D dirt,soil,veil;uniform float wind; uniform vec3 weather;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      // Two differently oriented deposits share the same blend mask for
      // albedo and tangent-space normals. Large patches never repeat on the
      // five-metre grid of the paving.
      vec3 patchiness=texture2D(veil,vMapUv*.41).rgb;
      vec3 region=texture2D(veil,vMapUv*.056).rgb;
      mat2 turn=mat2(.8,.6,-.6,.8);
      vec2 other=turn*vMapUv*1.47+region.rg*.072;
      vec3 field=texture2D(dirt,vMapUv*.91).rgb;
      vec3 rubble=texture2D(dirt,other).rgb;
      float sediment=smoothstep(.35,.68,.59*patchiness.r+.41*region.g+(rubble.r-field.r)*.7);
      vec3 mud=mix(field,rubble,sediment);
      float grain=mud.r*.64+field.r*.36;
      float slope=1.-clamp(dot(normalize(vNormal),viewMatrix[1].xyz),0.,1.);
      float exposed=smoothstep(.07,.39,slope+.088*(patchiness.g-.5));
      float side=vBlend.x+(grain-.16)*1.62+(patchiness.g-.5)*.81+(region.g-.5)*.59;
      float path=smoothstep(-.64,.18,side);
      vec3 pavers=texture2D(map,vMapUv).rgb;
      float mortar=smoothstep(.045,.19,pavers.r);
      float moss=smoothstep(.36,.73,patchiness.r*.49+region.r*.51+path*.05-.12*exposed);
      float seam=(1.-mortar)*(.17+.71*moss);
      vec3 soilColor=mud*mix(vec3(.91,.83,.76),vec3(.66,1.14,.63),moss);
      vec3 paving=mix(pavers*vec3(.62,.67,.67),soilColor*.66,seam);
      vec3 floorColor=mix(paving,soilColor,path);
      vec3 shale=vec3(.85,.94,1.04)*(.46*dot(rubble,vec3(.36,.51,.13))+.08*patchiness.g);
      floorColor=mix(floorColor,shale,exposed*path);
      float shade=texture2D(veil,vMapUv*.117+wind*vec2(.003,.0019)).r;
      float cloud=.73+.34*smoothstep(.29,.64,shade);
      float moisture=smoothstep(.5,.71,patchiness.r*.72+.28*patchiness.g)*
        (1.-.57*path);
      moisture=max(moisture,1.-smoothstep(2.4,5.5,vBlend.z));
      // Rain beads up on stone and soaks into soil. Gloss varies with
      // the height of the masonry and the current travelling storm.
      float film=weather.x*smoothstep(.29,.64,patchiness.r*.6+patchiness.g*.4-pavers.r*.38);
      film*=1.-.57*path;
      moisture=mix(moisture,1.,min(1.,film+weather.x*.28));
      // Broken snowline, with a thin dusting over the exposed cobbles.
      float level=vBlend.w+(patchiness.g-.5)*3.2+(grain-.14)*8.;
      float snow=smoothstep(6.7,11.8,level)*mix(.13,.96,path);
      snow=max(snow,weather.y*smoothstep(.33,.75,patchiness.r*.68+.32*patchiness.g)*(path*.61+.18));
      vec2 site=vMapUv*vec2(5.,-5.);
      float frost=smoothstep(147.,217.,-site.y);
      float scar=smoothstep(148.,212.,site.x)*smoothstep(-127.,-24.,site.y);
      float fen=smoothstep(158.,224.,site.y)*(1.-smoothstep(107.,177.,abs(site.x+9.)));
      float gold=smoothstep(148.,216.,-site.x)*smoothstep(-112.,0.,site.y);
      floorColor*=mix(vec3(1.),vec3(1.82,.81,.56),scar*(.32+.68*path));
      floorColor*=mix(vec3(1.),vec3(.52,.97,.86),fen);
      floorColor*=mix(vec3(1.),vec3(1.91,1.14,.55),gold*path*(.57+.43*patchiness.g));
      snow=max(snow,frost*smoothstep(.04,.64,patchiness.r*.67+.38*grain+.2)*(.61*path+.32));
      // Wind scours steeper slopes to bare slate. Snow fills sheltered
      // hollows and the joints between paving stones first.
      snow*=1.-smoothstep(.18,.68,slope+.16*(patchiness.g-.5));
      snow=min(1.,snow*(.93+.37*seam));
      vec3 drift=vec3(.41,.47,.52)*(.77+grain*.42+mud.r*.51+patchiness.g*.16);
      floorColor=mix(floorColor,drift,snow);
      float occlusion=mix(.69,1.,vBlend.y)*(.74+.41*region.r+.14*patchiness.g);
      diffuseColor.rgb*=floorColor*occlusion*cloud*(1.-.35*moisture);
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      vec3 first=texture2D(soil,vMapUv*.91).xyz*2.-1.;
      vec3 second=texture2D(soil,other).xyz*2.-1.;
      second.xy=second.xy*turn;
      vec3 n=mix(texture2D(normalMap,vNormalMapUv).xyz*2.-1.,mix(first,second,sediment),path);
      n.xy*=normalScale*(1.-.43*moisture)*(1.-snow*.51);
      if(weather.z>0. && film>.01){
        // Downward impacts expand as rings in metre-scaled coordinates.
        vec2 cell=vMapUv*10.;
        vec3 delta=texture2D(veil,(floor(cell)+.5)/256.).bgr;
        vec2 point=fract(cell)-.5-(delta.zy-.5)*.49;
        float age=fract(wind*.91+delta.x);
        float dist=length(point);
        float crest=sin((dist-.42*age)*71.)*(1.-smoothstep(.0,.13,abs(dist-.42*age)));
        n.xy=n.xy*(1.-.76*film)+point*film*crest*(1.-age)*.48;
      }
      normal=normalize(tbn*n);
    `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
      float roughnessFactor=mix(clamp(.47+path*.35+grain*.4,.31,.95),.225,moisture);
      roughnessFactor=mix(roughnessFactor,.18,film);
      roughnessFactor=mix(roughnessFactor,.87,snow);
    `,
        )
  }
  // Stream tiles on the same global lattice so both sides of each seam share
  // heights, UVs and road weights. Only the local patch reaches the GPU.
  const tiles = new Map()
  function* makeTile(i, j, prepared) {
    const data = prepared ?? (yield* terrainData(i, j, !!settings))
    const g = new T.BufferGeometry()
    g.setIndex(new T.BufferAttribute(terrainIndices(), 1))
    g.setAttribute('position', new T.BufferAttribute(data.position, 3))
    g.setAttribute('normal', new T.BufferAttribute(data.normal, 3))
    g.setAttribute('uv', new T.BufferAttribute(data.uv, 2))
    g.setAttribute('terrain', new T.BufferAttribute(data.terrain, 4))
    const floor = new T.Mesh(g, ground)
    floor.receiveShadow = true
    flowing.mesh(floor)
    if (settings) {
      // Water and world queries always use full-resolution heights. Keep
      // alternate indices with the tile until the cache evicts it.
      tiles.set(floor, detailRanges(g, data.low, data.light))
    }
    scene.add(floor)
    return floor
  }
  const movePatch = terrainCache(makeTile, (mesh) => {
    tiles.delete(mesh)
    scene.remove(mesh)
    mesh.geometry.dispose()
    for (const child of mesh.children) child.geometry.dispose()
  }, WAYPOINTS.slice(0, 1 + VILLAGES.length), prepareOnDevice)
  const flowing = surfaceCurrent(soil, wind, age, sky, weather)
  const falls = cataracts(scene, surface, glyph, halo, wind, age, warm, camera)
  function update(x, z, t, air, groundY) {
    weather.value.set(
      air.kind === 'storm' ? air.intensity : air.kind === 'rain' ? 0.86 * air.intensity : 0,
      air.kind === 'snow' ? air.intensity : 0,
      weatherQuality(settings) === 'minimal' ? 0 : 1,
    )
    movePatch(x, z)
    const quality = sceneryQuality(settings)
    for (const [floor, select] of tiles) if (floor.visible) select(quality)
    guide(x, z, t, groundY)
    wind.value = t
    falls(x, z, t, groundY)
    flowing.disturb(x, z, t, groundY)
  }
  update.prefetch = movePatch.prefetch
  update.lightingSamples = falls.lightingSamples
  update.leave = falls.cancel
  update.cancelPreview = () => {
    movePatch.cancelPreview()
    falls.cancel()
  }
  update.prepare = function* (x, z) {
    guide(x, z, 0)
    yield* movePatch.prepare(x, z)
    yield* falls.prepare(x, z)
  }
  update.prime = function* (x, z) {
    yield* movePatch.prime(x, z)
    yield* falls.prepare(x, z)
  }
  return update
}

function* ruins(scene, settings, camera) {
  let seed = 9034
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const stone = new T.MeshStandardMaterial({
    map: surface('rock_wall_08'),
    normalMap: surface('rock_wall_08', true),
    vertexColors: true,
    roughness: 0.86,
    side: T.DoubleSide,
  })
  const iron = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.65, roughness: 0.49 })
  // Keep opaque pieces in the merged batch. A crossing pillar or brazier
  // has a separate, bounded draw only for the duration of its transition.
  for (const mat of [stone, iron]) {
    mat.onBeforeCompile = shader => {
      shader.vertexShader = 'attribute float hiddenSection;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
          if (hiddenSection > 0.) { gl_Position = vec4(0.,0.,2.,1.); return; }`,
      )
    }
  }
  const focus = new T.Vector3(), point = new T.Vector3()
  const owner = new WeakMap()
  let sections = [], active
  function section() {
    active = { bounds: [new T.Box3()], runs: [], alpha: 1 }
    sections.push(active)
  }
  const flames = [],
    parts = new Map(),
    locations = []
  function part(mat, g, x, y, z, tint, angle = 0, tilt = 0) {
    if (tilt) g.rotateZ(tilt)
    if (angle) g.rotateY(angle)
    g.translate(x, y, z)
    const { position, normal, uv } = g.attributes
    const colors = new Float32Array(position.count * 3)
    const c = new T.Color(tint)
    const bounds = active?.bounds.at(-1)
    if (active) owner.set(g, active)
    for (let i = 0; i < position.count; i++) {
      const X = position.getX(i),
        Y = position.getY(i),
        Z = position.getZ(i)
      if (bounds) bounds.expandByPoint(point.set(X, Y, Z))
      const l = 0.85 + 0.14 * sin(2 * X + Z + Y * 3)
      colors[i * 3] = c.r * l
      colors[i * 3 + 1] = c.g * l
      colors[i * 3 + 2] = c.b * l
      if (abs(normal.getY(i)) > 0.8) uv.setXY(i, (X + 0.2 * Y) / 3, Z / 3)
      else uv.setXY(i, (X + 0.79 * Z) / 3, (Y + 0.17 * Z) / 3)
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    if (!parts.has(mat)) parts.set(mat, [])
    parts.get(mat).push(g)
  }
  // Every block has the same bevel topology. Stretch the flat spans while
  // preserving the corner normals and radius. part() writes world-space UVs,
  // so only one template ever needs Three's rounded-box UV calculation.
  // Keep the cylinder indices and weld the rounded template once. Each
  // block still gets its own tint and UVs, with shared corners per block.
  const bevel = mergeVertices(new RoundedBoxGeometry(1, 1, 1, 1, 0.18))
  // Each rounded face is a 3x3 quad grid. Keep the centre quad and
  // bridge its edges directly to the four shared outside corners.
  const compact = new WeakMap()
  const simpleBlock = []
  for (const { start } of bevel.groups) {
    const face = bevel.index.array.subarray(start, start + 54)
    const outside = [face[0], face[37], face[52], face[14]]
    const inside = [face[24], face[25], face[28], face[26]]
    simpleBlock.push(...face.subarray(24, 30))
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      simpleBlock.push(outside[i], outside[j], inside[j], outside[i], inside[j], inside[i])
    }
  }
  function block(x, y, z, w, h, d, c = 0xa7a192, angle = 0, tilt = 0) {
    const radius = Math.min(w, h, d, 0.27) * 0.18
    const g = new T.BufferGeometry().copy(bevel)
    if (settings) compact.set(g, simpleBlock)
    const { position, normal } = g.attributes
    for (let i = 0; i < position.count; i++) {
      position.setXYZ(
        i,
        Math.sign(position.getX(i)) * (w * 0.5 - radius) + normal.getX(i) * radius,
        Math.sign(position.getY(i)) * (h * 0.5 - radius) + normal.getY(i) * radius,
        Math.sign(position.getZ(i)) * (d * 0.5 - radius) + normal.getZ(i) * radius,
      )
    }
    part(stone, g, x, y, z, c, angle, tilt)
  }
  const drums = new Map()
  function drum(x, y, z, a, b, h, n = 12, c = 0xc4bda9, mat = stone) {
    const key = [a, b, h, n].join(',')
    if (!drums.has(key)) drums.set(key, new T.CylinderGeometry(a, b, h, n))
    const template = drums.get(key)
    const g = new T.BufferGeometry().copy(template)
    if (settings) compact.set(g, compactDrum(template))
    part(mat, g, x, y, z, c)
  }
  function* flush(x, z) {
    const group = new T.Group()
    const batches = []
    for (const [mat, chunks] of parts) {
      const combined = mergeGeometries(chunks)
      const item = new T.Mesh(combined, mat)
      item.castShadow = item.receiveShadow = true
      group.add(item)
      let low
      if (settings && combined.index.count >= 3072) {
        const count = chunks.reduce((n, g) => n + compact.get(g).length, 0)
        low = new combined.index.array.constructor(count)
        let origin = 0, cursor = 0
        for (const g of chunks) {
          for (const i of compact.get(g)) low[cursor++] = origin + i
          origin += g.attributes.position.count
        }
        batches.push(yield* stageVisibility(combined, group.position, low))
      }
      ruinSections(item, chunks, owner, low, compact)
      for (const g of chunks) g.dispose()
    }
    parts.clear()
    scene.add(group)
    locations.push({ group, x, z, batches, sections })
    sections = []
  }
  function pillar(x, y, z, h, r = 0.59, finial = false) {
    const attached = active
    if (!attached) section()
    block(x, y + 0.13, z, r * 2.7, 0.58, r * 2.7)
    block(x, y + 0.48, z, r * 2.4, 0.15, r * 2.4, 0xd1c4aa)
    drum(x, y + 0.72, z, r, r * 1.21, 0.35, 8)
    drum(x, y + (h + 0.55) / 2, z, r * 0.82, r, h - 0.65, 8, 0x897f73)
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      drum(x + cos(a) * r * 0.85, y + (h + 0.56) / 2, z + sin(a) * r * 0.85, r * 0.16, r * 0.22, h - 0.76, 7)
    }
    for (const [v, a, b, w] of [
      [0.98, 1.16, 1.07, 0.15],
      [h - 0.53, 1.08, 1, 0.15],
      [h - 0.31, 1.27, 1, 0.38],
      [h - 0.05, 1.29, 1.29, 0.17],
    ])
      drum(x, y + v, z, a * r, b * r, w, 8)
    if (finial) {
      drum(x, y + h + 0.25, z, r * 0.82, r * 1.15, 0.42, 8, 0x998e7c)
      drum(x, y + h + 1.25, z, 0.02, r * 0.76, 1.67, 8)
      for (let j = 0; j < 4; j++)
        drum(
          x + cos((j * PI) / 2) * r * 0.94,
          y + h + 0.41,
          z + sin((j * PI) / 2) * r * 0.94,
          0.01,
          0.15,
          0.87,
          6,
        )
    }
    active = attached
  }
  function* arch(x, y, z, r, h, angle = 0, broken = false) {
    // Separate bounds keep the opening clear. The arch itself stays in one piece.
    section()
    const X = (d) => x + d * cos(angle),
      Z = (d) => z - d * sin(angle)
    for (const side of [-1, 1]) {
      yield
      if (side > 0) active.bounds.push(new T.Box3())
      pillar(X(side * r), y, Z(side * r), side === 1 && broken ? h * 0.68 : h, 0.53)
      if (!broken || side < 0) active.bounds.push(new T.Box3())
      // Two circular arcs meet at the apex of a pointed opening.
      for (let i = 0; i < (broken ? (side === 1 ? 0 : 4) : 10); i++) {
        if (i % 4 === 0) yield
        const a = ((i + 0.5) * PI) / 30,
          d = side * (2 * cos(a) - 1) * r
        block(X(d), y + h + 2 * r * sin(a), Z(d), 0.72, 0.21 * r + 0.035, 0.95, 0xbfb5a4, angle, side * a)
        const f = d + side * 0.4 * cos(a)
        block(X(f), y + h + (2 * r + 0.4) * sin(a), Z(f), 0.19, 0.25 * r, 0.99, 0xd1c6b6, angle, side * a)
      }
    }
    if (!broken) {
      const p = y + h + 1.73 * r
      block(x, p, z, 0.64, 1.06, 1.15, 0xcabda6, angle)
      drum(x, p + 0.99, z, 0.018, 0.39, 1.18, 7)
    }
    active = undefined
  }
  function torch(x, z, scale = 1) {
    section()
    const y = height(x, z)
    const y1 = y + 1.26 * scale
    drum(x, y + 0.07, z, 0.57, 0.67, 0.4, 8)
    drum(x, y + 0.62 * scale, z, 0.21, 0.35, 0.98 * scale, 8, 0x999284)
    drum(x, y1 - 0.16, z, 0.57, 0.25, 0.42, 12, 0xc79a61, iron)
    drum(x, y1 + 0.06, z, 0.62, 0.62, 0.1, 12, 0xe8c489, iron)
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      drum(x + 0.53 * cos(a), y1 + 0.18, z + 0.53 * sin(a), 0.018, 0.068, 0.51, 5, 0xc4a36f, iron)
    }
    const fire = halo(0xff7926, 4, 0.9)
    fire.position.set(x, y1 + 0.55, z)
    const core = flameAt(scene, x, y1, z)
    scene.add(fire)
    active.bounds[0].max.y = y1 + 1.32
    flames.push({ x, z, y: y1, fire, core, section: active })
    active = undefined
  }
  function debris(x, z, count, spread) {
    for (let i = 0; i < count; i++) {
      const a = random() * TAU,
        r = random() * spread,
        X = x + cos(a) * r,
        Z = z + sin(a) * r
      const w = 0.13 + random() * 0.62
      block(X, height(X, Z) + 0.08, Z, w, w * 0.56, w * 0.65, 0x958978, random() * PI, (random() - 0.5) * 1.3)
    }
  }
  // The sanctuary and broken cloister.
  yield* arch(-5.3, 0.03, -5.7, 2.18, 3.55, -0.39)
  yield* arch(-9.26, -0.04, -7.3, 1.96, 3.55, -0.39, true)
  pillar(7.7, 0.17, 1.1, 2.6, 0.59, true)
  pillar(-7, 0.04, 2, 1.82, 0.64)
  for (const [x, z] of [
    [-7.5, -5],
    [-3.4, -5.1],
    [7.8, 1.2],
    [-7, 2],
  ])
    debris(x, z, 12, 1.9)
  yield
  for (const [x, z] of [
    [-4, -1.7],
    [3.95, 1.7],
    [-8.75, 4.2],
    [11, -8],
  ])
    torch(x, z)
  yield
  for (let i = 0; i < 32; i++) {
    const a = (TAU * i) / 32
    block(cos(a) * 3.12, 0.107, sin(a) * 3.12, 0.4, 0.082, 0.596, i % 4 === 0 ? 0xc1ac82 : 0x867c6f, -a)
  }
  yield
  yield* flush(0, 0)
  const sanctuary = glyph(0x71dfff, 5.97, 0.56)
  sanctuary.position.set(0, 0.154, 0)
  scene.add(sanctuary)
  const shrines = []
  for (const [i, { x, z }] of SITES.entries()) {
    yield
    const y = 0.1
    if (i === 0) {
      for (const s of [-1, 1]) {
        yield* arch(x + 4.4 * s, y, z - 6, 2.17, 4.5, 0, s === 1)
        pillar(x + 6 * s, y, z, 4.5, 0.7, true)
      }
      yield* arch(x, y, z - 6, 2.2, 4.5)
    } else if (i === 1) {
      for (let j = 0; j < 9; j++) {
        yield
        const a = (PI * j) / 8
        pillar(x + cos(a) * 7, y, z - sin(a) * 7, 2.1 + random() * 3.8, 0.51, true)
      }
    } else if (i === 2) {
      for (let j = 0; j < 22; j++) {
        const X = x + random() * 16 - 8,
          Z = z - 4 - random() * 5,
          Y = height(X, Z),
          h = 0.85 + random() * 0.75
        section()
        block(X, Y + h * 0.5, Z, 0.52, h, 0.26, 0x9b9795, random() * 0.5, random() * 0.4 - 0.2)
        block(X, Y + h * 0.73, Z, 1.05, 0.25, 0.29)
        active = undefined
      }
    } else {
      yield* arch(x, y, z - 6.3, 3.75, 6.1)
      for (const s of [-1, 1]) {
        yield
        pillar(x + s * 5.6, y, z - 5, 8, 1.01, true)
        pillar(x + s * 7, y, z - 0.3, 5.3, 0.67, true)
        section()
        block(x + s * 8.6, y + 2, z - 6, 5.8, 6.25, 2.15, 0x777578)
        active = undefined
      }
    }
    for (const s of [-1, 1]) {
      yield
      torch(x + 5.33 * s, z + 2, 1.28)
      torch(x + 3.12 * s, z - 4.65, 0.91)
      debris(x + 6 * s, z - 3, 18, 3.2)
    }
    yield
    yield* flush(x, z)
    const seal = glyph(0xff4930, 7.8, 0.85)
    seal.position.set(x, y + 0.05, z)
    const flare = halo(0xff4326, 4, 0.64)
    flare.position.set(x, y + 0.92, z)
    scene.add(seal, flare)
    shrines.push({ seal, flare })
  }
  for (const [x, z] of [
    [-19, -12],
    [-7, 18],
    [13, -13],
    [28, 37],
    [5, -26],
    [-29, 11],
    [39, -31],
    [-42, -37],
    [16, 8],
  ]) {
    yield
    const y = height(x, z)
    pillar(x - 3.1, y, z, 2.8, 0.52, true)
    torch(x + 2.9, z)
    debris(x - 3.1, z, 14, 2)
    yield
    yield* flush(x, z)
  }
  drums.clear()
  const lights = Array.from({ length: lightBudget(settings).fires }, () => new T.PointLight(0xff8938, 1, 8.5, 1.77))
  scene.add(...lights)
  const embers = new Float32Array(flames.length * 26 * 3)
  const points = new T.BufferGeometry()
  points.setAttribute('position', new T.BufferAttribute(embers, 3))
  const motes = new T.Points(
    points,
    new T.PointsMaterial({
      color: 0xff9b37,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      map: glowMap,
      size: 0.113,
      toneMapped: false,
    }),
  )
  motes.frustumCulled = false
  scene.add(motes)
  function update(x, z, t, world, lamps, frustum, groundY) {
    fireTime(t)
    focus.set(x, groundY + 1.08, z)
    const dist = (o) => (o.x - x) ** 2 + (o.z - z) ** 2
    const reduced = lightScenery(settings)
    for (const o of locations) {
      o.group.visible = dist(o) < 43 * 43
      if (!o.group.visible) continue
      for (const cull of o.batches) cull(frustum, reduced)
      if (camera) coverRuins(o.sections, camera.position, focus, reduced)
    }
    // A fixed light pool serves both the ruins and all added architecture.
    // Avoid re-sorting the full world or recompiling materials on entry.
    const sources = lamps.concat(flames).filter((f) => dist(f) < 23 * 23)
    sources.sort((a, b) => dist(a) - dist(b))
    for (const [i, light] of lights.entries()) {
      const f = sources[i]
      if (!f) {
        light.intensity = 0
        continue
      }
      light.position.set(f.x, f.y + 0.47, f.z)
      light.color.set(f.color || 0xff8938)
      light.intensity = (f.power || 35) * (1 + 0.12 * sin(t * 12 + f.x) + 0.07 * sin(t * 21 + f.z))
    }
    let emberCount = 0
    for (const f of flames) {
      const alpha = f.section.alpha
      f.core.visible = f.fire.visible = alpha > 0 && dist(f) < 36 * 36
      if (!f.fire.visible) continue
      const flicker = sin(t * 12 + f.x) * 0.09 + sin(t * 21 + f.z) * 0.061
      f.core.material.uniforms.visibility.value = alpha
      f.fire.material.opacity = (0.48 + flicker) * alpha

      for (let j = 0; j < Math.round(26 * alpha); j++) {
        const u = (t * (0.55 + (j % 8) * 0.21) + j * 0.371) % 1,
          r = j < 13 ? 0.23 : 0.12
        const k = emberCount++ * 3
        embers[k] = f.x + r * cos(j * 61 + u * 5) + u * u * 0.29
        embers[k + 1] = f.y + 0.05 + u * (j < 13 ? 0.98 : 1.87)
        embers[k + 2] = f.z + r * sin(j * 91 + u * 3)
      }
    }
    motes.visible = emberCount > 0
    if (emberCount) {
      points.setDrawRange(0, emberCount)
      points.attributes.position.clearUpdateRanges()
      points.attributes.position.addUpdateRange(0, emberCount * 3)
      points.attributes.position.needsUpdate = true
    }
    sanctuary.material.opacity = 0.52 + 0.1 * sin(t * 1.7)
    shrines.forEach(({ seal, flare }, i) => {
      const solved = i === 3 ? world.completed : world.seals[i]
      const locked = i === 3 && !world.seals.every(Boolean)
      seal.rotation.y = t * 0.11
      seal.material.color.setHex(solved ? 0x48fff6 : locked ? 0x7742df : 0xff3816)
      flare.visible = !solved && !locked
    })
  }
  update.prepare = (x, z) => {
    for (const { group, x: sx, z: sz } of locations)
      group.visible = (sx - x) ** 2 + (sz - z) ** 2 < 43 ** 2
    for (const f of flames)
      f.core.visible = f.fire.visible = (f.x - x) ** 2 + (f.z - z) ** 2 < 36 ** 2
    motes.visible = false
  }
  return update
}

// A wedge of ruins fades when it would hide a player or their current target.
export function createRealm(scene, camera, sky, warm, settings) {
  return finishNow(realmSteps(scene, camera, sky, warm, settings))
}

export function createRealmAsync(scene, camera, sky, warm, settings) {
  return runSlices(realmSteps(scene, camera, sky, warm, settings))
}

function* realmSteps(scene, camera, sky, warm, settings) {
  const outdoors = new T.Group()
  const view = sceneryFrustum(camera, settings)
  scene.add(outdoors)
  const land = yield* landscape(outdoors, sky, warm, settings, camera)
  yield
  const fort = yield* ruins(scene, settings, camera)
  yield
  const forest = yield* wildsSteps(outdoors, camera, surface, settings)
  yield
  const buildings = createArchitecture(scene, surface, halo, glyph, camera, warm, settings)
  let started = false
  function update(x, z, t, world, hunt, hero, air, coastLamps, groundY = height(x, z), shadowFrustum) {
    started = true
    const frustum = view()
    const outside = interiorAt(x) === -1
    if (outdoors.visible && !outside) land.leave()
    outdoors.visible = outside
    if (outdoors.visible) {
      land(x, z, t, air, groundY)
      // The forest samples mainland terrain even between distant room ranges.
      forest(x, z, t, hunt, air, x <= LIMIT ? groundY : undefined)
    }
    const lamps = buildings(x, z, t, world, hero, groundY, shadowFrustum)
    fort(x, z, t, world, coastLamps ?? lamps, frustum, groundY)
  }
  function* arrival(x, z) {
    if (started) return
    outdoors.visible = interiorAt(x) === -1
    if (outdoors.visible) land.prefetch(x, z)
    fort.prepare(x, z)
    yield* buildings.prepare(x, z, true)
    if (!started && outdoors.visible) {
      yield* land.prepare(x, z)
      yield* forest.prepare(x, z)
      if (!started) forest(x, z, 0)
    }
  }
  // Map hover, touch and the travel command all share the same job. Changing
  // destinations cancels old work between slices, never halfway through a mesh.
  let preview, ready
  function* prime(request) {
    const { x, z } = request
    const tasks = [buildings.prime(x, z)]
    if (interiorAt(x) === -1) tasks.push(land.prime(x, z), forest.prime(x, z))
    let waiting
    try {
      while (preview === request && tasks.length) {
        const job = tasks.shift()
        // While the ground worker runs, spend the slice on buildings and
        // trees. Park the whole preview only when terrain is the last task.
        if (job === waiting?.job && waiting.pending()) {
          tasks.push(job)
          if (tasks.length === 1) {
            yield waiting
            waiting = undefined
          }
          continue
        }
        const step = job.next()
        if (!step.done) tasks.push(job)
        if (step.value?.wait) waiting = { job, ...step.value }
        yield
      }
    } finally {
      for (const task of tasks) task.return()
    }
  }
  update.cover = buildings.cover
  update.lightingSamples = land.lightingSamples
  update.cancelPreview = () => {
    const active = preview
    preview = null
    land.cancelPreview()
    active?.work.return()
  }
  update.prime = (x, z) => {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return Promise.resolve()
    if (preview?.x === x && preview.z === z) return preview.promise
    const request = (preview = { x, z })
    request.work = prime(request)
    request.promise = runSlices(request.work, 2).finally(() => {
      if (preview === request) preview = null
    })
    return request.promise
  }
  update.prepare = (x = 0, z = 0) => (ready ??= runSlices(arrival(x, z)))
  return update
}
