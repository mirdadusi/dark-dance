import * as T from 'three'
import { solarHour } from '../../core/almanac.js'
import { stream } from '../../world/grove.js'
import { patina } from '../../render/patina.js'
import { bridgeCenters, lethraLots, lethraWidth, pools, sides } from './lethra-obstacles.js'
import { ridge, grade, ramp } from './lethra-terrain.js'
import { stone, ivory, gold, bronze, ice, slate, armillary, column } from './lethra-instruments.js'
import { eclipseAt } from './lethra-plan.js'

const { sin, cos, min, max, abs, hypot } = Math
function surfaceGeometry(positions, uv, colors, index) {
  const g = new T.BufferGeometry()
  for (const [name, values, stride] of [
    ['position', positions, 3],
    ['uv', uv, 2],
    ['color', colors, 3],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(values, stride))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
export function shoreGeometry(from, to) {
  const positions = [],
    uv = [],
    colors = [],
    index = []
  const n = 64,
    pitch = n + 5
  const lots = lethraLots.filter(([, z]) => z > from - 18 && z < to + 18)
  // Four extra columns carry the surface down to the sea on both banks.
  for (let z = from; z <= to; z++) {
    const width = lethraWidth(0, z)
    for (let i = -2; i <= n + 2; i++) {
      const edge = max(0, -i, i - n),
        u = width * ((min(n, max(0, i)) / n) * 2 - 1)
      const x = u + Math.sign(u) * [0, 0.82, 1.87][edge],
        y = ridge(u, z) - [0, 0.48, 31][edge]
      positions.push(x, y, z)
      uv.push(x / 5.5, (z - y * 0.71) / 5.5)
      let d = 4
      for (const [a, b, w, h] of lots)
        d = min(d, hypot(max(0, abs(x - a) - w * 0.5), max(0, abs(z - b) - h * 0.5)))
      const shade = [1, 0.72, 0.26][edge] * (0.41 + 0.59 * ramp(d, 0, 3.8))
      colors.push(shade, shade, shade)
      const a = positions.length / 3 - 1
      if (z > from && i > -2) index.push(a - pitch - 1, a - 1, a, a - pitch - 1, a, a - pitch)
    }
  }
  return surfaceGeometry(positions, uv, colors, index)
}
function paving(surface, phase) {
  const mat = new T.MeshStandardMaterial({
    map: surface('marble_tiles'),
    normalMap: surface('marble_tiles', true),
    vertexColors: true,
  })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      grain: { value: patina() },
      rock: { value: surface('rock_wall_08') },
      rockN: { value: surface('rock_wall_08', true) },
      phase,
    })
    s.vertexShader =
      'varying vec3 bed;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n bed=position;')
    s.fragmentShader =
      'varying vec3 bed;uniform sampler2D grain,rock,rockN;uniform float phase;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
  vec2 rubble=texture2D(grain,bed.xz*.066).rg;
  vec2 strata=texture2D(grain,bed.zx*.023).rg;
  float road=abs(bed.x);
  float verge=smoothstep(4.,8.,road+1.6*(rubble.y-.5));
  float ridge=1.-smoothstep(167.,231.,abs(bed.z));
  float lake=1.-smoothstep(41.,71.,min(abs(bed.z-476.),abs(bed.z+474.)));
  float gravel=verge*max(ridge,smoothstep(22.,44.,road))*(1.-lake);
  float wet=smoothstep(.43,.64,strata.x+.4*(rubble.x-.5));
  vec3 stone=texture2D(rock,vMapUv*1.35).rgb;
  vec3 paving=texture2D(map,vMapUv).rgb*vec3(.69,.78,.92);
  float edge=smoothstep(.09,.18,abs(road-4.1))*smoothstep(.07,.1,abs(road-4.5));
  float goldBand=1.-min(edge,smoothstep(.05,.11,road));
  float stripe=step(.51,fract((bed.x+bed.z)*.13));
  vec3 brass=mix(vec3(.32,.147,.05),vec3(.87,.64,.27),stripe);
  vec3 rockColor=mix(stone*vec3(.36,.42,.49),vec3(.75,.82,.92),smoothstep(.32,.67,strata.g+.23*rubble.r));
  vec3 layer=mix(mix(paving,brass,goldBand),rockColor,gravel);
  diffuseColor.rgb*=layer*(.62+.49*strata.x+.33*rubble.y)*(1.-wet*.41);
  // A line of totality sweeps west across the northern shore.
  float width=abs(bed.x+.11*(bed.z+302.)-mix(121.,-121.,phase));
  float penumbra=(1.-smoothstep(7.,15.,width))*smoothstep(0.,.04,phase)*smoothstep(0.,.04,1.-phase)*smoothstep(145.,218.,-bed.z);
  diffuseColor.rgb*=1.-penumbra*.79;
 `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
  vec3 sampleN=mix(texture2D(normalMap,vNormalMapUv).rgb,texture2D(rockN,vMapUv*1.35).rgb,gravel);
  normal=normalize(tbn*(2.*sampleN-1.));
 `,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=.64-.39*wet-.09*goldBand;')
  }
  return mat
}
// Reflect a fixed star field and the low moon instead of taking a second
// camera pass over both cities. The normal comes from three crossing swells.
function lake(root, phase) {
  const clock = { value: 0 }
  const mat = new T.MeshBasicMaterial({ map: patina() })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { clock, phase })
    s.vertexShader =
      'varying vec3 channel;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n channel=(modelMatrix*vec4(position,1.)).xyz;',
      )
    s.fragmentShader =
      'varying vec3 channel;uniform float clock,phase;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
 vec2 shore=channel.xz;
 vec3 n=texture2D(map,shore*vec2(.017,.041)+clock*.009).rgb;
 vec3 rip=texture2D(map,shore.yx*vec2(.138,.052)+vec2(.027,.005)*clock).rgb;
 vec2 slant=texture2D(map,shore*.037+vec2(.006,-.012)*clock).rg;
 vec2 wave=(n.xy*1.3+rip.xy*.31+slant-.5*2.61)*vec2(.13,.21);
 vec3 ray=normalize(channel-cameraPosition);
 vec3 reflected=reflect(ray,normalize(vec3(wave.x,1.,wave.y)));
 float fresnel=pow(max(0.,1.+ray.y),3.);
 vec2 cells=reflected.xz/(1.+abs(reflected.y))*116.;
 float star=texture2D(map,(floor(cells)+.5)/256.).b;
 vec2 dx=fract(cells)-.5;
 float glint=exp(-19.*dot(dx,dx))*smoothstep(.89,.99,star);
 float moon=length(reflected-normalize(vec3(.145,.28,-1.)));
 float limb=exp(-41.*abs(moon-.163));
 vec3 base=mix(vec3(.003,.051,.073),vec3(.139,.225,.31),fresnel);
 diffuseColor.rgb=(base*(.56+.61*n.r)+vec3(.43,.74,1.)*(glint+limb*1.8))*(1.-.52*sin(phase*3.14159));
 `,
      )
  }
  const water = new T.Mesh(new T.PlaneGeometry(445, 1810).rotateX(-Math.PI / 2), mat)
  root.add(water)
  return (t) => (clock.value = t)
}
function causeway(b, z) {
  for (const s of sides) {
    for (let q = -40; q <= 40; q += 10) {
      const x = s * 8,
        v = q + z,
        y = grade(v)
      if (q % 40 === 0) {
        column(b, x, y, v, 0.84, 7.3)
        b.drum('metal', gold, x, y + 7.86, v, 0.47, 0.77, 1.26, 10)
        b.drum('glow', ice, x, y + 8.94, v, 0.05, 0.39, 1.23, 8)
        b.light(x, y + 8.94, v, ice, 13, 3.9)
      } else {
        column(b, x, y, v, 0.36, 1.57)
        b.sphere('metal', gold, x, y + 1.82, v, 0.31, 0.31, 0.31, true)
      }
      if (q === 40) continue
      b.beam('tile', stone, x, y + 0.31, v, x, y + 0.31, v + 10, 0.48, 0.58)
      b.beam('metal', gold, x, y + 0.61, v, x, y + 0.61, v + 10, 0.18, 0.12)
      b.beam('metal', bronze, x, y + 1.41, v, x, y + 1.41, v + 10, 0.16, 0.15)
      for (let i = 1; i < 10; i++) b.drum('tile', ivory, x, y + 1, v + i, 0.095, 0.15, 0.87, 6)
    }
  }
}
// The shore lies beyond the road's fog distance. Give it three ridges,
// a pass between each pair, and a band of wind-deposited ice on the high
// shoulders. World coordinates keep folds aligned at sector boundaries.
function cliffs(from, to, side) {
  const pos = [],
    index = []
  const n = 39,
    pitch = n + 1
  for (let z = from; z <= to; z += 2) {
    const bank = 87 + 6 * sin(z * 0.08) + 7 * cos(z * 0.056 + side)
    const shoulder = 0.17 + 0.053 * cos(z * 0.085 + side)
    const spur = 0.44 + 0.077 * sin(z * 0.046 + side * 2)
    const summit = 0.74 + 0.062 * sin(0.068 * z + 0.73 * side)
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        x = side * (bank + 123 * t)
      const a = sin(0.047 * z + 0.084 * x) + 0.42 * cos(0.081 * z - 0.11 * x)
      const b = cos(0.028 * z - 0.062 * x) + 0.61 * sin(0.093 * z + 0.051 * x)
      const crest = 1 - abs(sin(0.125 * z + 0.102 * x + 0.83 * b))
      const fold = sin(0.24 * x - 0.19 * z + a) * sin(0.28 * z + 0.19 * x) + 0.45 * sin(0.69 * z + 0.55 * x)
      const rise = (peak, half) => max(0, 1 - abs(t - peak) / half)
      const near = rise(shoulder, 0.18) * (19 + 6 * a)
      const middle = rise(spur, 0.23) * (37 + 8 * b + 8 * crest)
      const far = rise(summit, 0.29) * (62 + 16 * a + 14 * crest)
      const mass = max(near, middle, far) + 0.28 * min(near + middle, far + middle, near + far)
      const y = mass * (0.98 + 0.063 * fold + 0.085 * crest) - 7
      pos.push(x, y, z)
      if (i && z > from) {
        const k = pos.length / 3 - 1
        if (side > 0) index.push(k - pitch - 1, k - 1, k, k - pitch - 1, k, k - pitch)
        else index.push(k - pitch, k, k - pitch - 1, k, k - 1, k - pitch - 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// Fog banks collect in the saddles, leaving the summit faces legible.
// Project the stone in all three planes so steep walls retain their grain.
function mountainStone(surface, phase) {
  return new T.ShaderMaterial({
    uniforms: {
      grain: { value: patina() },
      rock: { value: surface('rock_wall_08') },
      phase,
      day: { value: 1 },
    },
    vertexShader: `
  varying vec3 place, slope;
  varying float distanceToEye;
  void main(){
   place=position;
   slope=normal;
   vec4 eye=modelViewMatrix*vec4(position,1.);
   distanceToEye=length(eye.xyz);
   gl_Position=projectionMatrix*eye;
  }
 `,
    fragmentShader: `
  varying vec3 place, slope;
  varying float distanceToEye;
  uniform sampler2D rock,grain;
  uniform float phase,day;
  void main(){
   vec3 facet=normalize(cross(dFdx(place),dFdy(place)));
   vec3 N=normalize(mix(slope,facet,.46));
   vec3 w=N*N;
   vec3 p=place*.073;
   vec3 stone=w.x*texture2D(rock,p.zy).rgb+w.y*texture2D(rock,p.xz).rgb+w.z*texture2D(rock,p.xy).rgb;
   vec2 strata=place.xz+place.y*vec2(.41,-.56);
   vec2 veins=texture2D(grain,strata*.021).rg;
   vec2 chips=texture2D(grain,vec2(strata.x+.8*strata.y,place.y-.17*strata.x+veins.r*9.)*.044).rg;
   float fleck=(veins.g-.5)*.84+(chips.r-.5)*.64;
   float altitude=place.y+16.*fleck+5.*(chips.g-.5);
   float ice=smoothstep(8.,39.,altitude)*smoothstep(.19,.62,N.y+fleck);
   float sun=clamp(dot(N,normalize(vec3(.36,.53,-.77)))+.42*fleck,0.,1.);
   float sky=clamp(.24+.54*N.y+.29*veins.r,.14,1.);
   float shadow=max(.78*(1.-day),smoothstep(0.,.125,phase)*(1.-smoothstep(.875,1.,phase)));
   vec3 snow=vec3(.62,.79,.97)*(.49+.51*chips.g+.35*veins.r);
   vec3 dark=vec3(.022,.032,.048)+stone*vec3(.29,.44,.61);
   vec3 albedo=mix(dark,snow,ice);
   vec3 light=mix(vec3(1.,.79,.54),vec3(.47,.67,1.),shadow);
   vec3 color=albedo*(vec3(.20,.29,.48)*sky+sun*light*(.67+.5*chips.r))*(1.-shadow*.37);
   float low=1.-smoothstep(-2.,29.,altitude);
   float far=smoothstep(68.,313.,distanceToEye);
   vec3 haze=mix(vec3(.122,.173,.241),vec3(.018,.040,.072),shadow);
   color=mix(color,haze,clamp(.035+.42*low+.48*far,.0,.91));
   gl_FragColor=vec4(color,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }
 `,
  })
}
function landscape(b, z, rand) {
  for (const s of sides) {
    // Foreground islands carry broken astronomical instruments.
    const x = (81 + rand() * 9) * s
    b.drum('stone', slate, x, 1, z, 6, 9, 7, 9)
    column(b, x, 4, z, 1.58, 18)
    b.drum('metal', bronze, x, 23, z, 0.92, 1.76, 3, 10)
    b.drum('glow', ice, x, 25, z, 0.19, 0.68, 2, 8)
  }
}
export function reach(root, piece, surface) {
  const phase = { value: 0 },
    water = lake(root, phase),
    mat = paving(surface, phase),
    rand = stream(19084)
  const groups = []
  const basalt = mountainStone(surface, phase)
  for (let z = -700; z < 700; z += 70) {
    const bed = new T.Mesh(shoreGeometry(z, z + 70), mat)
    bed.receiveShadow = true
    root.add(bed)
    groups.push(bed)
    for (const sign of sides) {
      const rim = new T.Mesh(cliffs(z, z + 70, sign), basalt)
      root.add(rim)
      groups.push(rim)
    }
    if (abs(z) < 219 || abs(z) > 401) groups.push(piece((b) => landscape(b, z, rand)))
  }
  for (const z of bridgeCenters) groups.push(piece((b) => causeway(b, z)))
  for (const z of pools)
    groups.push(
      piece((b) => {
        for (const s of sides) {
          const x = 19 * s,
            v = z + 4 * s,
            y = ridge(x, v)
          b.drum('stone', slate, x, y - 1, v, 1.9, 2.4, 6, 8)
          column(b, x, y + 1.83, v, 1.43, 8)
          b.drum('metal', gold, x, y + 10.42, v, 1.44, 0.22, 1.54, 10)
          b.drum('glow', ice, x, y + 12.05, v, 0, 1.13, 2.36, 8)
        }
      }),
    )
  for (const [x, z, r] of [
    [21, 31, 5.25],
    [-29, -102, 3.8],
  ])
    groups.push(
      piece((b) => {
        const y = ridge(x, z)
        b.drum('stone', slate, x, y - 2, z, r, r, 9, 13)
        armillary(b, x, y + r + 2, z, r)
      }),
    )
  return {
    groups,
    update(time) {
      water(time)
      phase.value = eclipseAt(time).progress
      const angle = ((solarHour({ time }) - 6) * Math.PI) / 12
      basalt.uniforms.day.value = ramp(sin(angle), -0.46, 0.45)
    },
  }
}
