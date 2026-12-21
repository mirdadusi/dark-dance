import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { vaultAt, vaultTask } from './vaults.js'
import { height } from '../../world/land.js'
import { isFighter } from '../../core/siege.js'

// One set of bronze seals serves all three buildings. Rune light is personal
// even when two mages share a hall at different stages of the same oath.
export function vaultSigns(scene, glyph, halo) {
  const ring = new T.TorusGeometry(0.78, 0.038, 5, 40).rotateX(-Math.PI / 2)
  const stones = mergeGeometries([
    ring,
    new T.CylinderGeometry(0.71, 0.81, 0.07, 12),
    new T.CylinderGeometry(0.34, 0.52, 0.11, 8).translate(0, 0.068, 0),
  ])
  const bronze = new T.MeshStandardMaterial({ color: 0xb89556, metalness: 0.71, roughness: 0.36 })
  const gem = new T.OctahedronGeometry(0.15).scale(1, 1.9, 1)
  const runes = new Map()
  function seal(slot) {
    const base = new T.Group()
    const sigil = glyph(0xffca74, 2.7, 0.91)
    const light = halo(0xffc867, 1.56)
    const crystal = new T.Mesh(
      gem,
      new T.MeshStandardMaterial({ color: 0xffe98e, emissive: 0xffba57, emissiveIntensity: 1.1 }),
    )
    sigil.position.y = 0.17
    base.add(new T.Mesh(stones, bronze), sigil, light, crystal)
    scene.add(base)
    const node = { base, crystal, sigil, light }
    runes.set(slot, node)
    return node
  }
  return (hero, w, t, label) => {
    for (const n of runes.values()) n.base.visible = false
    const v = vaultAt(hero)
    if (!v || isFighter(w, hero)) return
    const task = vaultTask(w, hero, v)
    for (const a of v.places) {
      const d = Math.hypot(a.x - hero.x, a.z - hero.z)
      if (d > 24 || a.slot === 5) continue
      const { base, crystal, sigil, light } = runes.get(a.slot) ?? seal(a.slot)
      base.visible = true
      base.position.set(a.x, height(a.x, a.z) + 0.065, a.z)
      const active = task.slots.includes(a.slot)
      sigil.visible = light.visible = crystal.visible = active
      if (!active) continue
      const tint = a.slot === 6 ? 0x65efcd : a.slot === 7 ? 0xff8167 : 0xffd070
      light.material.color.setHex(tint)
      crystal.material.emissive.setHex(tint)
      sigil.rotation.y = t * 0.27
      crystal.position.y = light.position.y = 1 + 0.09 * Math.sin(t * 2.7 + a.slot)
      crystal.rotation.y = t
      if (d < 16) label(a)
    }
  }
}
