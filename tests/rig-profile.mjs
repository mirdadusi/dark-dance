// Run from the game root with a local reference checkout as the argument.
// Compare both trees in the same Node runtime without a renderer or network.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const route = [
  ['First mage + fabric', 'mage', {}],
  ['Dark elf', 'mage', { darkElf: true, appearance: 'woman', armor: 7, weapon: 7,
    forged: { armor: { 7: 3 }, weapon: { 7: 5 } }, eirnQuest: 6, sunMantle: true, starMantle: true }],
  ['Dwarf reduced', 'mage', { dwarf: true, armor: 4, weapon: 4, reduced: true }],
  ['Portrait', 'mage', { appearance: 'woman', portrait: true, armor: 3, weapon: 2 }],
  ['Hadrun', 'warden', { variant: 'hadrun' }],
  ['Hound', 'wraith', { variant: 'hound' }],
  ['Under Court', 'warden', { abyss: 1 }],
  ['Knight', 'knight', { rank: 2 }],
  ['Archer reduced', 'archer', { rank: 2, reduced: true }],
  ['Miren', 'miren', {}],
]

function fingerprint(actor) {
  const hash = createHash('sha256')
  let vertices = 0
  actor.root.traverse((mesh) => {
    if (!mesh.isSkinnedMesh) return
    const g = mesh.geometry
    vertices += g.attributes.position.count
    hash.update(JSON.stringify([mesh.name, mesh.scale, mesh.bindMatrix, mesh.skeleton.boneInverses,
      mesh.skeleton.bones.map((b) => b.name), g.userData, g.boundingBox, g.groups]))
    for (const [name, attr] of Object.entries({ ...g.attributes, index: g.index })) {
      hash.update(JSON.stringify([name, attr.array.constructor.name, attr.count, attr.itemSize, attr.normalized]))
      hash.update(attr.array)
    }
  })
  assert.ok(vertices > 0)
  return { vertices, digest: hash.digest('hex') }
}

function fabricDigest(mesh) {
  // Read only the first shader uniform. Stop before any canvas or image loaders.
  const stop = new Error('Captured weave')
  let weave
  const uniforms = { set weave(value) { weave = value.value.image.data; throw stop } }
  assert.throws(() => mesh.material.onBeforeCompile({ uniforms }), (e) => e === stop)
  mesh.geometry.dispose()
  return createHash('sha256').update(weave).digest('hex')
}

async function sample(root) {
  const { prepareActor, fadedActorSample } = await import(pathToFileURL(resolve(root, 'src/render/actors/actors.js')))
  const runs = []
  for (const [name, kind, options] of route) {
    const job = prepareActor(kind, options)
    let step, total = 0, longest = 0, steps = 0
    do {
      const start = performance.now()
      step = job.next()
      const elapsed = performance.now() - start
      total += elapsed
      longest = Math.max(longest, elapsed)
      steps++
    } while (!step.done)
    runs.push({ name, total, longest, steps, ...fingerprint(step.value) })
    step.value.dispose()
  }
  return { runs, weave: fabricDigest(fadedActorSample()) }
}

function compare(reference) {
  assert.ok(reference, 'Pass the root of a reference checkout with dependencies installed')
  const base = [], next = []
  for (let n = 0; n < 5; n++) {
    // Cold module state each time. Alternate which revision starts first.
    const jobs = [[reference, base], ['.', next]]
    for (const [root, results] of n % 2 ? jobs.reverse() : jobs) {
      const data = execFileSync(process.execPath, [process.argv[1], '--sample', root])
      const { runs, weave } = JSON.parse(data)
      results.push({ runs, weave })
      assert.equal(weave, base[0].weave, 'fabric texture')
      runs.forEach(({ name, digest }, i) => assert.equal(digest, base[0].runs[i].digest, name))
    }
  }
  const median = (data) => Number(data.sort((a, b) => a - b)[2].toFixed(2))
  const rows = route.map(([name], i) => {
    const read = (field) => [base, next].map((set) => median(set.map(({ runs }) => runs[i][field]))).join(' → ')
    return { name, vertices: base[0].runs[i].vertices, steps: read('steps'), totalMs: read('total'),
      longestMs: read('longest') }
  })
  console.log(process.version, 'Median of five independent replays. All skin and fabric digests match.')
  console.table(rows)
  console.log('Median route ms', ...[base, next].map((set) =>
    median(set.map(({ runs }) => runs.reduce((sum, item) => sum + item.total, 0)))))
}

if (process.argv[2] === '--sample') console.log(JSON.stringify(await sample(process.argv[3])))
else compare(process.argv[2])
