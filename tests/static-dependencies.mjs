// Node's parser follows imports and re-exports, including multiline declarations.
// Run in a child so the game and the rest of the tests need no VM flags.
import { readFileSync } from 'node:fs'
import { SourceTextModule } from 'node:vm'
import { relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = new URL('../src/', import.meta.url)
const seen = new Set()
function visit(file) {
  const name = relative(fileURLToPath(root), fileURLToPath(file))
  if (seen.has(name)) return
  seen.add(name)
  if (name.endsWith('.json')) {
    JSON.parse(readFileSync(file, 'utf8'))
    return
  }
  const module = new SourceTextModule(readFileSync(file, 'utf8'), { identifier: name })
  for (const entry of module.dependencySpecifiers) {
    if (entry.startsWith('.') && (entry.endsWith('.js') || entry.endsWith('.json'))) visit(new URL(entry, file))
    else seen.add(entry)
  }
}
for (const name of process.argv.slice(2)) visit(new URL(name, root))
console.log(JSON.stringify([...seen].sort()))
