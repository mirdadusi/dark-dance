import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdtemp, readdir, readFile, rename, rm, stat, symlink, unlink, writeFile } from 'node:fs/promises'
import { createServer, request } from 'node:http'
import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { diagnosticIntake } from '../src/server/diagnostic-intake.js'
import { diagnosticStore, maxBytes, reportLimit, retentionMs } from '../src/server/diagnostic-store.js'
import { exampleReport } from './fixtures/diagnostics.js'

async function privateDir(t) {
  const dir = await mkdtemp(join(tmpdir(), 'velthrain-diagnostic-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  return dir
}

const body = JSON.stringify(exampleReport())
const json = { 'content-type': 'application/json' }

// Unlike fetch, the HTTP proxy supplies the public Host header verbatim.
function proxy(url, headers, text) {
  return new Promise((resolve, reject) => {
    const req = request(url, { method: text ? 'POST' : 'GET', headers: { ...json, ...headers } }, res => {
      let data = ''
      res.on('data', chunk => { data += chunk })
      res.on('end', () => resolve({ status: res.statusCode, data }))
      res.on('error', reject)
    })
    req.on('error', reject)
    req.end(text)
  })
}

async function fixture(t, options) {
  const dataDir = await privateDir(t)
  const intake = await diagnosticIntake({ dataDir, enabled: true, ...options })
  const server = createServer((req, res) => {
    if (req.url === '/realm-status') return res.end(String(intake.available(req)))
    return intake.submit(req, res)
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(async () => {
    server.close()
    server.closeAllConnections()
    await intake.close()
  })
  const origin = 'http://127.0.0.1:' + server.address().port
  const url = origin + '/diagnostics'
  function send(text = body, headers = {}, method = 'POST') {
    return fetch(url, { method, headers: { origin, ...json, ...headers }, body: text })
  }
  return { origin, url, send, server, dir: join(dataDir, 'diagnostics') }
}

test('Only reviewed fields are stored privately. The receipt never exposes a public read or delete', async t => {
  const { dir, send, url } = await fixture(t)
  const report = exampleReport()
  report.session.menu = { stalls: 2, longestFrameMs: 444, responses: 8, slowResponses: 1, longestResponseMs: 483 }
  report.timeline = Array(60).fill(report.timeline[0])
  const result = await send(JSON.stringify(report), {
    'user-agent': 'Test tablet', cookie: 'secret=values', 'x-real-ip': '192.0.2.1',
  })
  assert.equal(result.status, 201)
  assert.equal(result.headers.get('cache-control'), 'no-store')
  const { id } = await result.json()
  assert.match(id, /^[a-f0-9]{16}$/)
  assert.deepEqual(await readdir(dir), [id + '.json'])
  const file = join(dir, id + '.json')
  const record = JSON.parse(await readFile(file, 'utf8'))
  assert.ok(Number.isSafeInteger(record.receivedAt))
  assert.deepEqual(record, { id, receivedAt: record.receivedAt, report })
  if (process.platform !== 'win32') {
    assert.equal((await stat(dir)).mode & 0o777, 0o700)
    assert.equal((await stat(file)).mode & 0o777, 0o600)
  }
  assert.equal((await fetch(url)).ok, false)
  assert.equal((await send(null, {}, 'DELETE')).status, 405)
  assert.equal((await send('{')).status, 400)
  assert.equal((await send(JSON.stringify({ ...report, name: 'mage' }))).status, 400)
  report.timeline[0].chat = 'unexpected'
  assert.equal((await send(JSON.stringify(report))).status, 400)
  assert.deepEqual(await readdir(dir), [id + '.json'])
})

test('Only trusted HTTPS forwarding or a direct matching loopback page may send', async t => {
  const published = new URL('https://realm.example/velthrain/')
  const { origin, url, send } = await fixture(t)
  assert.equal((await fetch(url, { method: 'POST', headers: json, body })).status, 403)
  assert.equal((await send(body, { origin: 'null' })).status, 403)
  assert.equal((await send(body, { origin: origin + '9' })).status, 403)
  assert.equal((await send(body, { 'x-forwarded-proto': 'https' })).status, 403)
  assert.equal((await send(body, { 'content-type': 'text/plain' })).status, 415)
  assert.equal((await send(body, { 'content-encoding': 'gzip' })).status, 415)
  const remote = await fixture(t, { published, trustProxy: true })
  const headers = { host: published.host, origin: published.origin, 'x-real-ip': '192.0.2.1', 'x-forwarded-proto': 'https' }
  const status = remote.origin + '/realm-status'
  assert.equal(await (await fetch(status)).text(), 'false')
  assert.equal((await proxy(status, headers)).data, 'true')
  for (const bad of [{ host: 'different.example' }, { origin: remote.origin }, { 'x-real-ip': 'invalid' },
    { 'x-forwarded-proto': 'http' }]) {
    assert.equal((await proxy(remote.url, { ...headers, ...bad }, body)).status, 403)
  }
  assert.equal((await proxy(remote.url, headers, body)).status, 201)
  const direct = await fixture(t, { published, trustProxy: false })
  assert.equal((await proxy(direct.url, headers, body)).status, 404)
})

test('Declared length, chunked bytes and total upload time are bounded independently', async t => {
  const { send, origin, url, dir } = await fixture(t, { deadline: 150 })
  const atLimit = body.padEnd(maxBytes)
  assert.equal((await send(atLimit + ' ')).status, 413)
  function partial(finish) {
    return new Promise((resolve, reject) => {
      const req = request(url, { method: 'POST', headers: { origin, ...json } }, res => {
        res.resume()
        resolve(res.statusCode)
      })
      req.on('error', reject)
      req.write(body)
      if (finish) req.end(' '.repeat(maxBytes))
    })
  }
  assert.equal(await partial(true), 413)
  assert.equal(await partial(false), 408)
  assert.deepEqual(await readdir(dir), [])
  assert.equal((await send(atLimit)).status, 201)
})

test('Request budgets apply to malformed submissions and ignore spoofed addresses on direct requests', async t => {
  const local = await fixture(t)
  for (let i = 1; i <= 7; i++) {
    const res = await local.send('{}', { 'x-real-ip': '192.0.2.' + i })
    assert.equal(res.status, i <= 6 ? 400 : 429)
  }
  const published = new URL('https://realm.example/')
  const remote = await fixture(t, { published, trustProxy: true })
  for (let i = 1; i <= 61; i++) {
    const res = await proxy(remote.url, {
      host: published.host, origin: published.origin, 'x-real-ip': '192.0.2.' + i, 'x-forwarded-proto': 'https',
    }, '{}')
    assert.equal(res.status, i <= 60 ? 400 : 429)
  }
  assert.deepEqual(await readdir(remote.dir), [])
})

test('Eight simultaneous uploads cap memory. Aborting them releases each slot', async t => {
  const published = new URL('https://realm.example/')
  const { url, server } = await fixture(t, { published, trustProxy: true })
  const headers = { host: published.host, origin: published.origin, 'x-forwarded-proto': 'https' }
  const pending = []
  for (let i = 1; i <= 8; i++) {
    const received = once(server, 'request')
    const req = request(url, {
      method: 'POST', headers: { ...headers, ...json, 'x-real-ip': '192.0.2.' + i },
    })
    req.on('error', () => {})
    req.write('{')
    const [incoming] = await received
    pending.push({ req, closed: new Promise(resolve => incoming.once('close', resolve)) })
  }
  headers['x-real-ip'] = '192.0.2.9'
  assert.equal((await proxy(url, headers, body)).status, 429)
  for (const item of pending) item.req.destroy()
  await Promise.all(pending.map(item => item.closed))
  assert.equal((await proxy(url, headers, body)).status, 201)
})

test('Concurrent submissions evict oldest first and expire even when uploads are disabled', async t => {
  const dataDir = await privateDir(t)
  const dir = join(dataDir, 'diagnostics')
  let time = Date.now()
  const store = await diagnosticStore(dataDir, true, () => time)
  const report = exampleReport()
  const old = await store.save(report)
  time += 500
  const ids = await Promise.all(Array.from({ length: reportLimit }, () => store.save(report)))
  const files = await readdir(dir)
  assert.equal(files.length, reportLimit)
  assert.ok(!files.includes(old + '.json'))
  assert.ok(ids.every(id => files.includes(id + '.json')))
  await unlink(join(dir, ids[1] + '.json'))
  await store.save(report)
  assert.equal((await readdir(dir)).length, reportLimit)
  await writeFile(join(dir, 'unrelated'), 'kept')
  await writeFile(join(dir, '0000000000000000.pending'), 'incomplete')
  const disabled = await diagnosticStore(dataDir, false, () => time)
  assert.equal((await readdir(dir)).length, reportLimit + 1)
  time += retentionMs
  await disabled.expire()
  assert.deepEqual(await readdir(dir), ['unrelated'])
  const fresh = await diagnosticStore(dataDir, true, () => time)
  await fresh.save(report)
  time += retentionMs
  await diagnosticStore(dataDir, false, () => time)
  assert.deepEqual(await readdir(dir), ['unrelated'])
})

test('A directory symlink cannot redirect a diagnostic report', { skip: process.platform === 'win32' }, async t => {
  const dataDir = await privateDir(t)
  const other = await privateDir(t)
  const store = await diagnosticStore(dataDir, true)
  await rename(join(dataDir, 'diagnostics'), join(dataDir, 'previous'))
  await symlink(other, join(dataDir, 'diagnostics'))
  await assert.rejects(store.save(exampleReport()))
  await assert.rejects(store.expire())
  await assert.rejects(diagnosticStore(dataDir, true))
  assert.deepEqual(await readdir(other), [])
})

test('The actual game server advertises submission only on explicit opt-in', {
  skip: !existsSync('dist/index.html'), timeout: 15000,
}, async t => {
  const dataDir = await privateDir(t)
  for (const enabled of [false, true]) {
    const temp = createServer().listen(0, '127.0.0.1')
    await once(temp, 'listening')
    const port = temp.address().port
    await new Promise(resolve => temp.close(resolve))
    const env = {
      ...process.env, HOST: '127.0.0.1', PORT: String(port), VELTHRAIN_DATA_DIR: dataDir,
      VELTHRAIN_PUBLIC_URL: '', VELTHRAIN_TRUST_PROXY: '0', VELTHRAIN_HOST_KEY: '',
    }
    if (enabled) env.VELTHRAIN_DIAGNOSTICS = '1'
    else delete env.VELTHRAIN_DIAGNOSTICS
    const child = spawn(process.execPath, ['server.js'], { env, stdio: ['ignore', 'pipe', 'inherit'] })
    const ended = once(child, 'exit')
    try {
      await Promise.race([once(child.stdout, 'data'), ended.then(() => assert.fail('Server stopped before startup'))])
      const origin = 'http://127.0.0.1:' + port
      const status = await (await fetch(origin + '/realm-status')).json()
      assert.equal(status.diagnostics, enabled || undefined)
      const res = await fetch(origin + '/diagnostics', { method: 'POST', headers: { origin, ...json }, body })
      assert.equal(res.status, enabled ? 201 : 404)
      if (enabled) {
        const { id } = await res.json()
        assert.equal((await fetch(origin + '/diagnostics/' + id + '.json')).status, 404)
      } else assert.equal(existsSync(join(dataDir, 'diagnostics')), false)
    } finally {
      child.kill()
      await ended
    }
  }
})
