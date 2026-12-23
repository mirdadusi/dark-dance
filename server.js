import pkg from './package.json' with { type: 'json' }
import { randomBytes } from 'node:crypto'
import { openTunnel } from './src/server/tunnel.js'
import http from 'node:http'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { networkInterfaces, homedir } from 'node:os'
import { execFile } from 'node:child_process'
import { attachRooms } from './src/rooms.js'
import { PUBLIC_CODE } from './src/server/citizens.js'
import { realmOps } from './src/server/realm-ops.js'
import { staticSite } from './src/server/static-site.js'
import { diagnosticIntake } from './src/server/diagnostic-intake.js'

// Read old hosting settings during an in-place upgrade. Existing worlds stay in their original directory.
const setting = key => process.env['VELTHRAIN_' + key] ?? process.env['DARK_DANCE_' + key]
const friends = process.argv.includes('--friends')
const lan = !friends && process.argv.includes('--lan')
const hostKey = friends ? randomBytes(32).toString('base64url') : setting('HOST_KEY')
const published =
  !friends && setting('PUBLIC_URL') ? new URL(setting('PUBLIC_URL')) : undefined
if (
  published &&
  (published.protocol !== 'https:' ||
    !published.pathname.endsWith('/') ||
    published.search ||
    published.hash ||
    published.username ||
    published.password)
)
  throw new Error('VELTHRAIN_PUBLIC_URL must be an HTTPS address ending in /')
let publicOrigin = published?.href,
  stopTunnel
const port = Number(process.env.PORT || (friends ? 4180 : lan ? 4178 : 4177))
const host = friends ? '127.0.0.1' : process.env.HOST || (lan ? '0.0.0.0' : '127.0.0.1')
const root = fileURLToPath(new URL('.', import.meta.url))
const dist = resolve(root, 'dist')
const dev = !friends && process.argv.includes('--dev')
const assets = staticSite(dist)

function staticFile(req, res) {
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('X-Frame-Options', 'DENY')
  if (req.url === '/diagnostics') {
    if (diagnostics) return diagnostics.submit(req, res)
    return res.writeHead(404, { 'Cache-Control': 'no-store' }).end()
  }
  if (req.url === '/realm-status') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    const status = server.realmStatus()
    if (diagnostics?.available(req)) status.diagnostics = true
    return res.end(JSON.stringify(status))
  }
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    return res.end(JSON.stringify({ game: pkg.name, version: pkg.version, online: true }))
  }
  return assets(req, res)
}
if (!dev && !existsSync(join(dist, 'index.html'))) {
  console.log('Building the game for first play…')
  await (await import('vite')).build({ root })
}
const vite = dev
  ? await (
      await import('vite')
    ).createServer({
      root,
      server: {
        middlewareMode: true,
        hmr: false,
        fs: {
          deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/*.dd-world.json*', '**/*.mage.json', '**/diagnostics/**', '**/realm-ops.json*'],
        },
      },
    })
  : null
const server = http.createServer((req, res) => {
  if (vite && !['/realm-status', '/health', '/diagnostics'].includes(req.url)) return vite.middlewares(req, res)
  return staticFile(req, res)
})
const dataDir =
  setting('DATA_DIR') ||
  join(
    homedir(),
    '.dark-dance',
    friends ? 'friends-worlds' : lan ? 'lan-worlds' : dev ? 'dev-worlds' : 'worlds',
  )
const trustProxy = setting('TRUST_PROXY') === '1'
const monitor = setting('OPS') ?? (published && !hostKey ? '1' : '0')
const ops = monitor === '1' ? realmOps(dataDir, PUBLIC_CODE, () => server.realmStatus()) : undefined
const stopRooms = attachRooms(server, {
  dataDir,
  ops,
  hostKey,
  published,
  capacity: setting('REALM_SIZE') === undefined
    ? undefined
    : Number(setting('REALM_SIZE')),
  trustProxy,
  getOrigin: () => publicOrigin,
})
const diagnostics = await diagnosticIntake({
  dataDir, published, trustProxy,
  enabled: process.env.VELTHRAIN_DIAGNOSTICS === '1' && !hostKey && !lan && !friends,
}).catch(() => {
  console.error('Diagnostic intake unavailable. Check the private data directory.')
})
let stopping = false
async function shutdown() {
  if (stopping) return
  stopping = true
  stopTunnel?.()
  stopRooms()
  server.close()
  server.closeAllConnections()
  await ops?.close()
  await diagnostics?.close()
  await vite?.close()
}
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(signal, shutdown)
const addresses = Object.entries(lan ? networkInterfaces() : {})
  .flatMap(([name, group]) =>
    group
      .filter(
        (a) =>
          !a.internal &&
          a.family === 'IPv4' &&
          /^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(a.address),
      )
      .map((a) => ({ name, address: a.address })),
  )
  .sort((a, b) => a.name.localeCompare(b.name))
const baseUrl = (h) => 'http://' + h + ':' + port
function launch() {
  if (friends && !publicOrigin) {
    console.log('Getting a temporary invite address for your private game…')
    stopTunnel = openTunnel(
      baseUrl(host),
      (origin) => {
        publicOrigin = origin
        launch()
      },
      (reason) => {
        console.error(reason)
        process.exitCode = 1
        shutdown()
      },
    )
    return
  }
  const local = host === '0.0.0.0' ? (lan && addresses.length ? addresses[0].address : '127.0.0.1') : host
  const start = baseUrl(local) + (friends ? '/#host=' + hostKey : '')
  if (friends) {
    console.log('This host link is private. Share only the party invitation from inside the game.')
    console.log('To stop sharing, press Control-C here. Each new session has a new link.')
  }
  console.log('Velthrain • ' + start)
  if (lan) {
    console.log('Listening on all interfaces. Only host on a network you trust.')
    for (const a of addresses) console.log('  ' + a.name + '  ' + baseUrl(a.address))
  }
  console.log('Keep this window open during play. Press Control-C to stop the server.')
  if (process.argv.includes('--open') && process.platform === 'darwin') execFile('/usr/bin/open', [start])
}
server.on('error', async (error) => {
  // A second double-click reopens this game without starting another server.
  if (!friends && error.code === 'EADDRINUSE' && process.argv.includes('--open')) {
    try {
      const response = await fetch(baseUrl('127.0.0.1'), { signal: AbortSignal.timeout(1500) })
      if ((await response.text()).includes('<title>Velthrain · ')) {
        launch()
        process.exit(0)
      }
    } catch {}
  }
  console.error(error.message)
  process.exit(1)
})
// A rejected duplicate launch must never replace a running server's report.
server.listen(port, host, () => {
  ops?.start()
  launch()
})
