import * as T from 'three'
import { weathering } from '../patina.js'
import { flameAt } from './fire.js'
import { finishNow } from '../slices.js'
import { compactDrum } from './visibility.js'
import { actorVisibility } from '../actor-visibility.js'
import { boxContact, contactFooting } from './contact.js'

// Primitive templates are shared by all regions. Vertices are written straight
// into the final per-material batches when a region first comes into view.
const cube = new T.BoxGeometry(1, 1, 1)
const fruit = new T.IcosahedronGeometry(1, 0)
const round = new T.SphereGeometry(1, 10, 7)
const triangle = new T.BufferGeometry()
triangle.setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3))
triangle.setAttribute('uv', new T.BufferAttribute(new Float32Array(6), 2))
const identity = new T.Quaternion()
const drums = new Map()
const up = new T.Vector3(0, 1, 0)
const maxPlots = 128

// Each preparation has its own queue so a teleport can finish a different
// zone immediately. Geometry is private until the last material is complete.
export function* stageMasonry(region, build, finalize) {
  const jobs = [], pending = []
  function make(x, z, interior) {
    const builder = region(x, z, interior, jobs)
    if (builder.dispose) pending.push(builder.dispose)
    return builder
  }
  try {
    const plan = build(make)
    const data = plan.next ? yield* plan : plan
    yield
    for (const job of jobs) yield* job
    if (finalize) yield* finalize(data)
    pending.length = 0
    return data
  } finally {
    // Closing a preview can interrupt planning, packing or the visibility pass.
    for (const dispose of pending) dispose()
  }
}

// Keep ownership separate from the builder so a retained hall only holds
// its private resources. Textures, template planes and kit materials survive.
function privateResources() {
  const assets = []
  return {
    own(asset) {
      if (asset) assets.push(asset)
      return asset
    },
    dispose() {
      for (const asset of assets) asset.dispose()
      assets.length = 0
    },
  }
}

// Same two passes as Three's computeBoundingSphere for static Float32
// positions. A single crypt batch can contain over 110,000 vertices.
function* stageBounds(geometry, position) {
  const box = new T.Box3(), point = new T.Vector3()
  const stride = 4096 * 3
  for (let start = 0; start < position.length; start += stride) {
    yield
    const end = Math.min(start + stride, position.length)
    for (let i = start; i < end; i += 3) box.expandByPoint(point.fromArray(position, i))
  }
  const center = box.getCenter(new T.Vector3())
  let radiusSq = 0
  for (let start = 0; start < position.length; start += stride) {
    yield
    const end = Math.min(start + stride, position.length)
    for (let i = start; i < end; i += 3)
      radiusSq = Math.max(radiusSq, center.distanceToSquared(point.fromArray(position, i)))
  }
  geometry.boundingSphere = new T.Sphere(center, Math.sqrt(radiusSq))
}

