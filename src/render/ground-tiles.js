import { Texture, SRGBColorSpace, RepeatWrapping } from 'three'

export const commonTiles = ['forest_ground_04', 'cobblestone_floor_08', 'rock_wall_08', 'wood_planks']

export function groundTiles(loader, versions) {
  const maps = new Map()
  let compact = false
  function start(settings, canResize = typeof createImageBitmap === 'function') {
    // Called once per view, including retries after failed initialization.
    // Late callbacks continue to own only their previous textures.
    maps.clear()
    compact = settings.mobile && settings.quality < 1 && canResize
  }
  function url(file) {
    return './assets/' + file + (versions[file] ? '?tile=' + versions[file] : '')
  }
  function surface(name, normal = false) {
    const key = name + (normal ? '_nor_gl' : '_diff')
    if (maps.has(key)) return maps.get(key)
    const texture = new Texture()
    texture.userData.landscapeTile = true
    texture.wrapS = texture.wrapT = RepeatWrapping
    texture.anisotropy = 4
    if (!normal) texture.colorSpace = SRGBColorSpace
    maps.set(key, texture)
    function ready(image) {
      texture.image = image
      texture.needsUpdate = true
    }
    const original = () => loader.load(url(key + '_1k.jpg'), ready)
    const small = key + '_512.webp'
    if (compact && versions[small] && commonTiles.includes(name)) {
      // Start fallback from inside ImageLoader's callback, before the
      // loading manager ends the batch. Keep the same Texture identity.
      loader.load(url(small), image => {
        if (image.width !== 512 || image.height !== 512) return original()
        texture.flipY = false
        texture.anisotropy = 1
        ready(image)
      }, undefined, original)
    } else original()
    return texture
  }

  function warmGround(renderer) {
    for (const tile of commonTiles) {
      for (const normal of [false, true]) {
        const tex = surface(tile, normal)
        if (tex.image?.complete && tex.image.naturalWidth) renderer.initTexture(tex)
      }
    }
  }
  return { surface, warmGround, start }
}
