import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { readFile, realpath, stat } from 'node:fs/promises'
import { extname, join, sep } from 'node:path'
import { pipeline } from 'node:stream'

const types = {
  '.glb': 'model/gltf-binary',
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
  '.txt': 'text/plain',
}

// Public art lives next to the Vite output. The suffix of elf-graphite.webp
// also has eight letters, so only generated portrait names qualify among images.
const fingerprint =
  /^\/assets\/(?:[\w-]+-[\w-]{8}\.(?:js|css|woff2?|glb)|(?:elf-|dwarf-)?(?:man|woman)-[\w-]{8}\.webp)$/
export function cacheableAsset(path, byteLength) {
  return Number.isInteger(byteLength) && byteLength > 0 && byteLength <= 1024 * 1024 && fingerprint.test(path)
}

const matches = (condition, tag) =>
  condition?.split(',').some((value) => value.trim() === '*' || value.trim().replace(/^W\//, '') === tag)

// One in-flight read per revision, shared by simultaneous visits. Keep only the
// validator once it settles. Identical textures retain it across releases even
// when packaging changes their timestamps. Never key the map by a query string.
function revisionCache() {
  const entries = new Map()
  return (file, info) => {
    const revision = [info.ino, info.size, info.ctimeNs, info.mtimeNs].join('/')
    const prior = entries.get(file)
    if (prior?.revision === revision) return prior
    if (entries.size >= 128) entries.delete(entries.keys().next().value)
    const entry = { revision }
    entries.set(file, entry)
    entry.pending = readFile(file).then(
      (bytes) => {
        entry.tag = '"' + createHash('sha256').update(bytes).digest('base64url') + '"'
        entry.pending = null
        return bytes
      },
      (error) => {
        if (entries.get(file) === entry) entries.delete(file)
        throw error
      },
    )
    return entry
  }
}

export function staticSite(root) {
  const revision = revisionCache()
  let directory
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405, { Allow: 'GET, HEAD' }).end()
    try {
      const url = new URL(req.url, 'http://localhost')
      const path = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)
      const type = types[extname(path)]
      if (!type || !/^\/(?:[\w-]+\/)*[\w.-]+$/.test(path)) return res.writeHead(404).end('Missing resource')
      directory ??= await realpath(root)
      const file = await realpath(join(directory, path))
      if (!file.startsWith(directory + sep)) return res.writeHead(404).end('Missing resource')
      const info = await stat(file, { bigint: true })
      if (!info.isFile()) return res.writeHead(404).end('Missing resource')
      let body
      // Only a matching build digest can opt in a material. Never turn
      // arbitrary query strings (including invitations) into cache keys.
      const tile =
        /^\/assets\/\w+_(?:1k\.jpg|512\.webp)$/.test(path) &&
        /^\?tile=[\w-]{43}$/.test(url.search) &&
        info.size > 0n &&
        info.size <= 1572864n
      if (!url.search || tile) {
        const entry = revision(file, info)
        body = await entry.pending
        // The proxy can compress text. A weak validator covers either representation.
        res.setHeader('ETag', 'W/' + entry.tag)
        if (tile ? entry.tag === '"' + url.search.slice(6) + '"' : cacheableAsset(path, Number(info.size))) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
          res.setHeader('X-Velthrain-Asset', tile ? 'texture' : 'immutable')
        } else if (!tile) res.setHeader('Cache-Control', 'no-cache')
        if (matches(req.headers['if-none-match'], entry.tag)) return res.writeHead(304).end()
      }
      if (res.destroyed) return
      res.writeHead(200, {
        'Content-Type': type,
        'Content-Length': body?.length ?? Number(info.size),
        'X-Content-Type-Options': 'nosniff',
      })
      if (req.method === 'HEAD') return res.end()
      if (body) return res.end(body)
      pipeline(createReadStream(file), res, (error) => {
        if (error) res.destroy()
      })
    } catch {
      res.writeHead(404, { 'Cache-Control': 'no-store' }).end('Missing resource')
    }
  }
}
