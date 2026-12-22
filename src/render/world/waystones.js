import { reaches } from '../../world/frontier.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { height } from '../../world/land.js'
import { WILDS } from '../../world/places.js'
import { plinths } from '../../world/ranges.js'

// A little astrolabe set in a pronged basalt crown. Each colour matches the
// chart and the etched arrival circle. Share both geometry and materials.
export function* waystones(scene, surface, glyph, halo) {
  function drum(top, foot, y, h, sides = 8) {
    return new T.CylinderGeometry(top, foot, h, sides).translate(0, y, 0)
  }
  const basalt = mergeGeometries([
    drum(0.66, 0.79, 0.05, 0.41),
    drum(0.52, 0.61, 0.41, 0.3),
    drum(0.29, 0.48, 1.17, 1.32),
    drum(0.47, 0.31, 1.87, 0.17),
    ...[-1, 1].map((s) =>
      drum(0.025, 0.16, 0, 1.43, 5)
        .rotateZ(-s * 0.23)
        .translate(s * 0.48, 2.4, 0),
    ),
  ])
  yield
  const brass = mergeGeometries([
    drum(0.63, 0.67, 0.26, 0.075),
    drum(0.5, 0.53, 0.58, 0.087),
    drum(0.39, 0.39, 1.36, 0.063),
    drum(0.53, 0.43, 1.96, 0.14),
    new T.TorusGeometry(0.435, 0.028, 8, 48).translate(0, 2.51, 0),
  ])
  const iron = new T.MeshStandardMaterial({ color: 0xb99158, roughness: 0.32, metalness: 0.71 })
  const stone = new T.MeshStandardMaterial({
    color: 0x9ca8bc,
    roughness: 0.8,
    map: surface('rock_wall_08'),
    normalMap: surface('rock_wall_08', true),
  })
  // Rotating the camera can put a three-metre pylon in front of the
  // mage. Dissolve only the part between the camera and the player.
  const focus = { value: new T.Vector3() }
  function reveal(material) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.guideFocus = focus
      shader.fragmentShader =
        'uniform vec3 guideFocus;\n' +
        shader.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          `#include <clipping_planes_fragment>
        vec3 delta = vViewPosition + (viewMatrix*vec4(guideFocus, 1.)).xyz;
        if (delta.z<0.) {
          float opacity = smoothstep(.96, 2.45, length(delta.xy));
          if(opacity < fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard;
        }`,
        )
    }
    return material
  }
  reveal(stone)
  reveal(iron)
  const crystal = new T.OctahedronGeometry(0.21).scale(1, 1.58, 1)
  const guides = []
  for (const [i, { x, z, color }] of [...WILDS, ...reaches].entries()) {
    yield
    const anchor = plinths[i]
    const group = new T.Group()
    group.position.set(anchor.x, height(anchor.x, anchor.z), anchor.z)
    group.rotation.y = Math.atan2(x - anchor.x, z - anchor.z)
    const pedestal = new T.Mesh(basalt, stone)
    pedestal.castShadow = pedestal.receiveShadow = true
    const gem = new T.Mesh(
      crystal,
      new T.MeshStandardMaterial({
        color: 0x9daece,
        emissive: color,
        emissiveIntensity: 1.75,
        flatShading: true,
        metalness: 0.22,
        roughness: 0.12,
      }),
    )
    reveal(gem.material)
    gem.position.y = 2.51
    const glow = halo(color, 2.4)
    glow.position.copy(gem.position)
    group.add(pedestal, new T.Mesh(brass, iron), gem, glow)
    const seal = glyph(color, 5.55, 0.79)
    seal.position.set(x, height(x, z) + 0.055, z)
    scene.add(group, seal)
    guides.push({ group, seal, gem, glow, x, z })
  }
  return (x, z, t) => {
    focus.value.set(x, height(x, z) + 1.08, z)
    for (const g of guides) {
      const d = Math.hypot(g.x - x, g.z - z)
      g.group.visible = g.seal.visible = d < 42
      if (!g.group.visible) continue
      g.gem.rotation.y = t * 1.12
      g.seal.rotation.y = t * 0.087
      g.glow.material.opacity = (0.66 + 0.18 * Math.cos(t * 2.7)) * (1 - T.MathUtils.smoothstep(d, 17, 35))
    }
  }
}