const coverAt = `
  vec3 focusVS = (viewMatrix * vec4(hero,1.)).xyz;
  vec3 d = vViewPosition + focusVS;
  float floorY = (vec4(-vViewPosition,0.) * viewMatrix).y + cameraPosition.y - hero.y + 1.08;
  float cover = 1.;
  float low = 1. - smoothstep(.08,.47,viewMatrix[1].z);
  // Measure the aperture in the mage's plane. Simply subtracting the
  // positions shifts the hole off the mage with an offset shoulder camera.
  float depthRatio = max(.01, vViewPosition.z / max(.1,-focusVS.z));
  float radius = length(vViewPosition.xy / depthRatio + focusVS.xy);
  if (plotOpacity >= 0.) {
    // Keep a building as one silhouette as the camera travels past it.
    // Its eaves and decorations may extend beyond the physical footprint.
    cover = plotOpacity;
  } else if (d.z < 0.15 && floorY > .17) {
    cover = smoothstep(1.44, 2.45, radius);
    cover *= smoothstep(.75, 1.8, vViewPosition.z);
    cover *= 1. - low * (1.-smoothstep(-2.2,-.55,d.z));
  }
  // Cut away walls behind a low camera, and the vaulted shell and
  // crossbeams above the lens as the player returns to tactical view.
  if (inHouse > .5) {
    float pitch=viewMatrix[1].z;
    float groundDepth=d.z+pitch*(floorY-1.08);
    // Keep floor inlays intact while cutting away walls all the way to
    // their footings. Use a vertical plane so the tops stay attached.
    if (plotOpacity < -1.5) cover=1.;
    else {
      // Keep vaults intact at the natural pitch of a stair descent.
      float overhead=smoothstep(.44,.60,pitch);
      cover=1.-overhead*smoothstep(3.35,3.55,floorY);
      if (groundDepth < mix(-.32,-1.45,overhead)) {
        cover*=overhead*(1.-smoothstep(.72,1.3,floorY));
      }
      if (d.z<0. && floorY>.2) cover*=smoothstep(1.38,2.2,radius);
    }
  }
`
const cutout = `
  #include <clipping_planes_fragment>
  ${coverAt}
  // Keep the solid cross-section inside halls. Outside, a whole plot
  // goes through the blend pass, with no screen-space holes.
  #ifdef PLOT_BLEND
    vec3 surface = cameraPosition - hero - vViewPosition * mat3(viewMatrix);
    // The shoulder camera can be inside the wall. Keep just the reverse
    // face of the near sill there, without stacking translucent rooftops.
    if (!gl_FrontFacing && (floorY > 1.02 || dot(surface.xz, surface.xz) > 15.21)) discard;
    diffuseColor.a *= footing(cover, surface);
  #else
    // Unplotted gate piers and interior partitions use a hard cut. Leave
    // the local footing within reach even when the upper wall is removed.
    if (plotOpacity < 0. && floorY < .35 && cover < .5) {
      vec2 distanceXZ = (cameraPosition - hero - vViewPosition * mat3(viewMatrix)).xz;
      float reach = 1. - smoothstep(.64, 3.24, dot(distanceXZ, distanceXZ));
      if (floorY < .35 * reach && reach > 0.) cover = 1.;
    }
    if (cover < .5) discard;
  #endif
`

