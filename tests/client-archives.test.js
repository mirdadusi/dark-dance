import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

// Tiny metadata fixtures only. No compiler, signing credentials or actual mobile-builds.
test('packaging rejects stale launchers and skips them in an explicit web-only release', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'velthrain-archive-test-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const out = join(cwd, 'mobile-builds')
  mkdirSync(out)
  const check = (...args) => spawnSync(process.execPath, [
    resolve('tools/package.mjs'), '--check-clients', ...args,
  ], { cwd, encoding: 'utf8', env: { ...process.env, BUILD_TOOLS: cwd } })
  writeFileSync(join(out, 'Velthrain-3200-upload.aab'), 'excluded from packaging')
  assert.equal(check().status, 0)
  const ios = (version, build, notices = 'current') => execFileSync('python3', ['-c', `
from pathlib import Path
import plistlib, sys, zipfile
target, version, build, notices = sys.argv[1:]
src = Path('mobile/ios')
info = plistlib.loads((src / 'Info.plist').read_bytes())
info.update(CFBundleShortVersionString=version, CFBundleVersion=build,
            CFBundleIdentifier='tech.inspaired.velthrain', DTPlatformName='iphonesimulator')
with zipfile.ZipFile(target, 'w') as archive:
    archive.writestr('Velthrain.app/Info.plist', plistlib.dumps(info, fmt=plistlib.FMT_BINARY))
    archive.write(src / 'PrivacyInfo.xcprivacy', 'Velthrain.app/PrivacyInfo.xcprivacy')
    archive.write(src / 'Velthrain.swift', 'Velthrain.app/Velthrain')
    for name in ('LICENSE', 'PHILOSOPHY.md', 'THIRD_PARTY_NOTICES.md'):
        data = Path(name).read_bytes() if notices == 'current' else b'obsolete'
        archive.writestr('Velthrain.app/' + name, data)
`, join(out, 'Velthrain-iOS-Simulator.zip'), version, build, notices])
  ios('0.32.0', '3200')
  const good = check()
  assert.equal(good.status, 0, good.stderr)
  assert.match(good.stdout, /Velthrain-iOS-Simulator.zip/)
  ios('0.32.0', '3200', 'obsolete')
  assert.match(check().stderr, /LICENSE/)
  ios('0.32.0', '3100')
  assert.match(check().stderr, /3100/)
  ios('0.31.0', '3100')
  writeFileSync(join(out, 'Velthrain-Android-debug.apk'), 'stale APK stub')
  writeFileSync(join(cwd, 'aapt2'), `#!/bin/sh
echo "package: name='tech.inspaired.velthrain' versionCode='3100' versionName='0.31.0'"
`, { mode: 0o700 })
  const stale = check()
  assert.notEqual(stale.status, 0)
  assert.match(stale.stderr, /Velthrain-Android-debug.apk.*0\.31\.0/)
  assert.match(stale.stderr, /Velthrain-iOS-Simulator.zip.*0\.31\.0/)
  assert.equal(check('--web-only').status, 0)
  assert.equal(existsSync(join(cwd, 'Velthrain.zip')), false)
})
