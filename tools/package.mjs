// Bundle local artwork and a ready-to-play build with the editable sources.
// Only Node and ws are needed at run time. Never include a browser profile.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, cpSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const temp = mkdtempSync(join(tmpdir(), 'dark-dance-'))
const game = join(temp, 'Dark Dance')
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
    'previews/selka-sky.jpg',
    'previews/selka-reedcross.jpg',
    'previews/selka-highweir.jpg',
    'previews/selka-water.jpg',
    'previews/selka-mill.jpg',
    'previews/selka-vault.jpg',
    'previews/shores-atlas.jpg',
    'previews/shores-rehearsal.jpg',
    'previews/shores-casting.jpg',
    'previews/shores-mages.jpg',
    'previews/shores-monsters.jpg',
    'previews/shores-armor.jpg',
    'previews/norrveil-hushwater.jpg',
    'previews/norrveil-ship.jpg',
    'previews/norrveil-fjord.jpg',
    'previews/norrveil-skallvik.jpg',
    'previews/norrveil-organ.jpg',
    'previews/norrveil-abbey.jpg',
    'previews/norrveil-meridian.jpg',
    'previews/norrveil-mages.jpg',
    'previews/norrveil-armor.jpg',
    'previews/norrveil-bosses.jpg',
    'previews/orsava-steps.jpg',
    'previews/orsava-market.jpg',
    'previews/orsava-veyra.jpg',
    'previews/orsava-kiln.jpg',
    'previews/orsava-azra.jpg',
    'previews/orsava-elves.jpg',
    'previews/orsava-mages.jpg',
    'previews/orsava-bosses.jpg',
    'previews/orsava-keepers.jpg',
    'previews/orsava-hound.jpg',
    'previews/orsava-armor.jpg',
    'previews/eirn-ship.jpg',
    'previews/eirn-dock.jpg',
    'previews/eirn-vessa.jpg',
    'previews/eirn-court.jpg',
    'previews/eirn-blessing.jpg',
    'previews/eirn-crew.jpg',
    'previews/eirn-mages.jpg',
    'previews/eirn-bride.jpg',
    'previews/eirn-journal.jpg',
    'previews/level-100.jpg',
    'previews/drowned-horizon.jpg',
    'previews/vale-codex.jpg',
    'previews/sea-chart.jpg',
    'previews/warden-armor.jpg',
    'previews/ashen-guard.jpg',
    'previews/iron-vigil.jpg',
    'previews/iron-armor.jpg',
    'previews/iron-faces.jpg',
    'previews/iron-warband.jpg',
    'previews/veil-of-ashes.jpg',
    'previews/eclipse-river.jpg',
    'previews/warbands.jpg',
    'previews/armor-study.jpg',
    'previews/age-moon.jpg',
    'previews/rifts-lantern.jpg',
    'previews/underking.jpg',
    'previews/vesper.jpg',
    'previews/long-roads-veyr.jpg',
    'previews/long-roads-nave.jpg',
    'previews/long-roads-vault.jpg',
    'tests',
    'dist',
    'vite.config.js',
    'README.md',
    'ARTWORK.md',
    'Play Dark Dance.command',
    'Host Co-op.command',
    'Host Friends Online.command',
    'node_modules/ws',
  ]) {
    cpSync(entry, join(game, entry), {
      recursive: true,
      filter: path => !/(^|\/)(\.DS_Store|xcuserdata|DerivedData|build|\.env(\..*)?|local\.properties|.*\.(aab|apks|apk|pfx|jks|keystore|mobileprovision|p12|key|pem|mage\.json|dd-world\.json.*))$/.test(path),
    })
  }
  for (const file of ['Dark-Dance-Android-debug.apk', 'Dark-Dance-iOS-Simulator.zip']) {
    const entry = join('mobile-builds', file)
    if (existsSync(entry)) cpSync(entry, join(game, entry))
  }
  execFileSync('/usr/bin/zip', ['-qr', join(temp, 'Dark-Dance.zip'), 'Dark Dance'], { cwd: temp })
  cpSync(join(temp, 'Dark-Dance.zip'), resolve('Dark-Dance.zip'))
} finally {
  rmSync(temp, { recursive: true, force: true })
}
