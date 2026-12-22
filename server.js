import { randomBytes } from 'node:crypto'
import { openTunnel } from './src/server/tunnel.js'
import http from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { join, extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { networkInterfaces, homedir } from 'node:os'
import { execFile } from 'node:child_process'
import { attachRooms } from './src/rooms.js'

const friends = process.argv.includes('--friends')
const lan = !friends && process.argv.includes('--lan')
const hostKey = friends ? randomBytes(32).toString('base64url') : process.env.DARK_DANCE_HOST_KEY
const published =
  !friends && process.env.DARK_DANCE_PUBLIC_URL ? new URL(process.env.DARK_DANCE_PUBLIC_URL) : undefined
if (
  published &&
  (published.protocol !== 'https:' ||
    !published.pathname.endsWith('/') ||
    published.search ||
    published.hash ||
    published.username ||
    published.password)
)
  throw new Error('DARK_DANCE_PUBLIC_URL must be an HTTPS address ending in /')
let publicOrigin = published?.href,
  stopTunnel
const port = Number(process.env.PORT || (friends ? 4180 : lan ? 4178 : 4177))
const host = friends ? '127.0.0.1' : process.env.HOST || (lan ? '0.0.0.0' : '127.0.0.1')
const root = fileURLToPath(new URL('.', import.meta.url))
const dist = resolve(root, 'dist')
const dev = !friends && process.argv.includes('--dev')
const types = {
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.md': 'text/plain',
}

function staticFile(req, res) {
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('X-Frame-Options', 'DENY')
  if (req.url === '/realm-status') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    return res.end(JSON.stringify(server.realmStatus()))
  }
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    return res.end(JSON.stringify({ game: 'dark-dance', version: '0.27.0', online: true }))
  }
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    const file = path === '/' ? join(dist, 'index.html') : resolve(dist, '.' + path)
    if (file.startsWith(dist + sep) && statSync(file).isFile()) {
      res.writeHead(200, {
        'Content-Type': types[extname(file)] || 'application/octet-stream',
        'Cache-Control': ['/', '/vale-worker.js', '/manifest.webmanifest'].includes(path)
          ? 'no-cache'
          : 'public,max-age=3600',
        'X-Content-Type-Options': 'nosniff',
      })
      return createReadStream(file)
        .on('error', () => res.destroy())
        .pipe(res)
    }
  } catch {}
  res.writeHead(404).end('Missing resource')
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
          deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/*.dd-world.json*', '**/*.mage.json'],
        },
      },
    })
  : null
const server = http.createServer((req, res) => {
  if (vite && !['/realm-status', '/health'].includes(req.url)) return vite.middlewares(req, res)
  return staticFile(req, res)
})
const dataDir =
  process.env.DARK_DANCE_DATA_DIR ||
  join(
    homedir(),
    '.dark-dance',
    friends ? 'friends-worlds' : lan ? 'lan-worlds' : dev ? 'dev-worlds' : 'worlds',
  )
const stopRooms = attachRooms(server, {
  dataDir,
  hostKey,
  published,
  capacity: process.env.DARK_DANCE_REALM_SIZE === undefined
    ? undefined
    : Number(process.env.DARK_DANCE_REALM_SIZE),
  trustProxy: process.env.DARK_DANCE_TRUST_PROXY === '1',
  getOrigin: () => publicOrigin,
})
let stopping = false
async function shutdown() {
  if (stopping) return
  stopping = true
  stopTunnel?.()
  stopRooms()
  server.close()
  server.closeAllConnections()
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
  console.log('Dark Dance • ' + start)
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
      if ((await response.text()).includes('<title>Dark Dance · ')) {
        launch()
        process.exit(0)
      }
    } catch {}
  }
  console.error(error.message)
  process.exit(1)
})
server.listen(port, host, launch)
