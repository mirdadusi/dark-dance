// Two independent browser profiles. No public host, WebGL context or persistent test account.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'node:http'
import { WebSocket } from 'ws'
import { chromium } from 'playwright'
import { createServer as createVite } from 'vite'
import { attachRooms } from '../src/rooms.js'

const dataDir = mkdtempSync(join(tmpdir(), 'dark-dance-recovery-browser-'))
const password = randomUUID()
const fresh = randomUUID()
const name = 'Yara'
let browser, server, closeRooms, vite
const devSocket = createServer()
try {
  // Keep Vite's reload channel away from /party and other running checkouts.
  devSocket.listen(0, '127.0.0.1')
  await once(devSocket, 'listening')
  const wsOptions = { server: devSocket, clientPort: devSocket.address().port }
  vite = await createVite({ server: { middlewareMode: true, hmr: false, ws: wsOptions }, logLevel: 'error' })
  server = createServer((req, res) => {
    if (req.url !== '/realm-status') return vite.middlewares(req, res)
    res.setHeader('content-type', 'application/json')
    res.end(JSON.stringify(server.realmStatus()))
  })
  closeRooms = attachRooms(server, { dataDir })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const host = '127.0.0.1:' + server.address().port
  const origin = 'http://' + host
  const ws = new WebSocket('ws://' + host + '/party', { origin })
  await once(ws, 'open')
  ws.send(JSON.stringify({ type: 'account', action: 'register', conduct: true, name, password }))
  assert.equal(JSON.parse((await once(ws, 'message'))[0]).type, 'welcome')
  ws.close()
  await once(ws, 'close')

  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const errors = []
  async function visit(locale, width) {
    const p = await browser.newPage({ locale, viewport: { width, height: 812 }, hasTouch: width < 600 })
    p.on('pageerror', err => errors.push(err.message))
    await p.addInitScript(() => {
      const context = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, options) {
        if (type.startsWith('webgl')) throw Error('Recovery should work without WebGL.')
        return context.call(this, type, options)
      }
    })
    await p.goto(origin)
    await p.click('[data-do=login]')
    if (width > 600) await p.fill('#accountName', name)
    await p.click('[data-do=recovery]')
    if (width <= 600) await p.fill('#accountName', name)
    assert.equal(await p.inputValue('#accountName'), name)
    return p
  }
  async function read(p) {
    const output = p.locator('#savedRecovery')
    await output.waitFor()
    assert.ok(await p.locator('#panel').evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    assert.equal(server.realmStatus().online, 0)
    return output.textContent()
  }
  const first = await visit('en-US', 1100)
  await first.click('[data-do=issueRecovery]')
  await first.fill('#recoveryPass', password)
  await first.click('#recoveryForm [type=submit]')
  const code = await read(first)
  await first.click('[data-do=login]')
  assert.equal(await first.inputValue('#pass'), '')
  const other = await visit('cs-CZ', 360)
  assert.equal(await other.innerText('#heading'), 'Obnova účtu')
  await other.fill('#recoveryCode', code)
  await other.fill('#recoveryPass', fresh)
  await other.fill('#recoveryAgain', password)
  await other.click('#recoveryForm [type=submit]')
  assert.equal(await other.innerText('#recoveryStatus'), 'Hesla se neshodují.')
  await other.fill('#recoveryAgain', fresh)
  await other.click('#recoveryForm [type=submit]')
  const replacement = await read(other)
  assert.ok(await other.evaluate(() => performance.getEntriesByType('resource').every(
    r => !r.name.includes('render/view.js')
  )))
  assert.ok(code !== replacement && replacement.length === 47)
  await other.click('[data-do=login]')
  assert.equal(await other.inputValue('#accountName'), name)
  assert.equal(await other.inputValue('#pass'), '')
  for (const p of [first, other]) {
    const pageData = await p.evaluate(() => JSON.stringify([localStorage, sessionStorage, location.href, document.body.innerHTML]))
    for (const secret of [code, password, fresh, replacement]) assert.ok(!pageData.includes(secret))
  }
  // The same signed-out transport handles deletion. Confirm stale credentials
  // cannot erase this disposable account, then remove it with the new proof.
  await first.goto(origin + '/?delete=1')
  await first.fill('#deleteName', name)
  await first.fill('#deletePass', password)
  await first.check('#eraseConfirm')
  await first.click('#deletion [type=submit]')
  await first.getByText('Check your account name and password.', { exact: true }).waitFor()
  await first.fill('#deletePass', fresh)
  await first.click('#deletion [type=submit]')
  await first.locator('#panel [data-do=realmGate]').waitFor()
  assert.deepEqual(errors, [])
  console.log('Passed desktop issuance and Czech touch reset on a second profile with no world entry or saved secrets.')
} finally {
  await browser?.close()
  closeRooms?.()
  server?.close()
  await vite?.close()
  devSocket.close()
  rmSync(dataDir, { recursive: true, force: true })
}
