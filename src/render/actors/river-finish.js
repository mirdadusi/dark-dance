import { Vector4 } from 'three'
import { MIRETH, mirethWidths } from '../../expeditions/mireth/mireth-plan.js'
import { SELKA, selkaWidths } from '../../expeditions/selka/selka-plan.js'

// World-space samples are evaluated after skinning. The portrait renderer
// shares these materials but its actors live at x=0, outside the valley.
// One uniform per frame, no additional textures or mesh variants.
const river = { value: new Vector4(SELKA, selkaWidths[0], -10, 0) }
export function riverLight(level, weather) {
  // Mireth's fog beads on armor and clothing. The walkways remain dry
  // underfoot, so the waterline stays disabled throughout the forest.
  if (weather?.spores != null) {
    river.value.set(MIRETH, mirethWidths[0], -10, 0.48 * weather.intensity)
    return
  }
  river.value.x = SELKA
  river.value.y = selkaWidths[0]
  river.value.z = level ?? -10
  river.value.w = level != null && ['rain', 'storm'].includes(weather?.kind) ? weather.intensity : 0
}

export function riverFinish(shader) {
  shader.uniforms.riverStage = river
  shader.vertexShader =
    'uniform vec4 riverStage; varying vec2 vDamp;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
 vec3 riverPos=(modelMatrix*vec4(transformed,1.)).xyz;
 vDamp=abs(riverPos.x-riverStage.x)<riverStage.y ? vec2(riverStage.z-riverPos.y,riverStage.w) : vec2(-10.,0.);`,
    )
  shader.fragmentShader = 'varying vec2 vDamp;\n' + shader.fragmentShader
}

// Use the same weave gradients for water beads, threads and pitted steel.
// A wet hem absorbs light above a soft, irregular edge. Exposed surfaces
// catch highlights from actual scene lights instead of a fixed sky color.
export const wetClothes = `
 if (vDamp.x>-.23 || vDamp.y>0.) {
   float materialBody = min(1.,cloth+hide+hair+guard+pelt);
   float hem = smoothstep(-.16,.007,vDamp.x+fibers.x*.077+hammer.r*.099);
   float wetness = max(hem,vDamp.y*.67);
   float bead = smoothstep(.074,.21,grain.b+.5*fibers.r);
   float coat = clamp(wetness*(.3+.38*materialBody+.49*metal+.21*skin+.37*bead),0.,1.);
   diffuseColor.rgb *= 1.-wetness*(materialBody*.36+metal*.084+skin*.055);
   diffuseColor.rgb *= mix(vec3(1.),vec3(.69,.86,.89),smoothstep(.0,.47,vDamp.x));
   roughnessFactor = mix(roughnessFactor,.16+.1*materialBody,coat);
   heightMM += coat*bead*.24;
 }
`

// A dark iris rim and the contact shadow under the top lid stay anchored
// to the eye instead of sliding across it as the character turns.
export const eyeFilm = `
 if(iris>.5 && vPattern.x>=0.){
   float radius=vPattern.y;
   float irisRim=smoothstep(.72,.975,radius);
   float pigmentBand=exp(-89.*(radius-.54)*(radius-.54));
   // Fibres branch away from the pupillary border, with darker
   // pockets where they meet. Filter subpixel filaments in motion.
   float theta=6.283185*vPattern.x;
   float arc=radius-.53+.046*sin(theta*13.)+.031*cos(theta*17.+radius);
   float thread=theta*53.+sin(theta*19.)*.76+6.*arc;
   float filaments=sin(thread)*cos(theta*8.+12.*arc);
   float fissure=exp(-174.*arc*arc)*smoothstep(.15,.83,cos(theta*23.-radius*2.35));
   float detail=1.-smoothstep(.00037,.00197,length(fwidth(vBind)));
   diffuseColor.rgb *= (1.-.46*irisRim)*(1.+pigmentBand*.14+
     detail*(.31*filaments-.41*fissure+.085*sin(arc*76.+sin(theta*14.))));
   // Thin blue-grey limbal tissue, graded into the moist cornea.
   diffuseColor.rgb += vec3(.005,.007,.011)*irisRim;

 }
`
