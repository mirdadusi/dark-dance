import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { clientBuild } from '../src/client/mobile-runtime.js'
import pkg from '../package.json' with { type: 'json' }

test('version diagnostics report the downloaded build and the actual host independently', () => {
  for (const [ua, shell] of [
    ['WebKit mobile', 'Web'],
    ['mobile VelthrainiOS/0.31.0', 'iOS 0.31.0'],
    ['VelthrainAndroid/0.31.0', 'Android 0.31.0'],
    ['VelthrainAndroid/1.5.2', 'Android 1.5.2'],
    ['VelthrainiOS/1.12', 'iOS 1.12'],
    ['VelthrainiOS/0.31.0<script>', 'Web'],
  ]) assert.deepEqual(clientBuild(ua), { game: pkg.version, shell })
  assert.ok(readFileSync('index.html', 'utf8').includes('Version ' + pkg.version))
  for (const file of ['mobile/ios/Info.plist', 'mobile/android/AndroidManifest.xml']) {
    const manifest = readFileSync(file, 'utf8')
    assert.ok(manifest.includes('0.31.0'))
    assert.ok(manifest.includes('Velthrain'))
  }
})