// Evaluate the same cutaway at the lamp centre before expanding its sprite.
// Otherwise the post recedes but its halo hangs in front of the sky.
function shelterHalo(sprite, hero, inHouse, plotted) {
  sprite.material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { hero, inHouse, plotOpacity: { value: plotted ? 1 : -1 } })
    shader.vertexShader =
      'uniform vec3 hero;uniform float inHouse,plotOpacity;varying float lampAlpha;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
        #include <uv_vertex>
        vec3 vViewPosition=-modelViewMatrix[3].xyz;
        ${coverAt}
        lampAlpha=cover*smoothstep(.75,2.7,vViewPosition.z);
        if(lampAlpha<.001){gl_Position=vec4(0.,0.,2.,1.);return;}
      `,
      )
    shader.fragmentShader =
      'varying float lampAlpha;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\n diffuseColor.a*=lampAlpha;',
      )
  }
  sprite.material.customProgramCacheKey = () => 'masonry-lamp'
}

const maps = {
  stone: ['rock_wall_08', 3.35, 0.84],
  wood: ['wood_planks', 2.67, 0.76],
  roof: ['grey_roof_tiles', 3.16, 0.63],
  plaster: ['clay_plaster', 2.35, 0.89],
  tile: ['marble_tiles', 7.84, 0.47],
  cobble: ['cobblestone_floor_08', 4.81, 0.8],
  cloth: [null, 2.4, 0.93],
  banner: [null, 2.4, 0.93],
  metal: [null, 1, 0.38, 0.52],
  dark: [null, 1, 0.82],
  glow: [null, 1, 1],
}
export function masonryKit(surface, halo, compact) {
  const materials = new Map()
  const focus = { value: new T.Vector3() }
  const inHouse = { value: 0 }
  // One byte per vertex keeps complete buildings in the material batches.
  // Index zero retains the normal overhead cutaway in dungeons and castles.
  const plots = [null]
  const opacities = { value: new Float32Array(maxPlots).fill(-1) }
  const cover = actorVisibility(opacities.value)
  const blends = new WeakMap()
  const crossing = []
  function facade(mesh, ids) {
    if (!ids.size) return
    const base = mesh.material
    if (!blends.has(base)) {
      const blend = base.clone()
      blend.onBeforeCompile = base.onBeforeCompile
      blend.customProgramCacheKey = () => 'blend-' + base.customProgramCacheKey()
      blend.defines.PLOT_BLEND = 1
      blend.transparent = true
      blend.depthWrite = false
      blend.side = T.DoubleSide
      blend.forceSinglePass = true
      blend.color = base.color
      blends.set(base, blend)
    }
    // Both passes see exactly the same live culling indices, including
    // reduced drums. Only materials belonging to a crossing plot run twice.
    const fade = new T.Mesh(mesh.geometry, blends.get(base))
    fade.visible = false
    fade.receiveShadow = mesh.receiveShadow
    mesh.add(fade)
    for (const id of ids) plots[id].fades.push(fade)
  }
  // The separating axes of an XZ rectangle and the eye-to-hero segment
  // identify only the buildings we look through, even on narrow streets.
  function sightline(camera) {
    for (const fade of crossing) fade.visible = false
    crossing.length = 0
    const hero = focus.value
    const rise = (camera.y ?? hero.y) - hero.y
    for (let i = 1; i < plots.length; i++) {
      const { x, z, w, d, top } = plots[i]
      // Stop testing at the height of the roof. From overhead, a low
      // market stall can remain in frame while a cathedral must recede.
      const limit = rise <= 0 ? 1 : T.MathUtils.clamp((top + 0.52 - hero.y) / rise, 0, 1)
      const dx = (camera.x - hero.x) * limit * 0.5,
        dz = (camera.z - hero.z) * limit * 0.5
      const length = Math.max(0.01, Math.hypot(dx, dz))
      const u = hero.x + dx - x,
        v = hero.z + dz - z
      const separation = Math.max(
        Math.abs(u) - w - Math.abs(dx),
        Math.abs(v) - d - Math.abs(dz),
        (Math.abs(u * dz - v * dx) - w * Math.abs(dz) - d * Math.abs(dx)) / length,
      )
      const clear = T.MathUtils.smoothstep(separation, 0.04, 0.29)
      const alpha = opacities.value[i] = clear < 1 ? Math.max(clear, .09 * boxContact(hero, x, z, w, d)) : 1
      if (alpha <= 0 || alpha >= 1) continue
      for (const fade of plots[i].fades) {
        if (fade.visible) continue
        fade.visible = true
        crossing.push(fade)
      }
    }
  }
  function material(type) {
    if (materials.has(type)) return materials.get(type)
    const [name, , roughness, metalness = 0] = maps[type]
    const m = new T.MeshStandardMaterial({
      roughness,
      metalness,
      vertexColors: true,
      side: T.DoubleSide,
    })
    if (name) {
      m.map = surface(name)
      m.normalMap = surface(name, true)
    } else if (type === 'cloth' || type === 'banner') m.normalMap = surface('fabric_pattern_05', true)
    if (type === 'glow') {
      m.emissive.set(0xffffff)
      m.emissiveIntensity = 1.57
    }
    m.onBeforeCompile = (shader) => {
      shader.uniforms.hero = focus
      shader.uniforms.inHouse = inHouse
      shader.uniforms.opacities = opacities
      shader.vertexShader =
        `attribute float plot; uniform float opacities[${maxPlots}]; varying float plotOpacity;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>\n plotOpacity=plot>=${maxPlots}.?-2.:opacities[int(plot)];
          #ifdef PLOT_BLEND
            if (plotOpacity <= 0. || plotOpacity >= 1.)
          #else
            if (plotOpacity >= 0. && plotOpacity < 1.)
          #endif
          { gl_Position=vec4(0.,0.,2.,1.); return; }`,
        )
      shader.fragmentShader =
        'uniform vec3 hero; uniform float inHouse; varying float plotOpacity;\n' + contactFooting +
        shader.fragmentShader.replace('#include <clipping_planes_fragment>', cutout)
      // Soft diffuse bounce makes the undersides of eaves and deep
      // recesses in the crypt legible under the overhead camera.
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        'outgoingLight += diffuseColor.rgb*(.093+inHouse*.18);\n#include <opaque_fragment>',
      )
      if (type === 'glow')
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          'totalEmissiveRadiance *= vColor.rgb * glassTint;',
        )
      weathering(shader, type)
    }
    m.customProgramCacheKey = () => 'cutout-' + type
    materials.set(type, m)
    return m
  }

  return {
    focus,
    inHouse,
    sightline,
    opacities,
    cover,
    region(ox, oz, interior = false, jobs = null) {
      const { own, dispose } = privateResources()
      const group = new T.Group()
      group.position.set(ox, 0, oz)
      const lamps = [],
        buckets = new Map(),
        tint = new T.Color()
      const basis = new T.Matrix4(), axis = new T.Vector3()
      const q = new T.Quaternion(),
        angles = new T.Euler()
      let plot = 0
      function footprint(x, z, width, depth) {
        if (width === undefined || plots.length >= maxPlots) plot = 0
        else {
          plot = plots.length
          plots.push({ x: ox + x, z: oz + z, w: width / 2, d: depth / 2, top: 0, fades: [] })
        }
      }
      // Queue primitive transforms, then allocate exactly the storage needed by
      // each material once. A large cathedral used to grow six arrays of JS
      // numbers repeatedly before copying them all to the final GPU buffers.
      function add(type, color, g, x, y, z, w, h, d, yaw = 0, roll = 0, pitch = 0, rotation = null, points = null) {
        if (plot) plots[plot].top = Math.max(plots[plot].top, y + h * 0.5)
        if (!buckets.has(type)) buckets.set(type, { vertices: 0, count: 0, saved: 0, parts: [], plots: new Set() })
        const bucket = buckets.get(type)
        bucket.vertices += g.attributes.position.count
        bucket.count += g.index?.count ?? g.attributes.position.count
        if (compact && g.isBufferGeometry && g.type === 'CylinderGeometry')
          bucket.saved += g.index.count - compactDrum(g).length
        const base = typeof interior === 'function' ? interior(z) - 0.1 : 0
        const code = interior && y + h * 0.5 <= base + 0.205 ? maxPlots : plot
        // Use the solid boxes that actually fill house walls. Ignore doors,
        // roof slopes, open arches, temporary rooms and unplotted cutaways.
        if (!interior && plot && g === cube && !rotation && !roll && !pitch &&
            (type === 'plaster' || type === 'stone') && w >= 4 && d >= 4 && h >= 2.4 &&
            Number.isInteger(yaw / (Math.PI / 2))) {
          const across = yaw % Math.PI !== 0
          cover.block(group, plot, ox + x, y, oz + z, across ? d : w, h, across ? w : d)
        }
        const rot = rotation ? rotation.clone()
          : yaw || roll || pitch ? new T.Quaternion().setFromEuler(angles.set(pitch, yaw, roll, 'YZX'))
          : identity
        if (code > 0 && code < maxPlots) bucket.plots.add(code)
        bucket.parts.push({ color, g, x, y, z, w, h, d, rot, code, points })
      }
      function* batch(geometry, type, { vertices, count, saved, parts }) {
        const position = new Float32Array(3 * vertices)
        const normals = new Int16Array(3 * vertices)
        const uv = new Float32Array(2 * vertices)
        const colors = new Uint8Array(3 * vertices)
        const ids = new Uint8Array(vertices)
        const indices = vertices < 65535 ? new Uint16Array(count) : new Uint32Array(count)
        // Only retain a second index where columns and pipes account for
        // a meaningful part of a static batch. Plots and UVs stay intact.
        const low = count >= 3072 && saved >= count / 10 ? new indices.constructor(count - saved) : null
        let lowCursor = 0
        const scale = maps[type][1]
        let origin = 0, cursor = 0, next = 1024
        for (const { color, g, x, y, z, w, h, d, rot, code, points } of parts) {
          if (origin >= next) {
            next = origin + 1024
            yield
          }
          // Each stained glass pane is consumed in one pass. Thousands of
          // triangles can share a scratch template, even across staged jobs.
          if (g === triangle) {
            for (let i = 0; i < 3; ++i) {
              const [x, y, z] = points[i]
              g.attributes.position.setXYZ(i, x, y, z)
              g.attributes.uv.setXY(i, x * 0.42 + z * 0.017, y * 0.42)
            }
            g.computeVertexNormals()
          }
          const { position: p, normal: n, uv: t } = g.attributes
          const light = type === 'glow' ? 1 : 0.98 + Math.sin(7 * x + y + z * 2.7) * 0.064
          tint.set(color)
          const red = Math.min(255, Math.round(255 * light * tint.r))
          const green = Math.min(255, Math.round(255 * light * tint.g))
          const blue = Math.min(255, Math.round(255 * light * tint.b))
          const sx = Math.max(1, (w * 6.28) / scale), sy = Math.max(1, h / scale)
          // Rotate once per part. The inverse scale preserves normal direction
          // on stretched drums and ellipsoids. Box normals are axial already.
          const m = basis.makeRotationFromQuaternion(rot).elements
          for (let i = 0; i < p.count; i++) {
            const v = 3 * i
            const a = p.array[v] * w, b = p.array[v + 1] * h, c = p.array[v + 2] * d
            let nx = n.array[v], ny = n.array[v + 1], nz = n.array[v + 2]
            if (g !== cube) {
              nx /= w
              ny /= h
              nz /= d
              const length = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1
              nx /= length
              ny /= length
              nz /= length
            }
            const j = origin + i, k = 3 * j
            position[k] = x + m[0] * a + m[4] * b + m[8] * c
            position[k + 1] = y + m[1] * a + m[5] * b + m[9] * c
            position[k + 2] = z + m[2] * a + m[6] * b + m[10] * c
            ids[j] = code
            normals[k] = (m[0] * nx + m[4] * ny + m[8] * nz) * 32767
            normals[k + 1] = (m[1] * nx + m[5] * ny + m[9] * nz) * 32767
            normals[k + 2] = (m[2] * nx + m[6] * ny + m[10] * nz) * 32767
            colors[k] = red
            colors[k + 1] = green
            colors[k + 2] = blue
            if (g === cube) {
              const top = Math.abs(ny) > 0.8
              uv[j * 2] = (Math.abs(nx) > 0.8 || (type === 'roof' && top) ? c + z : a + x) / scale
              uv[j * 2 + 1] = (top ? (type === 'roof' ? a + x : -c - z) : b + y) / scale
            } else {
              uv[j * 2] = t.array[2 * i] * sx
              uv[j * 2 + 1] = t.array[2 * i + 1] * sy
            }
          }
          const begin = cursor
          if (g.index) {
            const source = g.index.array
            for (let j = 0; j < source.length; j++) indices[cursor++] = origin + source[j]
          } else for (let j = 0; j < p.count; j++) indices[cursor++] = origin + j
          if (low) {
            if (g.type === 'CylinderGeometry') {
              const reduced = compactDrum(g)
              for (let j = 0; j < reduced.length; j++) low[lowCursor++] = origin + reduced[j]
            } else {
              for (let j = begin; j < cursor; j++) low[lowCursor++] = indices[j]
            }
          }
          origin += p.count
        }
        geometry.setAttribute('position', new T.BufferAttribute(position, 3))
        geometry.setAttribute('plot', new T.BufferAttribute(ids, 1))
        geometry.setAttribute('normal', new T.BufferAttribute(normals, 3, true))
        geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
        geometry.setAttribute('color', new T.BufferAttribute(colors, 3, true))
        geometry.setIndex(new T.BufferAttribute(indices, 1))
        if (low) compact.set(geometry, low)
        // Compute bounds before the first camera sees the mesh.
        if (jobs) {
          yield* stageBounds(geometry, position)
          yield
        }
      }
      const box = (type, c, x, y, z, w, h, d, yaw, roll, pitch) =>
        add(type, c, cube, x, y, z, w, h, d, yaw, roll, pitch)
      const sphere = (type, c, x, y, z, w, h = w, d = w, soft = false) =>
        add(type, c, soft ? round : fruit, x, y, z, w, h, d)
      function drum(type, c, x, y, z, top, bottom, h, n = 12, yaw = 0) {
        const r = Math.max(top, bottom)
        const id = n + ':' + (top / r).toFixed(3) + ':' + (bottom / r).toFixed(3)
        if (!drums.has(id)) drums.set(id, new T.CylinderGeometry(top / r, bottom / r, 1, n))
        add(type, c, drums.get(id), x, y, z, r, h, r, yaw)
      }
      function beam(type, c, x, y, z, X, Y, Z, r, d = r) {
        axis.set(X - x, Y - y, Z - z)
        const h = axis.length()
        if (h < 0.0001) return
        q.setFromUnitVectors(up, axis.normalize())
        add(type, c, cube, (x + X) / 2, (y + Y) / 2, (z + Z) / 2, r, h, d, 0, 0, 0, q)
      }
      function pipe(type, c, x, y, z, X, Y, Z, r) {
        axis.set(X - x, Y - y, Z - z)
        const h = axis.length()
        if (h < 0.0001) return
        q.setFromUnitVectors(up, axis.normalize())
        if (!drums.has('pipe')) drums.set('pipe', new T.CylinderGeometry(1, 1, 1, 16))
        add(type, c, drums.get('pipe'), (X + x) / 2, (Y + y) / 2, (Z + z) / 2, r, h, r, 0, 0, 0, q)
      }
      function face(type, c, points) {
        if (points.length === 3) return add(type, c, triangle, 0, 0, 0, 1, 1, 1, 0, 0, 0, null, points)
        const p = points.flat(),
          g = new T.BufferGeometry()
        g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
        g.setAttribute(
          'uv',
          new T.Float32BufferAttribute(
            points.flatMap(([x, y, z]) => [x * 0.42 + z * 0.017, y * 0.42]),
            2,
          ),
        )
        const index = []
        for (let i = 2; i < points.length; i++) index.push(0, i - 1, i)
        g.setIndex(index)
        g.computeVertexNormals()
        add(type, c, g, 0, 0, 0, 1, 1, 1)
        g.dispose()
      }
      function light(x, y, z, color = 0xff952d, power = 20, size = 2.1, fire = false) {
        const glow = halo(color, size, fire ? 0.53 : 0.42)
        own(glow.material)
        if (glow.isSprite) shelterHalo(glow, focus, inHouse, plot)
        glow.position.set(x, y + 0.14, z)
        group.add(glow)
        let flame
        if (fire) {
          flame = flameAt(group, x, y - 0.22, z)
          own(flame.material)
        }
        lamps.push({ x: ox + x, y, z: oz + z, color, power, glow, flame, plot })
      }
      function finish() {
        let banner = null
        for (const [type, b] of buckets) {
          const geometry = own(new T.BufferGeometry())
          const work = batch(geometry, type, b)
          if (jobs) jobs.push(work)
          else finishNow(work)
          let m = material(type)
          if (type === 'banner') {
            const source = m
            m = banner = own(m.clone())
            m.onBeforeCompile = source.onBeforeCompile
            m.customProgramCacheKey = source.customProgramCacheKey
          }
          const mesh = new T.Mesh(geometry, m)
          mesh.castShadow = mesh.receiveShadow = type !== 'glow'
          facade(mesh, b.plots)
          mesh.name = type
          group.add(mesh)
        }
        buckets.clear()
        return { group, lamps, banner }
      }
      return { box, sphere, drum, beam, pipe, face, light, footprint, finish, own, dispose }
    },
  }
}
