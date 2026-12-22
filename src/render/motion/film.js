import * as T from 'three'
import { reflectionProbe } from '../probe.js'

// High settings shade the world in HDR before the final display transform.
// Use one depth image, one half-size packed light image and no second
// geometry pass. Handsets and large displays keep direct MSAA rendering.
export function film(renderer, settings) {
  const floating = renderer.extensions.has('EXT_color_buffer_float')
  const touch = settings.mobile || matchMedia('(pointer:coarse)').matches
  const high = floating && !touch
  let frame
  const size = new T.Vector2()

  function setup(width, height) {
    const depthTexture = new T.DepthTexture(width, height)
    const world = new T.WebGLRenderTarget(width, height, { type: T.HalfFloatType, depthTexture })
    const light = new T.WebGLRenderTarget(Math.ceil(width / 2), Math.ceil(height / 2), { depthBuffer: false })
    const screen = new T.PlaneGeometry(2, 2)
    const uniforms = {
      image: { value: world.texture },
      depth: { value: depthTexture },
      pixel: { value: new T.Vector2(1 / width, 1 / height) },
      ndc: { value: new T.Vector2() },
      focus: { value: new T.Vector2() },
    }
    const quad = (fragmentShader, u, toneMapped) => {
      const mesh = new T.Mesh(
        screen,
        new T.ShaderMaterial({
          uniforms: u,
          toneMapped,
          depthTest: false,
          depthWrite: false,
          vertexShader: `
          varying vec2 st;
          void main(){
            st=uv;
            gl_Position=vec4(position.xy,0.,1.);
          }`,
          fragmentShader,
        }),
      )
      mesh.frustumCulled = false
      return mesh
    }
    const gather = quad(
      `
      varying vec2 st;
      uniform sampler2D image, depth;
      uniform vec2 ndc, pixel, focus;
      vec3 pointAt(vec2 uv){
        float z=ndc.x/(ndc.y-texture2D(depth,uv).r);
        return vec3((uv*2.-1.)*focus*z,-z);
      }
      void main(){
        vec3 p=pointAt(st);
        vec3 n=normalize(cross(dFdx(p),dFdy(p))+vec3(0.,0.,.0000001));
        float angle=6.283*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        vec2 axis=vec2(cos(angle),sin(angle));
        vec2 radius=min(vec2(.05),.28/(-p.z*focus));
        // The small world-space kernel falls below a half-resolution
        // depth texel in the distance. Repeated taps otherwise draw a
        // screen-aligned grid on cliffs. Retain the independent glow.
        float occlusionGain=1.-smoothstep(27.,48.,-p.z);
        float shade=0.;
        vec3 glow=vec3(0.);
        for(int i=0;i<10;i++){
          float stepSize=(float(i)+1.)*.1;
          vec3 q=pointAt(st+axis*radius*stepSize)-p;
          float d2=dot(q,q)+.0001;
          float occlusion=max(0.,dot(n,q)*inversesqrt(d2)-.18);
          shade+=occlusion*max(0.,1.-d2*2.35);
          vec3 tap=min(vec3(3.),texture2D(image,st+axis*pixel*stepSize*13.).rgb);
          glow+=max(vec3(0.),tap-.34)*(1.-stepSize*.64);
          axis=mat2(-.737,.675,-.675,-.737)*axis;
        }
        gl_FragColor=vec4(glow*.14,min(.6,shade*.245)*occlusionGain);
      }`,
      uniforms,
      false,
    )
    const develop = quad(
      `
      varying vec2 st;
      uniform sampler2D image, light;
      uniform vec2 pixel;
      void main(){
        vec2 r=pixel*1.52;
        vec4 shadow=.25*(texture2D(light,st+r)+texture2D(light,st-r)+
                          texture2D(light,st+vec2(r.x,-r.y))+texture2D(light,st+vec2(-r.x,r.y)));
        vec3 color=texture2D(image,st).rgb;
        // Subpixel blending on high contrast silhouettes.
        vec2 d=pixel*.55;
        vec3 a=texture2D(image,st+d).rgb;
        vec3 b=texture2D(image,st-d).rgb;
        vec3 c=texture2D(image,st+vec2(d.x,-d.y)).rgb;
        vec3 e=texture2D(image,st+vec2(-d.x,d.y)).rgb;
        vec3 dy=abs(a+b+c+e-4.*color);
        float edge=smoothstep(.15,.83,dot(dy,vec3(.3,.55,.15)));
        color=mix(color,(a+b+c+e)*.25,edge*.47);
        color*=1.-shadow.a;
        color+=shadow.rgb*vec3(.26,.22,.21);
        vec2 radial=st-.5;
        color*=1.08-.41*dot(radial,radial);
        gl_FragColor=vec4(max(vec3(.002,.003,.006),color),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
      { ...uniforms, light: { value: light.texture } },
      true,
    )
    return {
      world,
      resize(w, h) {
        world.setSize(w, h)
        light.setSize(Math.ceil(w / 2), Math.ceil(h / 2))
        uniforms.pixel.value.set(1 / w, 1 / h)
      },
      prepare(camera) {
        // Full-screen passes draw without the world's fog and lights.
        renderer.setRenderTarget(light)
        const bloom = renderer.compileAsync(gather, camera)
        renderer.setRenderTarget(null)
        const grade = renderer.compileAsync(develop, camera)
        return Promise.all([bloom,grade])
      },
      draw(scene, camera) {
        const { near, far } = camera
        uniforms.ndc.value.set((far * near) / (far - near), far / (far - near))
        uniforms.focus.value.set(
          1 / camera.projectionMatrix.elements[0],
          1 / camera.projectionMatrix.elements[5],
        )
        renderer.setRenderTarget(world)
        renderer.render(scene, camera)
        renderer.setRenderTarget(light)
        renderer.render(gather, camera)
        renderer.setRenderTarget(null)
        renderer.render(develop, camera)
      },
      dispose() {
        world.dispose()
        light.dispose()
        gather.material.dispose()
        develop.material.dispose()
        screen.dispose()
      },
    }
  }
  function environment(scene) {
    if (floating && settings.quality >= 1) {
      if (!scene.environment) reflectionProbe(scene, touch)
    } else if (scene.environment) {
      scene.environment.dispose()
      scene.environment = null
    }
  }
  return {
    resize() {
      renderer.getDrawingBufferSize(size)
      if (high && settings.quality >= 1.25 && size.x * size.y <= 3400000 && size.x * size.y > 0) {
        if (frame) frame.resize(size.x, size.y)
        else frame = setup(size.x, size.y)
      } else if (frame) {
        frame.dispose()
        frame = null
      }
    },
    prepare(scene, camera, next = scene) {
      environment(scene)
      // Compile against the same colour space and tone mapping as play.
      // No target can stay bound while waiting for the GPU.
      const previous = renderer.getRenderTarget()
      try {
        renderer.setRenderTarget(frame?.world ?? null)
        const pass = renderer.compileAsync(next, camera, scene)
        if (!frame || frame.ready) return pass
        frame.ready = frame.prepare(camera)
        return Promise.all([pass, frame.ready])
      } finally {
        renderer.setRenderTarget(previous)
      }
    },
    render(scene, camera) {
      environment(scene)
      if (frame) frame.draw(scene, camera)
      else renderer.render(scene, camera)
    },
  }
}
