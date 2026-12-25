// node tools/mobile-tiles.mjs [--write]
// Verify the old Chromium upload against the packed files without network access.
// Only regeneration needs the locally installed cwebp command.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { commonTiles } from '../src/render/ground-tiles.js'

const write = process.argv[2] === '--write'
const assets = new URL('../public/assets/', import.meta.url)
const browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
try {
  const page = await browser.newPage()
  console.log('Chromium', browser.version())
  await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2')
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
    gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer())
    const pixels = source => {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
      const bytes = new Uint8Array(512 * 512 * 4)
      gl.readPixels(0, 0, 512, 512, gl.RGBA, gl.UNSIGNED_BYTE, bytes)
      if (gl.getError() || gl.isContextLost()) throw Error('Readback failed')
      return bytes
    }
    const decode = async src => {
      const image = new Image()
      image.src = src
      await image.decode()
      return image
    }
    window.reference = async ({ src, write }) => {
      const begin = performance.now()
      const image = await decode(src)
      const bitmap = await createImageBitmap(image, {
        resizeWidth: 512, resizeHeight: 512, resizeQuality: 'medium',
        imageOrientation: 'flipY', colorSpaceConversion: 'none',
      })
      const ms = performance.now() - begin
      window.expected = pixels(bitmap)
      let png
      if (write) {
        const c = document.createElement('canvas')
        c.width = c.height = 512
        c.getContext('2d').drawImage(bitmap, 0, 0)
        png = c.toDataURL().split(',')[1]
      }
      bitmap.close()
      return { png, ms }
    }
    window.compare = async src => {
      const begin = performance.now()
      const image = await decode(src)
      const ms = performance.now() - begin
      if (image.width !== 512 || image.height !== 512) throw Error('Wrong tile size')
      const data = pixels(image)
      return { ms, changed: data.reduce((n, b, i) => n + (b !== window.expected[i]), 0) }
    }
  })
  let large = 0, small = 0, resizeMs = 0, decodeMs = 0
  for (const tile of commonTiles) for (const kind of ['diff', 'nor_gl']) {
    const stem = tile + '_' + kind
    const original = readFileSync(new URL(stem + '_1k.jpg', assets))
    const target = new URL(stem + '_512.webp', assets)
    const src = 'data:image/jpeg;base64,' + original.toString('base64')
    const reference = await page.evaluate(input => window.reference(input), { src, write })
    const encoded = write ? execFileSync('cwebp', ['-quiet', '-lossless', '-m', '6', '-q', '100', '-o', '-', '--', '-'],
      { input: Buffer.from(reference.png, 'base64'), maxBuffer: 2 ** 21 }) : readFileSync(target)
    const result = await page.evaluate(src => window.compare(src), 'data:image/webp;base64,' + encoded.toString('base64'))
    assert.equal(result.changed, 0, stem + ' has ' + result.changed + ' differing channel bytes')
    assert.ok(encoded.length < original.length, stem + ' failed transfer budget')
    if (write) writeFileSync(target, encoded)
    console.log(stem, original.length, encoded.length, 'identical')
    large += original.length
    small += encoded.length
    resizeMs += reference.ms
    decodeMs += result.ms
  }
  console.log({ large, small, resizeMs, decodeMs })
} finally {
  await browser.close()
}
