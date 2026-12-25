import * as T from 'three'

// Each renderer has one shadow-casting light. Release both owned attachments
// together, but leave the map empty until after prepareShadows().
export function configureShadows(renderer, light, side) {
  const { shadow } = light
  renderer.shadowMap.enabled = !!side
  // The number of casting lights invalidates Three's cached shader choice
  // when the user changes only the shadow override.
  light.castShadow = !!side
  if (shadow.mapSize.x === side && shadow.mapSize.y === side) return
  shadow.map?.dispose()
  shadow.map = null
  shadow.mapSize.set(side, side)
  renderer.shadowMap.needsUpdate = !!side
}

// Three r187 WebGLLights samples only depth for PCF. Keep its exact depth
// settings and narrow the unused WebGL colour attachment from RGBA8 to R8.
export function ensureShadowTarget(renderer, light) {
  const { shadow } = light
  if (!renderer.shadowMap.enabled || !light.castShadow || shadow.map) return
  const { capabilities } = renderer
  if (!renderer.isWebGLRenderer || !capabilities.isWebGL2 || capabilities.reversedDepthBuffer ||
      renderer.shadowMap.type !== T.PCFShadowMap || !light.isDirectionalLight || shadow.getViewportCount() !== 1) return
  const extent = shadow.getFrameExtents()
  const { x, y } = shadow.mapSize
  if (extent.x !== 1 || extent.y !== 1 || x > capabilities.maxTextureSize || y > capabilities.maxTextureSize) return

  const depthTexture = new T.DepthTexture(x, y, T.UnsignedIntType)
  depthTexture.name = light.name + '.shadowMap'
  depthTexture.compareFunction = T.LessEqualCompare
  depthTexture.minFilter = depthTexture.magFilter = T.LinearFilter
  shadow.map = new T.WebGLRenderTarget(x, y, { format: T.RedFormat, type: T.UnsignedByteType, depthTexture })
  shadow.camera.updateProjectionMatrix()
}
