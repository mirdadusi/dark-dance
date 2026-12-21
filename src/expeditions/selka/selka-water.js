import * as T from 'three'
import { patina } from '../../render/patina.js'
import { stream } from '../../render/world/grove.js'

const { sin, cos, sqrt, min } = Math

// Restrict the water pass to terrain triangles reached by the highest
// crest. Dry deck, floodplain and shoreline interpolate the same vertices.
export function floodMesh(terrain) {
  const { position: p } = terrain.attributes
  const bed = new Float32Array(p.count),
    floor = p.clone(),
    idx = terrain.index.array
  for (let k = 0; k < p.count; k++) {
    bed[k] = p.getY(k)
    floor.setY(k, 0)
  }
  const wet = []
  for (let i = 0; i < idx.length; i += 3) {
    if (min(bed[idx[i]], bed[idx[i + 1]], bed[idx[i + 2]]) < 1.04) wet.push(idx[i], idx[i + 1], idx[i + 2])
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', floor)
  g.setAttribute('bed', new T.BufferAttribute(bed, 1))
  g.setAttribute('uv', terrain.attributes.uv)
  g.setIndex(wet)
  g.computeVertexNormals()
  return g
}

// Sample the existing sky textures along the reflected ray. Both the
// interior cistern and the open valley use the same material and wakes.
export function waterMaterial(surface, sky, stage, clock, wakes, indoor = false) {
  const mat = new T.MeshStandardMaterial({
    normalMap: surface('clay_plaster', true),
    roughness: 0.18,
    transparent: true,
    depthWrite: false,
    color: 0x168484,
  })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      stage,
      clock,
      wakes,
      indoor: { value: Number(indoor) },
      noiseMap: { value: patina() },
      canopy: sky.horizon,
      counterSky: sky.meridian,
      atmos: sky.shade,
      ready: sky.ready,
    })
    s.vertexShader =
      `attribute float bed;uniform float clock,stage;varying vec3 streamPoint;\n` +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   vec2 p=position.xz;
   float choppy=sin(p.x*3.1+p.y*2.7-clock*3.7)*.016+sin(p.y*6.4+clock*5.)*.014;
   transformed.y=stage+choppy;
   streamPoint=vec3(p,transformed.y-bed);
   `,
      )
    s.fragmentShader =
      `varying vec3 streamPoint;uniform float clock,ready,stage,indoor;uniform vec3 atmos,wakes[4];uniform sampler2D noiseMap,canopy,counterSky;\n` +
      s.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `
    vec2 p=streamPoint.xy;
    vec2 d=vec2(.01,-.086)*clock;
    vec2 wash=texture2D(noiseMap,p*.072+d).rg-.5;
    vec2 ripple=texture2D(noiseMap,p*vec2(.14,.28)+.09*wash-.56*d).rg-.5;
    vec2 slope=.24*wash+.39*ripple+.28*(texture2D(normalMap,.21*p+d+.14*wash).xy-.5);
    float wave=0.;
    for(int k=0;k<4;k++){
      float age=clock-wakes[k].z;
      if(age>=0.&&age<1.53){
        vec2 delta=p-wakes[k].xy-vec2(0.,age*.44);
        float ring=length(delta)-age*1.76;
        float crest=sin(ring*23.)*exp(-abs(ring)*4.88)*(1.-age*.65);
        slope+=.29*crest*delta;
        wave+=max(crest,0.);
      }
    }
    normal=normalize(tbn*vec3(slope,1.));
   `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
    vec3 incoming=normalize(vViewPosition);
    vec3 outgoing=reflect(-incoming,normal);
    vec3 reflected=inverseTransformDirection(outgoing,viewMatrix);
    float f=.025+.975*pow(clamp(1.-dot(normal,incoming),0.,1.),4.);
    vec3 mirror=vec3(.09,.18,.17);
    #ifdef USE_FOG
      mirror=fogColor;
    #endif
    if(ready>.5&&indoor<.5){
     float a=atan(reflected.x,-reflected.z),b=atan(-reflected.x,reflected.z);
     float h=.13+asin(clamp(reflected.y,0.,1.))/1.13;
     vec3 north=texture2D(canopy,vec2(.5+a/3.39,h),1.39).rgb;
     vec3 south=texture2D(counterSky,vec2(.5+b/3.39,h),1.39).rgb;
     mirror=mix(mirror,atmos*mix(north,south,smoothstep(1.452,1.68,abs(a))),smoothstep(.0,.32,reflected.y));
    }
    #if NUM_DIR_LIGHTS > 0
     float sun=clamp(dot(outgoing,directionalLights[0].direction),0.,1.);
     mirror+=directionalLights[0].color*(.069*pow(sun,9.)+.91*pow(sun,141.));
    #endif
    float edge=1.-smoothstep(.0,.24,streamPoint.z+.19*wash.x+.22*ripple.y);
    float foam=clamp(.65*wave+(1.-indoor*.96)*(.71*edge*smoothstep(-.21,.35,wash.y+ripple.x)+.31*smoothstep(.35,.47,ripple.y+wash.x)),0.,1.);
    float deep=smoothstep(.0,1.05,streamPoint.z);
    vec3 lake=outgoingLight*(.63-.37*deep)+vec3(.003,.052,.054)*(.92+wash.x);
    outgoingLight=mix(mix(lake,mirror,.08+.72*f),vec3(.62,.84,.83),foam);
    diffuseColor.a=clamp(.32+deep*.55+.39*f+foam,.16,.95);
    #include <opaque_fragment>
   `,
        )
  }
  return mat
}

