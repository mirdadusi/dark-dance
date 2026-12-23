import { strict as assert } from 'node:assert'
import test from 'node:test'
import { touchLayout } from '../src/client/touch-layout.js'

const classic = [0, 1, 2, 3, 4, 5]
const clustered = [5, 4, 2, 3, 1, 0]

function fixture(saved, wide = true) {
  const button = () => ({ setAttribute() {}, replaceChildren() {} })
  const slots = classic.map(button)
  const modes = ['compact', 'tall', 'classic'].map(layout => ({ ...button(), dataset: { layout } }))
  const reset = button()
  const root = {
    dataset: {},
    parentElement: { querySelector: () => root },
    querySelector: selector => selector === '[data-reset-layout]' ? reset : button(),
    querySelectorAll: selector => selector === '[data-slot]' ? slots : modes,
  }
  const screen = new EventTarget()
  screen.matches = wide
  const doc = { defaultView: { matchMedia: () => screen }, getElementById: () => root }
  const icon = () => ({ cloneNode() {} })
  const hud = { querySelector: icon, classList: { toggle: (_, active) => { hud.cluster = active } } }
  const bar = { ownerDocument: doc, dataset: {}, closest: () => hud }
  const actions = classic.map(i => ({
    index: i, parentElement: bar, style: {}, ariaLabel: String(i), querySelector: icon,
  }))
  const writes = []
  const editor = touchLayout({
    actions,
    read(key) {
      assert.equal(key, 'touchLayout')
      return saved
    },
    save(key, prefs) {
      assert.equal(key, 'touchLayout')
      writes.push(structuredClone(prefs))
      return true
    },
  })
  editor.mount(root.parentElement)
  function check(layout, order) {
    // controls.js binds by DOM index. Only CSS positions may change.
    assert.deepEqual(actions.map(action => action.index), classic)
    assert.deepEqual(actions.map(action => Number(action.style.order)), classic.map(i => order.indexOf(i)))
    assert.equal(hud.cluster, layout !== 'classic')
    assert.equal(root.dataset.preview, layout)
    assert.deepEqual(slots.map(slot => Number(slot.title)), order)
  }
  return {
    check, slots, reset, writes,
    layout: layout => modes.find(button => button.dataset.layout === layout).onclick(),
    resize(matches) {
      screen.matches = matches
      screen.dispatchEvent(new Event('change'))
    },
  }
}

test('Arc Bolt and Fireball sit next to Jump on tablets, while the single row keeps keyboard order', () => {
  for (const layout of ['compact', 'tall']) {
    const view = fixture(layout === 'compact' ? null : { layout })
    view.check(layout, clustered)
    view.resize(false)
    view.check('classic', classic)
    view.resize(true)
    view.check(layout, clustered)
    assert.deepEqual(view.writes, [])
    view.layout('classic')
    view.check('classic', classic)
    assert.deepEqual(view.writes, [{ layout: 'classic', order: null }])
    view.layout(layout)
    view.check(layout, clustered)
  }
})

test('swaps preserve the visible order after rotation, layout changes and reload until reset', () => {
  const view = fixture(null)
  view.slots[0].onclick()
  view.slots[5].onclick()
  const swapped = [0, 4, 2, 3, 1, 5]
  view.check('compact', swapped)
  view.resize(false)
  view.check('classic', swapped)
  view.layout('tall')
  view.resize(true)
  view.check('tall', swapped)
  view.layout('classic')
  view.check('classic', swapped)
  const restored = fixture(view.writes.at(-1))
  restored.check('classic', swapped)
  restored.reset.onclick()
  restored.check('compact', clustered)
  restored.resize(false)
  restored.check('classic', classic)
  assert.deepEqual(restored.writes, [{ layout: 'compact', order: null }])
})

test('an explicit phone order still wins on a tablet, including after swapping back', () => {
  const view = fixture(null, false)
  view.check('classic', classic)
  for (let i = 0; i < 2; i++) {
    view.slots[0].onclick()
    view.slots[1].onclick()
  }
  view.resize(true)
  view.check('compact', classic)
  fixture(view.writes.at(-1)).check('compact', classic)
})

test('stale layout and slot preferences recover independently', () => {
  for (const order of [null, {}, '012345', [0, 1, 2], [0, 0, 1, 2, 3, 4], [0, 1, 2, 3, 4, '5'], [0, 1, 2, 3, 4, 6]]) {
    fixture({ layout: 'tall', order }).check('tall', clustered)
  }
  const custom = [5, 0, 1, 4, 2, 3]
  fixture({ layout: 'obsolete', order: custom }).check('compact', custom)
})
