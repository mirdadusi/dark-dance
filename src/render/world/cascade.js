import * as T from 'three'
import { stagedScene } from '../slices.js'
import { reflectSky } from './water-sky.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { basins } from '../../world/fallbanks.js'
import { stream } from '../../world/grove.js'
import { river, height } from '../../world/land.js'
import { ruinVisibility, stoneVisibility } from './ruin-sightlines.js'

const { sin, cos, PI, abs } = Math

// Match the channel carved by naturalHeight and the two wider plunge pools.
// Depth alone can't tell a deep roadside pool from a stretch of river.
function currentStrength(x, z, offset, depth) {
  if (depth <= 0.015) return 0
  const { smoothstep } = T.MathUtils
  let flow = 1 - smoothstep(abs(offset), 1.6, 4.7)
  const basin = basins[z < 0 ? 0 : 1]
  const dz = z - basin.z - 2
  if (abs(dz) < 11) {
    const r2 = ((x - basin.x) * 0.51) ** 2 + dz * dz
    flow = Math.max(flow, 1 - smoothstep(r2, 4 * 4, 11 * 11))
  }
  return flow * smoothstep(depth, 0.015, 0.22)
}

// Reuse the terrain triangles. Bake current strength on the same global
// lattice so adjacent tiles agree, independent of terrain detail settings.
export function surfaceCurrent(soil, wind, age, sky, weather = { value: new T.Vector3() }) {
  const mat = new T.MeshStandardMaterial({
    roughness: 0.17,
    metalness: 0.04,
    normalMap: soil,
    color: 0x155966,
    transparent: true,
    opacity: 0.88,
  })
  const steps = Array.from({ length: 5 }, () => new T.Vector3(0, 0, -10))
  const wake = { value: steps }
  let pulse = 0
  mat.onBeforeCompile = (s) => {
    reflectSky(s, sky)
    s.uniforms.wake = wake
    s.uniforms.clockWater = wind
    s.uniforms.waterWeather = weather
    s.uniforms.cloudWater = age
    s.uniforms.impactA = { value: new T.Vector2(basins[0].x, basins[0].z + 2) }
    s.uniforms.impactB = { value: new T.Vector2(basins[1].x, basins[1].z + 2) }
    s.vertexShader =
      'attribute vec3 channel; varying vec4 streamData; uniform float clockWater; uniform vec3 waterWeather;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        // Keep still pools level. A slight tilt in the reflected sky is enough
        // for a breeze. Only visible rain stirs it further (z gates effects).
        float rain=waterWeather.x*waterWeather.z;
        float breeze=sin(position.x*1.7+position.z*2.1-clockWater*.54)*.004;
        if(rain>0.) breeze+=.019*rain*sin(position.x*3.1-position.z*3.6+clockWater*1.6);
        streamData=vec4(channel,breeze);
        if(channel.z>0.) {
          float wave=.019*sin(position.x*3.7+position.z*5.2-clockWater*6.)+.012*cos(position.x*2.7-position.z*2.43+clockWater*2.2);
          transformed.y+=channel.z*wave;
        }`,
      )
    s.fragmentShader =
      'uniform float clockWater; uniform sampler2D cloudWater; varying vec4 streamData; uniform vec2 impactA,impactB;uniform vec3 wake[5];\n' +
      s.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `
      vec2 worldWater=vNormalMapUv;
      vec2 local=worldWater - (worldWater.y<0.?impactA:impactB);
      float distanceFromDrop=length(local*vec2(.51,1.));
      float eddy=1.-smoothstep(2.,11.,distanceFromDrop);
      float dep=streamData.x;
      float flow=streamData.z;
      // Blend wave amplitudes, never texture speeds: a spatially varying
      // scroll rate would stretch the banks as the clock advances.
      // Two flow scales follow the meanders and radiate out of the basins.
      vec2 st=vec2(mix(streamData.y,local.x,eddy*.96),worldWater.y);
      vec2 uv0=vec2(st.x*.25,(worldWater.y-clockWater*1.03)*.169);
      vec2 uv1=vec2(st.x*.168+.012*clockWater,(st.y-clockWater*.731)*.18);
      vec2 grain=texture2D(cloudWater,uv1).rg-.5;
      vec2 chop = texture2D(cloudWater,uv0+grain*.061).rg-.5;
      vec2 n=texture2D(normalMap,uv1*.788+.09*chop).xy-.5;
      float ring=sin(9.2*distanceFromDrop-10.8*clockWater+grain.y*7.+chop.x*3.);
      float splash=0.;
      for(int k=0;k<5;k++) {
        float age=clockWater-wake[k].z;
        if(age>1.82) continue;
        vec2 radius=worldWater-wake[k].xy-vec2(.01,.26)*age*flow;
        float width=length(radius)-.08-mix(.55,1.42,flow)*age;
        float crest=1.-smoothstep(.0,.082+age*.061,abs(width+.04*chop.y*flow));
        splash+=crest*(1.-smoothstep(.0,1.82,age));
      }
      vec2 ripples=chop*vec2(.31,.44)+grain*.37+n*.16;
      ripples*=1.+front.x*.64;
      vec2 tilt=mix(vec2(.81,.59)*streamData.w,ripples+eddy*ring*.096,flow);
      normal=normalize(tbn*vec3(tilt+splash*mix(.064,.48,flow),1.));
      roughnessFactor=mix(.28,roughnessFactor,flow);
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      vec3 incidence=normalize(vViewPosition);
      vec3 reflected=reflect(-incidence,normal);
      vec3 skyRay=inverseTransformDirection(reflected,viewMatrix);
      float fresnel=.025+.975*pow(clamp(1.-dot(normal,incidence),0.,1.),4.);
      vec3 reflection=skyOnWater(skyRay)+reflectedLight.directSpecular;
      float foam=smoothstep(.22,.37,grain.y+.72*chop.x+.49*n.x);
      float shore=1.-smoothstep(.0,.083,dep+.074*grain.y+.035*chop.y);
      shore*=.08+.91*smoothstep(-.30,.42,grain.y+.74*chop.x);
      float white=1.-smoothstep(.71,2.4,distanceFromDrop+grain.y*.81+chop.y*1.09);
      float ripple=smoothstep(.46,1.15,ring+chop.x)*eddy;
      float froth=flow*clamp(white+foam*(.29+.37*eddy)+shore*.32+ripple*.27+splash*.47,0.,1.);
      float depth=smoothstep(.0,.49,dep);
      vec3 pool=vec3(.005,.031,.036)*(.69+grain.r*1.04*flow)+outgoingLight*(.86-depth*.53);
      outgoingLight=mix(pool,reflection,clamp(.094+.77*fresnel,.0,.87));
      outgoingLight+=vec3(.012,.054,.057)*eddy;
      outgoingLight=mix(outgoingLight,vec3(.53,.67,.71),froth);
      diffuseColor.a=clamp(.34+.51*depth+.43*fresnel+froth*.51,.32,.98);
      diffuseColor.a*=mix(.45+.55*smoothstep(0.,.09,dep),1.,flow);
      #include <opaque_fragment>
    `,
        )
  }
  // A floor tile can have just a few wet corners. Record the retained
  // triangles in their original order, then pack their vertices once.
  // Scratch belongs to the synchronous builder, never a published mesh.
  let remap = new Uint32Array(0), wet = new Uint32Array(0)
  function mesh(floor) {
    const ground = floor.geometry,
      index = ground.index.array,
      pos = ground.attributes.position
    if (remap.length < pos.count) remap = new Uint32Array(pos.count)
    else remap.fill(0, 0, pos.count)
    if (wet.length < index.length) wet = new Uint32Array(index.length)
    let count = 0, used = 0
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i], b = index[i + 1], c = index[i + 2]
      if (pos.getY(a) > -0.37 && pos.getY(b) > -0.37 && pos.getY(c) > -0.37) continue
      // Zero means unseen. Store one-based indices until the final copy.
      if (!remap[a]) remap[a] = ++count
      if (!remap[b]) remap[b] = ++count
      if (!remap[c]) remap[c] = ++count
      wet[used++] = remap[a] - 1
      wet[used++] = remap[b] - 1
      wet[used++] = remap[c] - 1
    }
    if (!used) return
    const positions = new Float32Array(count * 3)
    const normals = new Float32Array(count * 3)
    const uv = new Float32Array(count * 2)
    const attrs = new Float32Array(count * 3)
    let row, centre
    for (let i = 0; i < pos.count; i++) {
      if (!remap[i]) continue
      const k = remap[i] - 1
      const x = pos.getX(i), z = pos.getZ(i)
      if (z !== row) {
        row = z
        centre = river(z)
      }
      const depth = -0.42 - pos.getY(i), offset = x - centre
      positions[k * 3] = uv[k * 2] = x
      positions[k * 3 + 1] = -0.42
      positions[k * 3 + 2] = uv[k * 2 + 1] = z
      // Every water triangle starts on the same upward-facing plane.
      normals[k * 3 + 1] = 1
      attrs[k * 3] = depth
      attrs[k * 3 + 1] = offset
      attrs[k * 3 + 2] = currentStrength(x, z, offset, depth)
    }
    const g = new T.BufferGeometry()
    const Index = count <= 65535 ? Uint16Array : Uint32Array
    g.setIndex(new T.BufferAttribute(new Index(wet.subarray(0, used)), 1))
    g.setAttribute('position', new T.BufferAttribute(positions, 3))
    g.setAttribute('normal', new T.BufferAttribute(normals, 3))
    g.setAttribute('uv', new T.BufferAttribute(uv, 2))
    g.setAttribute('channel', new T.BufferAttribute(attrs, 3))
    // Preserve the full tile centre and sphere for transparent sort order
    // and culling, even if the only puddle lies right at one corner.
    const box = new T.Box3().setFromBufferAttribute(pos)
    box.min.y = box.max.y = Math.fround(-0.42)
    g.boundingSphere = box.getBoundingSphere(new T.Sphere())
    const water = new T.Mesh(g, mat)
    water.receiveShadow = true
    water.renderOrder = -2
    floor.add(water)
  }
  function disturb(x, z, t, groundY) {
    const previous = steps[pulse]
    if (t - previous.z < 0.208 || Math.hypot(x - previous.x, z - previous.y) < 0.31 || (groundY ?? height(x, z)) > -0.4)
      return
    pulse = (pulse + 1) % steps.length
    steps[pulse].set(x, z, t)
  }
  return { mesh, disturb }
}

// The sheets accelerate under gravity. UVs follow elapsed drop time, not
// metres, so the white streaks stretch progressively towards the water.
function ribbonMaterial(wind, age) {
  const mat = new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false })
  mat.forceSinglePass = true
  mat.onBeforeCompile = (s) => {
    s.uniforms.flowT = wind
    s.uniforms.turb = age
    s.vertexShader =
      'attribute vec4 flow;varying vec4 fibre;varying vec2 sheetUV;uniform float flowT;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      fibre=flow;
      sheetUV=uv;
      float v=.21*position.x+uv.y-flowT;
      transformed.z+=uv.y*(.032*sin(v*13.)+.061*sin(v*6.+position.x*5.2));
      transformed.x+=.048*sin(uv.y*4.-flowT*3.+position.x*3.);
    `,
      )
    s.fragmentShader =
      'varying vec4 fibre;varying vec2 sheetUV;uniform float flowT; uniform sampler2D turb;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float passage=fibre.x-flowT;
      float u=fibre.y;
      float rise=sheetUV.y;
      vec2 n=texture2D(turb,vec2(.28*u,passage*.361)).rg-.5;
      vec2 atom=texture2D(turb,vec2(u*.875,passage*.75)+n*.06).gb-.5;
      float ribbon=texture2D(turb,vec2(.58*u+.025*n.x,fibre.w*.032)).g-.5;
      float foam=clamp(.53+.71*n.x+.62*n.y+.39*atom.x+.065*atom.y+ribbon*.9,.0,1.);
      float spray=smoothstep(.64,1.18,rise+n.y*.31);
      float margin=1.-smoothstep(.68,1.,abs(sheetUV.x*2.-1.)+n.x*.41+atom.x*.24);
      float alpha=smoothstep(.18,.79,foam+.115+.32*spray)*margin*fibre.z;
      vec3 dark=vec3(.021,.103,.155),milk=vec3(.801,.933,.992);
      outgoingLight=mix(dark,milk,clamp(.81*foam+spray*.38,.0,1.));
      diffuseColor.a=alpha;
      #include <opaque_fragment>
    `,
      )
  }
  return mat
}

function* ribbons(group, mat, rand, ember) {
  const sheets = []
  function fall(x, w, h, near, reach, opacity) {
    sheets.push({ x, w, h, near, reach, opacity, seed: rand() * 50 })
  }
  const h = ember ? 7.2 : 9.1
  if (ember) {
    for (const [x, w, top] of [
      [-2.6, 3.8, h],
      [1.84, 2.4, h - 0.36],
      [3.62, 0.92, 3.45],
    ]) {
      fall(x, w, top, -0.87, 2.57, 0.96)
      for (let k = 0; k < 5; k++)
        fall(
          x + w * (k - 2) * 0.21,
          w * 0.37,
          top * (0.91 + 0.09 * rand()),
          -0.73 + rand() * 0.31,
          2.22 + rand() * 0.61,
          0.84,
        )
    }
    for (let j = 0; j < 7; j++)
      fall((rand() - 0.5) * 8, rand() + 0.41, 1.5 + rand() * 1.7, 0.53, 1.63 + rand() * 0.65, 0.75)
  } else {
    fall(0, 6.35, h, -0.75, 2.1, 1)
    for (let i = 0; i < 10; i++)
      fall(
        -2.51 + 0.55 * i,
        0.68 + rand() * 1.41,
        h - 0.19 * rand(),
        -0.64 + rand() * 0.31,
        2.21 + rand() * 0.81,
        0.82,
      )
    for (let i = 0; i < 12; i++) {
      const x = (i % 2 ? 1 : -1) * (2.46 + rand() * 2.2)
      fall(x, 0.32 + rand() * 0.84, (abs(x) > 3.4 ? 0.52 : 0.94) * h, 0.05, rand() + 1.8, 0.72)
    }
  }

  // The sheets have the same topology. Copy the original UVs, normals
  // and shifted indices directly into one mesh without temporary planes.
  const plane = new T.PlaneGeometry(1, 1, 16, 24)
  const { uv, normal } = plane.attributes
  const indices = plane.index.array
  const count = sheets.length * uv.count
  const position = new Float32Array(count * 3)
  const normals = new Float32Array(count * 3)
  const coords = new Float32Array(count * 2)
  const attrs = new Float32Array(count * 4)
  const Index = count <= 65535 ? Uint16Array : Uint32Array
  const faces = new Index(indices.length * sheets.length)
  const columns = plane.parameters.widthSegments + 1
  const curves = new Float64Array(columns)
  for (const [j, { x, w, h, near, reach, opacity, seed }] of sheets.entries()) {
    if (j % 4 === 3) yield
    const base = j * uv.count
    coords.set(uv.array, base * 2)
    normals.set(normal.array, base * 3)
    for (let k = 0; k < indices.length; k++) faces[j * indices.length + k] = base + indices[k]
    const flight = Math.sqrt(((h + 0.48) * 2) / 9.81)
    for (let col = 0; col < columns; col++) {
      const u = uv.getX(col) - 0.5
      curves[col] = 0.41 * sin(11 * u + seed) + 0.12 * sin(23 * u)
    }
    for (let i = 0; i < uv.count; i++) {
      const k = base + i
      const u = uv.getX(i) - 0.5
      const t = uv.getY(i)
      const curve = curves[i % columns]
      const expand = 1 - 0.12 * sin(PI * t) + 0.18 * t * t
      position[3 * k] = x + u * w * expand + 0.04 * sin(seed + u * 5 + t * 4)
      position[3 * k + 1] = h - (h + 0.54) * t * t
      position[3 * k + 2] = near + curve * 0.26 + t * reach + 0.1 * sin(u * 15 + t * 3)
      attrs[4 * k] = t * flight + seed
      attrs[4 * k + 1] = u * w + seed
      attrs[4 * k + 2] = opacity
      attrs[4 * k + 3] = seed
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setIndex(new T.BufferAttribute(faces, 1))
  geometry.setAttribute('position', new T.BufferAttribute(position, 3))
  geometry.setAttribute('normal', new T.BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new T.BufferAttribute(coords, 2))
  geometry.setAttribute('flow', new T.BufferAttribute(attrs, 4))
  const body = new T.Mesh(geometry, mat)
  body.renderOrder = -1
  group.add(body)
}

function ledgeBlend(solid) {
  const blend = solid.clone()
  blend.transparent = true
  blend.depthWrite = false
  blend.forceSinglePass = true
  const shader = solid.onBeforeCompile
  solid.onBeforeCompile = blend.onBeforeCompile = function (s, renderer) {
    shader.call(this, s, renderer)
    const reveal = this.transparent
      ? 'reveal = ledgeOpacity;'
      : 'if (ledgeOpacity < 1.) { gl_Position = vec4(0.,0.,2.,1.); return; }'
    s.vertexShader =
      'attribute float ledgeOpacity; varying float reveal;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + reveal)
    if (this.transparent) {
      s.fragmentShader =
        'varying float reveal;\n' +
        s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= reveal;')
    }
  }
  return blend
}

// The bank is non-indexed, with each rock occupying a contiguous range.
// Keep one opaque batch and gather only transitioning triangles into a
// single blended draw per material. Shadows still use the original bank.
function ledgeCover(piece, parts, blend) {
  const source = piece.geometry
  const count = source.attributes.position.count
  const opacity = new T.BufferAttribute(new Uint8Array(count).fill(255), 1, true)
  opacity.setUsage(T.DynamicDrawUsage)
  source.setAttribute('ledgeOpacity', opacity)
  let cursor = 0
  const bounds = new T.Box3()
  const ranges = parts.map(part => {
    const box = part.boundingBox
    bounds.union(box)
    const range = { box, start: cursor, end: cursor + part.attributes.position.count }
    cursor = range.end
    return range
  })
  const view = new T.BufferGeometry()
  view.attributes = source.attributes
  const Index = count < 65536 ? Uint16Array : Uint32Array
  const index = new T.BufferAttribute(new Index(count), 1).setUsage(T.DynamicDrawUsage)
  view.setIndex(index)
  const fade = new T.Mesh(view, blend)
  fade.visible = false
  fade.frustumCulled = false
  fade.receiveShadow = piece.receiveShadow
  piece.add(fade)
  let clear = true
  const partial = n => n > 0 && n < 255
  return (eye, hero) => {
    const outside = ruinVisibility(eye, hero, bounds) === 1
    if (outside && clear) return
    clear = true
    let rebuild = false, changed = false
    for (const { box, start, end } of ranges) {
      const next = outside ? 255 : Math.round(255 * stoneVisibility(eye, hero, box))
      if (next !== 255) clear = false
      const previous = opacity.array[start]
      if (previous === next) continue
      if (partial(previous) !== partial(next)) rebuild = true
      opacity.array.fill(next, start, end)
      opacity.addUpdateRange(start, end - start)
      changed = true
    }
    if (changed) opacity.needsUpdate = true
    if (!rebuild) return
    let used = 0
    for (const { start, end } of ranges) {
      if (!partial(opacity.array[start])) continue
      for (let i = start; i < end; i++) index.array[used++] = i
    }
    fade.visible = used > 0
    if (!used) return
    view.setDrawRange(0, used)
    index.clearUpdateRanges()
    index.addUpdateRange(0, used)
    index.needsUpdate = true
  }
}

function waterfallMaterials(surface, color, wind, age) {
  const rubble = new T.MeshStandardMaterial({
    map: surface('rock_wall_08'),
    normalMap: surface('rock_wall_08', true),
    vertexColors: true,
    roughness: 0.7,
    side: T.DoubleSide,
  })
  const iron = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.63, roughness: 0.37 })
  const glow = new T.MeshBasicMaterial({ vertexColors: true })
  const leaves = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: T.DoubleSide })
  for (const mat of [rubble, iron, leaves]) {
    mat.onBeforeCompile = (s) => {
      s.uniforms.cataractTint = { value: new T.Color(color) }
      s.vertexShader =
        'varying vec3 ledgePoint;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nledgePoint=position;')
      s.fragmentShader =
        'varying vec3 ledgePoint;uniform vec3 cataractTint;\n' +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        float wet=1.-smoothstep(1.,9.,length(ledgePoint.xy*vec2(.68,.46)));
        float flame=1.-smoothstep(.2,4.2,length(vec3(abs(ledgePoint.x-8.)-2.62,ledgePoint.y-1.15,ledgePoint.z-1.46)));
        outgoingLight+=diffuseColor.rgb*(vec3(.27,.31,.38)+wet*vec3(.54,.91,1.16)+cataractTint*flame*2.);
        #include <opaque_fragment>`,
        )
    }
  }
  const blends = new Map()
  for (const mat of [rubble, iron, glow, leaves]) blends.set(mat, ledgeBlend(mat))
  return { rubble, iron, glow, leaves, blends, sheet: ribbonMaterial(wind, age), drops: sprayMaterial(wind) }
}

