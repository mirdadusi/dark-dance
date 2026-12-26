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

test('both native projects keep the same app identity, realm and privacy links', () => {
  const read = path => readFileSync(path, 'utf8')
  const id = 'tech.inspaired.velthrain'
  const host = 'relax.inspaired.tech'
  const manifest = read('mobile/android/AndroidManifest.xml')
  const xcode = read('mobile/ios/Velthrain.xcodeproj/project.pbxproj')
  assert.ok(manifest.includes(`package="${id}"`))
  assert.deepEqual([...xcode.matchAll(/PRODUCT_BUNDLE_IDENTIFIER = (.+);/g)].map(m => m[1]), [id, id])
  assert.deepEqual([...manifest.matchAll(/<uses-permission\b[^>]+android:name="([^"]+)"/g)].map(m => m[1]),
    ['android.permission.INTERNET'])
  assert.ok(manifest.includes('android:usesCleartextTraffic="false"'))
  assert.ok(manifest.includes('android:allowBackup="false"'))
  assert.match(read('mobile/ios/Info.plist'),
    /<key>WKAppBoundDomains<\/key>\s*<array>\s*<string>relax\.inspaired\.tech<\/string>\s*<\/array>/)
  const privacy = read('mobile/ios/PrivacyInfo.xcprivacy')
  assert.ok(privacy.includes('NSPrivacyAccessedAPICategoryUserDefaults'))
  assert.ok(privacy.includes('<string>CA92.1</string>'))
  const java = read('mobile/android/GameActivity.java')
  const swift = read('mobile/ios/Velthrain.swift')
  assert.ok(java.includes(`ORIGIN = "https://${host}"`) && java.includes('GAME = ORIGIN + "/velthrain/"'))
  assert.ok(swift.includes(`https://${host}/velthrain/`))
  for (const source of [java, swift]) {
    assert.ok(source.includes('"privacy.html"'))
    assert.ok(source.includes('"mailto:mirda.dusi@gmail.com"'))
  }
})
