import * as T from 'three'
import { weathering } from './patina.js'
import { flameAt } from './fire.js'

// Primitive templates are shared by all regions. Vertices are written straight
// into the final per-material batches when a region first comes into view.
const cube = new T.BoxGeometry(1, 1, 1)
const fruit = new T.IcosahedronGeometry(1, 0)
const round = new T.SphereGeometry(1, 10, 7)
const drums = new Map()
const up = new T.Vector3(0, 1, 0)
const maxPlots = 128
const cutout = `
  #include <clipping_planes_fragment>
  vec3 d = vViewPosition + (viewMatrix * vec4(hero,1.)).xyz;
  float floorY = (vec4(-vViewPosition,0.) * viewMatrix).y + cameraPosition.y;
  float cover = 1.;
  float low = 1. - smoothstep(.08,.47,viewMatrix[1].z);
  if (d.z < 0.1 && floorY > hero.y - .59) {
    cover = smoothstep(1.02, 4.65, length(d.xy));
    cover *= 1. - low * (1.-smoothstep(-2.2,-.55,d.z));
  }
  // Cut away walls behind a low camera, and the vaulted shell and
  // crossbeams above the lens as the player returns to tactical view.
  if (inHouse > .5) {
    float pitch=viewMatrix[1].z;
    float groundDepth=d.z+pitch*(floorY-hero.y);
    // Keep floor inlays intact while cutting away walls all the way to
    // their footings. Use a vertical plane so the tops stay attached.
    if (plotOpacity < -1.5) cover=1.;
    else {
      float overhead=smoothstep(.22,.58,pitch);
      cover=1.-overhead*smoothstep(3.35,3.55,floorY);
      if (groundDepth < mix(-.32,-1.45,overhead)) {
        cover*=overhead*(1.-smoothstep(.72,1.3,floorY));
        if (d.z<0.) cover*=smoothstep(.86,2.42,length(d.xy));
      }
    }
  }
  if (plotOpacity >= 0.) cover = mix(cover, plotOpacity, low);
  if (cover < .999) {
    float speckle = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))));
    if (cover <= speckle) discard;
  }
`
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
export function masonryKit(surface, halo) {
  const materials = new Map()
  const focus = { value: new T.Vector3() }
  const inHouse = { value: 0 }
  // One byte per vertex keeps complete buildings in the material batches.
  // Index zero retains the normal overhead cutaway in dungeons and castles.
  const plots = [null]
  const opacities = { value: new Float32Array(maxPlots).fill(-1) }
  // The separating axes of an XZ rectangle and the eye-to-hero segment
  // identify only the buildings we look through, even on narrow streets.
  function sightline(camera) {
    const hero = focus.value
    const dx = (camera.x - hero.x) / 2,
      dz = (camera.z - hero.z) / 2
    const length = Math.max(0.01, Math.hypot(dx, dz))
    for (let i = 1; i < plots.length; i++) {
      const { x, z, w, d } = plots[i]
      const u = hero.x + dx - x,
        v = hero.z + dz - z
      const separation = Math.max(
        Math.abs(u) - w - Math.abs(dx),
        Math.abs(v) - d - Math.abs(dz),
        (Math.abs(u * dz - v * dx) - w * Math.abs(dz) - d * Math.abs(dx)) / length,
      )
      opacities.value[i] = T.MathUtils.smoothstep(separation, 0.04, 0.29)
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
          `#include <begin_vertex>\n plotOpacity=plot>=${maxPlots}.?-2.:opacities[int(plot)];`,
        )
      shader.fragmentShader =
        'uniform vec3 hero; uniform float inHouse; varying float plotOpacity;\n' +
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
    region(ox, oz, interior = false) {
      const group = new T.Group()
      group.position.set(ox, 0, oz)
      const lamps = [],
        buckets = new Map(),
        tint = new T.Color()
      const pos = new T.Vector3(),
        normal = new T.Vector3(),
        axis = new T.Vector3()
      const q = new T.Quaternion(),
        angles = new T.Euler()
      let plot = 0
      function footprint(x, z, width, depth) {
        if (width === undefined || plots.length >= maxPlots) plot = 0
        else {
          plot = plots.length
          plots.push({ x: ox + x, z: oz + z, w: width / 2, d: depth / 2 })
        }
      }
      function add(type, color, g, x, y, z, w, h, d, yaw = 0, roll = 0, pitch = 0, rotation = null) {
        if (!buckets.has(type))
          buckets.set(type, { positions: [], normals: [], uv: [], colors: [], indices: [], plots: [] })
        const { positions, normals, uv, colors, indices, plots } = buckets.get(type)
        const { position: p, normal: n, uv: t } = g.attributes
        const origin = positions.length / 3,
          scale = maps[type][1]
        const rot = rotation || q.setFromEuler(angles.set(pitch, yaw, roll, 'YZX'))
        // Reserved plot code for flush floors, carpets and inlaid details.
        const code = interior && y + h * 0.5 <= 0.205 ? maxPlots : plot
        tint.set(color)
        for (let i = 0; i < p.count; i++) {
          const a = p.getX(i) * w,
            b = p.getY(i) * h,
            c = p.getZ(i) * d
          pos.set(a, b, c).applyQuaternion(rot)
          normal
            .set(n.getX(i) / w, n.getY(i) / h, n.getZ(i) / d)
            .normalize()
            .applyQuaternion(rot)
          positions.push(x + pos.x, y + pos.y, z + pos.z)
          plots.push(code)
          normals.push(normal.x, normal.y, normal.z)
          const light = type === 'glow' ? 1 : 0.98 + Math.sin(7 * x + y + z * 2.7) * 0.064
          colors.push(tint.r * light, tint.g * light, tint.b * light)
          if (g === cube) {
            const u = Math.abs(n.getX(i)) > 0.8 ? c + z : a + x
            const v = Math.abs(n.getY(i)) > 0.8 ? (type === 'roof' ? a + x : -c - z) : b + y
            uv.push((type === 'roof' && Math.abs(n.getY(i)) > 0.8 ? c + z : u) / scale, v / scale)
          } else {
            uv.push(t.getX(i) * Math.max(1, (w * 6.28) / scale), t.getY(i) * Math.max(1, h / scale))
          }
        }
        if (g.index) for (const j of g.index.array) indices.push(origin + j)
        else for (let j = 0; j < p.count; j++) indices.push(origin + j)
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
        glow.position.set(x, y + 0.14, z)
        group.add(glow)
        let flame
        if (fire) flame = flameAt(group, x, y - 0.22, z)
        lamps.push({ x: ox + x, y, z: oz + z, color, power, glow, flame, plot })
      }
      function finish() {
        let banner = null
        for (const [type, b] of buckets) {
          const geometry = new T.BufferGeometry()
          geometry.setAttribute('position', new T.Float32BufferAttribute(b.positions, 3))
          geometry.setAttribute('plot', new T.Uint8BufferAttribute(b.plots, 1))
          geometry.setAttribute('normal', new T.Float32BufferAttribute(b.normals, 3))
          geometry.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2))
          geometry.setAttribute('color', new T.Float32BufferAttribute(b.colors, 3))
          geometry.setIndex(b.indices)
          let m = material(type)
          if (type === 'banner') {
            const source = m
            m = banner = m.clone()
            m.onBeforeCompile = source.onBeforeCompile
            m.customProgramCacheKey = source.customProgramCacheKey
          }
          const mesh = new T.Mesh(geometry, m)
          mesh.castShadow = mesh.receiveShadow = type !== 'glow'
          mesh.name = type
          group.add(mesh)
        }
        buckets.clear()
        return { group, lamps, banner }
      }
      return { box, sphere, drum, beam, pipe, face, light, footprint, finish }
    },
  }
}
