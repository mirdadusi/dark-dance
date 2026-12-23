import * as T from 'three'

export const turbulence = `
      float hash(vec2 p){
        vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
`

// Heat climbs through two counter-curling streams. Fine hot filaments
// survive above the main flame until they cool to wisps of smoke.
const plane = new T.PlaneGeometry(1.53, 2.22)
const clock = { value: 0 }
export function flameAt(scene, x, y, z, reach = 34) {
  const fire = new T.Mesh(
    plane,
    new T.ShaderMaterial({
      uniforms: { visibility: { value: 1 }, time: clock, reach: { value: reach }, seed: { value: x * 2.35 + z * 0.55 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec2 st;
      varying float depth;
      void main(){
        st=uv;
        vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);
        depth = -v.z;
        v.xy+=position.xy;
        gl_Position=projectionMatrix*v;
      }
    `,
      fragmentShader: `
      uniform float reach, visibility;
      varying vec2 st;
      varying float depth;
      uniform float time, seed;
${turbulence}
      void main(){
        vec2 p=vec2(2.*st.x-1.,st.y);
        float wind = .24*sin(time*2.35 + seed - p.y*3.1) + .086*sin(time*6.28 + seed);
        float x = p.x + p.y*wind;
        vec2 drift=vec2(seed,-3.18*time);
        vec2 u=vec2(x*3.67,p.y*3.5)+drift;
        vec2 turbulence=vec2(noise(u*.96)-.5,noise(u*.57+4.8)-.5);
        u+=turbulence*vec2(1.2,.73);
        float heat=noise(u)*.46+noise(u*2.1)*.31+noise(u*4.25)*.15+noise(u*8.15)*.08;
        float jet=heat+(.29-abs(x))*.49-p.y*.95;
        float edge=smoothstep(.03,.24,p.y)*(1.-smoothstep(.59,.96,abs(p.x)))*(1.-smoothstep(.83,1.,p.y));
        float a=smoothstep(.025,.147,jet);
        vec3 color=mix(vec3(.86,.06,.008),vec3(1.,.51,.053),smoothstep(.061,.32,jet));
        color=mix(color,vec3(1.,.96,.68),smoothstep(.29,.64,jet));
        float smoke=.23*smoothstep(.36,.79,heat)*(1.-a);
        gl_FragColor=vec4(mix(vec3(.22,.19,.18),color,a),(a+smoke)*edge*visibility*(1.-smoothstep(reach-15.,reach,depth)));
      }
    `,
    }),
  )
  fire.position.set(x, y + 0.742, z)
  scene.add(fire)
  return fire
}
export function fireTime(time) {
  clock.value = time
}
