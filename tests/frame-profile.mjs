import { chromium, webkit } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, rmSync, existsSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const data = mkdtempSync(join(tmpdir(), 'velthrain-frames-'))
const port = 5038
const server = spawn(process.execPath, ['server.js'], {
  env: {
    ...process.env,
    PORT: String(port),
    HOST: '127.0.0.1',
    VELTHRAIN_DATA_DIR: data,
    VELTHRAIN_HOST_KEY: '',
    VELTHRAIN_PUBLIC_URL: '',
    VELTHRAIN_TRUST_PROXY: '0',
  },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let browser
try {
  await once(server.stdout, 'data')
  const isWebKit = !!process.env.WEBKIT_BIN
  browser = isWebKit
    ? await webkit.launch({ executablePath: process.env.WEBKIT_BIN })
    : await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const device = process.argv[2] || 'mac'
  const [width, height, deviceScaleFactor] = {
    mac: [1440, 900, 2],
    tablet: [1194, 834, 2],
    // One CSS viewport consistent with the reported 658 x 395 drawing buffer at 0.6.
    compact: [1097, 659, 1.75],
    // 1920 × 1200 touch display. This models viewport pressure, not a particular GPU.
    landscape: [1280, 800, 1.5],
    phone: [390, 844, 3],
  }[device]
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor,
    hasTouch: device !== 'mac',
    isMobile: device !== 'mac',
  })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  await page.addInitScript(
    ({ quality, reduced }) => {
      if (quality) localStorage.setItem('dd.settings', JSON.stringify({
        quality, adaptive: false,
        ...(reduced ? { weather: 'minimal', scenery: 'light', characters: 'light' } : {}),
      }))
      let calls = 0,
        tris = 0,
        x,
        z,
        peak = 0,
        slow = ''
      // The position driving architectural cutaways is the same one followed by the camera.
      const gl = WebGL2RenderingContext.prototype
      const get = gl.getUniformLocation,
        set = gl.uniform3f,
        targets = new WeakSet()
      gl.getUniformLocation = function (program, name) {
        const uniform = get.apply(this, arguments)
        if (uniform && ['hero', 'bearer', 'guideFocus'].includes(name)) targets.add(uniform)
        return uniform
      }
      gl.uniform3f = function (slot, a, b, c) {
        if (targets.has(slot)) {
          x = a
          z = c
        }
        return set.apply(this, arguments)
      }
      for (const name of [
        'getProgramParameter',
        'useProgram',
        'linkProgram',
        'texImage2D',
        'texSubImage2D',
        'bufferData',
        'readPixels',
      ]) {
        const run = gl[name]
        gl[name] = function () {
          const start = performance.now()
          const value = run.apply(this, arguments)
          const ms = performance.now() - start
          if (ms > peak) {
            slow = name
            peak = ms
          }
          return value
        }
      }
      for (const name of ['drawElements', 'drawArrays', 'drawArraysInstanced', 'drawElementsInstanced']) {
        const p = WebGL2RenderingContext.prototype,
          draw = p[name]
        p[name] = function (...args) {
          if (this.canvas.id === 'realm') {
            calls++
            if (args[0] === 4)
              tris +=
                (args[name.includes('Elements') ? 1 : 2] * (name.includes('Instanced') ? args.at(-1) : 1)) / 3
          }
          return draw.apply(this, args)
        }
      }
      window.framesLog = []
      window.loadLog = []
      let lastTime
      const tick = (time) => {
        const el = document.getElementById('realm')
        if (lastTime != null && window.measuringLoad) {
          window.loadLog.push([+(time - lastTime).toFixed(2), calls, +peak.toFixed(2), slow])
        }
        lastTime = time
        if (calls && !document.getElementById('play')?.hidden && document.getElementById('loading')?.hidden)
          framesLog.push([time, calls, tris, el.width, el.height, x, z, peak, slow])
        peak = 0
        slow = ''
        calls = tris = 0
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    },
    { quality: +process.env.FIXED_QUALITY || 0, reduced: process.env.LIGHT_SCENE === '1' },
  )
  await page.goto('http://127.0.0.1:' + port + '/')
  await page.waitForSelector('.census.ready')
  const password = randomBytes(18).toString('base64url')
  await page.fill('#accountName', 'Linn')
  await page.fill('#pass', password)
  await page.fill('#passAgain', password)
  await page.check('#conduct')
  await page.evaluate(() => {
    window.measuringLoad = true
  })
  const start = Date.now()
  await page.click('#accountForm button')
  await page.waitForSelector('.scenic #heroName:has-text("Linn")')
  const info = await page.evaluate(() => {
    const gl = document.querySelector('#realm').getContext('webgl2')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const labels = document.querySelector('#labels')
    return {
      gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'WebGL2',
      msaa: gl.getContextAttributes().antialias,
      labels: labels.width + 'x' + labels.height,
    }
  })
  console.log(
    JSON.stringify({
      device,
      width,
      height,
      deviceScaleFactor,
      info,
      version: browser.version(),
      entryMs: Date.now() - start,
    }),
  )
  const report = async (name) => {
    const frames = await page.evaluate(() => framesLog.splice(0))
    assert.ok(frames.length > 2)
    const range = (data) => {
      const a = data.sort((a, b) => a - b)
      return [0.5, 0.95, 1].map((q) => Math.round(a[Math.ceil(q * a.length) - 1] * 10) / 10)
    }
    const ms = frames.slice(1).map(([time], i) => time - frames[i][0])
    const speed = ms.flatMap((dt, i) => {
      const a = frames[i],
        b = frames[i + 1]
      const d = Math.hypot(a[5] - b[5], a[6] - b[6])
      return dt > 0 && d > 0.0001 ? [(1000 * d) / dt] : []
    })
    const span = frames.at(-1)[0] - frames[0][0]
    console.log(
      JSON.stringify({
        name,
        seconds: +(span / 1000).toFixed(2),
        fps: +((ms.length * 1000) / span).toFixed(1),
        frameMs: range(ms),
        speed: speed.length ? range(speed) : [],
        slowCalls: frames
          .filter((f) => f[7] > 10)
          .map((f) => [f[8], Math.round(f[7])])
          .slice(0, 6),
        over50ms: ms.filter((t) => t > 50.5).length,
        over100ms: ms.filter((t) => t > 100.5).length,
        meanCalls: Math.round(frames.reduce((sum, f) => sum + f[1], 0) / frames.length),
        meanTriangles: Math.round(frames.reduce((sum, f) => sum + f[2], 0) / frames.length),
        calls: range(frames.map((f) => f[1])),
        triangles: range(frames.map((f) => f[2])),
        buffers: [...new Set(frames.map((f) => f[3] + 'x' + f[4]))],
      }),
    )
  }
  await page.waitForTimeout(6000)
  const startup = await page.evaluate(() => {
    window.measuringLoad = false
    const frames = window.loadLog
    return {
      name: 'loading through arrival',
      totalFrames: frames.length,
      over50: frames.filter((a) => a[0] > 50.5).length,
      worst: frames.sort((a, b) => b[0] - a[0]).slice(0, 7),
    }
  })
  console.log(JSON.stringify(startup))
  await report('arrival')
  if (!process.env.STARTUP_ONLY) {
    await page.waitForTimeout(4000)
    await report('standing')
    for (const dir of ['ArrowRight', 'ArrowLeft']) {
      await page.keyboard.down('w')
      await page.keyboard.down(dir)
      await page.waitForTimeout(1100)
      await page.keyboard.press('1')
      await page.waitForTimeout(1700)
      await page.keyboard.up(dir)
      await page.waitForTimeout(1200)
      await page.keyboard.up('w')
    }
    await report('move-turn-cast')
    await page.keyboard.down('s')
    await page.waitForTimeout(3600)
    await page.keyboard.up('s')
    await report('straight')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  if (server.exitCode === null) {
    const exited = once(server, 'exit')
    server.kill()
    await exited
  }
  rmSync(data, { recursive: true, force: true })
}
