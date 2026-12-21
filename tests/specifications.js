// One deliberately small dialect for the Vaultbench checks and the test runner.
// The ID comes from the note, so the file can be renamed in VS Code.
import assert from 'node:assert/strict'

export function examples(source, name) {
  const text = source.replaceAll('\r\n', '\n')
  const metadata = text.match(/^---\n([\s\S]*?)\n---\n/)?.[1] || ''
  const id = metadata.match(/^id:\s*['"]?(DD-\d+)['"]?\s*$/m)?.[1]
  assert.ok(id, name + ' needs a DD identifier')
  const blocks = [...text.matchAll(/^```gherkin[ \t]*\n([\s\S]*?)^```[ \t]*$/gm)]
  if (!blocks.length && /^status:\s*['"]?draft\b/m.test(metadata) && !text.includes('```gherkin')) return []
  assert.ok(
    blocks.length > 0 && blocks.length === (text.match(/^```gherkin/gm) || []).length,
    name + ' needs a complete gherkin example',
  )
  const titles = new Set()
  const result = []
  for (const [, body] of blocks) {
    for (const block of body.trim().split(/\n\s*\n/)) {
      const [scenario, ...lines] = block.split('\n').map((line) => line.trim())
      assert.match(scenario, /^Scenario: .+/, name)
      const title = id + ' ' + scenario
      assert.ok(!titles.has(title), name + ' Duplicate ' + title)
      titles.add(title)
      const keywords = ['Given', 'When', 'Then']
      assert.equal(lines.length, keywords.length, title + ' needs one Given, When and Then')
      const steps = lines.map((line, i) => {
        const prefix = keywords[i] + ' '
        assert.ok(line.startsWith(prefix) && line.length > prefix.length, title + ' expected ' + keywords[i])
        return line.slice(prefix.length)
      })
      result.push({ title, steps })
    }
  }
  return result
}
