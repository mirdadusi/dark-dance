// Local opt-in experiment. See vault/evidence/basis-0342.md for pinned tool setup.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'

const encoder = process.argv[2]
assert(encoder, 'Pass a temporary directory containing the Basis Universal v1_60 encoder')
const decoder = 'node_modules/three/examples/jsm/libs/basis'
const files = new Map()
const hashes = {
  js: '566fd36d6fa7c79fae09cffa979b366d623bef0424753c0dd0f7e49c95e84244',
  wasm: 'e91e4794d806ff5162481e1a4209bcbd49246b8b631474c80ea204e95a418786',
}
for (const [ext, hash] of Object.entries(hashes)) {
  const name = 'basis_encoder.' + ext
  const bytes = readFileSync(join(encoder, name))
  assert.equal(createHash('sha256').update(bytes).digest('hex'), hash, 'Unexpected ' + name)
  files.set(name, bytes)
  const codec = 'basis_transcoder.' + ext
  files.set(codec, readFileSync(join(decoder, codec)))
}
for (const kind of ['diff', 'nor_gl'])
  files.set(kind, readFileSync('public/assets/forest_ground_04_' + kind + '_1k.jpg'))

const browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
try {
  const page = await browser.newPage()
  // Fulfil every request in memory. No game server, login or asset upload.
  await page.route('**/*', route => {
    const { origin, pathname } = new URL(route.request().url())
    if (origin !== 'http://localhost') return route.abort()
    if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html>' })
    const body = files.get(pathname.slice(1))
    if (!body) return route.abort()
    const contentType = pathname.endsWith('.js') ? 'text/javascript' :
      pathname.endsWith('.wasm') ? 'application/wasm' : 'image/jpeg'
    return route.fulfill({ body, contentType })
  })
  await page.goto('http://localhost/')
  for (const name of ['encoder', 'transcoder']) {
    await page.addScriptTag({ url: '/basis_' + name + '.js' })
    await page.evaluate(async key => {
      window[key] = await window.BASIS()
      window[key].initializeBasis()
    }, name)
  }
  console.log(browser.version(), 'transcoder bytes',
    files.get('basis_transcoder.js').length + files.get('basis_transcoder.wasm').length)
  for (const kind of ['diff', 'nor_gl']) console.log(kind, await page.evaluate(compare, kind))
} finally {
  await browser.close()
}

