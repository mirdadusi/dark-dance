import { cloudGLSL } from '../sky-clouds.js'

// Project the wave's reflected ray through the same moving cloud deck as
// the sky. All materials borrow the live uniforms. No panorama sampler,
// extra camera or frame-sized reflection buffer is needed.
export function reflectSky(shader, sky) {
  Object.assign(shader.uniforms, {
    cloudNoise: sky.cloudNoise,
    front: sky.front,
    drift: sky.drift,
    waterLight: sky.lightDir,
    waterDirect: sky.direct,
    waterDay: sky.daylight,
    waterMist: sky.mist,
    waterEclipse: sky.eclipse,
  })
  shader.fragmentShader = waterGLSL + shader.fragmentShader
}

const waterGLSL = `
uniform sampler2D cloudNoise;
uniform vec4 front;
uniform float waterDay, waterDirect, waterEclipse;
uniform vec3 waterLight, waterMist;
${cloudGLSL}
vec3 skyOnWater(vec3 ray) {
  float h=clamp(ray.y,0.,1.);
  float cover=cloudMass(ray);
  float daylight=waterDay;
  vec3 air=mix(vec3(.006,.018,.052),vec3(.076,.224,.436),daylight);
  vec3 cloud=mix(vec3(.043,.061,.099),vec3(.50,.57,.66),daylight);
  vec3 reflected=mix(air,cloud*(1.-.77*front.x),cover);
  reflected=mix(reflected,vec3(.32,.021,.015)*(.3+cover),front.z);
  // The key carries the cloud and eclipse attenuation. Keep its narrow
  // specular highlight in Three's lighting pass so bridges cast shadows.
  float alignment=clamp(dot(waterLight,ray),0.,1.);
  float low=1.-smoothstep(.0,.45,waterLight.y);
  vec3 tint=mix(vec3(.5,.71,1.),mix(vec3(1.,.96,.79),vec3(1.,.47,.17),low),waterDay);
  tint=mix(tint,vec3(1.,.08,.018),front.z);
  reflected+=waterDirect*tint*(.08*pow(alignment,9.)+.36*pow(alignment,89.));
  if(waterEclipse>0.){
    float limb=abs(length(ray-waterLight)-.066);
    reflected+=vec3(.46,.61,.89)*waterEclipse*exp(-155.*limb)*(1.-cover);
  }
  return mix(waterMist,reflected,smoothstep(.0,.32,h)*(1.-.65*front.w));
}
`
