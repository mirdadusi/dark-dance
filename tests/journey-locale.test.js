import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, join } from '../src/core/sim.js'
import { stories } from '../src/world/stories.js'
import { portAction } from '../src/expeditions/eirn/eirn.js'

test('Czech expedition books and actions use canonical quest state and command IDs', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: key => key === 'dd.language' ? '"cs"' : null },
  })
  try {
    const { journeys } = await import('../src/expeditions/expedition-ui.js')
    const { language, label, message } = await import('../src/i18n/index.js')
    assert.equal(language, 'cs')
    const w = createWorld()
    const p = join(w, 'me', 'Rune')
    assert.match(stories[0].opening, /I promised/)
    assert.match(label(stories[0].opening), /Slíbila jsem/)
    assert.equal(message('Turn west capstan'), 'Otoč · Západní vratidlo')
    assert.equal(portAction(w, p, 1), 'Accept · The Bell Rope')
    for (const [region, book] of Object.entries(journeys)) {
      const { x, z } = book.points[1]
      Object.assign(p, { x, z })
      const html = book.book(w, p)
      assert.match(html, /zlata/, region)
      assert.doesNotMatch(html, /\b(?:journey|quest)\.|\{\w+\}|undefined/, region)
      const routes = book.routes(w, p)
      assert.doesNotMatch(routes, /\b(?:journey|quest)\.|\{\w+\}|undefined/, region)
      assert.match(routes, /data-do=/, region)
      assert.ok(book.objective(w,p).every(Boolean), region)
    }
    const { x, z } = journeys.eirn.points[1]
    Object.assign(p, { x, z })
    assert.deepEqual(journeys.eirn.prompt(w,p), ['logbook', 'Rozhovor · Ferryman Linn'])
    assert.match(journeys.eirn.book(w,p), /data-do="coast:1">Přijmout · Lano od zvonu/)
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
    else delete globalThis.localStorage
  }
})
