import { cloudGLSL } from './sky-clouds.js'

// Everything is evaluated on a world direction. There is no seam behind the
// viewer, and turning the camera never drags the illumination along with it.
export const skyFragment = `
varying vec3 skyDirection;
uniform vec3 mist, lightDir;
uniform vec2 electric;
uniform sampler2D cloudNoise, flashMap;
uniform vec4 front;
uniform float daylight, eclipse, twilight, lunar, spin;
uniform bool singleCloudProbe;

${cloudGLSL}

float stars(vec2 p,float width){
  vec2 seed=textureLod(cloudNoise,(floor(p)+.5)/256.,0.).bg;
  vec2 centre=fract(89.7*seed)-.5;
  vec2 d=fract(p)-.5-centre*.69;
  float r=.032+.38*width;
  float spec=dot(d,d)/(r*r);
  return smoothstep(.967,1.,seed.x)*(.75*exp(-spec)+.032*exp(-.11*spec))/(1.+width*width*4.);
}

vec3 nightSky(vec3 ray) {
  vec2 p=ray.xz/(1.+max(0.,ray.y));
  p=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*p;
  vec2 dust=texture2D(cloudNoise,p*vec2(.73,1.22)).rg;
  float belt=exp(-10.*abs(p.x+.045+.11*(dust.x-.5)));
  float band=belt*smoothstep(.33,.79,dust.x+.24*dust.y);
  float footprint=length(fwidth(p));
  float pin=stars(p*184.,184.*footprint)+.41*stars(p*397.,397.*footprint);
  return vec3(.003,.008,.024)+vec3(.034,.042,.063)*band+
    vec3(.77,.92,1.28)*pin*(.51+1.6*band);
}

vec3 body(vec3 sky,vec3 ray,float distanceToLight,vec3 tint,float elevation) {
  // Angular disc with a pixel-wide limb. Project the moon in a local
  // tangent frame, so neither the pole nor a narrow phone distorts it.
  float radius=mix(.014,.045,lunar);
  radius=mix(radius,.066,eclipse);
  float aa=clamp(fwidth(distanceToLight),.0004,.007);
  float mask=1.-smoothstep(radius-aa,radius+aa,distanceToLight);
  float r=distanceToLight/radius;
  float haze=.046*exp(-5.*distanceToLight)+.22*exp(-27.*distanceToLight);
  vec3 disc=vec3(3.2,2.88,2.38)*tint;
  if(lunar>.5 || eclipse>.0) {
    vec3 east=normalize(cross(lightDir,vec3(0.,1.,0.)));
    vec2 uv=vec2(dot(ray,east),dot(ray,cross(east,lightDir)))/radius;
    float depth=sqrt(max(.0,1.-dot(uv,uv)));
    vec2 detail=texture2D(cloudNoise,uv*(.28+.07*r*r)).rg;
    float relief=.29+.58*detail.r+.24*detail.g;
    float phase=smoothstep(-.17,.17,depth*.53-.72*uv.x);
    vec3 moon=mix(vec3(.71,.85,1.),vec3(1.,.092,.029),front.z);
    disc=mix(disc,moon*relief*(.37+.7*depth)*(.15+phase),lunar);
    if(eclipse>.0){
      float strand=texture2D(cloudNoise,.7*uv/max(.01,r)).g;
      float edge=exp(-17.*abs(1.-r))+.55*strand*exp(-3.3*abs(1.-r));
      sky+=eclipse*vec3(.7,.84,1.)*edge;
      disc=mix(disc,vec3(.0006,.001,.005),eclipse);
    }
  }
  sky+=tint*haze*mix(1.,.35,lunar)*elevation*(1.-eclipse);
  return mix(sky,disc,mask*elevation);
}

void main(){
  vec3 ray=normalize(skyDirection);
  float y=max(.0,ray.y);
  float dst=length(ray-lightDir);
  float forward=max(.0,dot(ray,lightDir));
  float elev=smoothstep(.012,.148,lightDir.y);
  float warm=(1.-smoothstep(.085,.56,lightDir.y))*elev*(1.-lunar);
  float sunset=warm*pow(forward,3.);
  vec3 tint=mix(vec3(1.,.91,.73),vec3(1.,.36,.108),warm);
  tint=mix(tint,vec3(.39,.58,.96),lunar);
  tint=mix(tint,vec3(1.,.13,.052),front.z);
  vec3 zenith=vec3(.016,.061,.142);
  if(daylight<.68) zenith=mix(nightSky(ray),zenith,smoothstep(.0,.68,daylight));
  vec3 low=mix(vec3(.044,.075,.126),vec3(.335,.455,.54),daylight);
  low=mix(low,vec3(.52,.173,.06),twilight*.72);
  low=mix(low,vec3(.34,.042,.032),front.z*.77);
  vec3 sky=mix(zenith,low,exp(-3.65*y));
  sky=mix(sky,vec3(.79,.165,.029),sunset*.82*exp(-2.2*y));
  sky+=tint*(.083*pow(forward,4.)+.29*sunset)*(1.-eclipse)*elev;
  sky*=1.-.61*eclipse;
  sky=body(sky,ray,dst,tint,elev);

  // Sample towards the source for sunlit edges. Mobile Low samples the
  // weighted centre of both probes, keeping all four noise layers so the
  // sun still disappears behind exactly the same cloud as the key light.
  vec2 p=cloudPlane(ray);
  float mass=cloudMass(ray);
  vec2 toward=(lightDir.xz-ray.xz*lightDir.y/max(.24,y))*.067;
  float sunward;
  if(singleCloudProbe) sunward=cloudField(p+toward*(.58*.31+.42));
  else sunward=.58*cloudField(p+toward*.31)+.42*cloudField(p+toward);
  sunward+=.158*front.x+.032*(1.-y);
  float scatter=1.-smoothstep(.435,.648,sunward);
  float back=pow(forward,13.)*elev;
  float rim=(.32+.68*scatter)*exp(-4.3*abs(mass-.42));
  vec3 underside=mix(vec3(.008,.015,.029),vec3(.072,.096,.138),daylight);
  vec2 eddy=texture2D(cloudNoise,p*2.7+drift[4]).rg;
  vec3 bodyColor=underside*(1.15-.56*mass+dot(eddy-.5,vec2(.31,.17)))*(1.-.51*front.y);
  vec3 key=mix(vec3(.55,.69,.84),tint,.48+.5*sunset);
  float flux=(.035+.56*daylight)*(1.-.82*front.x)*(1.-eclipse);
  bodyColor+=key*flux*(.09+.54*scatter+.42*scatter*scatter)*(.61+back);
  // Fine turbulent shadowing only in cloud, independent of the celestial disc.
  vec2 detail=texture2D(cloudNoise,p*9.27+drift[5]+.08*eddy).rg;
  bodyColor*=.77+.28*detail.r+.18*detail.g;
  bodyColor+=tint*rim*back*(.4+daylight)*(1.-front.x)*(1.-eclipse);
  bodyColor+=tint*.074*back*lunar*(1.-eclipse);
  vec2 plume=texture2D(cloudNoise,vec2(p.x*.31,p.y*1.28)+drift[6]).rg;
  float streak=smoothstep(.39,.783,plume.r*.75+plume.g*.25);
  sky=mix(sky,mix(underside,tint,.14+.41*sunset),.32*streak*(.06+daylight)*(1.-front.x));
  sky+=tint*streak*.32*sunset;
  bodyColor+=vec3(.63,.181,.045)*sunset*(.14+.79*scatter)*(1.-front.x)*(1.-eclipse);
  sky=mix(sky,bodyColor,mass);
  if(electric.x>.002){
    float angle=atan(ray.x,-ray.z);
    vec2 bolt=vec2((angle-electric.y)*1.36+.5,(.035+asin(clamp(ray.y,-1.,1.))/1.13)*1.89);
    float stroke=texture2D(flashMap,clamp(bolt,0.,1.)).a;
    stroke*=smoothstep(.0,.21,bolt.y)*(1.-smoothstep(.69,1.,bolt.y));
    float arc=exp(-3.2*length(bolt-vec2(.5,.71)));
    sky+=vec3(.55,.78,1.)*electric.x*(3.4*stroke+1.29*arc*mass+.08);
  }
  float haze=exp(-max(.0,ray.y+.028)*(9.-5.*front.w))+.51*front.w;
  sky=mix(sky,mist,min(1.,haze));
  gl_FragColor=vec4(sky,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`
