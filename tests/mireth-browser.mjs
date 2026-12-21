import assert from 'node:assert/strict'
import { createWorld, join } from '../src/core/sim.js'
import { testExpedition } from './expedition-browser.mjs'
import { lines } from '../src/expeditions/avara/avara-plan.js'
import { mirethZone, roots } from '../src/expeditions/mireth/mireth-plan.js'

await testExpedition(
  { key: 'mireth', release: 'dd026', guide: 'root', atlas: '[data-surveys]', ports: ['4995', '4996'] },
  async ({ page, go, click, shot, name, fits, snap, enter, prompt, reach, touch, rehearse }) => {
    const checkpoint = async (i, q, time = 31) => {
      const w = createWorld()
      const p = join(w, 'me', 'Isolde', {
        version: 2,
        level: 55,
        appearance: touch ? 'man' : 'woman',
        darkElf: true,
        armors: [7],
        weapons: [7],
        avaraQuest: 8,
        mirethQuest: q,
      })
      const { x, z } = i === -1 ? lines[16] : roots[i]
      Object.assign(p, { x, z })
      w.time = time
      w.mireth.renew = [900, 900, 900]
      await enter(w)
    }
    const quest = async (q) => assert.equal((await snap()).p.mirethQuest, q)
    const use = async (label) => {
      await prompt(label)
      await go('#interact')
    }
    const talk = async (label, i) => {
      await use(label)
      await click('root:' + i)
    }
    await go('[data-shore="1"]')
    await rehearse()
    await fits()
    await shot('atlas')
    await go('[data-via-norrveil]')
    await page.waitForSelector('.seaOrigin')
    await checkpoint(-1, 0)
    await go('#radar')
    await go('.rushCross')
    await use('reed barge to Mireth')
    await prompt('Return to Tarnholt')
    assert.equal(mirethZone((await snap()).p.x), 0)
    await shot('landing')
    await go('#radar')
    await page.waitForSelector('.orchardLog')
    await fits()
    await shot('map')
    await click('guide:root1')
    await use('Read Iona')
    await page.waitForSelector('.orchardStory canvas')
    await fits()
    await shot('journal')
    await click('root:1')
    await quest(1)
    await reach(18, 'Light the ferry steps lamp')
    await talk('Light the ferry steps lamp', 18)
    await enter()
    assert.equal((await snap()).p.lamps, 2)
    await reach(2, 'Light the mill lamp')
    await use('Light the mill lamp')
    await page.waitForSelector('.streetLights .lit')
    await fits()
    await shot('lamps')
    await click('root:2')
    await quest(2)
    console.log('Passed barge, city map, register, lamps, walking and reload', name)
    if (touch) await page.setViewportSize({ width: 844, height: 390 })
    for (const [i, q] of [
      [3, 2],
      [10, 5],
    ]) {
      await checkpoint(i, q)
      await use('Enter')
      await prompt('Return to')
      assert.equal(mirethZone((await snap()).p.x), roots[i + 1].zone)
      await shot('hall-' + i)
      await use('Return to')
      await prompt('Enter')
      assert.equal(mirethZone((await snap()).p.x), 0)
    }
    await checkpoint(24, 3, 111)
    await go('#radar')
    await page.waitForSelector('#mirethClock:has-text("Spore fog")')
    await fits()
    await shot('mist')
    await checkpoint(8, 3)
    await talk('Open the silver pear', 8)
    await quest(4)
    await reach(9, 'Fit the iron seed')
    await use('Fit the iron seed')
    await page.waitForSelector('.scars svg')
    await fits()
    await shot('graft')
    await click('root:26')
    await quest(4)
    await talk('Fit the iron seed', 27)
    await quest(5)
    await enter()
    await quest(5)
    await checkpoint(17, 6)
    await talk('Lift the throne seed', 17)
    await quest(7)
    await checkpoint(19, 7)
    await talk('Set the rail switch', 19)
    await quest(8)
    await checkpoint(0, 8)
    await use('Return to Tarnholt')
    await prompt('reed barge to Mireth')
    console.log('Passed dungeons, spore fog, graft, railway and free return', name)
    for (const [i, q, title, key, lever, label] of [
      [5, 2, 'Liora', 'grove', 6, 'Raise the lamp'],
      [12, 5, 'Orren', 'nursery', 13, 'Cut the root'],
    ]) {
      await checkpoint(i, q)
      await use('Awaken ' + title)
      await page.waitForSelector('#boss')
      await reach(lever, label)
      await go('#interact')
      await use('solo lever')
      if (i === 12) {
        await use('Cut the second root')
        await use('Bind the second graft')
      } else await use('Raise the lamp again')
      await page.waitForSelector('#questTitle:has-text("Strike")')
      assert.equal((await snap()).s[key].phase, 'strike')
      await shot(key)
    }
    console.log('Passed timed controls for both bosses', name)
  },
)