export function ripples() {
  const wakes = { value: Array.from({ length: 4 }, () => new T.Vector3(0, 0, -10)) }
  let n = 0
  function step(x, z, t) {
    const prev = wakes.value[n]
    if (t - prev.z < 0.22 || Math.hypot(x - prev.x, z - prev.y) < 0.31) return
    n = (n + 1) % 4
    wakes.value[n].set(x, z, t)
  }
  return { wakes, step }
}

// Integrate distance under constant gravity at equal time intervals.
// Streaks are longer at the foot of the fall than at the overhang.
export function sprayCurtain(falls) {
  const positions = [],
    uv = [],
    flow = [],
    ix = []
  const rand = stream(8134)
  for (const [x, top, z, width, reach, base, heading = 0] of falls) {
    const duration = sqrt((2 * (top - base)) / 9.81)
    for (let layer = 0; layer < 3; layer++) {
      const seed = rand() * 50,
        offset = positions.length / 3,
        rows = 18,
        cols = 14
      for (let i = 0; i <= rows; i++) {
        const v = i / rows
        for (let j = 0; j <= cols; j++) {
          const u = j / cols
          const dx = (u - 0.5) * width * (1 + 0.22 * v * v - 0.14 * layer)
          const dz = (v * reach - 0.17) * (0.72 + layer * 0.214) + cos(7 * u + layer) * 0.157
          positions.push(
            x + cos(heading) * dx + sin(heading) * dz,
            top - (top - base + 0.54) * v * v,
            z + cos(heading) * dz - sin(heading) * dx,
          )
          uv.push(u, v)
          flow.push(dx, v * duration + seed, layer)
          if (i && j) {
            const end = offset + i * (cols + 1) + j
            ix.push(end - cols - 2, end - cols - 1, end, end - cols - 2, end, end - 1)
          }
        }
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('flow', new T.Float32BufferAttribute(flow, 3))
  g.setIndex(ix)
  return g
}

export function fallsAt(root, falls, clock, stage) {
  const noiseMap = { value: patina() }
  const mat = new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false })
  mat.forceSinglePass = true
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { clock, noiseMap })
    s.vertexShader =
      `attribute vec3 flow;varying vec3 positionFlow; varying vec2 bankUV;uniform float clock;\n` +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    positionFlow=flow;bankUV=uv;
    transformed.x+=.073*sin(11.*(flow.y-clock)+3.*flow.x)*uv.y;
    transformed.z+=.12*uv.y*sin(6.14*(flow.y-clock)+flow.x);
   `,
      )
    s.fragmentShader =
      `varying vec3 positionFlow; varying vec2 bankUV;uniform float clock;uniform sampler2D noiseMap;\n` +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    vec2 flow=positionFlow.xy-vec2(.0,clock);
    float v=bankUV.y;
    vec2 sheet=texture2D(noiseMap,flow*vec2(.17,.29)).rg-.5;
    vec2 streak=texture2D(noiseMap,vec2(flow.x*.32+sheet.x*.094,flow.y*.78)).rg-.5;
    float shade=texture2D(noiseMap,vec2(flow.x*.29,positionFlow.z*.31)).r;
    float foam=smoothstep(.23,.94,shade+sheet.g+streak.r*.57+.12*v);
    float fringe=1.-smoothstep(.61,1.,abs(2.*bankUV.x-1.)+.46*sheet.r+.3*streak.g);
    outgoingLight=mix(vec3(.019,.151,.156),vec3(.79,.96,.93),foam*.86+.13*v);
    diffuseColor.a=fringe*max(.036,.83-.31*positionFlow.z+.71*streak.r)*(.55+.55*foam);
    #include <opaque_fragment>
   `,
      )
  }
  const curtains = new T.Mesh(sprayCurtain(falls), mat)
  curtains.renderOrder = 1
  root.add(curtains)

  // A single batched sheet of camera-facing soft plumes, animated in the shader.
  const pos = [],
    uv = [],
    puffs = [],
    ix = [],
    random = stream(12343)
  for (const [x, , z, w, r, y, h = 0] of falls)
    for (let k = 0; k < 26; k++) {
      const size = (0.26 + random() * 0.43) * Math.min(11, w)
      const dx = (random() - 0.5) * w * 1.17,
        dz = r + random() * 1.14
      const phase = random(),
        speed = 0.16 + random() * 0.085,
        s = pos.length / 3
      for (let j = 0; j < 4; j++) {
        pos.push(x + cos(h) * dx + sin(h) * dz, y, z + cos(h) * dz - sin(h) * dx)
        uv.push(Number(j === 1 || j === 2), Number(j >= 2))
        puffs.push(size, phase, speed)
      }
      ix.push(s, s + 1, s + 2, s, s + 2, s + 3)
    }
  const g = new T.BufferGeometry()
  for (const [key, data, n] of [
    ['position', pos, 3],
    ['uv', uv, 2],
    ['puffs', puffs, 3],
  ])
    g.setAttribute(key, new T.Float32BufferAttribute(data, n))
  g.setIndex(ix)
  const mist = new T.MeshBasicMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false })
  mist.forceSinglePass = true
  mist.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { clock, noiseMap, stage })
    s.vertexShader =
      `attribute vec3 puffs;uniform float clock,stage;varying vec4 cloud;\n` +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
    vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);
    float k=fract(puffs.y+clock*puffs.z);
    mvPosition.y+=max(0.,stage-position.y);
    mvPosition.xy+=puffs.x*((uv-.5)*(.61+1.25*k)+vec2(.38*sin(puffs.y*19.7),.41)*k);
    cloud=vec4(uv-.5,k,puffs.y);
    gl_Position=projectionMatrix*mvPosition;
   `,
      )
    s.fragmentShader =
      `varying vec4 cloud;uniform sampler2D noiseMap;\n` +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    float n=texture2D(noiseMap,cloud.xy*.54+cloud.ww).r;
    diffuseColor.a=.38*n*(1.-smoothstep(.0,.48,length(cloud.xy)))*sin(cloud.z*3.14159);
    outgoingLight=vec3(.61,.84,.87);
    #include <opaque_fragment>
   `,
      )
  }
  const plumes = new T.Mesh(g, mist)
  plumes.renderOrder = 2
  root.add(plumes)
}