// Three keys programs by the presence of position and normal attributes.
// Match the final layout using zero-length arrays. No draws or GPU buffers.
function* prepareWaterfall(materials) {
  const position = new T.BufferAttribute(new Float32Array(0), 3)
  const points = new T.BufferGeometry().setAttribute('position', position)
  const surface = new T.BufferGeometry().setAttribute('position', position)
    .setAttribute('normal', new T.BufferAttribute(new Float32Array(0), 3))
  for (const [solid, blend] of materials.blends) {
    yield new T.Group().add(new T.Mesh(surface, solid), new T.Mesh(surface, blend))
  }
  yield new T.Group().add(new T.Mesh(surface, materials.sheet), new T.Points(points, materials.drops))
}

// All three vertices of a flat triangle have the same normal. Match
// Three's Float32 cross product write before normalising once per face.
function slabNormals(position) {
  const normal = new Float32Array(position.length)
  for (let a = 0; a < position.length; a += 9) {
    const b = a + 3, c = a + 6
    const x = position[c] - position[b], y = position[c + 1] - position[b + 1], z = position[c + 2] - position[b + 2]
    const u = position[a] - position[b], v = position[a + 1] - position[b + 1], w = position[a + 2] - position[b + 2]
    const nx = Math.fround(y * w - z * v), ny = Math.fround(z * u - x * w), nz = Math.fround(x * v - y * u)
    const scale = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1)
    normal[a] = normal[b] = normal[c] = nx * scale
    normal[a + 1] = normal[b + 1] = normal[c + 1] = ny * scale
    normal[a + 2] = normal[b + 2] = normal[c + 2] = nz * scale
  }
  return new T.BufferAttribute(normal, 3)
}

