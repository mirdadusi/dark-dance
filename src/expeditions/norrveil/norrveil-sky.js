import * as T from 'three'
import { cloudGLSL } from '../../render/sky-clouds.js'
import { patina } from '../../render/patina.js'

// Outside, only the aurora and the quest constellation overlay the shared
// sky. The Black Meridian is an enclosed chamber with its own painted vault.
export function nightSky(root, clock, meridian = false, sky) {
  const restored = { value: false }
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: {
        restored,
        mist: { value: patina() },
        clock,
        ...(meridian
          ? {}
          : { cloudNoise: sky.cloudNoise, front: sky.front, drift: sky.drift, daylight: sky.daylight }),
      },
      defines: meridian ? { MERIDIAN: 1 } : {},
      depthWrite: false,
      transparent: !meridian,
      blending: meridian ? T.NormalBlending : T.AdditiveBlending,
      vertexShader: `
    varying vec3 sky;
    void main() {
      vec3 eye = vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
      sky = eye*mat3(viewMatrix);
      gl_Position=vec4(position.xy,1.,1.);
    }`,
      fragmentShader: `
    varying vec3 sky;
    uniform sampler2D mist;
    uniform float clock;
    uniform bool restored;
    #ifndef MERIDIAN
    uniform float daylight;
    uniform vec4 front;
    uniform sampler2D cloudNoise;
    ${cloudGLSL}
    #endif
    // The broken crown becomes visible after Hadrun falls.
    float bearing(vec2 p,vec2 a,vec2 b){
      vec2 u=b-a;
      float k=clamp(dot(p-a,u)/dot(u,u),0.,1.);
      float line=length(p-a-u*k);
      float star=min(length(p-a),length(p-b));
      return .19*exp(-760.*line)+.66*exp(-128.*star)+1.4*exp(-360.*star);
    }
    vec3 sheet(vec2 q,float phase){
      // Broad folds travel slowly, narrow rays shimmer independently.
      float u=q.x+phase+.019*clock;
      float w=sin(u*3.+phase+.125*clock)+.37*sin(7.*u+phase-.19*clock);
      float y=q.y-.087*w-.056*sin(2.*u+w*2.7+phase)-phase*.083;
      float curtain=smoothstep(-.046,.008,y)*exp(-6.*abs(y));
      float ray=texture2D(mist,vec2(q.x*1.35+.07*w,.04*clock)).g;
      float peak=.62+.37*sin(u*3.+phase+.082*clock+w);
      vec3 color=mix(vec3(.016,.54,.27),vec3(.11,.12,.48),smoothstep(.0,.32,y));
      return peak*color*(curtain*(.49+ray)+.21*exp(-20.*abs(y)));
    }
    void main(){
      vec3 d=normalize(sky);
      float e=max(d.y,0.);
      vec2 proj=d.xz/(1.+e);
      vec2 q=vec2(atan(d.x,-d.z),e-.245);
      vec3 aurora=(sheet(q,.0)+sheet(q,1.78)*.64)*smoothstep(.0,.13,e)*(1.-smoothstep(.7,1.,e));
      #ifdef MERIDIAN
      vec3 c=mix(vec3(.136,.274,.374),vec3(.002,.005,.026),smoothstep(-.04,.46,e));
      vec2 cells=proj*296.;
      float seed=texture2D(mist,(floor(cells)+.5)/256.,-8.).b;
      float pin=length(fract(cells)-.5);
      float spark=smoothstep(.935,1.,seed)*exp(-86.*pin*pin);
      c+=spark*vec3(.65,.92,1.3)*(.89+.25*cos(clock+seed*450.));
      c+=aurora;
      vec3 moon=normalize(vec3(-.29,.34,-1.));
      float r=length(d-moon);
      vec3 lunar=texture2D(mist,d.xy*14.).rgb;
      float disc=(1.-smoothstep(.034,.036,r))*(.71+.27*lunar.x+.6*lunar.y);
      disc*=smoothstep(.034,.036,length(d-normalize(moon+vec3(-.011,.005,0.))));
      c+=vec3(.65,.91,1.)*(disc+.53*exp(-27.*r)+.055*exp(-5.*r));
      vec2 wind=proj*vec2(1.7,4.2)+vec2(.004*clock,0.);
      vec2 cloud=texture2D(mist,wind).rg;
      float veil=smoothstep(.56,.78,cloud.x+.19*cloud.y-.54*e);
      c=mix(c,vec3(.078,.132,.197),veil*.69);
      c*=vec3(.5,.57,.79);
      #else
      float veil=cloudMass(d);
      vec3 c=aurora*(1.-.91*daylight)*(1.-veil)*(1.-.57*front.w);
      #endif
      if(restored && abs(q.x-.25)<.29 && abs(e-.36)<.18){
        vec2 p=vec2(abs(q.x-.25),e-.36);
        float crown=bearing(p,vec2(0.,.051),vec2(.078,-.027));
        crown+=bearing(p,vec2(.078,-.027),vec2(.185,.021));
        crown+=bearing(p,vec2(.185,.021),vec2(.12,-.082));
        c+=vec3(1.,.79,.47)*crown;
      }
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  )
  mesh.renderOrder = meridian ? 999 : -10
  mesh.frustumCulled = false
  root.add(mesh)
  return restored
}
