import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { height } from '../../world/land.js'
import { WAYPOINTS } from '../../world/places.js'
import { glowMap, surface } from '../../render/realm.js'
import { patina, weathering } from '../../render/patina.js'
import { rifts, RIFT_COOLDOWN, RIFT_RANGE, RIFT_TOUCH } from './rifts.js'

const { sin, cos, PI, hypot } = Math
const tau = PI * 2
const { smoothstep, clamp } = T.MathUtils
const center = 2.34
const basalt = [0x9b8270, 0x7d9786, 0xa2b4cb]
const brass = [0xd0985d, 0xa5ad73, 0xc3d1db]

// As the mage passes through the threshold, cut away only the ornament in
// front of the player. Close to the eye a full-sized arch could fill the view.
function masonry(material, focus, type) {
  material.customProgramCacheKey = () => 'rift-' + type
  material.onBeforeCompile = (shader) => {
    weathering(shader, type)
    shader.uniforms.bearer = focus
    shader.fragmentShader =
      'uniform vec3 bearer;\n' +
      shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `
      #include <clipping_planes_fragment>
      vec3 rel = vViewPosition + (viewMatrix * vec4(bearer,1.)).xyz;
      float cut = smoothstep(-.4,.15,rel.z);
      float side = smoothstep(.91,2.4,length(rel.xy));
      float keep = max(cut,side)*smoothstep(1.0,3.8,vViewPosition.z);
      if(keep<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard;
      `,
      )
  }
  return material
}