async function compare(kind) {
  const normal = kind === 'nor_gl'
  const jpeg = await (await fetch('/' + kind)).blob()
  const size = 1024, levels = 11
  const ctx = new OffscreenCanvas(size, size).getContext('2d', { willReadFrequently: true })
  const gl = new OffscreenCanvas(size, size).getContext('webgl2', { antialias: false })
  const debug = gl.getExtension('WEBGL_debug_renderer_info')
  const etc = gl.getExtension('WEBGL_compressed_texture_etc')
  const astc = gl.getExtension('WEBGL_compressed_texture_astc')
  const result = { gpu: debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) }

  // Read UNORM bytes without lighting, sRGB conversion, filtering or dithering.
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, 'void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}'],
    [gl.FRAGMENT_SHADER, 'precision highp float; uniform highp sampler2D t; out vec4 c; void main(){c=texelFetch(t,ivec2(gl_FragCoord.xy),0);}'],
  ]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, '#version 300 es\n' + source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  gl.disable(gl.DITHER)

  async function measure(run) {
    const times = []
    let value
    for (let i = 0; i <= 5; i++) {
      const start = performance.now()
      value = await run()
      if (i) times.push(performance.now() - start)
    }
    return { value, medianMs: +times.sort((a, b) => a - b)[2].toFixed(2) }
  }
  const { medianMs, value: pixels } = await measure(async () => {
    const image = await createImageBitmap(jpeg)
    if (image.width !== size || image.height !== size) throw Error('Expected 1K input')
    ctx.drawImage(image, 0, 0)
    image.close()
    return ctx.getImageData(0, 0, size, size).data
  })
  const raw = Uint8Array.from(pixels)
  const gpuBytes = Array.from({ length: levels }, (_, level) => 4 * (size >> level) ** 2)
    .reduce((a, b) => a + b)
  result.jpeg = { bytes: jpeg.size, medianMs, gpuBytes }

  function encode(uastc) {
    const enc = new window.encoder.BasisEncoder()
    try {
      enc.setSliceSourceImage(0, raw, size, size, false)
      enc.setCreateKTX2File(true)
      enc.setUASTC(uastc)
      enc.setQualityLevel(192)
      enc.setCompressionLevel(2)
      enc.setKTX2UASTCSupercompression(uastc)
      enc.setKTX2SRGBTransferFunc(!normal)
      enc.setPerceptual(!normal)
      enc.setMipGen(true)
      enc.setMipSRGB(!normal)
      enc.setMipRenormalize(normal)
      enc.setMipWrapping(true)
      const out = new Uint8Array(raw.length * 2)
      const length = enc.encode(out)
      if (!length) throw Error('Basis encoding failed')
      return out.slice(0, length)
    } finally { enc.delete() }
  }

  function transcode(ktx, target) {
    const file = new window.transcoder.KTX2File(ktx)
    try {
      if (!file.isValid() || file.getLevels() !== levels || !file.startTranscoding())
        throw Error('Missing KTX2 mip chain or unsupported encoder')
      return Array.from({ length: levels }, (_, level) => {
        const bytes = new Uint8Array(file.getImageTranscodedSizeInBytes(level, 0, 0, target))
        if (!file.transcodeImage(bytes, level, 0, 0, target, 0, -1, -1)) throw Error('Transcode failed')
        return bytes
      })
    } finally { file.close(); file.delete() }
  }

  function readback(mips, format) {
    const tile = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, tile)
    for (const [level, bytes] of mips.entries())
      gl.compressedTexImage2D(gl.TEXTURE_2D, level, format, size >> level, size >> level, 0, bytes)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    const out = new Uint8Array(raw.length)
    gl.readPixels(0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, out)
    gl.deleteTexture(tile)
    if (gl.getError() || gl.isContextLost()) throw Error('GPU readback failed')
    return out
  }

  function quality(out) {
    let squared = 0, angle = 0
    for (let i = 0; i < raw.length; i += 4) {
      let dot = 0, a2 = 0, b2 = 0
      for (let c = i; c < i + 3; c++) {
        const a = raw[c] - 127.5, b = out[c] - 127.5
        squared += (a - b) ** 2
        dot += a * b
        a2 += a * a
        b2 += b * b
      }
      if (normal) angle += Math.acos(Math.max(-1, Math.min(1, dot / Math.sqrt(a2 * b2))))
    }
    const psnr = 10 * Math.log10(255 ** 2 * size ** 2 * 3 / squared)
    return { psnr: +psnr.toFixed(2), meanDegrees: normal ? +(angle * 180 / Math.PI / size ** 2).toFixed(2) : null }
  }

  for (const uastc of [false, true]) {
    const ktx = encode(uastc)
    const target = uastc ? 10 : 0 // Three KTX2Loader ASTC 4x4 and opaque ETC1
    const format = uastc ? astc?.COMPRESSED_RGBA_ASTC_4x4_KHR : etc?.COMPRESSED_RGB8_ETC2
    const native = await measure(() => transcode(ktx, target))
    const fallback = await measure(() => transcode(ktx, 13)) // RGBA32
    result[uastc ? 'uastc' : 'etc1s'] = {
      bytes: ktx.length, medianMs: native.medianMs,
      gpuBytes: native.value.reduce((sum, mip) => sum + mip.length, 0),
      sampled: format ? quality(readback(native.value, format)) : 'extension unavailable',
      fallbackMs: fallback.medianMs,
      fallbackBytes: fallback.value.reduce((sum, mip) => sum + mip.length, 0),
      fallbackQuality: quality(fallback.value[0]),
    }
  }
  return result
}
