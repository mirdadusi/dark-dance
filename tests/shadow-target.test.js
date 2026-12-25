import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { WebGLShadowMap } from 'three/src/renderers/webgl/WebGLShadowMap.js'
import { WebGLLights } from 'three/src/renderers/webgl/WebGLLights.js'
import { configureShadows, ensureShadowTarget } from '../src/render/shadow-target.js'

// Exercise Three's real allocation and sampler selection without a GL context.
function fixture() {
  const renderer = {
    isWebGLRenderer: true,
    capabilities: { isWebGL2: true, maxTextureSize: 4096, reversedDepthBuffer: false },
    getRenderTarget: () => null,
    getActiveCubeFace: () => 0,
    getActiveMipmapLevel: () => 0,
    setRenderTarget() {},
    clear() {},
    state: {
      buffers: { color: { setClear() {} }, depth: { getReversed: () => false, setTest() {} } },
      setBlending() {}, setScissorTest() {}, viewport() {},
    },
  }
  renderer.shadowMap = new WebGLShadowMap(renderer, {}, renderer.capabilities)
  renderer.shadowMap.enabled = true
  const light = new T.DirectionalLight()
  light.castShadow = true
  light.updateMatrixWorld()
  const draw = () => renderer.shadowMap.render([light], new T.Scene(), new T.PerspectiveCamera())
  return { renderer, light, draw }
}

test('directional PCF samples native depth with a one-byte colour attachment at every quality', () => {
  for (const side of [1024, 1536, 2048]) {
    const { renderer, light, draw } = fixture()
    const native = fixture()
    native.light.shadow.mapSize.set(side, side)
    native.light.shadow.camera.left = light.shadow.camera.left = -22
    native.draw()
    configureShadows(renderer, light, side)
    ensureShadowTarget(renderer, light)
    draw()
    assert.deepEqual(light.shadow.matrix.elements, native.light.shadow.matrix.elements)
    const target = light.shadow.map
    assert.equal(target.texture.format, T.RedFormat)
    assert.equal(target.texture.type, T.UnsignedByteType)
    assert.equal(target.texture.generateMipmaps, false)
    assert.deepEqual([target.width, target.height], [side, side])
    const depth = target.depthTexture
    assert.deepEqual([depth.image.width, depth.image.height], [side, side])
    assert.equal(depth.renderTarget, target)
    assert.equal(depth.format, T.DepthFormat)
    assert.equal(depth.type, T.UnsignedIntType)
    assert.equal(depth.compareFunction, T.LessEqualCompare)
    assert.equal(depth.minFilter, T.LinearFilter)
    assert.equal(depth.magFilter, T.LinearFilter)
    for (const key of ['format', 'type', 'compareFunction', 'minFilter', 'magFilter', 'generateMipmaps'])
      assert.equal(depth[key], native.light.shadow.map.depthTexture[key], key)
    const lights = new WebGLLights()
    lights.setup([light])
    assert.equal(lights.state.directionalShadowMap[0], depth)
  }
})

test('switching shadows off and on invalidates the previous lighting setup at fixed quality', () => {
  const { renderer, light } = fixture()
  const lights = new WebGLLights()
  let version
  for (const side of [2048, 0, 2048]) {
    configureShadows(renderer, light, side)
    ensureShadowTarget(renderer, light)
    lights.setup([light])
    assert.equal(lights.state.directionalShadowMap.length, side ? 1 : 0)
    assert.notEqual(lights.state.version, version)
    version = lights.state.version
  }
})

test('a size change releases the old target and keeps the map vacant for program preparation', () => {
  const { renderer, light, draw } = fixture()
  renderer.shadowMap.autoUpdate = false
  let releases = 0
  for (const side of [2048, 1536, 1024]) {
    configureShadows(renderer, light, side)
    assert.equal(light.shadow.map, null)
    assert.equal(renderer.shadowMap.needsUpdate, true)
    ensureShadowTarget(renderer, light)
    const target = light.shadow.map
    target.addEventListener('dispose', () => releases++)
    draw()
    configureShadows(renderer, light, side)
    ensureShadowTarget(renderer, light)
    assert.equal(light.shadow.map, target)
    assert.equal(renderer.shadowMap.needsUpdate, false)
  }
  assert.equal(releases, 2)
  for (let i = 0; i < 2; i++) {
    configureShadows(renderer, light, 0)
    ensureShadowTarget(renderer, light)
    draw()
    assert.equal(light.shadow.map, null)
    assert.equal(renderer.shadowMap.enabled, false)
    assert.equal(releases, 3)
  }
  configureShadows(renderer, light, 2048)
  ensureShadowTarget(renderer, light)
  draw()
  assert.equal(light.shadow.map.width, 2048)
  assert.equal(light.shadow.map.texture.format, T.RedFormat)
})

test('leave other shadow modes and unsupported layouts to Three', () => {
  const { renderer, light, draw } = fixture()
  for (const type of [T.BasicShadowMap, T.VSMShadowMap]) {
    renderer.shadowMap.type = type
    ensureShadowTarget(renderer, light)
    assert.equal(light.shadow.map, null)
  }
  renderer.shadowMap.type = T.PCFShadowMap
  for (const other of [new T.SpotLight(), new T.PointLight()]) {
    other.castShadow = true
    ensureShadowTarget(renderer, other)
    assert.equal(other.shadow.map, null)
  }
  for (const options of [{ isWebGL2: false }, { reversedDepthBuffer: true }, { maxTextureSize: 256 }]) {
    ensureShadowTarget({ ...renderer, capabilities: { ...renderer.capabilities, ...options } }, light)
    assert.equal(light.shadow.map, null)
  }
  light.shadow.getFrameExtents().set(2, 1)
  ensureShadowTarget(renderer, light)
  assert.equal(light.shadow.map, null)
  light.shadow.getFrameExtents().set(1, 1)
  draw()
  const native = light.shadow.map
  assert.equal(native.texture.format, T.RGBAFormat)
  ensureShadowTarget(renderer, light)
  assert.equal(light.shadow.map, native)
})