// Wedge-shaped blocks with chipped outer shoulders. One merged draw for
// stone, one for bronze and one for the gold-and-enamel rune inlays.
function gate(group, i, rock, metal, light) {
  const stone = [],
    trim = [],
    runes = []
  const box = (w, h, d) => new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d) * 0.13)
  function piece(list, g, x, y, z, angle = 0) {
    if (g.index) g = g.toNonIndexed()
    g.rotateZ(angle).translate(x, y, z)
    const { position: p, normal, uv } = g.attributes
    for (let j = 0; j < p.count; j++) {
      const X = p.getX(j),
        Y = p.getY(j),
        Z = p.getZ(j)
      uv.setXY(j, (X + 0.83 * Z) * 0.56, (Y + Z * Math.abs(normal.getY(j))) * 0.56)
    }
    list.push(g)
  }
  const radial = (list, g, a, r, z) => piece(list, g, r * sin(a), center + r * cos(a), z, -a)
  const shard = (w, h) => new T.OctahedronGeometry(1).scale(w, h, w * 0.72)
  const tube = (points, r) =>
    new T.TubeGeometry(new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z))), 12, r, 5)
  for (const s of [-1, 1]) {
    const x = s * 1.94
    for (const [y, w, h, d] of [
      [-0.26, 1.08, 1.18, 1.41],
      [0.38, 1.19, 0.18, 1.45],
      [0.57, 0.96, 0.29, 1.1],
      [0.98, 0.8, 0.58, 0.88],
      [1.35, 0.96, 0.13, 1.06],
    ]) {
      piece(stone, box(w, h, d), x, y, 0)
    }
    for (const y of [0.68, 1.26]) piece(trim, box(0.86, 0.06, 0.96), x, y, 0)
    for (const f of [-1, 1]) {
      piece(trim, shard(0.19, 0.42), x, 0.99, f * 0.49)
      piece(runes, shard(0.077, 0.27), x, 0.99, f * 0.625)
    }
    // The Bellkeeper's lanterns, the hooked roots of the Maw and a
    // windblown fan of long ice crystals have distinct silhouettes.
    if (i === 0) {
      piece(
        trim,
        tube(
          [
            [x, 2.8, 0],
            [s * 2.52, 3.16, 0],
            [s * 2.86, 3.1, 0],
            [s * 2.9, 2.92, 0],
          ],
          0.056,
        ),
        0,
        0,
        0,
      )
      for (let j = 0; j < 5; j++)
        piece(
          trim,
          new T.TorusGeometry(0.065, 0.015, 4, 9).rotateY(((j % 2) * PI) / 2),
          s * 2.9,
          2.89 - j * 0.1,
          0,
        )
      piece(runes, shard(0.163, 0.35), s * 2.9, 2.11, 0)
      for (const f of [-1, 1]) {
        piece(
          trim,
          new T.CylinderGeometry(f === 1 ? 0.06 : 0.23, f === 1 ? 0.23 : 0.06, 0.22, 6),
          s * 2.9,
          2.11 + f * 0.245,
          0,
        )
        piece(trim, new T.CylinderGeometry(0.025, 0.025, 0.34, 4), s * 2.9 + f * 0.17, 2.11, 0)
      }
    } else if (i === 1) {
      for (const f of [-1, 1]) {
        piece(
          trim,
          tube(
            [
              [x, 0.25, f * 0.42],
              [s * 2.74, 1.29, f * 0.3],
              [s * 2.47, 2.4, -f * 0.42],
              [s * 2.7, 3.36, -f * 0.2],
              [s * 2.26, 4.27, f * 0.3],
            ],
            0.093,
          ),
          0,
          0,
          0,
        )
        for (let j = 0; j < 4; j++)
          piece(
            trim,
            new T.CylinderGeometry(0.006, 0.12, 0.87 - j * 0.08, 6),
            s * (2.92 - 0.07 * j),
            1.34 + 0.67 * j + j * 0.05 * f,
            (j > 1 ? -1 : 1) * f * 0.28,
            -s * (0.98 - j * 0.065),
          )
      }
    } else {
      for (let j = 0; j < 6; j++) {
        const h = 1.39 - 0.16 * j
        piece(
          trim,
          shard(0.19, h),
          s * (2.42 + 0.136 * j),
          1.95 - 0.17 * j,
          0.24 * sin(4 * j),
          -s * (0.14 + j * 0.113),
        )
        piece(
          runes,
          shard(0.044, h * 0.71),
          s * (2.42 + 0.136 * j),
          2.02 - 0.17 * j,
          0.24 * sin(4 * j) + 0.12,
          -s * (0.14 + j * 0.113),
        )
      }
    }
  }
  for (let n = -9; n <= 9; n++) {
    const a = (n * PI) / 15,
      k = Math.abs(n)
    const r = 2.04 + 0.037 * sin(k * 9 + i),
      d = 0.76 + 0.052 * cos(k * 8)
    const h = k === 0 ? 0.81 : 0.53 + 0.1 * cos(k * 3.1 + i)
    const g = box(0.406, h, d),
      p = g.attributes.position
    for (let j = 0; j < p.count; j++) p.setX(j, p.getX(j) * (1 + p.getY(j) / r))
    radial(stone, g, a, r, 0)
    const pointed = k === 0 || k === 4 || (i === 2 && k <= 6)
    if (pointed) radial(trim, shard(0.16, k === 0 ? 0.71 : 0.43), a, r + 0.44, 0)
    if (k === 0 || k % 4 === 0) radial(trim, box(0.12, h + 0.08, d + 0.1), a, r, 0)
    for (const f of [-1, 1]) {
      const z = f * (d * 0.5 + 0.026)
      if (k === 0 || k % 4 === 0) {
        radial(trim, shard(0.137, 0.31), a, r, z)
        radial(runes, shard(0.071, 0.175), a, r, z + f * 0.1)
      } else {
        // Three chisel cuts make one angular rune in the face of each voussoir.
        radial(runes, new T.BoxGeometry(0.026, 0.26, 0.014), a, r, z)
        for (const s of [-1, 1]) {
          const g = new T.BoxGeometry(0.024, 0.146, 0.014)
          const b = k % 3 === 0 ? 1 : k % 3 === 1 ? s : -1
          g.rotateZ(-s * b * 0.72).translate(s * 0.05, b * (0.046 - (k === 2 ? 0.069 : 0)), 0)
          radial(runes, g, a, r, z)
        }
      }
    }
  }
  for (const r of [1.73, 2.34]) {
    piece(trim, new T.TorusGeometry(r, 0.052, 6, 56, 1.245 * PI), 0, center, 0, -0.1225 * PI)
  }
  for (const [chunks, material] of [
    [stone, rock],
    [trim, metal],
    [runes, light],
  ]) {
    const mesh = new T.Mesh(mergeGeometries(chunks), material)
    if (material !== light) mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
    for (const part of chunks) part.dispose()
  }
}

