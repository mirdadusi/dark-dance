import * as T from 'three'
import { turbulence } from '../world/fire.js'

const { sin, cos, PI, random } = Math
const tau = PI * 2

// One indexed mesh for all filaments. Expand along a screen-space
// perpendicular at render time, including when a player orbits the cast.
function filaments(points, strands) {
  // A pair of vertices per point, two triangles per segment. The largest
  // storm has 2,004 vertices and fits an unsigned 16-bit index.
  const pos = new T.BufferAttribute(new Float32Array(6 * points), 3)
  const direction = new T.BufferAttribute(new Float32Array(6 * points), 3)
  const params = new T.BufferAttribute(new Float32Array(8 * points), 4)
  const idx = new Uint16Array(6 * (points - strands))
  let vertex = 0, index = 0
  function thread(path, radius, phase) {
    for (let i = 0; i < path.length; i++) {
      const v = path[i],
        a = path[Math.max(0, i - 1)],
        b = path[Math.min(i + 1, path.length - 1)]
      const t = i / (path.length - 1)
      const n = vertex
      for (let sign = -1; sign <= 1; sign += 2) {
        pos.setXYZ(vertex, v.x, v.y, v.z)
        direction.setXYZ(vertex, b.x - a.x, b.y - a.y, b.z - a.z)
        params.setXYZW(vertex, sign, t, radius, phase)
        vertex++
      }
      if (i) {
        idx[index++] = n - 2
        idx[index++] = n - 1
        idx[index++] = n
        idx[index++] = n - 1
        idx[index++] = n + 1
        idx[index++] = n
      }
    }
  }
  function geometry() {
    const geo = new T.BufferGeometry()
    geo.setIndex(new T.BufferAttribute(idx, 1))
    geo.setAttribute('position', pos)
    geo.setAttribute('axis', direction)
    geo.setAttribute('band', params)
    return geo
  }
  return { thread, geometry }
}

