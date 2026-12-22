import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'node:http'
import { createServer as httpsServer } from 'node:https'
import { connect } from 'node:net'
import { WebSocket } from 'ws'
import { attachRooms } from '../src/rooms.js'

// Reproduce a TLS terminator that strips the game's path and preserves Host.
// The ephemeral certificate is trusted only by the two test clients.
test(
  'a private game can be created and joined through an HTTPS subdirectory using WSS',
  {
    timeout: 15000,
    skip: spawnSync('openssl', ['version']).status !== 0,
  },
  async (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'velthrain-tls-'))
    writeFileSync(
      join(dir, 'cert.conf'),
      '[req]\ndistinguished_name=names\nx509_extensions=test\n[names]\n[test]\nsubjectAltName=IP:127.0.0.1\n',
    )
    execFileSync(
      'openssl',
      [
        'req',
        '-x509',
        '-newkey',
        'rsa:2048',
        '-nodes',
        '-days',
        '1',
        '-subj',
        '/CN=localhost',
        '-config',
        'cert.conf',
        '-keyout',
        'test.key',
        '-out',
        'test.crt',
      ],
      { cwd: dir, stdio: 'ignore' },
    )
    const ca = readFileSync(join(dir, 'test.crt'))
    const proxy = httpsServer({ key: readFileSync(join(dir, 'test.key')), cert: ca })
    const app = createServer()
    for (const s of [app, proxy]) {
      s.listen(0, '127.0.0.1')
      await once(s, 'listening')
    }
    const published = new URL('https://127.0.0.1:' + proxy.address().port + '/velthrain/')
    const stop = attachRooms(app, {
      dataDir: dir,
      published,
      trustProxy: true,
      getOrigin: () => published.href,
    })
    const streams = new Set()
    t.after(() => {
      stop()
      for (const s of streams) s.destroy()
      proxy.close()
      app.close()
      rmSync(dir, { recursive: true, force: true })
    })
    proxy.on('upgrade', (req, socket, head) => {
      if (req.url !== '/velthrain/party') return socket.destroy()
      const upstream = connect(app.address().port, '127.0.0.1')
      streams.add(socket)
      streams.add(upstream)
      const headers = Object.entries(req.headers).map(([k, v]) => k + ': ' + v)
      upstream.write(['GET /party HTTP/1.1', ...headers, 'x-real-ip: 127.0.0.1', '', ''].join('\r\n'))
      upstream.write(head)
      upstream.pipe(socket).pipe(upstream)
    })
    async function enter(name, code, invite) {
      const url = new URL('party', published)
      url.protocol = 'wss:'
      const ws = new WebSocket(url, { ca, origin: published.origin })
      await once(ws, 'open')
      ws.send(JSON.stringify({ type: 'join', name, code, invite }))
      const [raw] = await once(ws, 'message')
      return JSON.parse(raw)
    }
    const m = await enter('Yva')
    assert.equal(m.type, 'welcome')
    assert.equal(m.publicOrigin, published.href)
    assert.ok(m.invite)
    const bad = await enter('Stranger', m.code)
    assert.equal(bad.type, 'error')
    const b = await enter('Ariel', m.code, m.invite)
    assert.equal(b.publicOrigin, published.href)
    assert.equal(b.type, 'welcome')
    assert.equal(Object.keys(b.world.players).length, 2)
  },
)
