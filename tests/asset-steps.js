import assert from 'node:assert/strict'
import { DirectionalLight, LessEqualCompare, LinearFilter, NoColorSpace, PCFShadowMap,
  RedFormat, SRGBColorSpace, UnsignedByteType, UnsignedIntType } from 'three'
import { configureShadows, ensureShadowTarget } from '../src/render/shadow-target.js'
import { groundTiles } from '../src/render/ground-tiles.js'

function fixture(mobile) {
  const calls = []
  const loader = { load(url, accept, progress, reject) { calls.push({ url, accept, reject }) } }
  const versions = {}
  for (const kind of ['diff', 'nor_gl']) {
    versions['forest_ground_04_' + kind + '_512.webp'] = 'small'
    versions['forest_ground_04_' + kind + '_1k.jpg'] = 'large'
  }
  const library = groundTiles(loader, versions)
  library.start({ mobile, quality: mobile ? .75 : 2 }, true)
  return { ...library, calls }
}

export const assetSteps = {
  'a WebGL renderer using directional PCF shadows'(c) {
    c.renderer = { isWebGLRenderer: true, capabilities: { isWebGL2: true, maxTextureSize: 4096 },
      shadowMap: { enabled: true, type: PCFShadowMap } }
    c.light = new DirectionalLight()
    c.light.castShadow = true
  },
  'the player selects Ultra then disables and restores shadows'(c) {
    c.disposed = 0
    for (const side of [2048, 0, 2048]) {
      configureShadows(c.renderer, c.light, side)
      ensureShadowTarget(c.renderer, c.light)
      const target = c.light.shadow.map
      if (!side) assert.equal(target, null)
      else target.addEventListener('dispose', () => c.disposed++)
    }
  },
  'keep full depth and linear comparison with one byte of scratch colour per pixel'(c) {
    const { width, height, texture, depthTexture } = c.light.shadow.map
    assert.deepEqual([width, height, c.disposed], [2048, 2048, 1])
    assert.deepEqual([texture.format, texture.type], [RedFormat, UnsignedByteType])
    assert.deepEqual([depthTexture.type, depthTexture.compareFunction, depthTexture.minFilter, depthTexture.magFilter],
      [UnsignedIntType, LessEqualCompare, LinearFilter, LinearFilter])
    c.light.shadow.dispose()
  },
  'the same forest material on a Low tablet and an Ultra desktop'(c) {
    c.renderers = [fixture(true), fixture(false)]
  },
  'each renderer asks twice for the forest normal'(c) {
    for (const view of c.renderers) {
      view.map = view.surface('forest_ground_04', true)
      assert.equal(view.map, view.surface('forest_ground_04', true))
    }
  },
  'each fetches one revision and only the tablet asks for the prefiltered map'(c) {
    const prefix = './assets/forest_ground_04_nor_gl_'
    for (const [i, view] of c.renderers.entries()) {
      assert.deepEqual(view.calls.map(job => job.url), [prefix + (i ? '1k.jpg?tile=large' : '512.webp?tile=small')])
      const side = i ? 1024 : 512
      view.calls[0].accept({ width: side, height: side })
      assert.equal(view.map.flipY, !!i)
      assert.equal(view.map.anisotropy, i ? 4 : 1)
      assert.equal(view.map.colorSpace, NoColorSpace)
    }
  },
  'a Low startup where the small forest colour map cannot be decoded'(c) {
    c.view = fixture(true)
    c.tile = c.view.surface('forest_ground_04')
    c.view.calls[0].reject()
  },
  'the original image finishes loading'(c) {
    c.image = { width: 1024, height: 1024 }
    c.view.calls[1].accept(c.image)
  },
  'the same material receives the original with its colour and orientation intact'(c) {
    assert.equal(c.view.surface('forest_ground_04'), c.tile)
    assert.equal(c.view.calls.length, 2)
    assert.equal(c.view.calls[1].url, './assets/forest_ground_04_diff_1k.jpg?tile=large')
    assert.equal(c.tile.image, c.image)
    assert.equal(c.tile.flipY, true)
    assert.equal(c.tile.anisotropy, 4)
    assert.equal(c.tile.colorSpace, SRGBColorSpace)
    assert.equal(c.tile.version, 1)
  },
}
