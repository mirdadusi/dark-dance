import * as T from 'three'
import { forkedLightning } from './world/squall.js'
import { patina } from './patina.js'
import { escarpment } from './world/escarpment.js'
import { solarHour } from '../core/almanac.js'

// The sky is projected at infinity, so its angular size and the roundness of
// the eclipse survive portrait devices. Layers closer to the mage move in
// parallax. Mist covers the boundary of the streamed ground patch.
export function panorama(scene, key) {
  let ranges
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
        daylight: { value: 0 },
        eclipse: { value: 0 },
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
        uniform float ready, drift, daylight, eclipse;

        // A stereographic star field has no seam or singularity at the pole.
        // Jitter centres in world coordinates and widen to one pixel on mobile.
        float stars(vec2 cells, float cutoff, float footprint){
          vec2 index=floor(cells)+.5;
          float seed=textureLod(cloudNoise,index/256.,0.).b;
          vec2 axis=fract(vec2(seed*79.74,seed*43.87))-.5;
          vec2 distance=fract(cells)-.5-.64*axis;
          float radius=.038+.3*footprint;
          float power=smoothstep(cutoff,1.,seed);
          float spot=dot(distance,distance)/(radius*radius);
          return power*(.64*exp(-spot)+.026*exp(-.09*spot));
        }
        // The two horizon panels end near 56 degrees. Continue their
        // cloud ceiling with wind-sheared wisps and light on the north edge.
        vec3 ceiling(vec3 ray,vec2 plane,vec3 high,vec3 low,float footprint){
          vec2 pole=ray.xz/(1.+ray.y);
          vec3 sky=mix(vec3(.002,.006,.02),vec3(.012,.036,.069),daylight);
          sky*=1.+.88*(1.-ray.y);

          // Dust lanes in a fixed band across the sky, independent of wind.
          vec2 orbit=mat2(.8,.6,-.6,.8)*pole;
          vec2 dust=texture2D(cloudNoise,orbit*vec2(.78,1.43)).rg;
          float band=abs(orbit.y+.052+.078*(dust.x-.5));
          float veil=exp(-9.*band)*smoothstep(.31,.77,dust.x+.24*dust.y);
          float pin=stars(pole*233.,.966,233.*footprint)+.32*stars(pole*421.,.974,421.*footprint);
          sky+=(.12+.88*(1.-daylight))*(vec3(.77,.92,1.29)*pin*(.58+1.6*veil)
             +vec3(.029,.044,.067)*veil);

          vec2 wind=vec2(1.,.37)*drift;
          vec2 q=plane*.29-wind+.092*(high.rg-.5);
          vec2 plume=texture2D(cloudNoise,q).rg;
          vec2 curl=texture2D(cloudNoise,q*2.7+.036*plume-wind*.57).rg;
          vec2 thread=texture2D(cloudNoise,q*7.1+.05*curl-wind*1.7).rg;
          float mass=.49*low.r+.27*plume.r+.12*curl.r+.08*thread.r+.04*thread.g;
          float cloud=smoothstep(.382,.564,mass+front.x*.11);
          float offset=texture2D(cloudNoise,q+vec2(.009,-.029)).r;
          float rim=clamp(.19+1.8*(plume.r-offset)+.4*(curl.r-.5)+.37*(thread.r-.5),0.,1.);
          float edge=cloud*(1.-smoothstep(.45,.66,mass));
          float north=clamp(.45-.8*ray.z,.0,1.);
          vec3 grey=mix(vec3(.025,.035,.057),vec3(.085,.116,.153),daylight);
          vec3 copper=mix(vec3(.067,.098,.16),vec3(.43,.227,.166),north);
          vec3 color=grey*(.39+rim*.81);
          color+=copper*edge*(.23+1.14*rim)*(.26+.74*daylight);
          return mix(sky,color,cloud);
        }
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
          // Advect two layers of cloud with different wind speeds. Project
          // from a ray rather than scrolling a sheet over the camera.
          vec2 plane=ray.xz/(max(0.,ray.y)+.18);
          vec3 high=texture2D(cloudNoise,.082*plane-vec2(drift,.37*drift)).rgb;
          vec3 low=texture2D(cloudNoise,.207*plane-vec2(1.43*drift,.51*drift)).rgb;
          float cloud=.61*high.r+.22*low.r+.09*high.g+.08*low.g;
          float density=smoothstep(.15,.83,cloud);
          sky*=.84+.27*density;
          // Differentiate before branching so the horizon boundary is stable.
          vec2 footprint=fwidth(ray.xz/(1.+max(0.,ray.y)));
          if(h>.69) {
            float pixel=max(footprint.x,footprint.y);
            sky=mix(sky,ceiling(ray,plane,high,low,pixel),smoothstep(.69,.986,h));
          }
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
          // Only the lunar plateau observes this eclipse. The corona follows
          // the disc in the panoramic sky as the camera tilts through the zenith.
          if(eclipse>0.){
            vec2 disc=vec2((north-.145)/.167,(h-.37)/.146);
            float r=length(disc);
            float rayNoise=texture2D(cloudNoise,disc/(r+.01)*.51).g;
            float fringe=exp(-19.*abs(1.-r))+.14*exp(-2.8*abs(1.-r));
            float threads=exp(-3.2*max(0.,r-1.))*(.2+.65*rayNoise)*.42;
            vec3 dark=sky*vec3(.14,.28,.59)+vec3(.45,.72,1.08)*(fringe+threads);
            dark=mix(vec3(.001,.003,.009),dark,smoothstep(.957,1.,r));
            sky=mix(sky,dark,eclipse);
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
  // Draw behind all opaque terrain but before transparent rain and mist.
  sky.renderOrder = 999
  sky.visible = false
  scene.add(sky)
  const dayTint = new T.Color(0xfff8ec),
    moonTint = new T.Color(0x9fabcf),
    haze = new T.Color(0x324855),
    twilightMist = new T.Color(0x443b3c)
  const bloodMist = new T.Color(0x74303b)
  const rainMist = new T.Color(0x536879)
  const stormMist = new T.Color(0x364a5f)
  const snowMist = new T.Color(0x91aec2)
  const fogMist = new T.Color(0x647585)
  let loaded = false
  function update(camera, v, room, t, world, air) {
    sky.visible = v > 0.035 && room < 0
    if (sky.visible && !ranges) ranges = escarpment(scene, key)
    if (!sky.visible) ranges?.(false)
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
    u.eclipse.value = air.eclipse ?? 0
    u.daylight.value = daylight * (1 - u.eclipse.value)
    u.shade.value.copy(moonTint).lerp(dayTint, daylight)
    scene.fog.color.lerp(haze, v).lerp(twilightMist, v * twilight * 0.6)
    scene.fog.color
      .lerp(bloodMist, blood)
      .lerp(stormMist, storm * 0.93)
      .lerp(snowMist, snow * 0.86)
      .lerp(fogMist, fog * 0.79)
      .lerp(rainMist, rain * 0.71)
      .addScalar(flash * 0.11)
    if (u.eclipse.value > 0) scene.fog.color.lerp(moonTint, 0.047 * u.eclipse.value)
    scene.fog.near *= 1 - (0.62 * fog + 0.23 * storm + 0.32 * snow) * (0.18 + 0.82 * v)
    scene.fog.far *= 1 - (0.36 * fog + 0.17 * storm + 0.19 * snow) * (0.42 + 0.58 * v)
    if (!sky.visible) return
    u.mist.value.copy(scene.fog.color)
    ranges(true, cover + fog * 0.55, snow)
  }
  return { update, uniforms: u }
}
