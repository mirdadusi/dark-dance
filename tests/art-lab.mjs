import { createServer } from 'vite'
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

// One double-sided triangle and optional embedded translation clips.
// Use the actual binary loader without storing test assets or sending them to Vite.
function fixture(animated, external = false) {
  const values = new Float32Array([0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 1, 0, 0, 0, 0, 1, 0])
  const binary = Buffer.from(values.buffer)
  const data = {
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, material: 0 }] }],
    materials: [{ doubleSided: true }],
    buffers: [{ byteLength: binary.length }],
    bufferViews: [
      { buffer: 0, byteLength: 36 },
      { buffer: 0, byteOffset: 36, byteLength: 8 },
      { buffer: 0, byteOffset: 44, byteLength: 24 },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [0, 0, 0], max: [1, 2, 0] },
      { bufferView: 1, componentType: 5126, count: 2, type: 'SCALAR', min: [0], max: [1] },
      { bufferView: 2, componentType: 5126, count: 2, type: 'VEC3' },
    ],
  }
  if (animated) data.animations = ['linear', 'step'].map((name) => ({
    name,
    samplers: [{ input: 1, output: 2, interpolation: name.toUpperCase() }],
    channels: [{ sampler: 0, target: { node: 0, path: 'translation' } }],
  }))
  if (external) data.buffers[0].uri = 'https://example.invalid/blocked.bin'
  const text = JSON.stringify(data)
  const json = Buffer.from(text.padEnd(Math.ceil(text.length / 4) * 4))
  const header = Buffer.alloc(20)
  header.write('glTF')
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(28 + json.length + binary.length, 8)
  header.writeUInt32LE(json.length, 12)
  header.write('JSON', 16)
  const chunk = Buffer.alloc(8)
  chunk.writeUInt32LE(binary.length)
  chunk.write('BIN\0', 4)
  return Buffer.concat([header, json, chunk, binary])
}

const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false }, logLevel: 'error' })
let browser
try {
  await server.listen()
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 1250, height: 900 } })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('request', (req) => {
    if (req.method() !== 'GET' || req.url().includes('example.invalid')) errors.push(req.url())
  })
  const text = (id) => page.locator('#' + id).innerText()
  const load = async (name, buffer) => {
    await page.setInputFiles('#file', { name, mimeType: 'model/gltf-binary', buffer })
    await page.waitForSelector('#open:enabled')
  }
  const face = page.waitForResponse('**/assets/visages.webp')
  await page.goto(server.resolvedUrls.local[0] + 'tools/art-lab.html')
  await page.waitForSelector('#open:enabled')
  assert.ok((await face).ok())
  const mageSize = await text('dimensions')
  assert.match(mageSize, / × /)
  await page.click('#example')
  await page.waitForSelector('#download:visible')
  assert.equal(await text('fileName'), 'prism.glb')
  assert.equal(await text('dimensions'), '1.370 × 0.070 × 1.370')
  assert.equal(await text('triangles'), '512')
  assert.equal(await page.inputValue('#clip'), 'PrismTilt')
  assert.equal(await text('time'), '0.00 / 2.00 s')
  const saved = page.waitForEvent('download')
  await page.click('#download')
  const example = await saved
  assert.equal(example.suggestedFilename(), 'prism.glb')
  await load('reopened.glb', await readFile(await example.path()))
  assert.ok(await page.isHidden('#download'))
  assert.equal(await text('fileName'), 'reopened.glb')
  assert.equal(await page.inputValue('#clip'), 'PrismTilt')
  await example.delete()
  await load('motion.glb', fixture(true))
  assert.equal(await text('fileName'), 'motion.glb')
  assert.equal(await text('dimensions'), '1.000 × 2.000 × 0.000')
  assert.equal(await text('triangles'), '1')
  assert.equal(await text('draws'), '1')
  const firstPose = await page.locator('canvas').screenshot()
  await page.click('#play')
  await page.waitForFunction(() => document.getElementById('timeline').valueAsNumber > 0.05)
  await page.click('#play')
  assert.equal(await text('play'), 'Play')
  await page.locator('#timeline').press('End')
  assert.equal(await text('time'), '1.00 / 1.00 s')
  assert.notDeepEqual(await page.locator('canvas').screenshot(), firstPose)
  await page.selectOption('#clip', 'step')
  assert.equal(await text('time'), '0.00 / 1.00 s')
  await load('external.glb', fixture(false, true))
  assert.match(await text('message'), /External files are blocked/)
  await load('invalid.glb', Buffer.from('not a model'))
  assert.match(await text('message'), /valid binary/)
  assert.equal(await text('fileName'), 'motion.glb')
  await load('still.glb', fixture(false))
  assert.equal(await text('fileName'), 'still.glb')
  assert.ok(await page.isDisabled('#play'))
  await page.click('#frame')
  await page.setViewportSize({ width: 390, height: 844 })
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
  await page.click('#remove')
  assert.equal(await text('dimensions'), mageSize)
  assert.deepEqual(errors, [])
  console.log('Passed prism export and reload, GLB dimensions, clip playback, scrub, static replacement, blocked references and phone layout.')
} finally {
  await browser?.close()
  await server.close()
}
