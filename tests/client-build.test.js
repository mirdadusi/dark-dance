import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { clientBuild } from '../src/client/mobile-runtime.js'
import pkg from '../package.json' with { type: 'json' }

test('version diagnostics report the downloaded build and the actual host independently', () => {
  for (const [ua, shell] of [
    ['WebKit mobile', 'Web'],
    ['mobile DarkDanceiOS/0.11', 'iOS 0.11.0'],
    ['DarkDanceAndroid/0.11', 'Android 0.11.0'],
    ['DarkDanceAndroid/1.5.2', 'Android 1.5.2'],
    ['DarkDanceiOS/1.12', 'iOS 1.12'],
    ['DarkDanceiOS/0.11<script>', 'Web'],
  ]) assert.deepEqual(clientBuild(ua), { game: pkg.version, shell })
  assert.ok(readFileSync('index.html', 'utf8').includes('Version ' + pkg.version))
  for (const file of ['mobile/ios/Info.plist', 'mobile/android/AndroidManifest.xml']) {
    assert.ok(readFileSync(file, 'utf8').includes('0.11.0'))
  }
})
