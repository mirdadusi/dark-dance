// The same mesh carries all materials. Surface xy encodes the metal mix and
// finish, zw is an oblique projection of bind space. Details travel with the
// bones and use ordinary trilinear filtering down to the distant crowd LOD.
export function finishShader(shader) {
  shader.vertexShader =
    'attribute vec4 finish; varying vec4 vSurface; varying vec2 vPattern; varying vec3 vBind;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vBind = position;
      vPattern = finish.zw;
      vSurface = vec4(finish.xy,position.xy+position.z*vec2(.49,-.74));`,
    )
  shader.fragmentShader =
    `uniform sampler2D weave, crest;
    uniform vec3 orderDye, orderLight;
    uniform float enlisted;
    varying vec2 vPattern;
    varying vec4 vSurface;
    varying vec3 vBind;
    ` +
    shader.fragmentShader
      .replace('#include <metalnessmap_fragment>', materials)
      .replace('#include <emissivemap_fragment>', relief)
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
  float nick = (1.-patina.a)*metal;
  float pits = max(0.,-.11-fibers.x)*metal;
  float wear = (1.-detail.a)*metal;
  float ridge = grain.z*.64+grain.y*.49;
  float bruise = smoothstep(.12,.32,fibers.x);
  float lustre = clamp(max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b),0.,1.);
  diffuseColor.rgb *= 1. + cloth*(.24*ridge+.35*fibers.z+.82*fibers.x)
    + hide*(.54*grain.x+.3*grain.y+.96*fibers.x-.39*bruise)
    + bone*(.28*grain.x-.62*bruise)
    + metal*(.76*fibers.x+.22*grain.y-.38*bruise-.7*pits);
  diffuseColor.rgb += hide*vec3(.075,.039,.025)*max(0.,.54-patina.a)
    + (nick+.53*wear)*vec3(.16,.138,.11);
  metalnessFactor = clamp(.05*hide + metal*(.78+.14*lustre-.34*bruise-.17*nick-.62*pits),0.,.94);
  roughnessFactor = .88-.29*hide-.22*bone-.49*jewels;
  roughnessFactor = mix(roughnessFactor, .43-.17*lustre+.19*bruise+.37*pits+.19*nick+.1*wear,metal);
  roughnessFactor += .28*fibers.x+.18*grain.x;

  // Directional filament highlights along the curve of each lock.
  float along = vPattern.x * (80.+36.*lock) + .24*sin(vPattern.y*17.);
  float hairAA = 1.-smoothstep(.2,2.4,fwidth(along));
  float hairLine=0.;
  if(hair>.5){
    hairLine=(.46*sin(along)+.37*cos(along*2.35)+.17*cos(along*3.2-vPattern.y*6.))*hairAA;
    diffuseColor.rgb*=max(.05,1.+.84*hairLine+.55*grain.x+.24*grain.y+lock*fibers.x);
    roughnessFactor=.48-.115*hairLine+.28*grain.x+.11*lock;
  }

  // Localised capillary colour, sun spots and specular variation across
  // the nose and cheekbones. No facial masks are projected down the neck.
  float pores = .0;
  if(skin+lips>.5){
    vec2 printUV = vBind.xy + vec2(.23,-.27)*vBind.z;
    vec3 speckle = texture2D(weave,printUV*7.26).rgb-.5;
    pores = .48*speckle.x+.33*speckle.y+.19*grain.x;
    float oil = 0.;
    if(abs(code+2.14)<.02){
      float cheek = 1.-smoothstep(.015,.06,abs(vBind.y-1.947));
      float nose = 1.-smoothstep(.015,.05,abs(vBind.x));
      float front = smoothstep(.055,.13,vBind.z);
      oil=front*(.79*nose+.51*cheek*(1.-nose));
      float spots = smoothstep(.15,.31,grain.x+.19*grain.y);
      float blush = front*cheek*(.61+fibers.x+grain.z);
      diffuseColor.rgb *= 1. - vec3(.22,.34,.36)*spots - vec3(.017,.162,.133)*blush;
      diffuseColor.rgb *= 1. + vec3(.064,.22,.28)*(grain.x+fibers.z);
    }
    diffuseColor.rgb *= 1.+.22*pores+.13*grain.y+.27*fibers.x;
    roughnessFactor=.58-.136*oil+.24*pores+.12*grain.x-.15*lips;
  }
  roughnessFactor=clamp(mix(roughnessFactor,.177,wet),.15,.97);

  // Relief in metres. Distant pixels average more weave samples and the
  // surface smoothly approaches its geometric normal.
  float heightMM = (.57*fibers.x+.43*ridge)*cloth
    + hide*(.73*fibers.x+.61*grain.y-.42*(1.-patina.a))
    + metal*(.54*fibers.x+.22*grain.y-.48*nick-.18*wear-.53*pits)
    + bone*(.7*fibers.x+.24*grain.x)
    + thread*.58 + hairLine*.093 + (skin+lips)*pores*.102;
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
  vec3 upper = vec3(.45,.58,.74)*smoothstep(.08,.86,reflective.y);
  vec3 embers = vec3(.68,.35,.15)*pow(max(0.,1.-abs(reflective.y+.27)),15.);
  vec3 rim = vec3(.63,.76,.98)*edge;
  float polish = max(0.,.84 - roughnessFactor);
  // A soft warm rim through ears and lips, with a subtler scatter over
  // the cheeks. Keep a sky reflection in low settings without a probe.
  float scatter = skin*(.24+.56*(1.-smoothstep(.022,.055,abs(vBind.z))))+.62*lips;
  totalEmissiveRadiance += diffuseColor.rgb*(max(0.,code)*.87+.031+edge*.074)
    + (skin+lips)*diffuseColor.rgb*vec3(.084,.046,.039)
    + scatter*diffuseColor.rgb*vec3(.68,.27,.11)*edge
    + orderLight*herald.g*.81+rim*(.014+.092*metal+.033*hair+.046*wet)
    + (upper+embers)*metal*polish*(.036+diffuseColor.rgb*.76);
`
