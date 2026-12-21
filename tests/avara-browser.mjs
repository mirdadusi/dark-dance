import assert from 'node:assert/strict'
import { createWorld, join } from '../src/core/sim.js'
import { testExpedition } from './expedition-browser.mjs'
import { dials } from '../src/expeditions/lethra/lethra-plan.js'
import { avaraZone, lines } from '../src/expeditions/avara/avara-plan.js'
import { nearLine } from '../src/expeditions/avara/avara.js'

await testExpedition(
  { key: 'avara', release: 'dd025', guide: 'line', atlas: '[data-surveys]', ports: ['4993', '4994'] },
  async ({ page, go, click, shot, name, fits, snap, enter, prompt, reach, touch, rehearse }) => {
    const checkpoint = async (i, q, time = 31) => {
      const w = createWorld()
      const p = join(w, 'me', 'Isolde', {
        version: 2,
        level: 49,
        appearance: 'woman',
        darkElf: true,
        armors: [7],
        weapons: [7],
        lethraQuest: 8,
        avaraQuest: q,
      })
      const { x, z } = i === -1 ? dials[16] : lines[i]
      Object.assign(p, { x, z })
      w.time = time
      w.avara.renew = [900, 900, 900]
      await enter(w)
    }
    const quest = async (q) => assert.equal((await snap()).p.avaraQuest, q)
    const use = async (label) => {
      await prompt(label)
      await go('#interact')
    }
    const talk = async (label, i) => {
      await use(label)
      await click('line:' + i)
    }
    await rehearse()
    await fits()
    await shot('atlas')
    await go('[data-via-norrveil]')
    await page.waitForSelector('.seaOrigin')
    await checkpoint(-1, 0)
    await go('#radar')
    await go('.kiteCross')
    await use('kite ferry to Avara')
    await prompt('Return to Halion')
    assert.equal(avaraZone((await snap()).p.x), 0)
    await shot('landing')
    await go('#radar')
    await page.waitForSelector('.windLog')
    await fits()
    await shot('map')
    await click('guide:line1')
    await use('Read Yrsa')
    await page.waitForSelector('.windStory canvas')
    await fits()
    await shot('journal')
    await click('line:1')
    await quest(1)
    await enter()
    await quest(1)
    await reach(2, 'Tie the contrary line')
    await go('#interact')
    await page.waitForSelector('[data-do="line:24"]')
    await fits()
    await shot('winch')
    await click('line:24')
    await quest(1)
    await talk('Tie the contrary line', 26)
    await quest(2)
    console.log('Passed ferry, city map, west winch, walking and reload', name)
    if (touch) await page.setViewportSize({ width: 844, height: 390 })
    for (const [i, q] of [
      [3, 2],
      [10, 5],
    ]) {
      await checkpoint(i, q)
      await use('Enter')
      await prompt('Return to')
      assert.equal(avaraZone((await snap()).p.x), lines[i + 1].zone)
      await shot('hall-' + i)
      await use('Return to')
      await prompt('Enter')
      assert.equal(avaraZone((await snap()).p.x), 0)
    }
    await checkpoint(18, 3, 95)
    await use('Ride north')
    await page.waitForTimeout(2300)
    await shot('ride')
    await prompt('Ride south')
    assert.ok(nearLine((await snap()).p, 19))
    await checkpoint(8, 3)
    await talk('Mount the clapper', 8)
    await quest(4)
    await reach(9, 'Pluck the knotted lines')
    await go('#interact')
    await click('line:29')
    await quest(4)
    await click('line:28')
    await fits()
    await shot('loom')
    await click('line:29')
    await click('line:30')
    await quest(5)
    await enter()
    await quest(5)
    await checkpoint(17, 6)
    await talk('Trace the drowned forest', 17)
    await quest(7)
    await checkpoint(8, 7)
    await talk('Register the forest tracing', 8)
    await quest(8)
    await checkpoint(0, 8)
    await use('Return to Halion')
    await prompt('kite ferry to Avara')
    console.log('Passed dungeons, ride, loom, chart registration and free return', name)
    for (const [i, q, title, key, lever, label] of [
      [5, 2, 'Varro', 'gaol', 6, 'Lower the cage'],
      [12, 5, 'Vesper', 'basilica', 14, 'Haul starboard'],
    ]) {
      await checkpoint(i, q)
      await use('Awaken ' + title)
      await page.waitForSelector('#boss')
      await reach(lever, label)
      await go('#interact')
      await use('solo lever')
      if (i === 12) {
        await use('Haul starboard again')
        await use('Haul port again')
      }
      await page.waitForSelector('#questTitle:has-text("Strike")')
      assert.equal((await snap()).s[key].phase, 'strike')
      await shot(key)
    }
    console.log('Passed timed controls for both bosses', name)
  },
)
