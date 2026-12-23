import { isIP } from 'node:net'
import { validReport } from '../net/diagnostics.js'
import { diagnosticStore, maxBytes } from './diagnostic-store.js'

const loopback = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])
const minute = 60_000

// Only an explicitly trusted local TLS terminator can supply the client
// address. The direct HTTP exception is for loopback development only.
function source(req, published, trustProxy) {
  const { headers, socket } = req
  if (!loopback.has(socket.remoteAddress)) return
  if (published) {
    const ip = headers['x-real-ip']
    if (trustProxy && published.protocol === 'https:' && headers.host === published.host &&
        headers['x-forwarded-proto'] === 'https' && typeof ip === 'string' && isIP(ip)) {
      return { origin: published.origin, ip }
    }
  } else if (!trustProxy && !headers['x-forwarded-proto'] &&
             ['localhost', '127.0.0.1', '[::1]'].some(host => headers.host === host + ':' + socket.localPort)) {
    return { origin: 'http://' + headers.host, ip: socket.remoteAddress }
  }
}

function reply(res, status, value) {
  if (res.destroyed) return
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    ...(status !== 201 && { Connection: 'close' }),
  })
  res.end(JSON.stringify(value ?? {}))
}

// Bound both the actual byte count (including chunked requests) and the
// total upload time, independently of the connection's idle timeout.
function readBody(req, deadline) {
  return new Promise(resolve => {
    const bytes = Buffer.alloc(maxBytes)
    let length = 0
    const timer = setTimeout(() => finish(408), deadline).unref()
    function finish(status, report) {
      clearTimeout(timer)
      req.off('data', append)
      req.off('end', parse)
      req.off('close', abort)
      resolve({ status, report })
    }
    function append(chunk) {
      if (length + chunk.length > maxBytes) return finish(413)
      length += chunk.copy(bytes, length)
    }
    function parse() {
      try {
        const report = JSON.parse(bytes.toString('utf8', 0, length))
        if (validReport(report)) return finish(200, report)
      } catch { /* Invalid reports never reach storage or server logs. */ }
      finish(400)
    }
    function abort() { finish(400) }
    req.once('error', abort)
    req.once('close', abort)
    req.once('end', parse)
    req.on('data', append)
  })
}

export async function diagnosticIntake({ dataDir, enabled, published, trustProxy, deadline = 10000 }) {
  // Keep expiring existing reports even after an operator disables uploads.
  enabled = enabled && (published ? trustProxy && published.protocol === 'https:' : !trustProxy)
  const store = await diagnosticStore(dataDir, enabled)
  const attempts = new Map()
  let total = 0, active = 0
  const timer = store && setInterval(() => {
    attempts.clear()
    total = 0
    store.expire().catch(() => console.error('Diagnostic report expiry failed.'))
  }, minute).unref()

  function available(req) {
    return enabled && !!source(req, published, trustProxy)
  }

  async function submit(req, res) {
    if (!enabled) return reply(res, 404)
    const from = source(req, published, trustProxy)
    if (!from || req.headers.origin !== from.origin) return reply(res, 403)
    if (req.method !== 'POST') return reply(res, 405)
    if (req.headers['content-encoding'] ||
        !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type'])) return reply(res, 415)
    if (Number(req.headers['content-length']) > maxBytes) return reply(res, 413)
    const count = attempts.get(from.ip) ?? 0
    if (total >= 60 || count >= 6 || active >= 8) return reply(res, 429)
    total++
    active++
    attempts.set(from.ip, count + 1)
    try {
      const { status, report } = await readBody(req, deadline)
      if (status !== 200 || res.destroyed) return reply(res, status)
      const id = await store.save(report)
      reply(res, 201, { id })
    } catch {
      reply(res, 503)
    } finally {
      active--
    }
  }
  return {
    available, submit,
    close() {
      clearInterval(timer)
      return store?.drain()
    },
  }
}
