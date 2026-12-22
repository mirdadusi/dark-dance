import { TextureLoader, SRGBColorSpace } from 'three'

// Shared portrait atlases, loaded once per realm. Compiled character
// materials share the uniform objects. Until the ink is available the skin
// still has its vertex pigmentation, stubble and pore maps.
const ink = { value: null }
const moon = { value: null }
const copper = { value: null }
let pending
export function prepareVisages() {
  if (typeof document === 'undefined') return Promise.resolve(false)
  const load = (asset, uniform) =>
    new TextureLoader().loadAsync('./assets/' + asset + '.webp').then(
      (texture) => {
        texture.colorSpace = SRGBColorSpace
        texture.flipY = false
        texture.anisotropy = 4
        uniform.value = texture
        return true
      },
      () => false,
    )
  return (pending ??= Promise.all([
    load('visages', ink),
    load('elf-graphite', moon),
    load('dwarf-faces', copper),
  ]).then((results) => results.every(Boolean)))
}
export function uploadVisages(renderer) {
  for (const { value } of [ink, moon, copper]) if (value) renderer.initTexture(value)
}

export function attachVisages(uniforms) {
  uniforms.pigment = ink
  uniforms.moonPigment = moon
  uniforms.copperPigment = copper
  prepareVisages()
}

// Piecewise planes through brow, pupil, nostril, lip seam and chin. Matching
// these landmarks to the two sculpts keeps the same material on both LODs.
// Encode in the unused skin/lip zw pair *before* animation. Lash roots,
// pupils, lids, tongue, hair, etc. keep their own independently moving layers.
const human = [
  [1.781, 798, 786],
  [1.815, 768, 755],
  [1.885, 630, 610],
  [1.924, 529, 504],
  [1.9836, 366, 342],
  [2.011, 301, 292],
  [2.099, 103, 71],
  [2.172, 0, 0],
]
const elven = [
  [1.781, 764, 771],
  [1.815, 742, 737],
  [1.885, 612, 600],
  [1.924, 520, 502],
  [1.9836, 354, 334],
  [2.011, 291, 282],
  [2.099, 78, 59],
  [2.172, 0, 0],
]
const dwarven = [
  [1.781, 811, 798],
  [1.815, 760, 744],
  [1.885, 587, 574],
  [1.924, 474, 461],
  [1.9836, 322, 305],
  [2.011, 263, 249],
  [2.099, 62, 49],
  [2.172, 0, 0],
]
export function skinCoordinates(g, start, lady, elf, dwarf) {
  const rows = dwarf ? dwarven : elf ? elven : human
  const center = dwarf ? (lady ? 466 : 1344) : elf ? (lady ? 455 : 1342) : lady ? 449 : 1341
  const side = lady ? 1 : 2
  for (let i = start; i < g.vertexCount; i++) {
    const j = i * 4,
      code = g.finish[j + 1]
    if (code !== -2.14 && code !== -7) continue
    const x = g.xyz[i * 3],
      y = g.xyz[i * 3 + 1]
    let r = 0
    while (r < rows.length - 2 && y > rows[r + 1][0]) r++
    const a = rows[r],
      b = rows[r + 1]
    const v = a[side] + ((b[side] - a[side]) * (y - a[0])) / (b[0] - a[0])
    // Widen the side planes relative to the nose and philtrum.
    const delta = Math.max(0, Math.abs(x) - 0.052)
    const span = (dwarf ? 2580 : lady ? 2390 : 2440) * x - Math.sign(x) * delta * delta * 9000
    g.finish[j + 2] = (center + span) / 1774 + (dwarf ? 2 : elf ? 1 : 0)
    g.finish[j + 3] = Math.min(0.999, Math.max(0, v / 887))
  }
}