const stratum = (x, y, z) => sin(y * 4 + x * 0.4 + z * 0.31) + 0.74 * cos(3 * y + x * 0.17 - z * 0.97)

// Two concentric strata of fractured basalt. A layer of smaller displaced
// rocks breaks up the water, with heavier vegetation on the southern shelf.
function* cliffs(group, rand, materials, ember, color) {
  const { rubble, iron, glow, leaves, blends } = materials
  const materialBatches = new Map()
  const cover = []
  const point = new T.Vector3()
  function put(g, tint, material = rubble, strata) {
    if (g.index) g = g.toNonIndexed()
    const { position, normal, uv } = g.attributes
    const colors = new Float32Array(position.count * 3)
    const c = new T.Color(tint)
    const box = new T.Box3()
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        y = position.getY(i),
        z = position.getZ(i)
      const h = normal.getY(i)
      box.expandByPoint(point.set(x, y, z))
      if (material === rubble) {
        const band = strata ? strata[side[i]] : stratum(x, y, z)
        const b = (0.95 + 0.127 * band + 0.19 * h) * T.MathUtils.clamp(0.69 + y * 0.16, 0.54, 1.08)
        const moss = ember && h > 0.35 ? 0.4 : 0
        colors[i * 3] = c.r * b * (1 - moss * 0.61)
        colors[i * 3 + 1] = c.g * b * (1 + moss * 0.22)
        colors[i * 3 + 2] = c.b * b * (1 - moss)
        if (abs(h) > 0.67) uv.setXY(i, x / 3.3, z / 3.3)
        else uv.setXY(i, (x + 0.81 * z) / 3.3, (y + 0.24 * z + x * 0.086) / 3.8)
      } else c.toArray(colors, i * 3)
    }
    g.boundingBox = box.translate(group.position)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    if (!materialBatches.has(material)) materialBatches.set(material, [])
    materialBatches.get(material).push(g)
  }
  const basalt = ember ? 0xcebc9d : 0xc2d7ec
  const shale = ember ? 0x957468 : 0x8798ba
  // Every slab has the same eight-sided topology. Keep one scratch
  // cylinder, deform its rings and expand just the positions per rock.
  // Three rounds to Float32 both before and after the Y rotation.
  const cylinder = new T.CylinderGeometry(1, 1, 1, 8, 4)
  const p = cylinder.attributes.position
  const side = cylinder.index.array
  // The rock colour varies with position. Reuse this part across faces
  // that meet at a vertex. The light and moss still vary by face.
  const strata = new Float64Array(p.count)
  const ring = Array.from({ length: p.count }, (_, i) => {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    if (!x && !z) return [0, y, 0]
    const theta = Math.atan2(x, z)
    const angle = Math.round((theta < 0 ? theta + 2 * PI : theta) * 4 / PI) * (PI / 4)
    return [sin(angle), y, cos(angle)]
  })
  function rock(x, y, z, w, h, d, c = basalt) {
    const top = 0.63 + rand() * 0.32
    const a = rand() * 6.28, ca = cos(a), sa = sin(a)
    for (let i = 0; i < p.count; i++) {
      const [rx, Y, rz] = ring[i]
      const radius = (0.5 - Y) * (1 - top) + top
      const u = Math.fround(rx * radius), v = Math.fround(rz * radius)
      const X = Math.fround(ca * u + sa * v), Z = Math.fround(ca * v - sa * u)
      const grain = 1 + 0.088 * sin(X * 12 + Y * 15 + Z * 8 + a) + 0.05 * sin(Z * 7 + Y * 9 + a)
      p.setXYZ(
        i,
        x + w * (X * grain + 0.21 * Y * sa),
        y + h * (Y + 0.5 + 0.085 * sin(X * 2 + Z * 3 + Y * 0.64 + a)),
        z + d * (Z * grain + 0.18 * Y * ca),
      )
      strata[i] = stratum(p.getX(i), p.getY(i), p.getZ(i))
    }
    const positions = new Float32Array(side.length * 3)
    for (let i = 0; i < side.length; i++) {
      positions[3 * i] = p.getX(side[i])
      positions[3 * i + 1] = p.getY(side[i])
      positions[3 * i + 2] = p.getZ(side[i])
    }
    const slab = new T.BufferGeometry()
    slab.setAttribute('position', new T.BufferAttribute(positions, 3))
    slab.setAttribute('uv', new T.BufferAttribute(new Float32Array(side.length * 2), 2))
    slab.setAttribute('normal', slabNormals(positions))
    put(slab, c, rubble, strata)
  }
  const h = ember ? 7.2 : 9.1
  for (let i = 0; i < 14; i++) {
    if (i % 4 === 0) yield
    const x = -11 + i * 1.83
    const tail = Math.min(1, abs(x) / 5)
    rock(
      x,
      -2,
      -4.59,
      2.4 + rand(),
      h + 1 + tail * (rand() * 5.4),
      3.12 + rand() * 0.48,
      rand() > 0.52 ? basalt : shale,
    )
    rock(x, -2, -1.96, 2.18, h + 0.62 + tail * (rand() * 2.2), 1.69, rand() > 0.52 ? basalt : shale)
  }
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      if (k % 4 === 0) yield
      const x = s * (4.22 + k * 0.58)
      rock(x, -1.5, -0.51, 1.24, h * (0.46 + k * 0.21) + 0.76, 1.34)
      rock(x, -0.91, 0.54, 0.88, h * (0.25 + rand() * 0.18), 0.91, shale)
    }
    for (let k = 0; k < 5; k++) {
      if (k % 4 === 0) yield
      const x = s < 0 ? -8.8 + rand() * 2.1 : 11.5 + rand() * 1.1
      rock(x, -1.3, -1.08, 1.76, 4.7 + rand() * 5.6, 2.57)
    }
    for (let k = 0; k < 42; k++) {
      if (k % 4 === 0) yield
      const x = s * (2.61 + rand() * 5),
        y = rand() * h
      const r = 0.31 + rand() * 0.72
      if (x > 5.85 && y < 5) continue
      rock(x, y - 0.8, -0.25, r, 0.32 + r * 1.65, r, rand() > 0.5 ? basalt : shale)
    }
    for (let k = 0; k < 38; k++) {
      if (k % 4 === 0) yield
      const f = rand(),
        r = (s > 0 ? 0.14 : 0.29) * rand() + 0.04
      const x = s * (5.88 + 0.67 * sin(f * 5) + rand() * 0.82 + (s < 0 ? 0.55 : 0))
      rock(x, -0.56, 0.27 + f * 7.37, r, r * (1.4 + rand() * 0.72), r)
    }
    for (let k = 0; k < (ember ? 4 : 12); k++) {
      if (k % 4 === 0) yield
      const height = h * (0.98 + rand() * 0.31),
        x = s * (4.46 + rand() * 7)
      rock(x, height - 3.1, -3.6, 0.64, 3.89, 0.83)
    }
  }
  if (ember) {
    rock(-0.26, -1, -1.7, 1.81, 10.82, 2.47, shale)
    rock(0.16, -1, 0.16, 1.42, 4.28, 0.97)
    rock(-2.39, -1, 0.4, 1.77, 3.41, 1.13)
    rock(2.37, -1, 0.42, 1.52, 2.54, 0.93, shale)
  }
  // The saturated ledges have short icicles on the north side and
  // creeping yellow-green ferns with draping roots in the warmer gorge.
  const ledges = [
    [8, 5.58, 2.4],
    [5.16, 4.79, 0.96],
    [10.53, 4.12, 1.08],
    [-6.3, 4.41, 1.86],
    [-8.3, 3.8, 1.21],
  ]
  const fronds = ember && [-0.54, 0.54].map(a =>
    new T.OctahedronGeometry(0.043, 0).scale(0.61, 2.8, 0.45).rotateZ(a))
  for (const [cx, y, r] of ledges) {
    rock(cx, y - 0.31, 0.11, r, 0.66, 1.21, basalt)
    rock(cx, y + 0.19, 0.12, r * 0.96, 0.24, 1.17, ember ? 0x8c9541 : 0xeeeeff)
    for (let i = 0; i < Math.floor(r * 15); i++) {
      if (i % 4 === 0) yield
      const u = rand() * 1.63 - 0.815
      const x = cx + u * r,
        z = 0.065 + 0.96 * Math.sqrt(1 - u * u)
      const length = (0.31 + rand() ** 2 * 1.52) * (abs(x - 8) < 2 ? 0.64 : 1)
      if (!ember) {
        const ice = new T.ConeGeometry(0.036 + rand() * 0.082, length, 5, 1).rotateZ(PI)
        put(ice.translate(x, y - 0.5 * length, z), 0x92c9dc, leaves)
        continue
      }
      const c = rand() > 0.5 ? 0x948544 : 0x53764b
      const width = 0.043 + rand() * 0.067
      const g = new T.PlaneGeometry(1, 1, 1, 10)
      const p = g.attributes.position
      for (let j = 0; j < p.count; j++) {
        const a = p.getX(j),
          v = 0.5 - p.getY(j)
        p.setXYZ(
          j,
          x + a * width * (1 - v + 0.22 * sin(42 * v + x * 3)) + 0.09 * sin(y + v * 6),
          y + 0.21 - length * v,
          z + 0.14 + 0.12 * cos(x + v * 9),
        )
      }
      g.computeVertexNormals()
      put(g, c, leaves)
      for (let j = 0; j < 6; j++) {
        const f = j / 6
        // A subclass clone runs the octahedron constructor all over again.
        const leaf = new T.BufferGeometry().copy(fronds[j % 2])
        put(
          leaf.translate(x + 0.083 * sin(y + f * 6), y + 0.21 - length * f, z + 0.17 + 0.12 * cos(x + f * 9)),
          c,
          leaves,
        )
      }
    }
  }
  // Cut and gilded voussoirs around the recess, each picked out separately.
  const ledge = 2.65
  const dark = new T.MeshBasicMaterial({ color: 0x040712 })
  const mouth = new T.Shape()
  mouth.moveTo(-2, 0)
  mouth.lineTo(-2, ledge)
  mouth.absarc(0, ledge, 2, PI, 0, true)
  mouth.lineTo(2, 0)
  mouth.closePath()
  group.add(new T.Mesh(new T.ShapeGeometry(mouth).translate(8, 0, 0.47), dark))
  const gold = ember ? 0xe1a059 : 0xe1c896
  for (let i = 0; i < 15; i++) {
    if (i % 4 === 0) yield
    const a = ((i + 0.5) * PI) / 15,
      mid = i === 7
    const w = mid ? 0.75 : 0.54
    put(
      new T.BoxGeometry(w, 0.427, 1.12)
        .rotateZ(a)
        .translate(8 + 2.106 * cos(a), ledge + 2.106 * sin(a), 0.54),
      i % 2 ? 0xcad3d6 : 0x98a0a9,
    )
    put(
      new T.OctahedronGeometry(mid ? 0.181 : 0.073).translate(
        8 + 2.106 * cos(a),
        ledge + 2.106 * sin(a),
        1.132,
      ),
      color,
      glow,
    )
  }
  yield
  for (const [r, m] of [
    [1.82, 0.042],
    [1.895, 0.019],
    [2.37, 0.047],
  ])
    put(new T.TorusGeometry(r, m, 6, 40, PI).translate(8, ledge, 1.13), gold, iron)
  for (const s of [-1, 1]) {
    yield
    const x = 8 + s * 2.15
    for (let j = 0; j < 6; j++) {
      put(
        new T.BoxGeometry(0.676, 0.423, 1.23).translate(x, 0.24 + j * 0.44, 0.52),
        j % 2 ? 0x98a0a9 : 0xcad3d6,
      )
    }
    for (const k of [0.52, 2.47, 2.64]) {
      put(new T.BoxGeometry(0.771, 0.095, 1.33).translate(x, k, 0.52), gold, iron)
    }
    for (let j = 0; j < 3; j++)
      put(new T.CylinderGeometry(0.051, 0.051, 2, 7).translate(x + s * 0.18 * (j - 1), 1.5, 1.11), gold, iron)
    // Faceted shards catch the rim light along each bank.
    for (let j = 0; j < 9; j++) {
      if (j % 4 === 0) yield
      const h = 0.14 + rand() * 0.74
      const tx = 8 + s * (2.52 + rand() * 0.64)
      const z = 1.38 + rand() * 0.31
      const tilt = -s * rand() * 0.6
      const crystal = new T.OctahedronGeometry(0.098)
        .scale(0.85, h * 8, 1)
        .rotateZ(tilt)
        .translate(tx, 0.19 + h * 0.39, z)
      put(crystal, color, iron)
      put(
        new T.OctahedronGeometry(0.053)
          .scale(0.85, h * 6, 1)
          .rotateZ(tilt)
          .translate(tx, 0.19 + h * 0.38, z + 0.073),
        color,
        glow,
      )
    }
  }
  for (const [mat, parts] of materialBatches) {
    yield
    const piece = new T.Mesh(mergeGeometries(parts), mat)
    piece.receiveShadow = mat !== glow
    piece.castShadow = mat === rubble
    cover.push(ledgeCover(piece, parts, blends.get(mat)))
    group.add(piece)
  }
  return cover
}

