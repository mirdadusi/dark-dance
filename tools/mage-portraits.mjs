// Refresh the small, transparent entry/HUD stills from the actual in-game
// model and lights. Run from the repository root with Node and Playwright.
import { existsSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const port = Number(process.env.MAGE_PREVIEW_PORT)
const server = port ? null : await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } })
let browser
try {
  await server?.listen()
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const page = await browser.newPage()
  await page.route('**/portrait.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' }),
  )
  await page.goto((port ? 'http://127.0.0.1:' + port + '/' : server.resolvedUrls.local[0]) + 'portrait.html')
  const stills = await page.evaluate(async () => {
    const { conversation } = await import('/src/render/conversation.js')
    const { prepareVisages } = await import('/src/render/actors/visages.js')
    if (!(await prepareVisages())) throw Error('Cannot load mage skin texture')
    const portrait = conversation()
    const canvas = document.querySelector('canvas')
    const image = document.createElement('canvas')
    image.width = image.height = 180
    const paint = image.getContext('2d')
    paint.imageSmoothingQuality = 'high'
    const result = {}
    for (const lineage of ['', 'elf-', 'dwarf-'])
      for (const appearance of ['woman', 'man']) {
        portrait.show(canvas, 'mage', {
          appearance,
          darkElf: lineage === 'elf-',
          dwarf: lineage === 'dwarf-',
          armor: 0,
          weapon: 0,
          light: 'studio',
          framing: 'face',
          zoom: 1.16,
          yaw: appearance === 'woman' ? 0.21 : -0.22,
        })
        portrait.update(450)
        paint.clearRect(0, 0, 180, 180)
        paint.drawImage(canvas, 0, 22, 456, 456, 0, 0, 180, 180)
        result[lineage + appearance] = image.toDataURL('image/webp', 0.95).split(',')[1]
      }
    return result
  })
  for (const [id, image] of Object.entries(stills)) {
    const data = Buffer.from(image, 'base64')
    if (data.toString('ascii', 8, 12) !== 'WEBP' || data.length < 2000)
      throw Error('Empty portrait for ' + id)
    writeFileSync('src/portraits/' + id + '.webp', data)
  }
} finally {
  await browser?.close()
  await server?.close()
}
