import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { receipt, verify } from '../tools/release-check.mjs'

export function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'velthrain-freeze-'))
  const put = (file, contents) => writeFileSync(join(root, file), contents)
  const version = '0.1.0'
  for (const dir of ['src', 'tests', 'tools', 'public', 'vault', 'dist', 'dist/assets']) mkdirSync(join(root, dir))
  put('package.json', JSON.stringify({ version }))
  put('package-lock.json', JSON.stringify({ version, packages: { '': { version } } }))
  put('index.html', 'Version ' + version)
  put('server.js', 'serve()')
  put('vite.config.js', 'config()')
  put('public/vale-worker.js', 'worker()')
  put('dist/index.html', '<script type="module" src="./assets/index-ABCD1234.js"></script> Version ' + version + '</span>')
  put('dist/assets/index-ABCD1234.js', 'start()')
  return { root, put, close: () => rmSync(root, { force: true, recursive: true }) }
}

function changed(c, file, value) {
  const f = fixture()
  try {
    const frozen = receipt(f.root)
    verify(f.root, frozen)
    f.put(file, value)
    try { verify(f.root, frozen) } catch (error) { c.reason = error.message }
  } finally { f.close() }
}

export const releaseSteps = {
  'a release rehearsal with a recorded source fingerprint'(c) {
    c.edit = (file, value) => changed(c, file, value)
  },
  'only the server entry point changes'(c) {
    c.edit('server.js', 'pause()')
  },
  'the earlier rehearsal cannot qualify this source'(c) {
    assert.match(c.reason ?? '', /Source changed/)
  },
  'a built module changes without changing its filename'(c) {
    c.edit('dist/assets/index-ABCD1234.js', 'delay()')
  },
  'the candidate must be built and checked again'(c) {
    assert.match(c.reason ?? '', /Bundle changed/)
  },
}
