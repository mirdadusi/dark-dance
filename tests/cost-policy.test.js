import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const workflows = new URL('../.github/workflows/', import.meta.url)

test('only the two reviewed workflows can run on a standard public Ubuntu runner', () => {
  const files = readdirSync(workflows).filter(file => /\.ya?ml$/.test(file)).sort()
  assert.deepEqual(files, ['endurance.yml', 'responsiveness.yml'])
  for (const file of files) {
    const yaml = readFileSync(new URL(file, workflows), 'utf8')
    const job = file === 'endurance.yml' ? 'mixed' : 'verify'
    // Keep these simple single-job definitions explicit. Review every new
    // workflow, runner or external action before expanding the allowlist.
    const jobs = yaml.split(/^jobs:\s*$/m)
    assert.equal(jobs.length, 2)
    assert.deepEqual(jobs[1].match(/^  \S.*$/gm), ['  ' + job + ':'])
    assert.match(jobs[1], /^    if: github\.event\.repository\.visibility == 'public'$/m)
    assert.deepEqual(yaml.match(/^.*runs-on:.*$/gm), ['    runs-on: ubuntu-latest'])
    assert.deepEqual(yaml.match(/^.*uses:.*$/gm), [
      '      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1',
      '      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0',
    ])
    assert.match(yaml, /^          package-manager-cache: false$/m)
    assert.doesNotMatch(yaml, /\s+cache:|upload-artifact|actions\/cache|\bmatrix:/)
    if (job === 'mixed') assert.match(yaml, /^on:\n  workflow_dispatch:\npermissions:/m)
  }
})

test('the external load generator stops before connecting if costs are unverified', () => {
  const link = fileURLToPath(new URL('./independent-server.mjs', import.meta.url))
  for (const value of ['', '0', 'false']) {
    const run = spawnSync(process.execPath, [link], {
      env: { VELTHRAIN_BENCH_NO_COST: value }, encoding: 'utf8', timeout: 5000,
    })
    assert.equal(run.status, 1)
    assert.match(run.stderr, /Verify zero additional cost/)
  }
})
