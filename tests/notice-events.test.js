import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createWorld, join, step } from '../src/core/sim.js'
import { renderNotice } from '../src/i18n/index.js'

test('the same gameplay notice crosses the wire with a stable key, English fallback and Czech rendering', async () => {
  const prop = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: { getItem: key => key === 'dd.language' ? '"cs"' : null },
    })
    const cs = await import('../src/i18n/index.js?notice-test')
    const world = createWorld()
    const p = join(world, 'me', 'World')
    const before = [...p.scrolls]
    const notice = action => {
      const events = step(world, { me: { action } }, 0.05)
      return JSON.parse(JSON.stringify(events.find(e => e.type === 'notice')))
    }
    const claim = notice('claim')
    assert.equal(claim.messageId, 'notices.claimThrone')
    assert.equal(renderNotice(claim), 'Stand beside the throne to claim it.')
    assert.equal(cs.renderNotice(claim), 'Postav se k trůnu a vznes nárok na hrad.')
    assert.equal(cs.renderNotice({ message: claim.message }), cs.renderNotice(claim))
    p.combat = 4
    const travel = notice('scroll:1:0')
    assert.equal(travel.messageId, 'notices.scrollCombat')
    assert.equal(travel.message, 'Wait five seconds after combat or use Recall.')
    assert.equal(cs.renderNotice(travel), 'Po boji počkej pět sekund nebo použij Recall.')
    assert.deepEqual(p.scrolls, before)
    assert.ok(world.crowns.every(c => c === null))
    p.scrolls[1] = 0
    const missing = notice('scroll:1:0')
    assert.equal(missing.messageId, 'notices.needScroll')
    assert.deepEqual(missing.params, { item: 'Scroll of Passage' })
    assert.equal(missing.message, 'You need a Scroll of Passage.')
    assert.equal(cs.renderNotice(missing), 'Potřebuješ Scroll of Passage.')
    assert.equal(cs.renderNotice({ ...missing, message: 'Different legacy wording.' }), 'Potřebuješ Scroll of Passage.')
    assert.equal(cs.renderNotice({ ...missing, messageId: 'notices.unknown' }), 'Potřebuješ Scroll of Passage.')
    assert.equal(cs.renderNotice({ messageId: 'game.coins', message: 'Unknown message.' }), 'Unknown message.')
    assert.equal(p.name, 'World')
  } finally {
    if (prop) Object.defineProperty(globalThis, 'localStorage', prop)
    else delete globalThis.localStorage
  }
})
