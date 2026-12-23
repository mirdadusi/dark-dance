import { compactSkin } from './patch-index.js'

// Active meshes can share a suit across actors and renderers. Only the
// *last* release puts its buffers in the idle list. Re-equipping it removes
// it from the list before the previous outfit can trigger an eviction.
export function patternCache(limit = 16 * 1024 * 1024) {
  const shapes = new Map()
  const records = new WeakMap()
  const owners = new WeakMap()
  const idle = new Map()
  let bytes = 0

  function set(key, geometry, patches = []) {
    let size = geometry.index.array.byteLength
    for (const attr of Object.values(geometry.attributes)) size += attr.array.byteLength
    shapes.set(key, geometry)
    const grid = new Uint16Array(patches)
    records.set(geometry, { key, size: size + grid.byteLength, grid, users: 0 })
  }

  function release(mesh) {
    const geometry = owners.get(mesh)
    if (!geometry) return
    owners.delete(mesh)
    const record = records.get(geometry)
    if (--record.users) return
    idle.set(geometry, record)
    bytes += record.size
    while (bytes > limit) {
      const [old, entry] = idle.entries().next().value
      idle.delete(old)
      shapes.delete(entry.key)
      records.delete(old)
      bytes -= entry.size
      entry.compact?.dispose()
      old.dispose()
    }
  }

  // Ownership stays with the original geometry. A portrait and two mages
  // can share the same vertex buffers without changing each other's LOD.
  function display(mesh, constrained) {
    const original = owners.get(mesh)
    if (!constrained) {
      mesh.geometry = original
      return
    }
    const entry = records.get(original)
    if (!entry.compact) {
      if (!entry.grid.length) return
      entry.compact = compactSkin(original, entry.grid)
      entry.size += entry.compact.index.array.byteLength - entry.grid.byteLength
      entry.grid = null
    }
    mesh.geometry = entry.compact
  }

  function attach(mesh, geometry = mesh.geometry) {
    if (owners.get(mesh) === geometry) return
    const record = records.get(geometry)
    record.users++
    if (idle.delete(geometry)) bytes -= record.size
    release(mesh)
    owners.set(mesh, geometry)
    mesh.geometry = geometry
  }
  return { has: (key) => shapes.has(key), get: (key) => shapes.get(key), set, attach, release, display }
}
