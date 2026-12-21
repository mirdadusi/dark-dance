import * as T from 'three'
import { ORSAVA } from './orsava-plan.js'
import { desertHeight, desertWidth, shadowRoute, shards, sunObstacles } from './orsava-obstacles.js'
import { patina } from '../../render/patina.js'
import { stream } from '../../render/world/grove.js'
import { circle, signs, gold, ash, ink, jade, bronze } from './orsava-masonry.js'

const { sin, cos, abs, max, min } = Math
const floor = (x, z) => desertHeight(ORSAVA + x, z)

// Contact shading below the foundations survives even on devices without
// shadow maps. One shared grid blends the road, basalt ledges, glass seams,
// marble squares and moving strip of cool sand under the caravan sails.
function terraces(root, surface, clock) {
  const mesh = new T.PlaneGeometry(152, 182, 152, 182).rotateX(-Math.PI / 2)
  const { position: p, uv } = mesh.attributes
  const shade = new T.BufferAttribute(new Float32Array(p.count * 2), 2)
  const buildings = sunObstacles.filter((o) => abs(o.x - ORSAVA) < 64)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i)
    let d = 8
    for (const o of buildings) {
      if (abs(z - o.z) > 14) continue
      const u = max(0, abs(ORSAVA + x - o.x) - (o.halfX || 0))
      const v = max(0, abs(z - o.z) - (o.halfZ || 0))
      d = min(d, Math.sqrt(u * u + v * v) - o.r)
    }
    const edge = max(0, abs(x) - desertWidth(z), -79 - z, z - 79)
    const y = floor(x, z) - 0.19 * edge - 0.36 * edge * edge
    p.setY(i, max(-8, y))
    uv.setXY(i, x / 6, -z / 6)
    shade.setXY(i, T.MathUtils.smoothstep(d, -0.5, 2.4), edge)
  }
  mesh.computeVertexNormals()
  mesh.setAttribute('aoEdge', shade)
  const material = new T.MeshStandardMaterial({
    map: surface('marble_tiles'),
    normalMap: surface('marble_tiles', true),
    roughness: 0.65,
  })
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      grain: { value: patina() },
      rock: { value: surface('clay_plaster') },
      grit: { value: surface('forest_ground_04', true) },
      clock,
    })
    s.vertexShader =
      'attribute vec2 aoEdge; varying vec2 ao; varying vec2 court;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      ao=aoEdge;
      court=position.xz;`,
      )
    s.fragmentShader =
      'varying vec2 ao; varying vec2 court; uniform sampler2D grain, rock, grit; uniform float clock;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      vec2 n=texture2D(grain,court*.035).rg-.5;
      vec2 u=court*.28+n*.063;
      vec3 a=texture2D(rock,u).rgb;
      float dust=texture2D(grain,u*.49).g-.45;
      vec2 p=abs(court);
      float crossroad=min(abs(p.y-52.),abs(p.y-56.));
      float path=abs(court.x-3.4*sin(.13*court.y+.18*clock)*cos(.06*court.y));
      float shade=(1.-smoothstep(3.64,4.14,path+dust*.4))*(1.-smoothstep(22.,24.,p.y));
      float town=smoothstep(20.,32.,p.y+2.*n.x);
      float border=min(p.x,crossroad);
      float road=1.-smoothstep(2.53,3.98,border+n.y);
      float paving=town*max(road,smoothstep(.04,.44,n.x+town*.18));
      vec3 tiles=texture2D(map,vMapUv).rgb;
      float ripple=sin(court.x*13.+4.*sin(court.y)+n.x*18.+n.y*6.);
      float crack=abs(n.x-.26*n.y+.071*dust);
      float glass=(1.-smoothstep(.005,.039,crack))*(1.-town*.97)*smoothstep(1.5,6.,p.x);
      vec3 stone=tiles*mix(vec3(.34,.48,.56),vec3(1.,.51,.26),step(.0,court.y));
      vec3 sand=vec3(.69,.304,.121)*(.74+1.6*n.y+.54*n.x+dust*.8+ripple*.062);
      diffuseColor.rgb=mix(sand*(.2+.8*a),stone,paving);
      float trim=(1.-smoothstep(.06,.099,abs(border-2.27)))*town;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.4,.19,.04),trim);
      diffuseColor.rgb*=mix(.48,1.,ao.x)*(1.-.72*shade);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.051,.056),glass);`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
      #include <roughnessmap_fragment>
      roughnessFactor=mix(.82-.36*paving,.15,max(glass,trim));`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      vec3 stony=texture2D(normalMap,vNormalMapUv).xyz;
      vec3 sandy=texture2D(grit,u).xyz;
      vec3 w=mix(sandy,stony,paving)*2.-1.;
      w.xy*=.36+.44*paving;
      normal=normalize(tbn*w);`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      outgoingLight+=glass*(.057+.06*sin(clock*.9+court.x))*vec3(1.,.23,.023);
      outgoingLight+=.25*shade*vec3(.026,.13,.19);
      outgoingLight+=vec3(.005,.078,.11)*(1.-smoothstep(.0,.041,abs(path-4.)))*(1.-town);
      outgoingLight+=trim*vec3(.09,.04,.021);
      #include <opaque_fragment>`,
        )
  }
  const ground = new T.Mesh(mesh, material)
  ground.receiveShadow = true
  root.add(ground)

  // A slow current carries incandescent rock from the kiln through the canyon.
  const lava = new T.MeshStandardMaterial({
    color: 0x160f17,
    roughness: 0.36,
    normalMap: surface('rock_wall_08', true),
  })
  lava.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { grain: { value: patina() }, clock })
    s.fragmentShader =
      'uniform sampler2D grain; uniform float clock;\n' +
      s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      vec2 v=vNormalMapUv*35.+clock*vec2(.014,-.028);
      float d=texture2D(grain,v).r;
      float n=texture2D(grain,v*2.7+clock*vec2(.04,-.01)).g;
      float delta=abs(d+n*.33-.68);
      totalEmissiveRadiance=vec3(1.6,.27,.014)*(1.-smoothstep(.003,.051,delta))+
        vec3(.32,.021,.005)*(1.-smoothstep(.004,.18,delta));`,
      )
  }
  const sea = new T.Mesh(new T.PlaneGeometry(356, 356).rotateX(-Math.PI / 2), lava)
  sea.position.y = -1.52
  root.add(sea)
}

function needles(b) {
  const random = stream(49237)
  // Layered basalt mesas with a brittle crown of shards on the horizon.
  for (const s of signs) {
    for (let i = 0; i < 34; i++) {
      const z = 5.8 * i - 97
      const x = s * (desertWidth(z) + 16 + random() * 26)
      const r = 4 + random() * 8
      const h = 7 + random() ** 3 * 37
      const c = [0x53404a, 0x684044, 0x332333, 0x844339][i % 4]
      b.drum('stone', c, x, h * 0.39 - 4, z, r * 0.62, r, h * 0.82 + 5, 7, i)
      b.drum('stone', c, x, h * 0.8 - 2.8, z, r * 0.63, r * 0.68, 2, 7, i)
      for (let j = 0; j < 4; j++) {
        const a = random() * circle
        const reach = r * random() * 0.64
        const u = x + reach * cos(a),
          v = z + reach * sin(a)
        b.drum(
          'stone',
          j % 3 ? c : ink,
          u,
          h * 0.6 - 3,
          v,
          r * 0.14,
          r * 0.43,
          h * (1.17 + random() * 0.5),
          5,
          i,
        )
      }
    }
    for (let i = 0; i < 18; i++) {
      const z = s * (102 + random() * 14),
        x = (i - 9) * 9
      const h = 22 + random() * 43
      b.drum('stone', ash, x, h * 0.4 - 8, z, 1.9, 14, h, 7)
    }
  }
  for (const [x, z] of shards) {
    b.footprint(x, z, 2.8, 2.8)
    const y = floor(x, z)
    for (let i = 0; i < 8; i++) {
      const a = i * circle * 0.125
      const u = x + cos(a) * 0.67,
        v = z + sin(a) * 0.67,
        h = (i ? 1.4 : 5) + random() * 2.9
      const tip = [u + 0.55 * cos(a) * h, y + h, v + 0.43 * sin(a) * h]
      for (let j = 0; j < 5; j++) {
        const pt = (j) => [u + 0.54 * cos((j * circle) / 5), y - 0.64, v + 0.54 * sin((j * circle) / 5)]
        b.face('metal', [bronze, jade, ink, ash, 0x8ccaaf][j], [pt(j), pt(j + 1), tip])
      }
      b.beam('metal', gold, u, y, v, ...tip, 0.07)
    }
    b.footprint()
  }
  for (let i = 0; i < 850; i++) {
    const x = random() * 70 - 35,
      z = random() * 55 - 27
    if (abs(x) < 6 || abs(x) > desertWidth(z)) continue
    const r = 0.03 + random() ** 5 * 0.42
    b.sphere('stone', i % 3 ? ash : ink, x, floor(x, z), z, r, r * 0.44, r * 0.72)
  }
}

// The canopy travels across the street on copper rails. Two layers of
// scalloped cloth sag between the cables with a faster ripple at the hem.
function sails(root, piece, surface) {
  const sheets = []
  piece((b) => {
    for (let z = -24; z <= 24; z += 8) {
      const y = floor(0, z) + 7.1
      for (const s of signs) b.beam('metal', bronze, s * 29, floor(s * 29, z), z, s * 18, y, z, 0.22)
      b.beam('metal', gold, -18, y, z, 18, y, z, 0.096)
    }
  })
  for (let j = 0; j < 6; j++) {
    const z = -20 + 8 * j
    const geometry = new T.PlaneGeometry(5.5, 7.86, 22, 10).rotateX(-Math.PI / 2)
    const mat = new T.MeshStandardMaterial({
      color: [0x1d8597, 0xb22a18, 0xed9b28][j % 3],
      side: T.DoubleSide,
      normalMap: surface('fabric_pattern_05', true),
      roughness: 0.83,
    })
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 cloth=vNormalMapUv;
      float seam=abs(cloth.x-.5);
      float band=step(.425,seam)*step(seam,.467)+step(.482,seam);
      float print=step(.957,cos(18.85*cloth.x)*cos(12.56*cloth.y));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.99,.48,.09),max(band,print));
      #include <map_fragment>`,
      )
    }
    const m = new T.Mesh(geometry, mat)
    m.position.z = z
    m.castShadow = true
    m.frustumCulled = false
    root.add(m)
    sheets.push(m)
  }
  return (time, camera) => {
    for (const m of sheets) {
      const { z } = m.position
      m.visible = camera.position.y < floor(0, z) + 6.65 || Math.abs(camera.position.z - z) > 26
      if (!m.visible) continue
      const { position, uv } = m.geometry.attributes
      for (let j = 0; j <= 10; j++) {
        const v = 0.1 * j
        const a = z + 7.86 * (v - 0.5)
        const x = shadowRoute(a, time)
        const y = floor(0, z - 4) * (1 - v) + floor(0, z + 4) * v + 7.1
        const fold = sin(v * Math.PI)
        for (let i = 0; i <= 22; i++) {
          const n = j * 23 + i,
            u = uv.getX(n) - 0.5
          position.setXYZ(
            n,
            x + u * 8.46,
            y -
              fold * (1.29 + 0.092 * sin(37 * u + time * 2 + a) + 0.21 * cos(v * 5 - time * 2)) -
              0.25 * cos(3 * u),
            a - z,
          )
        }
      }
      position.needsUpdate = true
      m.geometry.computeVertexNormals()
    }
  }
}

export function glassRoad(root, piece, surface) {
  const clock = { value: 0 }
  terraces(root, surface, clock)
  piece(needles)
  const cloth = sails(root, piece, surface)
  return (time, camera) => {
    clock.value = time
    cloth(time, camera)
  }
}
