import * as T from 'three'
import { patina } from './patina.js'

// Shafts are pairs of crossed gradients sharing a projected pool of light.
// The emissive strips follow the leadwork in the coloured window panes.
export function windowLight(root, index) {
  const pos = [],
    uv = [],
    rgba = [],
    indices = []
  function quad(a, b, c, d, colour, strength, pool = false) {
    const start = pos.length / 3
    for (const p of [a, b, c, d]) {
      pos.push(...p)
      rgba.push(...colour, strength)
    }
    const offset = pool ? 2 : 0
    uv.push(-1, offset, 1, offset, 1, offset + 1, -1, offset + 1)
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3)
  }
  function ray([x, y, z], [X, Z], width, tint, strength) {
    const dx = X - x,
      dz = Z - z,
      l = Math.hypot(dx, dz)
    const u = dx / l,
      v = dz / l
    const side = (k) => [x + v * width * k, y, z - u * width * k]
    const edge = (k, t = 0) => [
      X + v * width * 1.72 * k + t * u * width * 2.7,
      0.19,
      Z - u * width * 1.72 * k + t * v * width * 2.7,
    ]
    quad(side(-1), side(1), edge(1), edge(-1), tint, strength)
    quad(
      [x, y - width, z],
      [x, y + width, z],
      [X, 2.1 * width, Z],
      [X, -1.7 * width, Z],
      tint,
      strength * 0.92,
    )
    quad(edge(-1, -1), edge(1, -1), edge(1, 1), edge(-1, 1), tint, strength * 1.4, true)
  }
  const blue = [0.44, 0.72, 1],
    rose = [1, 0.32, 0.49],
    gold = [1, 0.62, 0.22]
  if (index === 0) {
    for (const s of [-1, 1]) {
      for (const z of [-17, -12, 4.31, 10.5, 16.67]) {
        for (const n of [-1, 1]) {
          ray(
            [12.1 * s, 7.23, z + n * 0.91],
            [s * 1.93, z + 1.91 + n * 1.23],
            1.21,
            n === 1 ? blue : rose,
            0.142,
          )
        }
      }
      ray([s * 19.18, 7.08, -4], [s * 10.54, -3.84], 2.42, blue, 0.2)
      ray([s * 2.27, 10.03, -19.05], [s * 1.68, -4.58], 1.91, s > 0 ? blue : rose, 0.21)
    }
  } else if (index === 1) {
    for (let i = 0; i < 6; i++) {
      const t = (i * Math.PI) / 3
      const x = Math.sin(t),
        z = Math.cos(t)
      ray([x * 15.3, 6.83, z * 15.3], [x * 6, z * 6], 2.41, blue, 0.135)
    }
    ray([1.51, 18.3, -1.2], [-1.3, 1.9], 2.64, blue, 0.204)
  } else {
    for (const s of [-1, 1])
      for (const k of [-1, 1]) {
        ray([s * 4.9, 4.7, k * 8.01], [s * 1.51, k * 1.4], 1.54, index === 4 ? blue : gold, 0.178)
      }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('tint', new T.Float32BufferAttribute(rgba, 4))
  geometry.setIndex(indices)
  const material = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 }, grain: { value: patina() } },
    transparent: true,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    depthWrite: false,
    forceSinglePass: true,
    vertexShader: `
      attribute vec4 tint;
      varying vec4 colour;
      varying vec2 coord;
      varying float shade;
      void main(){
        colour=tint;
        coord=uv;
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        shade=smoothstep(.6,5.8,-p.z);
      }`,
    fragmentShader: `
      uniform float clock;
      uniform sampler2D grain;
      varying vec4 colour;
      varying vec2 coord;
      varying float shade;
      void main(){
        float x=coord.x;
        float y=coord.y;
        float light;
        if(y>1.5){
          vec2 pos=vec2(x,(y-2.)*2.-1.);
          float edge=length(pos);
          float lines=sin(x*14.+pos.y*7.)*sin(x*14.-pos.y*7.);
          light=(1.-smoothstep(.41,1.,edge))*(.82+.18*lines);
        } else {
          float speck=texture2D(grain,vec2(.31*x,.001*clock+.011*y)).g;
          float width=1.-smoothstep(.0,1.,abs(x));
          float intensity=smoothstep(.0,.11,y)*(1.-smoothstep(.18,1.,y));
          light=width*intensity*(.63+.8*speck+.22*sin(14.*x)+.09*sin(34.*x));
          light*=1.-.88*smoothstep(.14,.46,viewMatrix[1].z);
        }
        gl_FragColor=vec4(colour.xyz,colour.w*light*shade);
      }`,
  })
  root.add(new T.Mesh(geometry, material))
  return (t) => {
    material.uniforms.clock.value = t
  }
}

// The observatory's glass hemisphere looks through a moving field of stars.
// Hide the entire shell when the camera rises above the supporting arches.
export function nightDome(root) {
  const material = new T.ShaderMaterial({
    uniforms: { grain: { value: patina() } },
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 sky;
      void main(){
        sky=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D grain;
      varying vec3 sky;
      void main(){
        vec2 uv=sky.xz*.19+sky.y*.06;
        float field=texture2D(grain,uv).r;
        float dust=texture2D(grain,uv*4.).g;
        float seam=abs(dot(sky,vec3(.62,.27,.54))+.7*field-.19);
        float lane=1.-smoothstep(.0,.36,seam);
        vec3 blue=mix(vec3(.029,.069,.154),vec3(.037,.21,.33),field*field);
        vec3 cloud=vec3(.16,.18,.42)*(field+dust*.61)*lane;
        gl_FragColor=vec4(blue+cloud,1.);
      }`,
  })
  const roof = new T.Mesh(new T.SphereGeometry(1, 48, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), material)
  roof.scale.set(16.2, 13.54, 16.2)
  roof.position.y = 8.41
  const p = []
  for (let i = 0; i < 1930; i++) {
    const a = 2.399963 * i,
      h = (i + 0.5) / 1930,
      r = Math.sqrt(1 - h * h)
    p.push(0.98 * r * Math.sin(a), h * 0.98, 0.98 * r * Math.cos(a))
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  const points = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float clock;
      varying vec4 glow;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        float phase=position.z*137.+position.x*593.;
        float size=pow(abs(sin(53.*phase)),16.);
        gl_PointSize=1.2+size*3.;
        glow=vec4(mix(vec3(.6,.81,1.),vec3(1.,.85,.56),size),.65+.35*sin(phase+clock));
      }`,
    fragmentShader: `
      varying vec4 glow;
      void main(){
        float halo=1.-smoothstep(0.,.49,length(gl_PointCoord-.5));
        gl_FragColor=vec4(glow.xyz,glow.a*halo);
      }`,
  })
  roof.add(new T.Points(geometry, points))
  root.add(roof)
  return (t, camera) => {
    points.uniforms.clock.value = t
    roof.visible = camera.position.y < 8.4
    roof.rotation.y = t * 0.004
  }
}
