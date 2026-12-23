// Bundle local artwork and a ready-to-play build with the editable sources.
// Only Node and ws are needed at run time. Never include a browser profile.
import { checkAssets, inventory, previewFiles } from './rights.mjs'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, cpSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

checkAssets(process.cwd())
const temp = mkdtempSync(join(tmpdir(), 'velthrain-'))
const game = join(temp, 'Velthrain')
try {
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
  // A web candidate can precede both signed mobile builds. Never mix a
  // previous test client's binaries into an explicitly web-only package.
  const clients = process.argv.includes('--web-only') ? [] :
    ['Velthrain-Android-debug.apk', 'Velthrain-iOS-Simulator.zip']
  for (const file of clients) {
    const entry = join('mobile-builds', file)
    if (existsSync(entry)) cpSync(entry, join(game, entry))
  }
  execFileSync('/usr/bin/zip', ['-qr', join(temp, 'Velthrain.zip'), 'Velthrain'], { cwd: temp })
  cpSync(join(temp, 'Velthrain.zip'), resolve('Velthrain.zip'))
} finally {
  rmSync(temp, { recursive: true, force: true })
}
