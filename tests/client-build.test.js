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
    ['mobile VelthrainiOS/0.32.0', 'iOS 0.32.0'],
    ['VelthrainAndroid/0.32.0', 'Android 0.32.0'],
    ['VelthrainAndroid/1.5.2', 'Android 1.5.2'],
    ['VelthrainiOS/1.12', 'iOS 1.12'],
    ['VelthrainiOS/0.31.0<script>', 'Web'],
  ]) assert.deepEqual(clientBuild(ua), { game: pkg.version, shell })
  assert.ok(readFileSync('index.html', 'utf8').includes('Version ' + pkg.version))
})

test('0.32 native clients advertise build 3200 consistently in the OS and WebView', () => {
  const ios = readFileSync('mobile/ios/Info.plist', 'utf8')
  const android = readFileSync('mobile/android/AndroidManifest.xml', 'utf8')
  assert.match(ios, /<key>CFBundleShortVersionString<\/key>\s*<string>0\.32\.0<\/string>/)
  assert.match(ios, /<key>CFBundleVersion<\/key>\s*<string>3200<\/string>/)
  assert.match(android, /android:versionName="0\.32\.0"/)
  assert.match(android, /android:versionCode="3200"/)
  for (const manifest of [ios, android]) assert.ok(manifest.includes('Velthrain'))
  assert.ok(readFileSync('mobile/ios/Velthrain.swift', 'utf8').includes('VelthrainiOS/0.32.0'))
  assert.ok(readFileSync('mobile/android/GameActivity.java', 'utf8').includes('VelthrainAndroid/0.32.0'))
})
