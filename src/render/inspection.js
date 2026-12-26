import { BufferGeometry } from 'three'

// Arms are part of the skinned robe. Only the weapon, built last, gets
// excluded in a close shot. Preserve the shared mesh's draw range for other
// characters, the world view, and the full figure in the mirror.
const views = new WeakMap()

export function inspectionGeometry(geometry, framing) {
  const count = geometry.userData.garmentIndices
  if (!count || (framing !== 'face' && framing !== 'armor')) return geometry
  if (views.has(geometry)) return views.get(geometry)
  const detail = new BufferGeometry()
  detail.setIndex(geometry.index)
  for (const [name, attribute] of Object.entries(geometry.attributes)) detail.setAttribute(name, attribute)
  detail.setDrawRange(0, count)
  // The mirror can be the only renderer to upload these attributes. Its
  // VAO belongs to the cropped geometry and survives a WeakMap eviction.
  // Wait for the owner's disposal so another wearer can keep using them.
  function retire() {
    geometry.removeEventListener('dispose', retire)
    views.delete(geometry)
    detail.dispose()
  }
  geometry.addEventListener('dispose', retire)
  views.set(geometry, detail)
  return detail
}
