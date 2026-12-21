import * as T from 'three'
import { patina } from '../../render/patina.js'
import { EIRN, shoreHeight, shoreWidth, tideLevel } from './eirn-plan.js'

// The sea and beach use the same local XZ lattice. Carry the original bed
// elevation through the vertex shader so exposed sand, the wave front and
// the foam can follow even the winding inlet at the wedding wreck.
function breakers(surface, sky, uniforms) {
  const material = new T.MeshStandardMaterial({
    normalMap: surface('forest_ground_04', true),
    color: 0x126476,
    transparent: true,
    roughness: 0.21,
    depthWrite: false,
  })
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, {
      skyNorth: sky.horizon,
      skySouth: sky.meridian,
      skies: sky.ready,
      cloud: sky.front,
      tint: sky.shade,
    })
    s.vertexShader =
      'varying vec4 surf; uniform float sea, seconds;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec2 p=position.xz;
        float depth=sea-position.y;
        float offshore=smoothstep(.15,2.1,depth);
        float swell=sin(dot(p,vec2(.51,-.93))-seconds*1.72)
          +.55*sin(dot(p,vec2(1.71,.19))+seconds*1.93)
          +.28*sin(dot(p,vec2(.79,2.39))-seconds*2.7);
        float h=sea+swell*mix(.047,.23,offshore);
        surf=vec4(p,h-position.y,swell);
        transformed.y=h;
      `,
      )
    s.fragmentShader =
      `varying vec4 surf; uniform sampler2D grain, skyNorth, skySouth;
       uniform vec3 tint; uniform float seconds, skies; uniform vec4 cloud; uniform vec2 mage;\n` +
      s.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `
        vec2 st=surf.xy;
        vec2 drift=vec2(-.037,.096)*seconds;
        vec2 foamUV=st*vec2(.109,.21)+drift;
        vec2 chop=texture2D(grain,foamUV).rg-.5;
        vec3 fizz=texture2D(grain,mat2(.8,.6,-.6,.8)*st*.34-drift*.71+.092*chop).rgb-.5;
        vec2 ripple=texture2D(normalMap,.31*st+chop*.08+drift*.51).xy-.5;
        vec2 wake=st-mage;
        float radius=length(wake);
        float rings=sin(radius*16.-seconds*8.6+fizz.x*1.5)*(1.-smoothstep(.2,1.56,radius));
        vec2 slope=.37*chop+.26*fizz.rg+.19*ripple+.04*surf.w;
        slope=slope*(1.+.47*cloud.x)+.16*rings*wake;
        normal=normalize(tbn*vec3(slope,1.));
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        float depth=surf.z;
        float deep=smoothstep(-.01,2.3,depth);
        vec3 lightRay=normalize(vViewPosition);
        vec3 bounce=reflect(-lightRay,normal);
        vec3 ray=inverseTransformDirection(bounce,viewMatrix);
        float fresnel=pow(1.-clamp(dot(normal,lightRay),0.,1.),4.);
        vec3 reflection=fogColor;
        if(skies>.5){
          float n=atan(ray.x,-ray.z), s=atan(-ray.x,ray.z);
          float h=.13+asin(clamp(ray.y,0.,1.))/1.13;
          vec3 a=texture2D(skyNorth,vec2(.5+n/3.39,h),1.4).rgb;
          vec3 b=texture2D(skySouth,vec2(.5+s/3.39,h),1.4).rgb;
          vec3 sky=mix(a,b,smoothstep(1.452,1.691,abs(n)))*tint;
          sky=mix(sky,vec3(1.66,.19,.09)*dot(sky,vec3(.39,.49,.12)),cloud.z);
          reflection=mix(reflection,sky,(1.-cloud.x*.74)*smoothstep(.0,.13,ray.y));
        }
        #if NUM_DIR_LIGHTS > 0
          float glint=max(0.,dot(bounce,directionalLights[0].direction));
          reflection+=directionalLights[0].color*(.045*pow(glint,13.)+.92*pow(glint,202.));
        #endif
        vec3 tideColor=outgoingLight*(.86-.65*deep)+vec3(.003,.026,.043);
        outgoingLight=mix(tideColor,reflection,.18+.72*fresnel);
        float lace=chop.y+fizz.x*.67+fizz.z*.12;
        float wash=clamp(1.-smoothstep(.0,.33,depth+.19*chop.x+.11*fizz.g),0.,1.);
        float curl=smoothstep(1.04,1.41,surf.w+lace)*(.29+deep*.13);
        float froth=clamp(wash*smoothstep(-.24,.26,lace)+curl+.22*max(0.,rings),0.,1.);
        outgoingLight=mix(outgoingLight,vec3(.54,.77,.77),froth*.89);
        diffuseColor.a=clamp(.24+smoothstep(.0,.94,depth)*.75+.48*fresnel+froth,.0,.99);
        #include <opaque_fragment>
      `,
        )
  }
  return material
}

function shingle(surface, uniforms) {
  const m = new T.MeshStandardMaterial({
    map: surface('cobblestone_floor_08'),
    normalMap: surface('cobblestone_floor_08', true),
    roughness: 0.8,
  })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, {
      grit: { value: surface('forest_ground_04') },
      grainNormals: { value: surface('forest_ground_04', true) },
    })
    s.vertexShader =
      'varying vec3 bank;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      bank=position;
    `,
      )
    s.fragmentShader =
      'varying vec3 bank; uniform sampler2D grit, grainNormals, grain; uniform float sea;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        vec2 s=bank.xz;
        vec2 shift=texture2D(grain,s*.044).rg-.5;
        vec2 shingle=s*.27+shift*.07;
        vec3 pebbles=texture2D(grit,shingle).rgb;
        vec3 pavers=texture2D(map,vMapUv).rgb;
        float crossPath=min(abs(bank.z-31.),min(abs(bank.z-18.),abs(bank.z-48.)));
        float road=min(abs(s.x),max(crossPath+.55,1.8-abs(s.x)*.23));
        float stones=1.-smoothstep(1.,2.65,road+.95*shift.y+1.27*shift.x);
        stones=max(stones,1.-smoothstep(-44.,-40.,s.y));
        float damp=1.-smoothstep(-.02,.37,bank.y-sea+shift.y*.31);
        vec3 sand=vec3(.108,.113,.095)+pebbles*vec3(.77,.96,.93);
        sand=mix(sand,sand*vec3(.54,.74,.57),smoothstep(.17,.28,shift.x));
        vec3 worn=mix(sand,pavers*vec3(.72,.76,.82),stones);
        diffuseColor.rgb=worn*(.88+.41*shift.y+.22*shift.x-.54*damp);
      `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
        #include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.24,damp);
      `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        vec3 gritN=texture2D(grainNormals,shingle).xyz;
        vec3 stoneN=texture2D(normalMap,vNormalMapUv).xyz;
        normal=normalize(tbn*(mix(gritN,stoneN,stones)*2.-1.));
      `,
        )
  }
  return m
}

export function coastline(root, surface, sky) {
  const uniforms = {
    grain: { value: patina() },
    sea: { value: 0 },
    seconds: { value: 0 },
    mage: { value: new T.Vector2() },
  }
  const sea = breakers(surface, sky, uniforms)
  const sand = shingle(surface, uniforms)
  // The offshore grid gets progressively coarser. Run only the tide and
  // the two wave trains each frame. No moving vertices are sent by the host.
  const lattice = (v, span) => {
    const outer = Math.max(0, Math.abs(v) - span)
    return v + Math.sign(v) * outer * outer * 0.067
  }
  const columns = 220,
    rows = 294
  const g = new T.PlaneGeometry(176, 236, columns, rows).rotateX(-Math.PI / 2)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = lattice(pos.getX(i), 48)
    const z = lattice(pos.getZ(i), 80) - 9
    const y = Math.max(
      -3.7,
      shoreHeight(EIRN + x, z) - 0.13 * Math.max(0, Math.abs(x) - shoreWidth(z), z - 64, -82 - z),
    )
    pos.setXYZ(i, x, y, z)
    g.attributes.uv.setXY(i, x / 4.7, -z / 4.7)
  }
  g.computeVertexNormals()
  // Keep the samples and normals continuous across tile edges. A tile
  // only needs its own indices and culling bounds, even at low tide.
  const source = g.index.array
  const corner = new T.Vector3()
  for (let row = 0; row < rows; row += 42)
    for (let col = 0; col < columns; col += 44) {
      const bounds = new T.Box3()
      const dry = [],
        wet = []
      for (let j = row; j < row + 42; j++) {
        const end = (j * columns + col + 44) * 6
        for (let i = (j * columns + col) * 6; i < end; i += 3) {
          const a = source[i],
            b = source[i + 1],
            c = source[i + 2]
          dry.push(a, b, c)
          if (Math.min(pos.getY(a), pos.getY(b), pos.getY(c)) < 0.73) wet.push(a, b, c)
        }
      }
      for (const i of [row, row + 42])
        for (const j of [col, col + 44]) {
          bounds.expandByPoint(corner.fromBufferAttribute(pos, i * (columns + 1) + j))
        }
      bounds.min.y = -4
      bounds.max.y = 1.5
      for (const [indices, m] of [
        [dry, sand],
        [wet, sea],
      ]) {
        if (!indices.length) continue
        const tile = new T.BufferGeometry()
        tile.boundingSphere = bounds.getBoundingSphere(new T.Sphere())
        for (const name of ['position', 'uv', 'normal']) tile.setAttribute(name, g.getAttribute(name))
        tile.setIndex(indices)
        const mesh = new T.Mesh(tile, m)
        mesh.receiveShadow = true
        if (m === sea) mesh.renderOrder = -2
        root.add(mesh)
      }
    }
  return (time, t, hero) => {
    uniforms.mage.value.set(hero.x - EIRN, hero.z)
    uniforms.seconds.value = t
    uniforms.sea.value = tideLevel(time)
  }
}
