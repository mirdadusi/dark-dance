import { ShaderChunk } from 'three'
import { riverFinish, wetClothes, eyeFilm } from './river-finish.js'
import { attachVisages, pigments } from './visages.js'
import { dermis } from './dermis.js'

// Suit pads its three influences to Three's vec4 layout. Only this
// material can omit the fourth palette fetch. If the shader chunk changes
// shape, the stock lookup still works and the shader contract test fails.
export const actorSkinBase = ShaderChunk.skinbase_vertex.replace('getBoneMatrix( skinIndex.w )', 'mat4( 0.0 )')

// The same mesh carries all materials. Surface xy encodes the metal mix and
// finish, zw is an oblique projection of bind space. Details travel with the
// bones and use ordinary trilinear filtering down to the distant crowd LOD.
export function finishShader(shader, heroFill = false) {
  shader.vertexShader = shader.vertexShader.replace('#include <skinbase_vertex>', actorSkinBase)
  riverFinish(shader)
  attachVisages(shader.uniforms)
  shader.uniforms.dermis = { value: dermis() }
  shader.uniforms.heroFill = { value: heroFill ? 1 : 0 }
  shader.vertexShader =
    'attribute float shelter; varying float vShelter;\n' +
    'attribute vec4 finish; varying vec4 vSurface; varying vec2 vPattern; varying vec3 vBind;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vShelter = shelter;
      vBind = position;
      vPattern = finish.zw;
      vSurface = vec4(finish.xy,position.xy+position.z*vec2(.49,-.74));`,
    )
  shader.fragmentShader =
    `uniform sampler2D weave, crest, dermis, pigment, moonPigment, copperPigment;
    uniform vec3 orderDye, orderLight;
    uniform float enlisted, heroFill;
    varying float vShelter;
    varying vec2 vPattern;
    varying vec4 vSurface;
    varying vec3 vBind;
    ` +
    shader.fragmentShader
      .replace('#include <metalnessmap_fragment>', materials)
      .replace('#include <emissivemap_fragment>', relief)
      .replace('#include <aomap_fragment>', bounce)
}

const materials = `
  #include <metalnessmap_fragment>
  vec2 uvRest = vSurface.zw;
  vec4 patina = texture2D(weave,uvRest*.93);
  vec3 fibers = patina.rgb - .5;
  float code = vSurface.y;
  float cloth = (1.-step(.03,vSurface.x)) * (1.-step(.02,abs(code)));
  float metal = smoothstep(.16,.44,vSurface.x);
  float hide = 1.-step(.4,abs(code+1.));
  float skin = 1.-step(.4,abs(code+2.));
  float lock = 1.-step(.4,abs(code+8.));
  float hair = 1.-step(.4,abs(code+3.))+lock;
  float bone = 1.-step(.4,abs(code+4.));
  float wet = 1.-step(.6,abs(code+5.5));
  float lips = 1.-step(.4,abs(code+7.));
  float jewels = smoothstep(.22,.96,code);
  float nacre = 1.-step(.4,abs(code+9.));
  vec3 herald = vec3(0.);
  if(code>.9){
    diffuseColor.rgb=mix(diffuseColor.rgb,orderLight*(.38+max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)*.67),enlisted);
  }
  if(cloth>.5){
    float tint = max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b);
    diffuseColor.rgb=mix(diffuseColor.rgb,orderDye*clamp(tint*8.6,.15,1.52),enlisted*.96);
    if(vPattern.x>=0.){
      herald=texture2D(crest,vec2(1.-vPattern.x,vPattern.y)).rgb;
      metal=max(metal,herald.r*.79);
      diffuseColor.rgb*=1.+herald.b*.59;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.81,.51,.19)*(.43+.62*tint),herald.r);
      diffuseColor.rgb=mix(diffuseColor.rgb,orderLight*.91,herald.g);
    }
  }

  // Woven twill, burnished leather, etched metal. Avoid a camera-facing
  // grid on curved surfaces by rotating the fine pattern off the base grain.
  vec2 weaveUV = mat2(.87,-.49,.49,.87)*uvRest;
  vec4 detail = texture2D(weave,weaveUV*3.86);
  vec3 grain = detail.rgb-.5;
  float thread = herald.r;
  // Bound fragments keep the same hammer impressions and tarnish as
  // their plates bend. Worn scratch edges brighten next to darker pits.
  vec3 hammer = texture2D(weave, weaveUV*.39).rgb-.5;
  float oxide = metal*smoothstep(.15,.43,hammer.x+grain.x*.41);
  float etch = max(0.,.78-patina.a)*(.73+.59*grain.x)*metal;
  // Distinct directions of abrasion around a hammered plate. In bright
  // light the cut edges reflect while the groove stays dark with oxide.
  vec2 fileUV = mat2(.28,.96,-.96,.28) * uvRest + hammer.rb*.019;
  vec4 satin = texture2D(weave, fileUV*vec2(.81,3.98));
  float scrape = max(0.,.89-satin.a)*metal;
  float striation = (satin.b-.5)*metal;
  float bloom = smoothstep(.075,.31,hammer.r+.58*fibers.r)*metal;
  diffuseColor.rgb *= 1.+.45*striation-.62*scrape;
  diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.125,.075,.039),bloom*.39);
  float warp = cloth*(.54*detail.b+.46*detail.g-.5);

  // The rolled ends of plates get polished by rubbing. A dark groove of
  // verdigris survives just inside each lip. Filter out subpixel rings.
  float seam = min(vPattern.y,1.-vPattern.y);
  vec2 patternFootprint = fwidth(vPattern);
  float aa = patternFootprint.y;
  float forged = step(0.,vPattern.x)*(1.-step(.01,abs(code)))*metal;
  float roll = forged*(1.-smoothstep(.007,.068,aa));
  float cut = roll*(1.-smoothstep(.002,.012+aa,abs(seam-.065)));
  float bright = roll*(1.-smoothstep(.012,.065+aa,seam+.033*fibers.r));
  vec3 tarnish = mix(vec3(.036,.054,.072),vec3(.039,.108,.096),
                     smoothstep(.028,.22,diffuseColor.r-diffuseColor.b));
  diffuseColor.rgb = mix(diffuseColor.rgb,tarnish,cut*(.58+.45*hammer.r));
  diffuseColor.rgb += bright*(vec3(.085,.074,.059)+diffuseColor.rgb*.24);
  oxide *= 1.-bright*.87;
  // Fine broken strokes from polishing across a curved plate. Follow
  // its local coordinates and average them out as it recedes.
  float tool = 0.;
  if (forged>.5 && aa<.019) {
    float bands=vPattern.y*132.+fibers.y*1.7+.61*sin(vPattern.x*7.7);
    tool=(.59*sin(bands)+.41*cos(bands*1.8+grain.x))*roll*(1.-smoothstep(.003,.019,aa));
    diffuseColor.rgb *= 1.+.096*tool;
  }

  // Short underfur follows the flanks, guard hairs follow the longer
  // curved strips. Both move with the skin. Chain mail has its own code.
  float pelt=1.-step(.2,abs(code+11.));
  float guard=1.-step(.2,abs(code+12.));
  float tufts=0.;
  if(pelt>.5) {
    vec2 furUV=vec2(vBind.y+.054*cos(2.4*vBind.z)+.129*abs(vBind.x),vBind.z+.58*vBind.x);
    vec3 coat=texture2D(weave,furUV*vec2(4.7,.25)+hammer.xy*.03).rgb-.5;
    tufts=coat.x+.47*coat.z+.54*hammer.x+.3*grain.x;
    float dorsal=smoothstep(.86,1.39,vBind.y+.25*hammer.x);
    // Layer short directional fibres over the broad body pigmentation.
    float peltLine=furUV.x*470.+.6*grain.g+sin(vBind.z*22.);
    float comb=cos(peltLine)*sin(peltLine*1.77+grain.x)
      *(1.-smoothstep(.54,2.1,fwidth(peltLine)));
    tufts+=.071*comb;
    diffuseColor.rgb*=max(.11,1.+2.34*tufts+.65*dorsal+.38*fibers.r);
    diffuseColor.rgb+=vec3(.113,.14,.17)*dorsal*smoothstep(.06,.27,tufts);
  }
  if(guard>.5){
    float strand = vPattern.x+.019*sin(7.*vPattern.y+vBind.x*31.);
    vec3 flock=texture2D(weave,vec2(.31*strand,.017*vPattern.y)+.17*vBind.xz).rgb-.5;
    tufts=1.38*flock.x+.59*flock.z+.24*grain.x;
    float fringe=.53*vPattern.y+.94*abs(vPattern.x-.5);
    // Tint the fringe without alpha testing the shared opaque material.
    float split=smoothstep(.57,.89,fringe-1.16*flock.x-.36*flock.z);
    diffuseColor.rgb*=max(.11,1.+2.78*tufts+.34*vPattern.y-.39*split);
  }
  float nick = (1.-patina.a)*metal;
  float pits = max(0.,-.12-fibers.x)*metal;
  float wear = (1.-detail.a)*metal;
  float ridge = grain.z*.64+grain.y*.49;
  float bruise = smoothstep(.12,.32,fibers.x);
  float lustre = clamp(max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b),0.,1.);
  diffuseColor.rgb *= 1. + cloth*(.24*ridge+.35*fibers.z+.82*fibers.x)
    + hide*(.54*grain.x+.3*grain.y+.96*fibers.x-.39*bruise)
    + bone*(.28*grain.x-.62*bruise)
    + metal*(.57*fibers.x+.26*grain.y-.36*bruise-.65*pits)+.39*warp;
  diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.111,.045,.02),oxide*.62);
  diffuseColor.rgb *= 1.-.52*etch;
  diffuseColor.rgb += hide*vec3(.075,.039,.025)*max(0.,.54-patina.a)
    + (nick+.53*wear)*vec3(.16,.138,.11);
  metalnessFactor = clamp(.05*hide + metal*(.78+.14*lustre-.34*bruise-.17*nick-.62*pits),0.,.94);
  roughnessFactor = .88-.29*hide-.22*bone-.49*jewels;
  roughnessFactor = mix(roughnessFactor, .44-.18*lustre+.19*bruise+.37*pits+.19*nick+.1*wear,metal);
  roughnessFactor+=.043*tool+.18*cut-.13*bright-pelt*(.36+.51*tufts)-guard*(.18+.41*tufts);
  roughnessFactor += .22*fibers.x+.14*grain.x+.19*oxide+.086*etch+.2*scrape+.12*striation+.12*bloom;

  // Two overlapping rows of flattened rings with alternating cant.
  // Fade the actual relief into brushed steel below a pixel per link.
  float mail = 0.;
  if (abs(code+10.)<.2) {
    vec2 weaveSize=vec2(23.,31.);
    vec2 st=vPattern*weaveSize;
    float visibility=1.-smoothstep(.15,.55,length(fwidth(st)));
    vec2 a=fract(st)-.5;
    vec2 b=fract(st+.5)-.5;
    a.x+=.225*a.y;
    b.x-=.225*b.y;
    float gap=min(abs(length(a*vec2(1.,.712))-.329),abs(length(b*vec2(1.,.712))-.329));
    float link=1.-smoothstep(.045,.103,gap);
    mail=visibility*(link-.55);
    diffuseColor.rgb*=1.+mail*1.35;
    roughnessFactor-=mail*.27;
    metalnessFactor=clamp(.65+mail*.64,.09,.96);
  }

  // Fossil bone. Broad stains sit under a broken layer of pale cortex.
  // Local warping splits some old cracks into short, dark branches.
  float boneCracks = 0.;
  float flake = 0.;
  if(bone>.5 && !(abs(vBind.x)<.036 && abs(vBind.y-1.89)<.013 && vBind.z>.14)){
    vec2 weatherUV = weaveUV*1.72 + .013*vec2(fibers.x,hammer.x);
    vec4 relic = texture2D(weave,weatherUV);
    float weather = smoothstep(.44,.67,relic.r+fibers.x*.36);
    flake = smoothstep(.47,.52,relic.b+.37*grain.x)*weather;
    boneCracks = clamp(1.2*(1.-relic.a)+.69*(1.-patina.a),0.,1.);
    diffuseColor.rgb *= mix(vec3(1.09,1.05,1.),vec3(.69,.53,.39),weather);
    diffuseColor.rgb *= 1.-.34*flake-.52*boneCracks;
    roughnessFactor += .18*weather;
  }

  // Directional filament highlights along the curve of each lock.
  float along = vPattern.x * (50.+19.*lock) + .68*sin(vPattern.y*17.)+.211*grain.y;
  float strandWidth = fwidth(along);
  float hairAA = 1.-smoothstep(.2,2.4,strandWidth);
  float hairLine=0.;
  if(hair>.5){
    // Higher harmonics alias sooner than the underlying lock. Fade
    // them at their own pixel limit while retaining the broad highlight.
    if(hairAA>0.){
      float fine = 1.-smoothstep(.41,1.18,strandWidth);
      hairLine=(.46*sin(along)+fine*(.37*cos(along*2.35)+.17*cos(along*3.2-vPattern.y*6.)))*hairAA;
    }
    diffuseColor.rgb*=max(.05,1.+.84*hairLine+.44*grain.x+.22*grain.y+.84*lock*fibers.x);
    roughnessFactor=.744-.096*hairLine+.131*grain.x+.039*lock;
  }

  // The angular coordinate moves with the pupils. Darken under the
  // eyelid without baking a catchlight into the iris.
  float iris = 1.-step(.3,abs(code+6.));
  if(iris>.5 && vPattern.x>=0.){
    float angle = vPattern.x*6.283185;
    float radial = vPattern.y;
    float stria = 0.;
    if(patternFootprint.x<.014){
      float resolved=1.-smoothstep(.005,.014,patternFootprint.x);
      stria=(sin(27.*angle+2.*radial)*.25+cos(43.*angle+1.6*radial)*.14)*resolved;
    }
    diffuseColor.rgb*=max(.05,1.+stria-.47*radial*max(0.,cos(angle)));
  }
  ${eyeFilm}
  // Localised capillary colour, sun spots and specular variation across
  // the nose and cheekbones. No facial masks are projected down the neck.
  float pores = .0;
  float oilFilm = 0.;
  float tissue = 0.;
  float skinDepth = .0;
  if(skin+lips>.5){
    vec2 printUV = vBind.xy + vec2(.23,-.27)*vBind.z;
    vec3 speckle = texture2D(weave,printUV*7.26).rgb-.5;
    pores = .57*speckle.x+.31*speckle.y+.18*grain.x;
    float oil = 0.;
    if(abs(code+2.14)<.02){
      float cheek = 1.-smoothstep(.013,.068,abs(vBind.y-1.947));
      float nose = 1.-smoothstep(.015,.05,abs(vBind.x));
      float front = smoothstep(.055,.13,vBind.z);
      // Separate forehead, nose and lips from the drier cheek, keeping
      // the oil film and its broad highlight in unstretched bind space.
      float browBand=1.-smoothstep(.007,.042,abs(vBind.y-2.036));
      float nasalBand=1.-smoothstep(.018,.051,abs(vBind.y-1.955));
      oil=front*(.44*nose*nasalBand+.21*browBand+.29*cheek*(1.-nose));
      oilFilm=oil*(.67+.34*grain.r+.31*fibers.r);
      tissue=front*cheek*(1.-nose);
      vec2 faceUV = vec2(vBind.x*2.83+.5,(vBind.y-1.771)*2.34);
      vec4 micro = texture2D(dermis,faceUV)-.5;
      float freckles = 1.-smoothstep(.012,.035,abs(vBind.y-1.948));
      float spots = smoothstep(.08,.27,micro.g+.15*grain.x)*(.32+.68*freckles);
      float follicles = front*(.38+.17*oil);
      float coarse = smoothstep(.033,.037,vSurface.x);
      float beard = coarse * front * (1.-smoothstep(1.86,1.936,vBind.y-4.*vBind.x*vBind.x));
      float stubble = max(0.,micro.b)*beard;
      float red = micro.a*.29 + .34*micro.g - .18*micro.r;
      diffuseColor.rgb *= max(vec3(.13),vec3(1.)-red*vec3(.16,.57,.53)-stubble*vec3(1.84,1.69,1.56));
      skinDepth = follicles*(.48*micro.r-.15*micro.g+.11*micro.a)+.68*stubble;
      // The bony orbit shades the upper eyelid, which is lifted back
      // under the rim when the eyes are open.
      vec2 socket = (vec2(abs(vBind.x),vBind.y) - vec2(.05,1.995))/vec2(.042,.018);
      float eyeShadow = front*(1.-smoothstep(.27,1.23,dot(socket,socket)));
      diffuseColor.rgb *= 1.-vec3(.121,.136,.11)*eyeShadow;
      pores += skinDepth*.83;
      // A low-frequency layer of capillaries softens the transition
      // between the warm cheeks and the cooler skin under the eyes.
      float temple = smoothstep(.093,.14,abs(vBind.x));
      float veins = smoothstep(.05,.24,abs(fibers.x+grain.z*.25));
      float cavity = smoothstep(2.011,2.095,vBind.y)+temple*.48;
      diffuseColor.rgb *= (1.-.361*cavity)*mix(vec3(1.),vec3(.91,.957,1.12),veins*temple);
      // Overhanging brows, the wings of the nose and the lower lip
      // occlude diffuse skylight. Keep the shadow in bind coordinates.
      float jaw=smoothstep(.103,.163,abs(vBind.x))+.5*(1.-smoothstep(1.81,1.874,vBind.y));
      float nasal=1.-smoothstep(.004,.023,abs(vBind.y-1.922));
      float chin=1.-smoothstep(.003,.018,abs(vBind.y-1.867));
      float orbit=1.-smoothstep(.017,.041,abs(vBind.y-1.987));
      float bridge=1.-smoothstep(.018,.051,abs(vBind.x));
      // The soft nasolabial fold runs from the outer nostril toward
      // the corner of the mouth. A warmer reflected edge separates it
      // from the cheek. Keep the colour field attached during speech.
      float line=abs(vBind.x)-.036+.456*(vBind.y-1.917)+.00085*grain.r;
      float muzzle=front*(1.-smoothstep(.009,.027,abs(vBind.y-1.905)));
      float groove=(1.-smoothstep(.001,.008,abs(line)))*muzzle;
      float pad=(1.-smoothstep(.003,.018,abs(line-.011)))*muzzle;
      diffuseColor.rgb *= vec3(1.)-.058*groove+vec3(.059,.046,.039)*pad;
      float shelter=.16*jaw+.14*nasal*bridge+.16*chin*bridge+.094*orbit*(1.-bridge);
      diffuseColor.rgb*=max(vec3(.43),vec3(1.)-shelter*vec3(.76,.97,1.)*front);
      // The chin blocks a large part of the sky seen by the collar and
      // lower jaw. Fade in bind space to keep this contact soft in motion.
      float mandible=(1.-smoothstep(1.803,1.841,vBind.y))*front;
      diffuseColor.rgb*=1.-mandible*vec3(.39,.46,.49);
      float blush = tissue*(.63+fibers.x+grain.z);
      float capillary=front*cheek*smoothstep(.04,.31,.47*fibers.x+grain.x);
      diffuseColor.rgb*=vec3(1.)+vec3(.059,-.088,-.106)*capillary;
      diffuseColor.rgb *= 1. - vec3(.27,.34,.39)*spots - vec3(.014,.043,.051)*blush;
      diffuseColor.rgb *= 1. + vec3(.064,.22,.28)*(grain.x+fibers.z);
    }
    diffuseColor.rgb *= 1.+.147*pores+.093*grain.y+.17*fibers.x;
    roughnessFactor=.721-.132*oilFilm+.109*pores+.074*grain.x-.031*lips;
    if(lips>.5){
      roughnessFactor = .746 + .059*grain.x;
      float fold=vBind.x*2180.+1.09*grain.x+vBind.y*130.+.64*sin(vBind.x*370.);
      float furrow=.5+.3*sin(fold)+.2*sin(1.63*fold+grain.y);
      float rim=1.-smoothstep(.027,.043,abs(vBind.x));
      roughnessFactor+=.09*(1.-rim)-.044*rim;
      diffuseColor.rgb*=.79+.21*rim;
      diffuseColor.rgb*=.926+.125*furrow;
      skinDepth+=.051*furrow;
    }
  }
  ${pigments}
  // The sclera is less reflective than the transparent dome. Keep the
  // moist eyelid highlights small and darker near the canthi.
  roughnessFactor=clamp(mix(roughnessFactor,.395-.113*iris-.053*nacre,wet+nacre),.15,.97);

  // Relief in metres. Distant pixels average more weave samples and the
  // surface smoothly approaches its geometric normal.
  float heightMM = (.57*fibers.x+.43*ridge)*cloth
    + hide*(.73*fibers.x+.61*grain.y-.42*(1.-patina.a))
    + metal*(.022*tool+.38*fibers.x+.14*grain.y-.63*etch-.72*scrape+.29*striation-.18*wear-.48*pits+.37*hammer.z)
    + bone*(.7*fibers.x+.24*grain.x-1.3*boneCracks-.59*flake)
    + .74*bright-.54*cut+1.13*tufts + .97*mail + thread*.58 + hairLine*.121 + (skin+lips)*(pores*.12+.73*skinDepth) + warp*.44;
  // Scattered light travels farther through flesh than through steel.
  // Leave the iris, inlays and luminous stone free to catch the key light.
  float occlusion = vShelter * (1.-.77*max(jewels,wet)) * (1.-.66*(skin+lips));
  diffuseColor.rgb *= 1.-occlusion*vec3(.225,.247,.26);
  // Copper tarnish survives inside recesses where polishing cannot reach.
  float stain = smoothstep(.49,.92,occlusion+.43*hammer.y-.17*striation);
  diffuseColor.rgb = mix(diffuseColor.rgb,tarnish,.57*metal*stain);
  metalnessFactor *= 1.-.39*stain;
  roughnessFactor = clamp(roughnessFactor + .19*metal*occlusion - .045*metal, .055, 1.);
  ${wetClothes}
