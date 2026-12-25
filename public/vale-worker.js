// The server owns the game. Never cache sign-in traffic, accounts, or invitations.
// The shared HTTPS proxy may replace max-age with no-cache. Only the server
// can opt in a fingerprinted bundle or digest-checked terrain texture.
// Direct hosts already keep these files fresh in the normal HTTP cache.
const scope = self.registration.scope
const assets = new URL('assets/', scope).href
const bucket = 'velthrain-bundles:' + scope
const tiles = 'velthrain-tiles:' + scope

async function retain(cache, url, response, limit) {
  // Save a bare URL. The original request can carry an invitation referrer.
  await cache.put(url, response)
  const oldest = (await cache.keys()).slice(0, -limit)
  await Promise.all(oldest.map((key) => cache.delete(key)))
}

async function bundle(request, tile) {
  let cache
  try {
    cache = await self.caches.open(tile ? tiles : bucket)
    const response = await cache.match(request.url)
    if (response) return { response }
  } catch {
    // Private browsing can disable storage.
  }
  const response = await fetch(request)
  const policy = response.headers.get('Cache-Control') || ''
  if (
    cache &&
    response.status === 200 &&
    !response.redirected &&
    response.headers.get('X-Velthrain-Asset') === (tile ? 'texture' : 'immutable') &&
    !/immutable|no-store|private/i.test(policy)
  ) {
    return { response, saved: retain(cache, request.url, response.clone(), tile ? 16 : 32) }
  }
  return { response }
}

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

// Preserve the current URL if the connection drops during launch.
self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  if (request.mode !== 'navigate') {
    const name = request.url.slice(assets.length)
    const tile = /^\w+_(?:1k\.jpg|512\.webp)\?tile=[\w-]{43}$/.test(name)
    if (
      request.cache !== 'default' ||
      request.headers.has('Authorization') ||
      request.headers.has('Range') ||
      !request.url.startsWith(assets) ||
      (!tile && !/^[\w-]+-[\w-]{8}\.(?:js|css|woff2?|webp|glb)$/.test(name))
    )
      return
    const result = bundle(request, tile)
    // The renderer can consume the response while storage finishes. A quota
    // error must never turn a playable frame into a failed chunk import.
    event.respondWith(result.then(({ response }) => response))
    event.waitUntil(result.then(({ saved }) => saved).catch(() => {}))
    return
  }
  event.respondWith(
    fetch(request).catch(
      () =>
        new Response(
          '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><title>Velthrain</title><body style="color:#ead3a1;background:#080e13;text-align:center;padding:18vh 1rem;font-family:Georgia"><h1>The Ashen Vale</h1><p>Reconnect to the internet to open Velthrain.</p><button style="padding:14px 36px;background:#1a2934;color:inherit;font:inherit;border:1px solid #8e7654" onclick="location.reload()">Try again</button></body>',
          { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
        ),
    ),
  )
})