export const pigments = `
  // Sample a narrow strip along each swept lock. The fabric map already
  // has mipmaps, so the fine strands fade smoothly when the camera recedes.
  if(lock>.5){
    // Break the repeated stripes into fine clumps which separate and
    // converge along the lock. Mip filtering suppresses distant sparkle.
    float drift=.022*sin(7.*vPattern.y+31.*vBind.x)+.009*cos(19.*vPattern.y+43.*vBind.z);
    vec2 fiberUV=vec2(.198*(vPattern.x+drift),.011*vPattern.y)+.076*vBind.zy;
    vec3 silk=texture2D(weave,fiberUV).rgb-.5;
    float filament=1.19*silk.x+.63*silk.z+.61*silk.y;
    diffuseColor.rgb*=max(.24,1.+filament);
    hairLine+=filament*.88;
    roughnessFactor-=.072+.115*filament;
  }
  if(vPattern.x>0. && (skin+lips)>.5){
    float dwarf=step(2.,vPattern.x);
    float elf=step(1.,vPattern.x)-dwarf;
    vec2 st = vec2(fract(vPattern.x),vPattern.y);
    vec3 dye = dwarf>.5?texture2D(copperPigment,st).rgb:elf>.5?texture2D(moonPigment,st).rgb:texture2D(pigment,st).rgb;
    float man = step(.5,st.x);
    float cheekX = abs(vBind.x);
    float front = smoothstep(.07,.127,vBind.z);
    // Keep the mobile lids and brows free of any baked-in eye shapes.
    vec2 socket=(vec2(cheekX,vBind.y)-vec2(.051,1.985))/vec2(.03,.0155);
    float blink=smoothstep(.737,1.207,length(socket));
    float orbit=(1.-smoothstep(.009,.021,abs(vBind.y-2.011)))*smoothstep(.009,.025,cheekX);
    float hairline=1.-smoothstep(2.037,2.079,vBind.y+1.6*cheekX*cheekX);
    float edge=1.-smoothstep(.088,.125,cheekX);
    float lower=smoothstep(1.806,1.835,vBind.y-.98*cheekX*cheekX);
    float beard=1.-(1.-elf)*man*(1.-smoothstep(1.875,1.928,vBind.y-4.*cheekX*cheekX));
    float skinPrint=blink*(1.-.739*orbit)*front*hairline*edge*lower*beard;
    float inkWeight=step(.0001,dye.r)*mix((.891-.129*elf)*skinPrint,.282,lips);
    vec3 base=mix(vec3(.54,.312,.227),vec3(.43,.222,.145),man);
    vec3 complexion=mix(base,vec3(.29,.113,.11),lips);
    vec3 moonBase=mix(vec3(.059,.059,.063),vec3(.054,.054,.058),man);
    complexion=mix(complexion,mix(moonBase,vec3(.044,.041,.045),lips),elf);
    vec3 albedo=clamp(dye/complexion,.19,2.);
    vec3 neutral=vec3(dot(albedo,vec3(.39,.46,.15)));
    albedo=mix(neutral,albedo,.44+.216*elf+.09*dwarf);
    albedo=pow(albedo,vec3(.818-elf*.12-.009*dwarf));
    diffuseColor.rgb*=mix(vec3(1.),albedo,inkWeight);
    // Cool the shadows just below the orbit and soften the saturated
    // colours on the cheeks. Keep this response in head space so a turn
    // toward a fire still changes the skin colour under real light.
    vec2 pouch=(vec2(cheekX,vBind.y)-vec2(.054,1.968))/vec2(.035,.013);
    float underEye=front*(1.-smoothstep(.19,1.33,dot(pouch,pouch)));
    float cheekbone=front*smoothstep(.03,.068,cheekX)*(1.-smoothstep(.012,.049,abs(vBind.y-1.947)));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.978,1.085,1.13),skin*(1.-elf));
    diffuseColor.rgb*=1.+skin*(1.-elf)*(
      vec3(-.055,.046,.128)*cheekbone+vec3(-.024,.075,.149)*underEye
      +vec3(-.029,.11,.21)*dwarf);
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.,1.102,1.22),lips*(1.-elf));
    // Ash skin has little natural redness. Desaturate only albedo,
    // preserving illumination from the environment, torches and spells.
    vec3 ash = vec3(dot(diffuseColor.rgb,vec3(.31,.48,.21)));
    diffuseColor.rgb=mix(diffuseColor.rgb,ash*vec3(1.038,1.082,1.133),elf*(.93-.54*lips));
    // The true microrelief stays attached while a broader response in
    // roughness makes a highlight break up over a pore or a healed cut.
    float valley=clamp(1.-dot(albedo,vec3(.3,.55,.15)),-.6,.6);
    skinDepth-=.165*inkWeight*valley;
    roughnessFactor+=.084*inkWeight*valley-.032*cheekbone;
    // Raised vermilion catches a narrow, broken reflection. Preserve
    // vertical furrows in the normal and leave the lip corners matte.
    float softLip=1.-smoothstep(.018,.045,cheekX);
    roughnessFactor-=lips*(.024+.117*softLip+.031*grain.y);
    roughnessFactor+=skin*underEye*.069;
  }
`