`

const relief = `
  #include <emissivemap_fragment>
  // Surface-gradient bump mapping. The cross-products recover tangent
  // directions in camera space, including on mirrored and moving limbs.
  vec3 dpdx = dFdx(-vViewPosition);
  vec3 dpdy = dFdy(-vViewPosition);
  vec3 sx = cross(dpdy,normal);
  vec3 sy = cross(normal,dpdx);
  float det = dot(dpdx,sx);
  vec3 grad = (dFdx(heightMM)*sx+dFdy(heightMM)*sy)*(.001*sign(det)/max(abs(det),1e-9));
  normal = normalize(normal-grad*(1.-smoothstep(4.,14.,vViewPosition.z))/(1.+2.*length(grad)));
  vec3 eye = normalize(vViewPosition);
  vec3 reflective = inverseTransformDirection(reflect(-eye,normal), viewMatrix);
  float edge = pow(1.-clamp(dot(normal,eye),0.,1.),3.);
  // The damage pulse catches the silhouette. Neither the central armor
  // nor the face should become a featureless white mask on impact.
  totalEmissiveRadiance *= .23 + 3.9 * edge;
  vec3 upper = vec3(.45,.58,.74)*smoothstep(.08,.86,reflective.y);
  vec3 embers = vec3(.68,.35,.15)*pow(max(0.,1.-abs(reflective.y+.27)),15.);
  vec3 rim = vec3(.63,.76,.98)*edge;
  float polish = max(0.,.84 - roughnessFactor);
  // A cut gemstone alternates bright and dark facets. Approximate
  // internal reflection with a second view ray through the stone.
  // Fade fine detail before the facets shrink to a pixel in the crowd.
  float bindWidth = length(fwidth(vBind));
  // On small displays a metal edge may occupy less than one pixel.
  // Broaden that reflection and return a little soft sky light to the
  // camera side of the player's face, shoulders and weapon.
  if (heroFill > .5) {
    float small = smoothstep(.005,.021,bindWidth);
    float key = max(0.,dot(normal,vec3(-.44,.62,.65)));
    roughnessFactor = max(roughnessFactor, .53*metal*small);
    vec3 fill = diffuseColor.rgb*(.18+.41*key) + (.008+.033*key)*metal;
    totalEmissiveRadiance += small*(fill + .12*rim)*(1.-.6*occlusion);
  }
  #if !defined(USE_ENVMAP) && NUM_HEMI_LIGHTS > 0
    // Replace the broad sky reflection when the device skips the probe.
    // Let smaller figures catch the current weather and indoor light too.
    float distant = smoothstep(.009,.028,bindWidth)*(1.-heroFill);
    float facingSky = clamp(.52+.48*normal.y,0.,1.);
    vec3 bounce = hemisphereLights[0].skyColor * (.34+.66*facingSky);
    totalEmissiveRadiance += distant*bounce*(.31*diffuseColor.rgb+vec3(.009+.016*metal))*(1.-.6*occlusion);
    roughnessFactor = max(roughnessFactor, .5*metal*distant);
  #endif
  float gemDetail = 1.-smoothstep(.0012,.012,bindWidth);
  if(jewels>.5 && gemDetail<=0.) diffuseColor.rgb*=.88;
  else if(jewels>.5){
    vec3 inside = refract(-eye,normal,.61);
    vec3 ray = inverseTransformDirection(inside,viewMatrix);
    vec3 cutRay = vBind*vec3(77.,49.,72.)+.29*ray;
    vec3 facet = fract(cutRay+cutRay.yzx*.48)-.5;
    float plane = step(facet.x,facet.y-facet.z*.64);
    float caustic = pow(1.-abs(facet.y+facet.x*.64),4.);
    float facetLight = .31+.43*plane+.53*caustic;
    diffuseColor.rgb *= mix(.88,.25+.47*facetLight+.19*edge,gemDetail);
    roughnessFactor = mix(roughnessFactor, .16+.095*plane,gemDetail);
    totalEmissiveRadiance += (vec3(.39,.69,1.)*edge
      +vec3(1.,.92,.8)*.16*caustic*plane)*gemDetail*.43;
  }
  if(nacre>.5){
    // Multilayer shell flashes blue, violet and green with viewing angle.
    // Keep these crystals independent of the school dye on the main gem.
    float angle=clamp(dot(normal,eye),0.,1.);
    vec3 gleam=.5+.5*cos(vec3(13.,10.,8.)*angle + .85*patina.r + vec3(1.,.7,-.5));
    vec3 opal=vec3(.19,.62,.97) + vec3(.51,.32,.17)*gleam;
    diffuseColor.rgb=opal*(.54+.39*edge);
    totalEmissiveRadiance+=opal*(.54+edge*.32);
  }
  #if NUM_DIR_LIGHTS > 0
    // Tangent along each lock recovered from its transverse coordinate.
    // The lobes travel across the hair as the wearer moves past a light.
    vec3 guide = dFdx(vPattern.x)*dpdy-dFdy(vPattern.x)*dpdx;
    if(metal>.36 && vPattern.x>=0.){
      // A stretched secondary highlight follows the local polishing
      // direction. It breaks up at pits and fades in the recesses.
      vec3 polishAxis=guide*inversesqrt(max(1.e-16,dot(guide,guide)));
      vec3 keyDir=directionalLights[0].direction;
      vec3 halfway=normalize(keyDir+eye);
      float grainDot=dot(halfway,polishAxis);
      float gloss=pow(max(0.,dot(normal,halfway)),21.);
      // When one fragment covers a whole inlay, retain its mean return
      // instead of letting the thin stripe flash between adjacent frames.
      float resolved=1.-smoothstep(.003,.018,bindWidth);
      float stripe=mix(.092,exp(-92.*grainDot*grainDot),resolved)*gloss;
      float wearMask=clamp(.65+.53*striation+.72*bright-.64*oxide-.73*occlusion,0.,1.);
      totalEmissiveRadiance+=directionalLights[0].color*mix(vec3(.095),diffuseColor.rgb,.7)*
        (.18*stripe+.032*gloss)*wearMask*max(0.,dot(normal,keyDir));
    }
    if(hair+guard>.5){
      vec3 strandDir = guide*inversesqrt(max(1.e-16,dot(guide,guide)));
      vec3 lightDir = directionalLights[0].direction;
      vec3 halfDir = normalize(lightDir+eye);
      float alignment = clamp(dot(strandDir,halfDir),-1.,1.);
      // Two displaced lobes approximate reflection from the cortex
      // and the warmer internal return along a hair cuticle.
      float cuticle = alignment + .071 + .09*hairLine;
      float cortex = alignment - .17 + .05*fibers.r;
      float lobe = pow(max(0.,1.-cuticle*cuticle),72.);
      float through = pow(max(0.,1.-cortex*cortex),24.);
      // Grazing light enters the shaft obliquely. The cuticle catches
      // a pale line, while the longer internal path returns dyed light.
      float scatter = .16+.84*max(0.,dot(normal,lightDir));
      float tangentView=clamp(dot(strandDir,eye),-1.,1.);
      float fresnel=pow(1.-sqrt(max(0.,1.-tangentView*tangentView)),3.);
      float openness=clamp(.97-.66*occlusion+.26*hairLine,.15,1.);
      vec3 tint=sqrt(max(diffuseColor.rgb,vec3(0.)));
      vec3 edgeLight=directionalLights[0].color*openness*(hair+.61*guard);
      totalEmissiveRadiance += edgeLight*(.82+.41*hairLine)*scatter*lobe*
        (.020+.054*fresnel)*mix(vec3(1.),tint,.29);
      totalEmissiveRadiance += edgeLight*through*tint*scatter*
        (.041+.083*tint+.019*hairLine);
      // The soft transmission band follows each swept lock, even on a
      // backlit silhouette. It fades under a tight braid or metal band.
      float backlit=max(0.,-dot(eye,lightDir)) * max(0.,-dot(normal,lightDir));
      totalEmissiveRadiance += edgeLight*tint*backlit*(.24+.09*hairLine)*lock;
    }
    // A soft key reflection travels over the cornea with the viewer.
    if(iris>.5){
      vec3 halfEye = normalize(directionalLights[0].direction+eye);
      float glint = pow(max(0.,dot(normal,halfEye)),619.);
      float arc = smoothstep(.184,.48,reflective.y) * (1.-smoothstep(.5,.71,reflective.y));
      float tear = pow(max(0.,dot(normal,halfEye)),43.);
      totalEmissiveRadiance += directionalLights[0].color*(glint*.314 + tear*.0065)
        + vec3(.027,.039,.049)*arc;
    }
    // Warm light wraps tightly around skin shadow boundaries.
    if(skin+lips>.5){
      float incidence = dot(normal,directionalLights[0].direction);
      float band = max(0.,1.-abs(incidence)*1.8);
      totalEmissiveRadiance += vec3(.12,.078,.062)*directionalLights[0].color*diffuseColor.rgb*band*band;
      // Thin tissue transmits the key near the silhouette. The nose and
      // lips catch a smaller, softer glint than the wet cornea.
      float thin=smoothstep(.123,.167,abs(vBind.x))*(1.-smoothstep(.049,.086,abs(vBind.z)));
      float back=max(0.,-incidence);
      vec3 halfSkin=normalize(directionalLights[0].direction+eye);
      float oilGlint=pow(max(0.,dot(normal,halfSkin)),86.);
      // Broad warm return below the terminator. Keep it proportional
      // to pigment so moon-grey skin does not acquire a red halo.
      float wrap=max(0.,(.52+incidence)/1.52);
      float returnLight=max(0.,wrap-max(0.,incidence));
      totalEmissiveRadiance+=vec3(.328,.217,.167)*diffuseColor.rgb*
        directionalLights[0].color*returnLight*(.42+.58*tissue);
      totalEmissiveRadiance+=directionalLights[0].color*(
        vec3(.57,.19,.085)*diffuseColor.rgb*thin*back*edge
        +vec3(.009,.007,.006)*oilGlint*(.085+.15*lips+.59*oilFilm));
    }
  #endif
  // A soft warm rim through ears and lips, with a subtler scatter over
  // the cheeks. Keep a sky reflection in low settings without a probe.
  float scatter = skin*(.175+.54*(1.-smoothstep(.022,.055,abs(vBind.z))))+.097*lips;
  totalEmissiveRadiance += diffuseColor.rgb*(max(0.,code)*.75+.031+edge*.074*(1.-lips))
    + (skin+lips)*diffuseColor.rgb*vec3(.084,.046,.039)
    + scatter*diffuseColor.rgb*vec3(.48,.22,.11)*edge
    + iris*upper*.013 + orderLight*herald.g*.81+rim*(.014+.092*metal+.033*hair+.046*wet)
    + (upper+embers)*metal*polish*(.036+diffuseColor.rgb*.76)*(1.-.88*occlusion);
`

// The visibility field follows the mesh in bind space. Local lights can
// still shine into crevices. Sky and probe light are more strongly damped.
const bounce = `
  #include <aomap_fragment>
  reflectedLight.indirectDiffuse *= 1.-.54*occlusion;
  reflectedLight.indirectSpecular *= 1.-.79*occlusion;
`
