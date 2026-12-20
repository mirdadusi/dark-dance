import * as T from 'three'
import { forkedLightning } from './squall.js'
import { patina } from './patina.js'
import { solarHour } from './almanac.js'

// The sky is projected at infinity, so its angular size and the roundness of
// the eclipse survive portrait devices. Layers closer to the mage move in
// parallax. Mist covers the boundary of the streamed ground patch.
export function panorama(scene) {
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      uniforms: {
        horizon: { value: null },
        mist: { value: new T.Color() },
        shade: { value: new T.Color() },
        crop: { value: new T.Vector2() },
        meridian: { value: null },
        orientation: { value: new T.Matrix3() },
        ready: { value: 0 },
        cloudNoise: { value: patina() },
        flashMap: { value: forkedLightning() },
        front: { value: new T.Vector4() },
        electric: { value: new T.Vector2() },
        drift: { value: 0 },
      },
      vertexShader: `
        varying vec2 uvSky;
        void main() {
          uvSky=uv;
          gl_Position=vec4(position.xy,1.,1.);
        }
      `,
      fragmentShader: `
        varying vec2 uvSky;
        uniform sampler2D horizon, meridian;
        uniform vec3 mist, shade;
        uniform vec2 crop;
        uniform mat3 orientation;
        uniform sampler2D cloudNoise, flashMap;
        uniform vec4 front;
        uniform vec2 electric;
        uniform float ready, drift;
        void main() {
          // Reconstruct a ray at infinity, without the camera translation.
          // The two arcs overlap around both eastern and western ridges.
          vec3 ray=normalize(orientation*vec3((uvSky*2.-1.)*crop,-1.));
          float north=atan(ray.x,-ray.z);
          float south=atan(-ray.x,ray.z);
          float h=.13+asin(clamp(ray.y,-1.,1.))/1.13;
          vec3 a=texture2D(horizon,vec2(.5+north/3.39,h)).rgb;
          vec3 b=texture2D(meridian,vec2(.5+south/3.39,h)).rgb;
          vec3 sky=mix(a,b,smoothstep(1.452,1.691,abs(north)));
          sky=mix(sky,vec3(.007,.015,.029),smoothstep(.88,1.,h));
          // Advect two layers of cloud with different wind speeds. Project
          // from a ray rather than scrolling a sheet over the camera.
          vec2 plane=ray.xz/(max(0.,ray.y)+.18);
          vec3 high=texture2D(cloudNoise,.082*plane-vec2(drift,.37*drift)).rgb;
          vec3 low=texture2D(cloudNoise,.207*plane-vec2(1.43*drift,.51*drift)).rgb;
          float cloud=.61*high.r+.22*low.r+.09*high.g+.08*low.g;
          float density=smoothstep(.15,.83,cloud);
          sky*=.84+.27*density;
          // Blood moon. The maria and crater flecks follow the curved limb
          // of the eclipse in the northern panorama.
          if(front.z>0.){
            vec2 lunar=vec2((north-.145)/.167,(h-.37)/.146);
            float r=length(lunar);
            float luma=dot(sky,vec3(.39,.49,.12));
            vec3 red=vec3(1.84,.22,.11)*luma+vec3(.041,.003,.009)*density;
            vec3 crater=texture2D(cloudNoise,lunar*(.26+.09*r*r)).rgb;
            float relief=.61*crater.r+.33*crater.g+.06*crater.b;
            float lava=smoothstep(.25,.68,relief)*.79+.14;
            float limb=.94-.57*min(r*r,1.);
            vec3 disc=vec3(1.05,.112,.049)*lava*limb;
            red=mix(red,disc,1.-smoothstep(.88,1.,r));
            red+=vec3(.79,.055,.014)*exp(-9.*abs(1.-r));
            red*=.63+.71*density;
            sky=mix(sky,red,front.z);
          }
          if(front.x>0.){
            float diffuse=dot(sky,vec3(.51,.36,.13));
            vec3 clouds=mix(vec3(.016,.029,.054),vec3(.131,.177,.212),density);
            clouds*=1.-.52*front.y;
            clouds+=vec3(.32,.44,.67)*diffuse;
            clouds=mix(clouds,mist,(1.-smoothstep(.18,.47,h))*.79);
            sky=mix(sky,clouds,front.x);
          }
          if(electric.x>.002){
            vec2 bolt=vec2((north-electric.y)*1.36+.5,(h-.095)*1.89);
            float stroke=texture2D(flashMap,clamp(bolt,0.,1.)).a;
            stroke*=smoothstep(.0,.21,bolt.y)*(1.-smoothstep(.69,1.,bolt.y));
            float arc=exp(-3.2*length(bolt-vec2(.5,.71)));
            sky+=vec3(.55,.78,1.)*electric.x*(3.4*stroke+1.29*arc*density+.14*high.r);
          }
          sky=mix(sky,mist,front.w*(1.-smoothstep(.16,.71,h)*.69));
          gl_FragColor=vec4(mix(mist,sky*shade,
            ready*smoothstep(-.012,.21,h)),1.);
          #include <colorspace_fragment>
        }
      `,
    }),
  )
  const u = sky.material.uniforms
  sky.frustumCulled = false
  sky.renderOrder = -20
  sky.visible = false
  scene.add(sky)
  const dayTint = new T.Color(0xfff8ec),
    moonTint = new T.Color(0x9fabcf),
    haze = new T.Color(0x324855),
    twilightMist = new T.Color(0x443b3c)
  const ravens = flock()
  scene.add(ravens)
  const bloodMist = new T.Color(0x74303b)
  const rainMist = new T.Color(0x536879)
  const stormMist = new T.Color(0x364a5f)
  const snowMist = new T.Color(0x91aec2)
  const fogMist = new T.Color(0x647585)
  let loaded = false
  return (camera, v, room, t, world, air) => {
    sky.visible = ravens.visible = v > 0.035 && room < 0
    if (room >= 0) return
    const { kind, intensity, flash } = air
    const blood = kind === 'blood' ? intensity : 0
    const storm = kind === 'storm' ? intensity : 0
    const snow = kind === 'snow' ? intensity : 0
    const rain = kind === 'rain' ? intensity : 0
    const fog = kind === 'fog' ? intensity : 0
    const cover = storm + 0.71 * rain + 0.69 * snow + 0.39 * fog
    u.front.value.set(cover, storm, blood, 0.75 * fog + 0.57 * snow)
    const phase = Math.floor((world.time + 3) / 13)
    u.electric.value.set(flash, (phase % 2 === 0 ? -0.27 : 0.43) + 0.055 * Math.sin(phase * 1.59))
    u.drift.value = t * 0.004
    if (!loaded && sky.visible) {
      loaded = true
      const loader = new T.TextureLoader()
      for (const id of ['horizon', 'meridian']) {
        loader.load('./assets/' + id + '.webp', (image) => {
          image.colorSpace = T.SRGBColorSpace
          u[id].value = image
          if (u.horizon.value && u.meridian.value) u.ready.value = 1
        })
      }
    }
    const elevation = Math.sin(((solarHour(world) - 6) * Math.PI) / 12)
    const daylight = T.MathUtils.smoothstep(elevation, -0.5, 0.28)
    const twilight = 1 - T.MathUtils.smoothstep(Math.abs(elevation), 0.1, 0.65)
    const scale = Math.tan((camera.fov * Math.PI) / 360)
    u.crop.value.set(scale * camera.aspect, scale)
    u.orientation.value.setFromMatrix4(camera.matrixWorld)
    u.shade.value.copy(moonTint).lerp(dayTint, daylight)
    scene.fog.color.lerp(haze, v).lerp(twilightMist, v * twilight * 0.6)
    scene.fog.color
      .lerp(bloodMist, blood)
      .lerp(stormMist, storm * 0.93)
      .lerp(snowMist, snow * 0.86)
      .lerp(fogMist, fog * 0.79)
      .lerp(rainMist, rain * 0.71)
      .addScalar(flash * 0.11)
    scene.fog.near *= 1 - (0.62 * fog + 0.23 * storm + 0.32 * snow) * (0.18 + 0.82 * v)
    scene.fog.far *= 1 - (0.36 * fog + 0.17 * storm + 0.19 * snow) * (0.42 + 0.58 * v)
    if (!sky.visible) return
    u.mist.value.copy(scene.fog.color)
    ravens.position.copy(camera.position)
    ravens.position.x *= 0.97
    ravens.position.z -= 42
    ravens.material.uniforms.time.value = t
    ravens.visible = v > 0.93 && cover < 0.57
  }
}

