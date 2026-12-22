import { examples } from './specifications.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve, dirname, join } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const vault = join(root, 'vault')
const read = (file) => readFileSync(join(vault, file), 'utf8')
const project = read('projects/velthrain.md')
const records = JSON.parse(read('projects/velthrain.vaultbench.json'))
const requirements = readdirSync(join(vault, 'requirements')).filter((x) => x.endsWith('.md'))

test('Vaultbench has a project, requirement defaults and a unique ID per specification', () => {
  assert.match(project, /^type: project$/m)
  assert.match(project, /^# Velthrain$/m)
  assert.equal(records.version, 1)
  assert.equal(records.creation.folder, 'vault/requirements')
  assert.equal(records.creation.prefix, 'DD')
  assert.ok(requirements.length >= 6)
  const ids = new Set()
  for (const file of requirements) {
    const text = read('requirements/' + file)
    const id = text.match(/^id:\s*['"]?(DD-\d+)['"]?\s*$/m)?.[1]
    assert.ok(id && !ids.has(id), file + ' has a missing or duplicate ID')
    ids.add(id)
    assert.match(text, /^type: requirement$/m, file)
    assert.ok(
      text.includes('[[vault/projects/velthrain]]') || records.documents['../requirements/' + file],
      file,
    )
    examples(text, file)
    if (/^status: ['"]?draft/m.test(text)) continue
    for (const section of ['Decisions', 'Implementation', 'Verification']) {
      const content = text.split('## ' + section)[1]?.split('\n## ')[0]
      assert.match(content || '', /\]\([^)]+\)/, file + ' needs a linked ' + section + ' section')
    }
  }
})
test('local references in the development vault resolve inside the game checkout', () => {
  for (const file of readdirSync(vault, { recursive: true }).filter((s) => s.endsWith('.md'))) {
    const text = read(file)
    for (const [, target] of text.matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)) {
      if (/^https?:\/\//.test(target)) continue
      const dest = resolve(vault, dirname(file), decodeURIComponent(target))
      assert.ok(dest.startsWith(root) && existsSync(dest), file + ' → ' + target)
    }
  }
})

test('the runner uses the Vaultbench ID even after a rename, and reports empty or malformed examples', () => {
  const note = '---\nid: "DD-100"\ntype: requirement\n---\n# Blink\n'
  const scenario = '\n```gherkin\nScenario: Blink\n Given space\n When casting\n Then move\n```\n'
  const spec = note + scenario
  assert.deepEqual(examples(spec.replaceAll('\n', '\r\n'), 'teleport.md'), [
    { title: 'DD-100 Scenario: Blink', steps: ['space', 'casting', 'move'] },
  ])
  assert.throws(() => examples(note, 'empty.md'), /empty.md/)
  assert.throws(() => examples(spec.replace('Given', 'When'), 'bad.md'), /Given/)
  assert.throws(() => examples(spec + scenario, 'copy.md'), /Duplicate/)
  assert.throws(() => examples(spec + '\n```gherkin\n', 'unfinished.md'), /unfinished.md/)
  assert.deepEqual(examples(note.replace('---\n#', 'status: draft\n---\n#'), 'draft.md'), [])
})
