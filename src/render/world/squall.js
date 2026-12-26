import * as T from 'three'
import { stream } from '../../world/grove.js'
import { weatherAmount } from '../../world/climate.js'
import { weatherQuality } from '../frame-budget.js'

// Draw a stable prefix of the same world-space seeds when the tier changes.
// The weather clock, cloud cover, visibility and encounter warnings stay intact.
const full = { density: 1, flash: 1, wisps: 15, motes: 480, singleCloudProbe: false }
const balanced = { ...full, density: 0.71 }
const desktopLow = { ...full, density: 0.39 }
const light = { density: 0.15, flash: 0.2, wisps: 5, motes: 144, singleCloudProbe: true }
const minimal = { density: 0, flash: 0, wisps: 0, motes: 0, singleCloudProbe: true }

export function weatherEffects(settings) {
  const tier = weatherQuality(settings)
  if (tier === 'minimal') return minimal
  if (tier === 'light') return light
  if (settings.weather === 'full') return full
  return settings.quality < 1 ? desktopLow : settings.quality === 1 ? balanced : full
}

// Every drop has a fixed world-space seed. Wrap the volume around the player,
// so running across a storm or turning the camera never drags the rain along.
export function precipitation(scene) {
  const capacity = 5200
  const random = stream(720317)
  const seeds = Float32Array.from({ length: capacity * 4 }, random)
  const geometry = new T.InstancedBufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3))
  geometry.setAttribute('drop', new T.InstancedBufferAttribute(seeds, 4))
  geometry.setIndex([0, 1, 2, 2, 1, 3])
  const uniforms = {
    eye: { value: new T.Vector3() },
    strength: { value: 0 },
    snow: { value: 0 },
    ash: { value: 0 },
    force: { value: 0 },
    clock: { value: 0 },
    pixelWidth: { value: 0 },
  }
  const flakes = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      transparent: true,
      vertexShader: `
      attribute vec4 drop;
      uniform vec3 eye;
      uniform float strength, snow, ash, force, clock, pixelWidth;
      varying vec2 uvDrop;
      varying vec4 colour;
      void main(){
        // A stable ordering trades rain for flakes in one instanced draw.
        // Fade at the handoff so no visible drop jumps to a new trajectory.
        float edge=snow*1.08-.04-fract(float(gl_InstanceID)*.61803399);
        float flake=step(0.,edge);
        float dust=flake+ash;
        float phase=clock*(1.1 + drop.z*.41)+drop.w*325.;
        vec2 drift=vec2(1.63,.69)+vec2(2.6,.6)*force*(1.-flake);
        float speed=mix(13.7+5.6*drop.w,1.14+drop.w*1.1,dust);
        vec3 motion=vec3(drift.x, mix(-speed,.39+drop.w,ash), drift.y);
        vec3 size=vec3(34.,17.,34.);
        vec3 p=drop.xyz * size + clock*motion;
        p.xz+=dust*vec2(sin(phase), cos(phase*.93))*.45;
        vec3 d=mod(p-eye+size*.5,size)-size*.5;
        p=eye+d;
        vec4 v=viewMatrix * vec4(p,1.);
        float z=-v.z;
        float fade=smoothstep(.57,2.25,z)*(1.-smoothstep(11.,17.,length(d.xz)));
        fade*=1.-smoothstep(7.,8.5,abs(d.y));
        vec2 slope=(mat3(viewMatrix)*motion).xy;
        vec2 along=mix(normalize(slope+vec2(.0001)),vec2(0.,1.),dust);
        vec2 across=vec2(along.y,-along.x);
        float radius=mix(.005,.016+.031*drop.w,flake);
        float width=max(z*pixelWidth,radius);
        float lengthwise=mix(.12+.14*drop.z,width,dust);
        v.xy+=position.x*width*across+position.y*lengthwise*along;
        gl_Position=projectionMatrix*v;
        uvDrop=position.xy;
        float opacity = mix(.36,.86,dust) * (.49+.51*drop.x);
        vec3 shade=mix(vec3(.54,.72,.92), vec3(.79,.88,1.),flake);
        shade=mix(shade, vec3(1.,.115,.025)*(1.+sin(phase)),ash);
        colour=vec4(shade,opacity*fade*strength*smoothstep(0.,.04,abs(edge)));
      }`,
      fragmentShader: `
      varying vec2 uvDrop;
      varying vec4 colour;
      void main() {
        float cover=max(0.,1.-dot(uvDrop,uvDrop));
        gl_FragColor=vec4(colour.rgb,colour.a*cover*cover);
        #include <colorspace_fragment>
      }`,
    }),
  )
  flakes.frustumCulled = false
  flakes.renderOrder = 5
  flakes.visible = false
  scene.add(flakes)
  return (x, z, t, ground, air, quality, effects) => {
    const rain = weatherAmount(air, 'rain'), storm = weatherAmount(air, 'storm')
    const snow = weatherAmount(air, 'snow'), blood = weatherAmount(air, 'blood')
    const intensity = rain + storm + snow + blood
    flakes.visible = effects.density > 0 && intensity > .004
    if (!flakes.visible) {
      geometry.instanceCount = 0
      return
    }
    const mass = 4000 * rain + capacity * storm + 4370 * snow + 670 * blood
    geometry.instanceCount = Math.floor(Math.round(mass / intensity) * effects.density)
    uniforms.eye.value.set(x, ground + 5, z)
    uniforms.clock.value = t
    uniforms.strength.value = intensity - rain * .17 + (air.flash ?? 0) * effects.flash * .21
    uniforms.snow.value = 4370 * snow / mass
    uniforms.ash.value = Number(blood > 0)
    uniforms.force.value = Number(storm > 0)
    uniforms.pixelWidth.value = 1.09 / (innerHeight * Math.min(devicePixelRatio, quality))
  }
}

// A repeating, forked discharge in angular coordinates. One texture for the
// narrow leader, halo and secondary channels, drawn only during a strike.
export function forkedLightning() {
  const canvas = document.createElement('canvas')
  const n = 512
  canvas.width = canvas.height = n
  const ctx = canvas.getContext('2d')
  const rand = stream(97142)
  ctx.strokeStyle = '#fff'
  ctx.lineCap = ctx.lineJoin = 'round'
  function leader(x, y, end, dx, power) {
    const path = new Path2D()
    path.moveTo(x, y)
    let slope = dx
    while (y < end) {
      const step = 1 + rand() * 5.6
      slope = 0.82 * slope + 0.18 * dx + (rand() - 0.5) * 0.49
      y += step
      x += slope * step + 6.1 * (rand() - 0.5)
      path.lineTo(x, y)
      if (power > 0.31 && rand() < 0.067) {
        const side = rand() < 0.5 ? -1 : 1
        leader(x, y, y + (end - y) * (0.11 + 0.42 * rand()), side * (0.44 + rand() * 0.83), power * 0.47)
      }
    }
    for (const [width, opacity] of [
      [22, 0.07],
      [9, 0.17],
      [4, 0.34],
      [1.7, 1],
    ]) {
      ctx.globalAlpha = opacity * power
      ctx.lineWidth = width * Math.sqrt(power)
      ctx.stroke(path)
    }
  }
  leader(n * 0.55, 0, n, -0.07, 1)
  return new T.CanvasTexture(canvas)
}
