import { spawn } from 'node:child_process'
import { StringDecoder } from 'node:string_decoder'

// Only used by the explicitly launched Mac friends host, never by npm start.
// Keep the server on loopback. Do not send the local creation key to the tunnel.
export function openTunnel(url, onReady, onStop) {
  const child = spawn('cloudflared', ['tunnel', '--url', url], {
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { HOME: process.env.HOME, PATH: process.env.PATH, TMPDIR: process.env.TMPDIR },
  })
  let ready = false,
    done = false
  const stop = () => {
    done = true
    clearTimeout(deadline)
    if (child.exitCode === null) child.kill()
  }
  function failed(reason) {
    if (done) return
    stop()
    onStop(reason)
  }
  const deadline = setTimeout(
    () =>
      failed(
        'The share address did not arrive within 45 seconds. Check your internet connection and cloudflared configuration.',
      ),
    45_000,
  )
  for (const stream of [child.stdout, child.stderr]) {
    const decoder = new StringDecoder()
    let last = ''
    stream.on('data', (chunk) => {
      if (ready || done) return
      last = (last + decoder.write(chunk)).slice(-8192)
      const match = last.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com(?=[\s|"/])/)
      if (!match) return
      clearTimeout(deadline)
      ready = true
      onReady(match[0])
    })
  }
  child.once('error', () =>
    failed('Could not launch cloudflared. Install it with brew install cloudflared.'),
  )
  child.once('exit', () =>
    failed(
      'The tunnel stopped. Launch Host Friends Online again to get a new link. Your worlds stay on this Mac.',
    ),
  )
  return stop
}