function arc(geo, color, kind) {
  const material = new T.ShaderMaterial({
    uniforms: {
      tint: { value: new T.Color(color) },
      age: { value: 0 },
      opacity: { value: 1 },
      storm: { value: kind === 'storm' },
      flame: { value: kind === 'fire' },
      blink: { value: kind === 'blink' },
      shaft: { value: kind === 'arrow' },
      brightness: { value: kind === 'shadow' ? 0.39 : kind === 'arrow' ? 0.28 : 0.91 },
    },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    blending: T.AdditiveBlending,
    toneMapped: false,
    vertexShader: `
      attribute vec3 axis;
      attribute vec4 band;
      uniform float age;
      uniform bool storm, flame, blink, shaft;
      varying vec3 v;
      void main(){
        float t=band.y, phase=band.w;
        vec3 p=position;
        vec3 d=axis;
        float width=band.z;
        if(!storm){
          // Twist each strand about the missile or teleport axis.
          float angle=phase+10.*t-13.*age;
          vec2 bend=vec2(cos(angle),sin(angle));
          float amplitude = sin(t*3.14159) * (.44 + .23*sin(27.*t+phase-28.*age));
          if(flame){
            amplitude *= .71+.33*sin(37.*t-phase-27.*age);
            width *= 2.67*(1.-t)+.64;
          }
          if(shaft)width*=.26;
          p.xz+=bend*amplitude;
          d.xz+=.42*bend.yx*vec2(-1.,1.)*amplitude;
          width *= (.71+.23*sin(29.*t-29.*age+phase)+.12*sin(55.*t-36.*age));
        }
        vec4 mv=modelViewMatrix*vec4(p,1.);
        vec3 tangent=(modelViewMatrix*vec4(d,0.)).xyz;
        vec2 perp=vec2(-tangent.y,tangent.x);
        mv.xy+=perp/max(length(perp),.0001)*band.x*width;
        v=vec3(band.x,t,phase);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying vec3 v;
      uniform float age, opacity, brightness;
      uniform vec3 tint;
      uniform bool storm, flame, blink, shaft;
      void main(){
        float f = age - v.z;
        float t = v.y;
        float x = abs(v.x);
        float heat, strength;
        if(storm){
          if(f < 0.)discard;
          // The faint leader precedes the return stroke and a second flash.
          float strike = smoothstep(0.,.047,f)*(1.-smoothstep(.067,.37,f));
          float echo = .77*smoothstep(.22,.26,f)*(1.-smoothstep(.26,.59,f));
          strength = strike+echo+.16*(1.-smoothstep(.3,.6,f));
          heat = 1.-smoothstep(.021,.153,x);
        } else {
          strength = (1.-smoothstep(.17,1.,t))*(.82+.18*cos(15.*t-age*33.+v.z));
          if(blink)strength=.77+.23*sin(age*34.-t*18.);
          if(shaft)strength*=.57;
          heat=1.-smoothstep(.03,.41,x);
          if(flame){
            strength*=.72+.24*sin(66.*t-53.*age+v.z);
            heat*=.7*(1.-t);
          }
        }
        float glow = (1.-x)*(1.-x);
        gl_FragColor=vec4(mix(tint,vec3(1.),heat*brightness),(heat+glow*.52)*strength*opacity);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(geo, material)
  mesh.frustumCulled = false
  return mesh
}

// These two scratch paths are consumed synchronously by thread(). The
// geometry of a live strike owns only its copied attributes and indices.
const trunk = Array.from({ length: 65 }, () => new T.Vector3())
const branch = Array.from({ length: 17 }, () => new T.Vector3())

// Midpoint displacement fills the final order in place. Start with the two
// endpoints, then halve the stride, preserving the original random sequence.
function fork(path, roughness) {
  for (let step = (path.length - 1) / 2; step >= 1; step /= 2) {
    for (let i = step; i < path.length; i += step * 2) {
      const point = path[i].copy(path[i - step]).lerp(path[i + step], 0.5)
      point.x += (random() - 0.5) * roughness
      point.z += (random() - 0.5) * roughness
    }
    roughness *= 0.53
  }
}

export function lightning(radius, color, detail) {
  const count = detail ? 6 : 3
  const { thread, geometry } = filaments(count * (trunk.length + count * branch.length), count * (1 + count))
  for (let i = 0; i < count; i++) {
    const angle = ((i - 1) * tau) / (count - 1)
    const r = i ? radius * (0.54 + 0.38 * random()) : 0
    trunk[0].set(sin(angle) * r, 0, cos(angle) * r)
    trunk[trunk.length - 1].set((random() - 0.5) * radius, 14 + random() * 5, (random() - 0.5) * radius)
    fork(trunk, 3.8)
    const delay = i * 0.069
    const width = i ? 0.19 : 0.33
    thread(trunk, width, delay)
    for (let j = 0; j < count; j++) {
      const start = branch[0].copy(trunk[7 + Math.floor(random() * 22)])
      const end = branch[branch.length - 1].copy(start)
      end.x += (random() - 0.5) * 4.3
      end.y += -1.7 - random() * 2.9
      end.z += (random() - 0.5) * 4.3
      end.y = Math.max(0.02, end.y)
      fork(branch, 1.3)
      thread(branch, width * 0.36, delay + 0.025)
    }
  }
  const mesh = arc(geometry(), color, 'storm')
  mesh.userData.ownGeometry = true
  return mesh
}

const ribbon = filaments(5 * 41, 5)
for (let i = 0; i < 5; i++) {
  const path = Array.from({ length: 41 }, (_, j) => new T.Vector3(0, j / 40, 0))
  ribbon.thread(path, i === 0 ? 0.178 : 0.042 + i * 0.017, (i * tau) / 5)
}
const streams = ribbon.geometry()
export function stream(color, kind) {
  return arc(streams, color, kind)
}

// A rising smoke-and-flame bloom or a low spread of freezing mist.
// The simulation controls timing and radius. Each instance faces the
// viewer independently so the ring reads from ground level and overhead.
const puff = new T.PlaneGeometry(1, 1)
export function shockwave(color, radius, ice, detail) {
  const material = new T.ShaderMaterial({
    uniforms: {
      tint: { value: new T.Color(color) },
      age: { value: 0 },
      radius: { value: radius },
      ice: { value: ice },
    },
    vertexShader: `
      varying vec2 st;
      varying float local,seed;
      uniform float age,radius;
      uniform bool ice;
      void main(){
        st=uv;
        float n=float(gl_InstanceID);
        float k=fract(n*.61803399);
        float a=n*2.399963;
        seed=fract(n*.73129);
        local=clamp((age-seed*.18)*1.23,0.,1.);
        float d=radius*(.49+k*.48)*(1.-pow(1.-local,4.));
        float w=radius*(.28+local*.39+seed*.25);
        float h=ice?w*.62:w*(1.8-.65*k);
        vec3 center=vec3(d*cos(a),h*(ice?.21:.35)+local*local*1.35,d*sin(a));
        vec4 mv=modelViewMatrix*vec4(center,1.);
        mv.xy+=position.xy*vec2(w,h);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying vec2 st;
      varying float local,seed;
      uniform vec3 tint;
      uniform bool ice;
      ${turbulence}
      void main(){
        vec2 p=st*2.-1.;
        float r=dot(p,p);
        if(r>1.) discard;
        vec2 v=p*1.46+vec2(seed*19.,-local*3.8);
        v+=1.34*vec2(noise(v+1.6),noise(v*.96));
        float density=noise(v*1.2)*.48+noise(v*2.34)*.32+noise(v*4.85)*.2;
        float heat=density-r*.46-.5*local;
        float edge=(1.-smoothstep(.29,1.,r))*smoothstep(0.,.15,local)*(1.-smoothstep(.45,1.,local));
        vec3 color=mix(tint*.43,vec3(1.),smoothstep(.21,.62,heat));
        float alpha=ice?.47*smoothstep(.12,.58,density):.87*smoothstep(-.21,.17,heat);
        if(!ice){
          color=mix(vec3(.045,.037,.04),tint,smoothstep(.01,.29,heat));
          color=mix(color,vec3(1.,.82,.48),smoothstep(.3,.63,heat));
        }
        gl_FragColor=vec4(color,alpha*edge);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
  const cloud = new T.InstancedMesh(puff, material, detail ? 17 : 8)
  cloud.frustumCulled = false
  return cloud
}
