import { patina } from '../patina.js'

// The same rock photographs used by the city walls, projected onto all
// three axes so narrow spires have the same grain size as a loose boulder.
// Break up the masonry courses with a broad, continuous warp before
// sampling. Matching offsets keep the quartz veins and normal map aligned.
export function granite(shader, surface) {
  shader.uniforms.ddStone = { value: surface('rock_wall_08') }
  shader.uniforms.ddStoneNormal = { value: surface('rock_wall_08', true) }
  shader.uniforms.ddLichen = { value: patina() }
  shader.fragmentShader =
    'uniform sampler2D ddStone, ddStoneNormal, ddLichen;\n' +
    shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
        vec3 p=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;
        vec3 rockN=inverseTransformDirection(normalize(vNormal),viewMatrix);
        vec3 w=rockN*rockN;
        w*=w;
        w/=max(.001,w.x+w.y+w.z);
        vec3 mottling=texture2D(ddLichen,(p.xz+vec2(.73,-.37)*p.y)*.069).rgb;
        vec2 fault=texture2D(ddLichen,(p.xz+vec2(-.42,.84)*p.y)*.013).rg-.5;
        vec3 q=p*vec3(.092,.061,.092)+vec3(fault.x,fault.y,-fault.x)*vec3(.49,.12,.43);
        q+=(mottling.rgr-.5)*vec3(.12,.027,.16);
        q.y+=q.x*.47-q.z*.21;
        vec2 lateral=vec2(q.z-q.y*.66,q.y);
        vec2 crown=mat2(.8,-.6,.6,.8)*q.xz;
        vec2 face=vec2(q.x+q.y*1.12,q.y);
        vec3 grain=texture2D(ddStone,lateral).rgb*w.x+
                   texture2D(ddStone,crown).rgb*w.y+
                   texture2D(ddStone,face).rgb*w.z;
        float quartz=dot(grain,vec3(.39,.47,.14));
        float vein=smoothstep(.71,.83,mottling.g*.67+mottling.b*.33);
        float moss=smoothstep(.39,.68,mottling.r-.17+.31*rockN.y+.18*mottling.g);
        float tundra=smoothstep(121.,195.,-p.z);
        vec3 slate=mix(vec3(.64,.82,.96),vec3(1.,.86,.75),mottling.r);
        float striation=abs(fract(q.y*13.+fault.x*.62)-.5);
        float strata=.82+.21*smoothstep(.03,.25,striation);
        vec3 mineral=(grain*.38+quartz*slate*1.18)*(.49+.76*mottling.g+.27*mottling.b)*strata+.093*vein;
        mineral*=mix(vec3(1.),vec3(.74,1.08,.46),moss*(1.-tundra));
        diffuseColor.rgb*=min(vec3(.5),mineral);
        `,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `
        vec2 a=texture2D(ddStoneNormal,lateral).rg*2.-1.;
        vec2 b=mat2(.8,.6,-.6,.8)*(texture2D(ddStoneNormal,crown).rg*2.-1.);
        vec2 c=texture2D(ddStoneNormal,face).rg*2.-1.;
        vec3 bump=vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c.xy,0.)*w.z;
        vec3 tangent=bump-rockN*dot(rockN,bump);
        normal=normalize(normal+mat3(viewMatrix)*tangent*(.97-.66*deposit));
        `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        'float roughnessFactor=mix(.66+.26*mottling.r,.41,ddPrecip.x);',
      )
      .replace(
        'float bank=ddSnow;',
        `
        float accumulation=max(ddSnow,max(tundra,ddPrecip.y));
        float bank=accumulation*smoothstep(.32,.68,rockN.y+(mottling.g-.5)*.49+(quartz-.14)*.92);
        `,
      )
}