// A flock crossing the ridge line. The outer flight feathers lag the
// shoulders on each downstroke. All birds share a single draw.
function flock() {
  const geometry = new T.BufferGeometry()
  const positions = [],
    centers = [],
    indices = []
  for (let bird = 0; bird < 13; bird++) {
    for (const sign of [-1, 1]) {
      const first = positions.length / 3
      for (const [x, y, z] of [
        [0, 0, -0.23],
        [0, 0, 0.28],
        [0.2, 0.06, -0.12],
        [0.21, 0.05, 0.085],
        [0.54, 0.01, 0.16],
      ]) {
        positions.push(sign * x, y, z)
        centers.push(3.21 * bird - 20, 1.7 * Math.sin(1.72 * bird) + 2.5 * Math.cos(bird * 3.47), bird)
      }
      indices.push(
        first,
        first + 1,
        first + 2,
        first + 1,
        first + 3,
        first + 2,
        first + 2,
        first + 3,
        first + 4,
      )
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('center', new T.Float32BufferAttribute(centers, 3))
  geometry.setIndex(indices)
  const birds = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { time: { value: 0 } },
      vertexShader: `
      attribute vec3 center;
      uniform float time;
      void main() {
        vec3 p=position;
        float phase = time*(7.+cos(center.z))+center.z*20.;
        float flap=sin(phase-abs(p.x)*2.1)*(.48+.42*sin(time+center.z));
        p.y+=abs(p.x)*flap;
        p.x*=1.-.33*flap*flap;
        p+=vec3(center.x+11.*sin(time*.104),center.y+10.+sin(center.z+time*.29),center.z*.31);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }
    `,
      fragmentShader: 'void main(){gl_FragColor=vec4(.076,.073,.089,1.);}',
    }),
  )
  birds.frustumCulled = birds.visible = false
  return birds
}
