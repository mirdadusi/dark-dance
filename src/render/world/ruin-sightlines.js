import * as T from 'three'
import { boxContact } from './contact.js'

// Project a finite eye-to-chest segment and a world-space box onto the three
// coordinate axes and the normals of the segment crossed with those axes.
// A positive gap means the sightline misses the section. The soft margin
// starts just outside its silhouette, so approaching columns recede together.
export function ruinVisibility(eye, hero, { min, max }) {
  const x = (eye.x - hero.x) * .5, y = (eye.y - hero.y) * .5, z = (eye.z - hero.z) * .5
  const w = (max.x - min.x) * .5, h = (max.y - min.y) * .5, d = (max.z - min.z) * .5
  const a = hero.x + x - min.x - w, b = hero.y + y - min.y - h, c = hero.z + z - min.z - d
  const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z)
  const extent = Math.max(Math.abs(a) - ax - w, Math.abs(b) - ay - h, Math.abs(c) - az - d)
  if (extent >= .7) return 1
  const gap = Math.max(
    extent,
    (Math.abs(a * z - c * x) - w * az - d * ax) / Math.max(.001, Math.sqrt(x*x + z*z)),
    (Math.abs(a * y - b * x) - w * ay - h * ax) / Math.max(.001, Math.sqrt(x*x + y*y)),
    (Math.abs(b * z - c * y) - h * az - d * ay) / Math.max(.001, Math.sqrt(y*y + z*z)),
  )
  const t = Math.max(0, Math.min(1, (gap - .08) / .62))
  return t * t * (3 - 2 * t)
}

// Do not apply a solid footing to passing animals or to a broad-phase
// aggregate. Only individual sections and stone pieces have a contact edge.
export function stoneVisibility(eye, hero, box) {
  const clear = ruinVisibility(eye, hero, box)
  if (clear === 1) return clear
  const { min, max } = box
  const x = (max.x + min.x) * .5, z = (max.z + min.z) * .5
  const contact = boxContact(hero, x, z, max.x - x, max.z - z)
  if (!contact) return clear
  // The padded box can graze the endpoint even when the column stands
  // beyond the mage. Leave that side solid as the camera turns away.
  const dx = eye.x - hero.x, dz = eye.z - hero.z
  const side = ((hero.x - x) * dx + (hero.z - z) * dz) / Math.max(.001, Math.hypot(dx, dz, eye.y - hero.y))
  return Math.max(clear, contact * (.2 + .8 * T.MathUtils.smoothstep(side, 0, .45)))
}

// A standalone mesh needs just one draw. Keep the opaque material shared,
// creating a private blended variant only if this object crosses the lens.
export function meshFade(mesh) {
  const solid = mesh.material
  let blend
  return alpha => {
    if (alpha === 1) {
      mesh.material = solid
      return
    }
    if (!blend) {
      blend = solid.clone()
      blend.onBeforeCompile = solid.onBeforeCompile
      blend.transparent = true
      blend.depthWrite = false
    }
    blend.opacity = alpha
    blend.visible = alpha > 0
    mesh.material = blend
  }
}

// Share the existing vertex data and draw only the connected pieces of a
// partially obscuring section. The compact culler rearranges the live index,
// so reduced views use its immutable compact source and their own draw range.
export function ruinSections(item, chunks, sections, reduced, compact) {
  const source = item.geometry
  const mask = new T.BufferAttribute(new Uint8Array(source.attributes.position.count), 1)
  mask.setUsage(T.DynamicDrawUsage)
  source.setAttribute('hiddenSection', mask)
  const lowIndex = reduced && new T.BufferAttribute(reduced, 1)
  let vertex = 0, index = 0, low = 0, last
  for (const chunk of chunks) {
    const section = sections.get(chunk)
    const size = chunk.attributes.position.count
    const length = chunk.index.count
    const short = reduced ? compact.get(chunk).length : 0
    if (section) {
      if (section !== last?.section) {
        const view = new T.BufferGeometry()
        view.attributes = source.attributes
        view.index = source.index
        const material = item.material.clone()
        material.transparent = true
        material.depthWrite = false
        material.side = T.FrontSide
        const fade = new T.Mesh(view, material)
        fade.visible = false
        fade.receiveShadow = true
        fade.frustumCulled = false
        item.add(fade)
        last = { section, mask, vertex, index, low, fade, source, lowIndex, size: 0, length: 0, short: 0 }
        section.runs.push(last)
      }
      last.size += size
      last.length += length
      last.short += short
    } else last = undefined
    vertex += size
    index += length
    low += short
  }
}

export function coverRuins(sections, eye, hero, reduced) {
  for (const section of sections) {
    let alpha = 1
    for (const box of section.bounds) {
      alpha = Math.min(alpha, stoneVisibility(eye, hero, box))
      if (alpha === 0) break
    }
    const switchPass = (alpha === 1) !== (section.alpha === 1)
    section.alpha = alpha
    for (const run of section.runs) {
      const { mask, vertex, size, fade } = run
      if (switchPass) {
        mask.array.fill(alpha === 1 ? 0 : 1, vertex, vertex + size)
        mask.addUpdateRange(vertex, size)
        mask.needsUpdate = true
      }
      fade.visible = alpha > 0 && alpha < 1
      if (!fade.visible) continue
      fade.material.opacity = alpha
      const light = reduced && run.lowIndex
      fade.geometry.index = light || run.source.index
      fade.geometry.setDrawRange(light ? run.low : run.index, light ? run.short : run.length)
    }
  }
}
