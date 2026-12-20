import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'node:net'
import { WebSocket } from 'ws'

// Keep the smoke test off the internet. This stand-in prints a split log line
// like the tunnel client, but never opens a public connection.
test(
  'friends launcher stays on loopback and shares only the advertised guest origin',
  {
    timeout: 15000,
    skip: process.platform === 'win32' || !existsSync('dist/index.html'),
  },
  async (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'dark-dance-friends-'))
    const check = createServer()
    check.listen(0, '127.0.0.1')
    await once(check, 'listening')
    const port = check.address().port
    await new Promise((resolve) => check.close(resolve))
    writeFileSync(
      join(dir, 'cloudflared'),
      `#!/bin/sh
[ "$1" = tunnel ] && [ "$2" = --url ] && [ "$3" = "http://127.0.0.1:${port}" ] || exit 3
printf 'Serving https://mist-' >&2
/bin/sleep 0.1
printf 'vale.trycloudflare.com |' >&2
exec /bin/sleep 30
`,
      { mode: 0o700 },
    )
    const ps = spawn(process.execPath, ['server.js', '--friends'], {
      env: { ...process.env, PATH: dir, DARK_DANCE_DATA_DIR: dir, PORT: port, HOST: '0.0.0.0' },
      stdio: ['ignore', 'pipe', 'inherit'],
    })
    const ended = once(ps, 'exit')
    t.after(async () => {
      if (ps.exitCode === null) ps.kill()
      await ended
      rmSync(dir, { recursive: true, force: true })
    })
    let local
    let text = ''
    for await (const chunk of ps.stdout.iterator({ destroyOnReturn: false })) {
      text += chunk
      local = text.match(/#host=([A-Za-z0-9_-]{43})/)
      if (local) break
    }
    assert.ok(local)
    const base = 'http://127.0.0.1:' + port
    const http = await fetch(base)
    assert.equal(http.status, 200)
    assert.ok(!(await http.text()).includes(local[1]))
    const ws = new WebSocket('ws://127.0.0.1:' + port + '/party', { origin: base })
    await once(ws, 'open')
    ws.send(JSON.stringify({ type: 'join', hostKey: local[1], name: 'Nera' }))
    const [packet] = await once(ws, 'message')
    const m = JSON.parse(packet)
    assert.equal(m.type, 'welcome')
    assert.equal(m.publicOrigin, 'https://mist-vale.trycloudflare.com')
    assert.ok(!packet.toString().includes(local[1]))
    assert.ok(m.invite?.length === 43)
    ws.close()
    await once(ws, 'close')
    ps.kill()
    const [exit] = await ended
    assert.equal(exit, 0)
  },
)