// A hollow in the fabric of the sky. Distort Cartesian coordinates so the
// streams have no wrap seam. The pupil looks deeper from oblique angles.
function vortex(color) {
  const aperture = new T.Mesh(
    new T.CircleGeometry(1, 72),
    new T.ShaderMaterial({
      uniforms: {
        pigment: { value: new T.Color(color) },
        grain: { value: patina() },
        time: { value: 0 },
        charge: { value: 0 },
        visibility: { value: 1 },
      },
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
      vertexShader: `
        varying vec2 uv0, gaze;
        void main(){
          uv0=position.xy;
          vec3 localEye=(vec4(cameraPosition-modelMatrix[3].xyz,0.)*modelMatrix).xyz;
          gaze=normalize(localEye).xy;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec2 uv0, gaze;
        uniform sampler2D grain;
        uniform vec3 pigment;
        uniform float time, charge, visibility;
        mat2 spin(float a){
          float s=sin(a), c=cos(a);
          return mat2(c,s,-s,c);
        }
        void main(){
          float t=time*.52;
          float d=length(uv0);
          vec2 uv=uv0-.18*gaze*(1.-d);
          float r=length(uv);
          vec2 flow=spin(-t+4.4*r)*uv;
          vec3 cloud=texture2D(grain,flow*.59+vec2(.048*t,0.)).rgb;
          vec3 dust=texture2D(grain,spin(.59*t-2.7*r)*uv*.93+cloud.rg*.075).rgb;
          float w=cloud.r*.65+dust.r*.35;
          float q=r+.08*(cloud.g-.5)+.19*(w-.47);
          float filament=sin(q*118.-t*3.+dust.g*4.)*.5+.5;
          float column=pow(clamp(.12+w+.2*filament,0.,1.),4.);
          float rim=1./(1.+abs(q-.81)*31.);
          float horizon=1./(1.+abs(q-.38)*48.);
          float inner=smoothstep(.22,.45,q);
          float nebula=column*inner*(.22+rim*3.+horizon*2.);
          float sun=(.79+charge*.9)*(rim*.65+horizon*.7+nebula*.95);
          vec3 tint=mix(pigment*pigment,pigment,.12+filament*.7);
          vec3 ink=vec3(.012,.008,.026)+tint*.017;
          vec3 flame=tint*sun+vec3(1.,.93,.74)*pow(min(1.3,sun*.64),4.);
          float stars=smoothstep(.79,.98,dust.b)*(1.-inner)*.8;
          float opacity=1.-smoothstep(.75,1.,d);
          gl_FragColor=vec4(ink+flame+stars,visibility*opacity);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  )
  aperture.position.y = center - 0.08
  return aperture
}

// Warp the footprint over ridges once per cast. The outer line stays
// exactly on the damage boundary as the countdown fills from the centre.
function footprint(segments, warning) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2, segments, segments).rotateX(-PI / 2),
    new T.ShaderMaterial({
      uniforms: { progress: { value: 0 }, tint: { value: new T.Color() }, energy: { value: 1 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 st;
        void main(){
          st=uv*2.-1.;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec2 st;
        uniform vec3 tint;
        uniform float progress,energy;
        void main(){
          float d=length(st);
          if(d>1.) discard;
          float a=atan(st.y,st.x);
          ${
            warning
              ? `
            float boundary=smoothstep(.93,.975,d);
            float sweep=1.-smoothstep(.01,.04,abs(progress-d));
            float heat=(1.-smoothstep(progress,progress+.03,d))*.24;
            float teeth=step(.93,cos(a*12.))*smoothstep(.66,.93,d);
            float edge=max(boundary,max(sweep,teeth));
            vec3 signal=mix(vec3(.58,.018,.012),vec3(1.,.24,.014),progress*.75);
            vec3 light=mix(signal,vec3(1.75,.65,.16),edge);
            gl_FragColor=vec4(light,.28+heat+edge*.69);
          `
              : `
            float thread=.91+.02*sin(a*12.);
            float stitch=step(.96,cos(a*40.))*step(.8,d)*step(d,.94);
            float weave=.41*(1.-smoothstep(.003,.019,abs(thread-d)))+
              .8*(1.-smoothstep(.008,.015,abs(.784-d)))+stitch*.77;
            float glow=.86*pow(1.-d,2.)+.1*(1.-d);
            gl_FragColor=vec4(tint,energy*(weave+glow));
          `
          }
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  )
  mesh.renderOrder = warning ? 4 : 1
  const p = mesh.geometry.attributes.position
  const uv = mesh.geometry.attributes.uv
  function place(x, z, radius) {
    if (mesh.position.x === x && mesh.position.z === z && mesh.userData.radius === radius) return
    mesh.userData.radius = radius
    mesh.position.set(x, 0, z)
    for (let j = 0; j < p.count; j++) {
      const dx = (uv.getX(j) * 2 - 1) * radius,
        dz = (1 - uv.getY(j) * 2) * radius
      p.setXYZ(j, dx, Math.max(-0.42, height(x + dx, z + dz)) + (warning ? 0.115 : 0.075), dz)
    }
    p.needsUpdate = true
    mesh.geometry.computeBoundingSphere()
  }
  return { mesh, place, uniforms: mesh.material.uniforms }
}

function createGate(scene, i, focus) {
  const { x, z, color, waypoint } = rifts[i]
  const stone = WAYPOINTS[waypoint]
  const base = new T.Group()
  base.position.set(x, height(x, z), z)
  base.rotation.y = Math.atan2(stone.x - x, stone.z - z)
  scene.add(base)
  const rock = masonry(
    new T.MeshStandardMaterial({
      color: basalt[i],
      map: surface('rock_wall_08'),
      normalMap: surface('rock_wall_08', true),
      roughness: 0.84,
    }),
    focus,
    'stone',
  )
  const metal = masonry(
    new T.MeshStandardMaterial({
      color: brass[i],
      metalness: 0.71,
      roughness: 0.34,
    }),
    focus,
    'metal',
  )
  const light = masonry(
    new T.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.6,
      roughness: 0.21,
    }),
    focus,
    'stone',
  )
  const arch = new T.Group()
  gate(arch, i, rock, metal, light)
  const portal = vortex(color)
  const floor = footprint(12, false)
  floor.uniforms.tint.value.set(color)
  floor.place(x, z, 3.8)
  scene.add(floor.mesh)
  const shards = new T.InstancedMesh(new T.OctahedronGeometry(1), light, 16)
  shards.boundingSphere = new T.Sphere(new T.Vector3(0, center, 0), 4.4)
  const rockPose = new T.Object3D()
  const dust = new T.BufferGeometry()
  const pos = new T.Float32BufferAttribute(new Float32Array(144 * 3), 3)
  dust.setAttribute('position', pos)
  const sparks = new T.Points(
    dust,
    new T.PointsMaterial({
      color,
      map: glowMap,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      size: 0.139,
    }),
  )
  dust.boundingSphere = new T.Sphere(new T.Vector3(0, center, 0), 6)
  base.add(arch, portal, shards, sparks)
  const uniforms = portal.material.uniforms
  const centre = new T.Vector3(),
    player = new T.Vector3()
  let phase = 0,
    descent = 0
  function update(time, camera, state, t, dt, dist, detailed) {
    const fight = state?.phase === 'opening' || state?.phase === 'wave'
    const sealed = state?.phase === 'cooldown'
    const age = sealed ? RIFT_COOLDOWN + time - state.until : 0
    // Fold the vortex onto its seal and sink the entire arch before the first
    // enemies spawn. This uses the realm clock, so a late arrival in wave 3
    // sees the same open battlefield, with no masonry obscuring ranged attacks.
    if (fight)
      descent =
        state.phase === 'opening' && state.wave === 1 ? 1 - smoothstep(state.until - time, 0.41, 1.89) : 1
    else if (sealed) descent = 1 - smoothstep(age, 0.32, 1.87)
    else descent = Math.max(0, descent - dt * 1.25) // An abandoned attempt reopens immediately.
    const transition = Math.sin(PI * descent)
    const visibility = 1 - smoothstep(dist, 29, 44)
    floor.mesh.visible = visibility > 0
    floor.uniforms.energy.value =
      visibility *
      (transition * 0.54 + (sealed ? 0.13 : fight ? 0.22 + 0.038 * sin(3 * t) : 0.59 + 0.17 * sin(2 * t)))
    base.visible = floor.mesh.visible && descent < 0.999
    if (!base.visible) return
    const surge = 1.4 * transition
    const opening = sealed ? 0 : 1 - descent
    const strength = opening * (0.83 + 0.07 * sin(2 * t) + surge * 0.24)
    arch.position.y = -5.85 * descent
    portal.rotation.x = -PI * 0.5 * descent
    portal.position.y = 0.1 + (center - 0.18) * (1 - descent)
    centre.copy(base.position)
    centre.y += portal.position.y
    centre.applyMatrix4(camera.matrixWorldInverse)
    const eye = player.copy(focus.value).applyMatrix4(camera.matrixWorldInverse)
    const occlusion = smoothstep(centre.z - eye.z, -1.45, 0.14)
    const across = hypot(centre.x - eye.x, centre.y - eye.y)
    const cut = 1 - occlusion * (1 - smoothstep(across, 1.65, 4.95))
    // Keep the arena's centre readable in a fight even from the far side.
    portal.visible = opening > 0 && cut > 0.01
    portal.scale.set(2.07 * strength, 2.4 * strength, 1)
    uniforms.time.value = t
    uniforms.visibility.value = visibility * cut * 0.99 * opening * smoothstep(-centre.z, 1.3, 4)
    uniforms.charge.value = surge
    light.emissiveIntensity = 0.08 + 2.8 * transition + strength * (1.3 + surge + 0.36 * cos(3 * t))
    phase += dt * (0.31 + surge)
    shards.visible = opening > 0 && dist < 27
    if (shards.visible) {
      shards.count = detailed ? 16 : 8
      for (let j = 0; j < shards.count; j++) {
        const a = (tau * j) / shards.count + phase,
          r = 2.53 + 0.24 * sin(j * 4 + t * 2)
        const size = 0.064 + 0.028 * sin(3 * j)
        rockPose.position.set(
          sin(a) * r,
          (center + cos(a) * (r - 0.58)) * opening,
          0.68 * sin(a * 3 + phase) + descent * r * cos(a),
        )
        rockPose.rotation.set(0.48 * sin(a * 5), j + t, 0.25 * cos(j * 2.7) - a)
        rockPose.scale.set(size, 0.17 + 0.095 * sin(j * 6.53), size * 0.82).multiplyScalar(opening)
        rockPose.updateMatrix()
        shards.setMatrixAt(j, rockPose.matrix)
      }
      shards.instanceMatrix.needsUpdate = true
    }
    sparks.visible = opening > 0 && dist < 31 && cut > 0.04
    if (sparks.visible) {
      sparks.material.opacity = 0.82 * cut * opening
      const count = detailed ? 144 : 50
      dust.setDrawRange(0, count)
      for (let j = 0; j < count; j++) {
        const u = (t * 0.22 + j * 0.61803) % 1,
          a = j * 2.36 + phase + 5 * u,
          r = (1 - u) * (1.96 + 0.96 * sin(j * 2)) + u * 0.38
        pos.setXYZ(j, cos(a) * r, 0.13 + u * (4.4 + 0.98 * sin(j)), sin(a) * r)
      }
      pos.needsUpdate = true
    }
  }
  return { update }
}

// A narrow terrain-conforming boundary appears as a combatant nears the
// edge. Never stretch a single quad over the steep pass in the north.
function tether(site) {
  const geo = new T.RingGeometry(RIFT_RANGE - 0.105, RIFT_RANGE, 128).rotateX(-PI / 2)
  const p = geo.attributes.position
  for (let j = 0; j < p.count; j++) p.setY(j, height(site.x + p.getX(j), site.z + p.getZ(j)) + 0.115)
  const edge = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      color: site.color,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  edge.position.set(site.x, 0, site.z)
  return edge
}

export function riftArt(scene, camera, settings) {
  const focus = { value: new T.Vector3() }
  const gates = [],
    warnings = []
  return (hero, world, t, dt, label) => {
    let used = 0
    for (const [i, site] of rifts.entries()) {
      const dist = hypot(site.x - hero.x, site.z - hero.z)
      const state = world.rifts?.[i]
      const fight = state?.phase === 'opening' || state?.phase === 'wave'
      if (!gates[i] && dist > 44) continue
      if (!gates[i]) gates[i] = createGate(scene, i, focus)
      const node = gates[i]
      if (dist < 44) focus.value.set(hero.x, height(hero.x, hero.z) + 1, hero.z)
      node.update(world.time, camera, state, t, dt, dist, settings.quality >= 1 && !settings.mobile)
      if (node.edge) node.edge.visible = false
      if (dist > 34) continue
      if (!fight) {
        if (!state && dist > RIFT_TOUCH && dist < 18) label(site)
        continue
      }
      if (dist > RIFT_RANGE - 5 && dist < RIFT_RANGE + 5) {
        if (!node.edge) {
          node.edge = tether(site)
          scene.add(node.edge)
        }
        node.edge.visible = true
        node.edge.material.opacity =
          (1 - smoothstep(Math.abs(dist - RIFT_RANGE), 1, 5)) * (0.77 + 0.22 * sin(t * 4))
      }
      for (const h of state.hazards) {
        if (h.start > world.time || h.end <= world.time) continue
        if (!warnings[used]) {
          warnings[used] = footprint(10, true)
          scene.add(warnings[used].mesh)
        }
        const field = warnings[used++]
        field.mesh.visible = true
        field.place(h.x, h.z, h.radius)
        field.uniforms.progress.value = clamp((world.time - h.start) / (h.end - h.start), 0, 1)
      }
    }
    for (let i = used; i < warnings.length; i++) warnings[i].mesh.visible = false
  }
}

// One instanced draw per strike group. Thorns snag inward as they rise,
// ice splinters tilt out from the centre of each footprint.
function spike(sides, ice) {
  const shape = new T.CylinderGeometry(0.01, 0.19, 1, sides, 6).translate(0, 0.5, 0)
  const p = shape.attributes.position
  for (let j = 0; j < p.count; j++) {
    const t = p.getY(j)
    const r = ice ? 1 + 0.68 * t : 1
    const bend = ice ? t * t * 0.08 : t * 0.77 - t * t * 1.22
    p.setXYZ(j, p.getX(j) * r, t, p.getZ(j) * r + bend)
  }
  const sprouts = [shape]
  for (const s of [-1, 1]) {
    const spur = new T.ConeGeometry(ice ? 0.116 : 0.069, ice ? 0.47 : 0.28, 5)
    spur.rotateZ(s * (ice ? 0.48 : 0.76))
    spur.translate(-s * 0.158, 0.42 + s * 0.117, ice ? 0.03 : -0.06)
    sprouts.push(spur)
  }
  const g = mergeGeometries(sprouts).toNonIndexed()
  g.computeVertexNormals()
  return g
}
const thorn = spike(6, false),
  iceSpire = spike(5, true)
function erupt(e, tint, effect) {
  const ice = e.rift === 2
  const count = ice ? 5 : 7
  const material = new T.MeshStandardMaterial({
    color: ice ? 0x72addd : 0x432816,
    metalness: 0.3,
    roughness: 0.37,
    emissive: tint,
  })
  const mesh = new T.InstancedMesh(ice ? iceSpire : thorn, material, count * e.hazards.length)
  const pose = new T.Object3D()
  let j = 0
  for (const h of e.hazards) {
    for (let n = 0; n < count; n++) {
      const a = (n * tau) / count + 0.54
      const x = h.x + sin(a) * h.radius * 0.59,
        z = h.z + cos(a) * h.radius * 0.59
      pose.position.set(x - e.x, height(x, z) - 0.1, z - e.z)
      pose.rotation.set(0, a, 0)
      pose.rotateX(ice ? 0.35 : -0.2)
      pose.scale.set(ice ? 1.48 : 0.93, 1.54 + 0.49 * sin(j * 3.46), ice ? 1.26 : 1)
      pose.updateMatrix()
      mesh.setMatrixAt(j++, pose.matrix)
    }
  }
  // Scaling around world Y=0 would detach the spikes from a sloping path.
  // Bake each foot in the instance and only move the tips in local space.
  const extent = { value: 0 }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.extent = extent
    shader.vertexShader =
      'uniform float extent; varying float tip;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntip=position.y; transformed.y *= extent;',
      )
    shader.fragmentShader =
      'varying float tip;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=.08+smoothstep(.42,.93,tip)*2.1;',
      )
  }
  effect(mesh, new T.Vector3(e.x, 0, e.z), ice ? 0.84 : 0.74, (obj, f) => {
    extent.value = smoothstep(f, 0, 0.17) * (1 - smoothstep(f, 0.29, 0.94))
    obj.material.emissiveIntensity = (ice ? 0.18 : 0.09) + 0.52 * (1 - f) ** 4
  })
}

const flare = new T.CylinderGeometry(0.02, 0.85, 1, 16, 1, true).translate(0, 0.5, 0)
export function riftEffects({ at, pulse, spray, effect, flat, halo, glyph }) {
  return (e) => {
    const tint = rifts[e.rift].color
    const ground = at(e.x, e.z, 0.14)
    if (e.type === 'weave') {
      const release = e.stage === 'release'
      const radius = release ? 2.45 : 1.55
      effect(glyph(tint, radius * 2, 0.92), ground, 0.56, (mesh, f) => {
        mesh.rotation.y = 0.72 * f
        mesh.position.y = ground.y + 0.34 * f
        mesh.material.opacity = (1 - f) * 0.94
      })
      effect(halo(tint, radius * 1.6), at(e.x, e.z, 1.1), 0.43, (o, f) => {
        o.material.opacity = 0.69 * (1 - f) ** 2
      })
      spray(ground, tint, release ? 52 : 21, radius, 0.58)
    } else if (e.stage === 'strike') {
      if (e.rift !== 0) erupt(e, tint, effect)
      for (const h of e.hazards) {
        const point = at(h.x, h.z, 0.075)
        effect(flat(flare, tint), point, 0.49, (mesh, f) => {
          const r = h.radius * (0.88 + 0.12 * sin(PI * f))
          mesh.scale.set(r, 0.45 + 3.45 * sin(PI * Math.sqrt(f)), r)
          mesh.material.opacity = (e.rift === 0 ? 0.85 : 0.28) * (1 - f) ** 2
        })
        spray(point, tint, 40, h.radius * 1.3, 0.57)
      }
    } else if (e.stage === 'won') {
      const centre = at(e.x, e.z, center)
      spray(centre, 0xffdb94, 144, 6.1, 1.66)
      effect(halo(0xffcd83, 8), centre, 1.33, (mesh, f) => {
        mesh.scale.setScalar(1 + 7 * sin(PI * f))
        mesh.material.opacity = sin(PI * f)
      })
      pulse(ground, tint, 5.1)
    } else if (e.stage === 'wave' || e.stage === 'start') {
      pulse(ground, tint, 3.8)
    }
  }
}
