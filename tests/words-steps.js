import assert from 'node:assert/strict'
import { preferredLanguage, t } from '../src/i18n/index.js'
import en from '../src/i18n/en/index.js'
import cs from '../src/i18n/cs/index.js'
import { textureJobs, watchAssets } from '../src/render/loading.js'
import { stagedScene } from '../src/render/slices.js'
import { frostWard, parryBolt, counterPower } from '../src/core/arena.js'

export const wordsSteps = {
  'two materials sharing one loaded image map'(c) {
    c.sent = []
    c.jobs = textureJobs({ initTexture: (map) => c.sent.push(map) })
    c.map = { isTexture: true, image: { width: 32, height: 32 } }
  },
  async 'both materials enter the upload queue'(c) {
    c.jobs.stage({ traverseVisible: (cb) => cb({ material: [{ map: c.map }, { normalMap: c.map }] }) })
    await c.jobs.drain()
  },
  'the driver receives the map once'(c) {
    assert.deepEqual(c.sent, [c.map])
  },
  'a scene manager that became idle once'(c) {
    c.manager = {}
    c.watch = watchAssets(c.manager)
    c.manager.onStart()
    c.manager.onLoad()
  },
  async 'a second batch starts and the view requests readiness'(c) {
    c.manager.onStart()
    c.done = false
    c.ready = c.watch.settled().then(() => {
      c.done = true
    })
    await Promise.resolve()
  },
  async 'the view waits for the second batch to finish'(c) {
    assert.equal(c.done, false)
    c.manager.onLoad()
    await c.ready
    assert.ok(c.done)
    c.watch.release()
  },
  'a staged hall with two building steps'(c) {
    c.steps = []
    c.hall = stagedScene(function* () {
      c.steps.push('floor')
      yield
      c.steps.push('door')
      return { parts: c.steps }
    })
  },
  async 'two previews request it together'(c) {
    await Promise.all([c.hall.prime(), c.hall.prime()])
    c.first = c.hall.finish()
  },
  'they receive the same completed hall'(c) {
    assert.equal(c.first, c.hall.finish())
    assert.deepEqual(c.steps, ['floor', 'door'])
  },
  'the traveller enters after one step'(c) {
    c.hall.prepare().next()
    assert.deepEqual(c.steps, ['floor'])
    c.result = c.hall.finish()
  },
  'the first step is reused and the hall completes'(c) {
    assert.deepEqual(c.result.parts, ['floor', 'door'])
  },
  'a device announcing cs-CZ'(c) {
    c.browser = 'cs-CZ'
  },
  'the player has no language preference'(c) {
    c.language = preferredLanguage(null, c.browser)
  },
  'the gate uses Czech'(c) {
    assert.equal(c.language, 'cs')
  },
  'the player previously chose English'(c) {
    c.language = preferredLanguage('en', c.browser)
  },
  'the gate uses English'(c) {
    assert.equal(c.language, 'en')
  },
  'a player whose name includes a replacement token'(c) {
    c.name = 'Friends $& {name}'
  },
  'a duel invitation includes that name'(c) {
    c.text = t('ring.wait', { name: c.name })
  },
  'the name appears exactly as supplied'(c) {
    assert.ok(c.text.includes(c.name))
  },
  'both language catalogs'(c) {
    c.catalogs = [en, cs]
  },
  'the duel instructions are read in each language'(c) {
    c.pages = c.catalogs.map((book) => book.ring['ring.parry'])
  },
  'both pages name the same three spells'(c) {
    for (const name of ['Frost Nova', 'Arc Bolt', 'Fireball'])
      assert.ok(c.pages.every((page) => page.includes(name)))
  },
  'a duellist who raised Frost Nova at ten seconds'(c) {
    c.hero = { id: 'a', duel: { id: 3, phase: 'fight', peer: 'b' } }
    c.bolt = { owner: 'b', duel: 3, vx: 1, vz: 0 }
    c.events = []
    frostWard(c.hero, 10, c.events)
  },
  'a direct shot arrives just inside the guard'(c) {
    c.caught = parryBolt(c.hero, c.bolt, 10.499, c.events)
  },
  'only the first immediate reply gains half its power again'(c) {
    assert.ok(c.caught)
    assert.equal(counterPower(c.hero, 10, 11, c.events), 15)
    assert.equal(counterPower(c.hero, 10, 11.5, c.events), 10)
  },
  'the shot arrives exactly half a second later'(c) {
    c.caught = parryBolt(c.hero, c.bolt, 10.5, c.events)
  },
  'the guard has expired and the reply is ordinary'(c) {
    assert.equal(c.caught, false)
    assert.equal(counterPower(c.hero, 10, 11, c.events), 10)
  },
}
