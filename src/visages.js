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
  for (let i = start; i < g.xyz.length / 3; i++) {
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
  if(vPattern.x>0. && (skin+lips)>.5){
    float dwarf=step(2.,vPattern.x);
    float elf=step(1.,vPattern.x)-dwarf;
    vec2 st = vec2(fract(vPattern.x),vPattern.y);
    vec3 dye = dwarf>.5?texture2D(copperPigment,st).rgb:elf>.5?texture2D(moonPigment,st).rgb:texture2D(pigment,st).rgb;
    float man = step(.5,st.x);
    float cheekX = abs(vBind.x);
    float front = smoothstep(.07,.127,vBind.z);
    // Keep the mobile lids and brows free of any baked-in eye shapes.
    vec2 socket=(vec2(cheekX,vBind.y)-vec2(.05,1.988))/vec2(.031,.017);
    float blink=smoothstep(.78,1.29,length(socket));
    float orbit=(1.-smoothstep(.013,.027,abs(vBind.y-2.011)))*smoothstep(.009,.025,cheekX);
    float hairline=1.-smoothstep(2.037,2.079,vBind.y+1.6*cheekX*cheekX);
    float edge=1.-smoothstep(.088,.125,cheekX);
    float lower=smoothstep(1.806,1.835,vBind.y-.98*cheekX*cheekX);
    float beard=1.-(1.-elf)*man*(1.-smoothstep(1.875,1.928,vBind.y-4.*cheekX*cheekX));
    float skinPrint=blink*(1.-.91*orbit)*front*hairline*edge*lower*beard;
    float inkWeight=step(.0001,dye.r)*mix(.92*skinPrint,.8,lips);
    vec3 base=mix(vec3(.54,.312,.227),vec3(.43,.222,.145),man);
    vec3 complexion=mix(base,vec3(.29,.103,.08),lips);
    vec3 moonBase=mix(vec3(.059,.059,.063),vec3(.054,.054,.058),man);
    complexion=mix(complexion,mix(moonBase,vec3(.039,.039,.042),lips),elf);
    vec3 albedo=clamp(dye/complexion,.19,2.);
    vec3 neutral=vec3(dot(albedo,vec3(.39,.46,.15)));
    albedo=mix(neutral,albedo,.46+.243*elf+.19*dwarf);
    albedo=pow(albedo,vec3(.73-elf*.042+.14*dwarf));
    diffuseColor.rgb*=mix(vec3(1.),albedo,inkWeight);
    // Graphite skin has little natural redness. Desaturate only albedo,
    // preserving illumination from the environment, torches and spells.
    vec3 graphite = vec3(dot(diffuseColor.rgb,vec3(.31,.48,.21)));
    diffuseColor.rgb=mix(diffuseColor.rgb,graphite*vec3(.938,1.01,1.06),elf*(.94-.34*lips));
    // The true microrelief stays attached while a broader response in
    // roughness makes a highlight break up over a pore or a healed cut.
    float valley=clamp(1.-dot(albedo,vec3(.3,.55,.15)),-.6,.6);
    skinDepth-=.24*inkWeight*valley;
    roughnessFactor+=.156*inkWeight*valley;
  }
`