function sprayMaterial(wind) {
  const mat = new T.PointsMaterial({
    color: 0xefffff,
    transparent: true,
    opacity: 0.67,
    size: 0.056,
    depthWrite: false,
  })
  mat.onBeforeCompile = (s) => {
    s.uniforms.dropletTime = wind
    s.vertexShader =
      'uniform float dropletTime;attribute vec4 ballistic;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float flight=ballistic.y/4.905;
      float dt=flight*fract(dropletTime/flight+ballistic.w);
      transformed+=ballistic.xyz*dt;
      transformed.y-=4.905*dt*dt;`,
      )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      diffuseColor.a*=1.-smoothstep(.2,.48,length(gl_PointCoord-.5));
      #include <opaque_fragment>`,
    )
  }
  return mat
}

function spray(group, mat, rand, halo) {
  const drops = new T.BufferGeometry(),
    pts = [],
    kinetics = []
  for (let i = 0; i < 740; i++) {
    const a = rand() * PI,
      r = rand() * 3.92
    pts.push(rand() * 7.91 - 3.94, -0.41, 1.41 + rand() * 0.97)
    kinetics.push(cos(a) * r, 1.4 + rand() * 4.73, sin(a) * r, rand())
  }
  drops.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  drops.setAttribute('ballistic', new T.Float32BufferAttribute(kinetics, 4))
  const spray = new T.Points(drops, mat)
  spray.renderOrder = 1
  group.add(spray)
  // Soft spray blooms at the foot and drifts across the surface.
  const mist = []
  for (let j = 0; j < 19; j++) {
    const s = halo(0xe4f6ff, 5, 0.47)
    s.material.blending = T.NormalBlending
    s.renderOrder = 1
    group.add(s)
    mist.push(s)
  }
  return (time) => {
    for (const [j, m] of mist.entries()) {
      const age = (j * 0.618033 + time * (0.35 + 0.057 * cos(j * 71))) % 1
      m.position.set(
        sin(j * 2.713) * (3.1 + age * 1.31),
        -0.39 + age * 0.89,
        1.89 + age * (1.79 + 0.56 * cos(j * 2.74)),
      )
      m.scale.set(3.47 + age * 2.94, 1.83 + age * 2.9, 1)
      m.material.opacity = 0.55 * sin(age * PI)
    }
  }
}

