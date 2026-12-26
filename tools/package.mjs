// Bundle local artwork and a ready-to-play build with the editable sources.
// Only Node and ws are needed at run time. Never include a browser profile.
import { checkAssets, inventory, previewFiles } from './rights.mjs'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, cpSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// Only these two local test clients may accompany the web release. AABs stay private.
const clients = process.argv.includes('--web-only') ? [] :
  ['Velthrain-Android-debug.apk', 'Velthrain-iOS-Simulator.zip']
    .map(file => join('mobile-builds', file)).filter(entry => existsSync(entry))

function checkClients(root) {
  if (!clients.length) return
  const check = fileURLToPath(new URL('../mobile/checks/archives.py', import.meta.url))
  const result = spawnSync('python3', [check, ...clients.map(entry => join(root, entry))], { stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error('Rebuild the listed test clients or select --web-only.')
}

if (process.argv.includes('--check-clients')) {
  checkClients(process.cwd())
  console.log(`Checked ${clients.length} optional mobile archives. No package written.`)
  process.exit(0)
}

checkAssets(process.cwd())
const temp = mkdtempSync(join(tmpdir(), 'velthrain-'))
const game = join(temp, 'Velthrain')
try {
  for (const entry of clients) cpSync(entry, join(game, entry))
  // Verify precisely the staged bytes, even after a successful local preflight.
  checkClients(game)
  for (const entry of [
    'Dockerfile',
    'compose.yaml',
    '.dockerignore',
    'Caddyfile.example',
    'package.json',
    'package-lock.json',
    'index.html',
    'server.js',
    'src',
    'public',
    'tools',
    'vault',
    '.vscode/extensions.json',
    '.vscode/tasks.json',
    'mobile',
    'LICENSE',
    'PHILOSOPHY.md',
    'THIRD_PARTY_NOTICES.md',
    '.gitignore',
    ...previewFiles(inventory),
    'tests',
    'dist',
    'vite.config.js',
    'README.md',
    'ARTWORK.md',
    'Play Velthrain.command',
    'Host Co-op.command',
    'Host Friends Online.command',
    'node_modules/ws',
  ]) {
    cpSync(entry, join(game, entry), {
      recursive: true,
      filter: path => !/(^|\/)(\.DS_Store|xcuserdata|DerivedData|build|diagnostics|\.env(\..*)?|local\.properties|.*\.(aab|apks|apk|pfx|jks|keystore|mobileprovision|p12|key|pem|mage\.json|dd-world\.json.*))$/.test(path),
    })
  }
  execFileSync('/usr/bin/zip', ['-qr', join(temp, 'Velthrain.zip'), 'Velthrain'], { cwd: temp })
  cpSync(join(temp, 'Velthrain.zip'), resolve('Velthrain.zip'))
} finally {
  rmSync(temp, { recursive: true, force: true })
}
