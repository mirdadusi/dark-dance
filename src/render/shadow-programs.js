import * as T from 'three'

// compileAsync(scene) only prepares the colour pass. On first entry the
// shadow pass otherwise compiles all of its depth variants inside render().
// Compile one sample per caster style without cloning rigs or vertex arrays.
export function prepareShadows(renderer, scene, light) {
  if (!renderer.shadowMap.enabled || !light.castShadow || light.shadow.map) return
  const samples = new T.Group()
  const variants = new Set()
  const opposite = [T.BackSide, T.FrontSide, T.DoubleSide]
  scene.traverseVisible(object => {
    if (!object.isMesh || !object.castShadow || object.customDepthMaterial) return
    const source = object.material
    if (Array.isArray(source) || !source.visible) return
    const side = source.shadowSide ?? opposite[source.side]
    const { map = null, alphaMap = null, alphaTest = 0 } = source
    const key = [object.type, !!object.isInstancedMesh, !!object.instanceColor, side,
      !!map, !!alphaMap, alphaTest > 0].join()
    if (variants.has(key)) return
    variants.add(key)
    const depth = new T.MeshDepthMaterial({ side, map, alphaMap, alphaTest, toneMapped: false })
    const mesh = object.isSkinnedMesh ? new T.SkinnedMesh(object.geometry, depth)
      : object.isInstancedMesh ? new T.InstancedMesh(object.geometry, depth, 0)
      : new T.Mesh(object.geometry, depth)
    if (object.instanceColor) mesh.instanceColor = object.instanceColor
    samples.add(mesh)
  })
  if (!samples.children.length) return
  const release = held => {
    for (const mesh of samples.children) {
      const depth = mesh.material
      // The first real shadow draw may miss a character variant entirely.
      // Keep just its texture-free program owner until another replaces it.
      // No temporary mesh, geometry or skeleton enters the renderer cache.
      if (held && mesh.isSkinnedMesh && !depth.map && !depth.alphaMap && !depth.alphaTest) {
        held.get(depth.side)?.dispose()
        held.set(depth.side, depth)
      } else depth.dispose()
    }
  }
  // Match Three's linear depth pass with the live lights and without
  // world fog. Restore all render state before the first asynchronous wait.
  const target = new T.WebGLRenderTarget(1, 1)
  const previous = renderer.getRenderTarget()
  const fog = scene.fog
  try {
    scene.fog = null
    renderer.setRenderTarget(target)
    return { ready: renderer.compileAsync(samples, light.shadow.camera, scene), release }
  } catch (error) {
    release()
    throw error
  } finally {
    scene.fog = fog
    renderer.setRenderTarget(previous)
    target.dispose()
  }
}