export function cataracts(scene, surface, glyph, halo, wind, age, warm, camera) {
  const focus = new T.Vector3()
  const kits = []
  const kit = i => kits[i] ??= waterfallMaterials(surface, basins[i].color, wind, age)
  let frames = 0, samples, prepared = !warm
  function* build(p, i) {
    const materials = kit(i)
    const group = new T.Group()
    group.position.set(p.x, 0, p.z)
    const rand = stream(i === 0 ? 70105 : 21168)
    const cover = yield* cliffs(group, rand, materials, i === 1, p.color)
    yield
    yield* ribbons(group, materials.sheet, rand, i === 1)
    yield
    const vapour = spray(group, materials.drops, rand, halo)
    const seal = glyph(p.color, 3.55, 0.55)
    seal.position.set(6, 0.268, 13)
    const ring = glyph(p.color, 2.93, 1)
    ring.position.set(8, 2.27, 0.598)
    ring.rotation.x = PI * 0.5
    const mist = halo(p.color, 6.1, 0.71)
    mist.position.set(8, 2.1, 0.76)
    const marker = glyph(p.color, 2.68, 0.78)
    marker.position.set(8, 0.267, 2.08)
    group.add(seal, ring, mist, marker)
    prepared = true
    samples = undefined
    for (const sign of [-1, 1]) {
      const bloom = halo(p.color, 3.8, 0.74)
      bloom.position.set(8 + sign * 2.88, 0.75, 1.84)
      group.add(bloom)
    }
    return {
      group,
      update(t) {
        if (camera) for (const apply of cover) apply(camera.position, focus)
        vapour(t)
        seal.rotation.y = t * 0.087
        ring.rotation.y = t * 0.158
        marker.rotation.y = -t * 0.124
        mist.material.opacity = 0.62 + 0.18 * sin(2 * t)
      },
    }
  }
  const locations = basins.map((p, i) =>
    stagedScene(() => build(p, i), ({ group }) => warm?.(group)),
  )
  const requests = basins.map(() => 0)
  let approaching = -1
  const distance = (p, x, z) => (p.x - x) ** 2 + (p.z - z) ** 2
  let active
  function update(x, z, t, groundY = height(x, z)) {
    focus.set(x, groundY + 1.08, z)
    let next, nearby = -1
    for (const [i, p] of basins.entries()) {
      const d = distance(p, x, z)
      if (d < 53 ** 2) next = locations[i].finish()
      else if (d < 75 ** 2 || (approaching === i && d < 81 ** 2)) {
        nearby = i
        locations[i].prime()
      }
    }
    if (approaching >= 0 && nearby !== approaching && !requests[approaching]) locations[approaching].cancel()
    approaching = nearby
    if (active !== next) {
      active?.group.removeFromParent()
      active = next
      if (active) scene.add(active.group)
    }
    active?.update(t)
    // Keep the first outdoor frames for the hero and visible ground.
    // Both waterfalls use the same shader variants with different tints.
    if (!prepared && ++frames >= 48 && frames % 6 === 0) {
      samples ??= prepareWaterfall(kit(0))
      const step = samples.next()
      if (step.done) {
        samples = undefined
        prepared = true
      } else warm(step.value)
    }
  }
  update.lightingSamples = () => prepareWaterfall(kit(0))
  update.prepare = function* (x, z) {
    for (const [i, p] of basins.entries()) {
      if (distance(p, x, z) >= 53 ** 2) continue
      requests[i]++
      try {
        yield* locations[i].prepare()
      } finally {
        if (!--requests[i] && approaching !== i) locations[i].cancel()
      }
    }
  }
  update.cancel = () => {
    if (approaching >= 0 && !requests[approaching]) locations[approaching].cancel()
    approaching = -1
  }
  return update
}
