// Optional Linux capacity test. The TLS certificate, reverse proxy, save
// directory and both endpoints belong only to this run. No public traffic.
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { connect } from 'node:tls'
import { setTimeout as pause } from 'node:timers/promises'

export async function loopbackProxy(dir, game) {
  if (process.platform !== 'linux') throw new Error('Loopback TLS test needs Linux, openssl and caddy.')
  const server = createServer()
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const port = server.address().port
  await new Promise((resolve) => server.close(resolve))
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'ec',
      '-pkeyopt',
      'ec_paramgen_curve:prime256v1',
      '-nodes',
      '-keyout',
      'local.key',
      '-out',
      'local.crt',
      '-days',
      '1',
      '-subj',
      '/CN=localhost',
      '-addext',
      'subjectAltName=IP:127.0.0.1',
    ],
    { cwd: dir, stdio: 'ignore' },
  )
  const ca = readFileSync(dir + '/local.crt')
  writeFileSync(
    dir + '/Caddyfile',
    `{
    admin off
    auto_https off
    persist_config off
    servers {
      protocols h1
    }
  }
  https://127.0.0.1:${port} {
    bind 127.0.0.1
    tls local.crt local.key
    handle_path /dark-dance/* {
      reverse_proxy ${game} {
        header_up X-Real-IP {remote_host}
      }
    }
  }`,
  )
  const child = spawn('caddy', ['run', '--config', 'Caddyfile', '--adapter', 'caddyfile'], {
    cwd: dir,
    env: { ...process.env, HOME: dir, XDG_DATA_HOME: dir, XDG_CONFIG_HOME: dir },
    stdio: ['ignore', 'ignore', 'pipe'],
  })
  let log = ''
  child.stderr.on('data', (data) => {
    log = (log + data).slice(-1800)
  })
  const stopped = once(child, 'exit').catch((e) => {
    log = e.message
  })
  async function close() {
    if (child.exitCode === null) child.kill()
    await stopped
  }
  for (let i = 0; i < 80; i++) {
    if (child.exitCode !== null || !child.pid) break
    const socket = connect({ host: '127.0.0.1', port, ca })
    try {
      await once(socket, 'secureConnect')
      return { host: '127.0.0.1:' + port, ca, close }
    } catch {
      await pause(50)
    } finally {
      socket.destroy()
    }
  }
  await close()
  throw Error('Could not start loopback Caddy: ' + log)
}
