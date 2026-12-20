// The server owns the game. Never cache sign-in traffic, accounts, or invitations.
// Preserve the current URL if the connection drops during launch.
self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.mode !== 'navigate' || new URL(request.url).origin !== self.location.origin) return
  event.respondWith(
    fetch(request).catch(
      () =>
        new Response(
          '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><title>Dark Dance</title><body style="color:#ead3a1;background:#080e13;text-align:center;padding:18vh 1rem;font-family:Georgia"><h1>The Ashen Vale</h1><p>Reconnect to the internet to open Dark Dance.</p><button style="padding:14px 36px;background:#1a2934;color:inherit;font:inherit;border:1px solid #8e7654" onclick="location.reload()">Try again</button></body>',
          { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
        ),
    ),
  )
})
