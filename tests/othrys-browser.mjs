import assert from 'node:assert/strict'
import { createWorld, join } from '../src/core/sim.js'
import { testExpedition } from './expedition-browser.mjs'
import { stations, rail, othrysZone, chart } from '../src/expeditions/othrys/othrys-plan.js'
import { roots } from '../src/expeditions/mireth/mireth-plan.js'
import { ferry } from '../src/expeditions/avara/avara-plan.js'

await testExpedition(
  { key: 'othrys', release: 'dd027', guide: 'cog', atlas: '[data-surveys]', ports: ['4997', '4998'] },
  async ({ page, go, click, shot, name, fits, snap, enter, prompt, reach, touch, rehearse }) => {
    const checkpoint = async (position, q, time = 31) => {
      const w = createWorld()
      const p = join(w, 'me', 'Lyra', {
        version: 2,
        level: 61,
        appearance: touch ? 'woman' : 'man',
        darkElf: true,
        armors: [7],
        weapons: [7],
        othrysQuest: q,
      })
      const { x, z } = typeof position === 'number' ? stations[position] : position
      Object.assign(p, { x, z })
      w.time = time
      w.othrys.renew = [900, 900, 900]
      await enter(w)
    }
    const quest = async (q) => assert.equal((await snap()).p.othrysQuest, q)
    const use = async (label) => {
      await prompt(label)
      await go('#interact')
    }
    const talk = async (label, i) => {
      await use(label)
      await click('cog:' + i)
    }
    await go('[data-shore="2"]')
    await rehearse()
    await fits()
    await shot('atlas')
    await go('[data-via-norrveil]')
    await page.waitForSelector('.seaOrigin')
    await checkpoint(roots[19], 0)
    await go('#radar')
    await go('.railCross')
    await use('cliff railway to Othrys')
    await prompt('Return to Yewbridge')
    assert.equal(othrysZone((await snap()).p.x), 0)
    await shot('landing')
    await go('#radar')
    await page.waitForSelector('.ridgeLog')
    await fits()
    await shot('map')
    await click('guide:cog1')
    await talk('Read Bram', 1)
    await quest(1)
    await reach(2, 'Balance the weighing stones')
    await use('Balance the weighing stones')
    await page.waitForSelector('.starScale output')
    await click('cog:25')
    await page.waitForSelector('[data-do="cog:25"][aria-pressed=true]')
    await fits()
    await shot('scale')
    await enter()
    assert.equal((await snap()).p.weights, 2)
    await use('Balance the weighing stones')
    await click('cog:26')
    await quest(2)
    console.log('Passed train, scale, map, walking and reload', name)
    if (touch) await page.setViewportSize({ width: 844, height: 390 })
    for (const [i, q] of [
      [3, 2],
      [10, 5],
    ]) {
      await checkpoint(i, q)
      await use('Enter')
      await prompt('Return to')
      assert.equal(othrysZone((await snap()).p.x), stations[i + 1].zone)
      await shot('hall-' + i)
      await use('Return to')
      await prompt('Enter')
      assert.equal(othrysZone((await snap()).p.x), 0)
    }
    await checkpoint(18, 3, 150)
    await go('#radar')
    await page.waitForSelector('#ridgeClock:has-text("Starfall")')
    await fits()
    await shot('starfall')
    await checkpoint(8, 3)
    await talk('Mount the finished pin', 8)
    await quest(4)
    await reach(9, 'Align the wheel tracing')
    await use('Align the wheel tracing')
    await page.waitForSelector('.skyTracing svg')
    const diagram = await page.locator('.skyTracing svg').first().boundingBox()
    assert.ok(diagram.width >= 64 && diagram.height >= 48, 'star alignment must be legible')
    await fits()
    await shot('wheel')
    await click('cog:27')
    await quest(4)
    await talk('Align the wheel tracing', 28)
    await quest(5)
    await enter()
    await quest(5)
    await checkpoint(17, 6)
    await talk('Copy the fixed sky', 17)
    await quest(7)
    await checkpoint(16, 7)
    await use('Express to Chalkhaven')
    await prompt('Express to Redwatch')
    await checkpoint(0, 7)
    await use('Return to Yewbridge')
    await prompt('cliff railway to Othrys')
    assert.ok(Math.hypot((await snap()).p.x - rail.x, (await snap()).p.z - rail.z) < 4)
    await checkpoint(ferry, 7)
    await go('#radar')
    await go('.returnChart')
    await use('Return the chart to Yrsa')
    const after = (await snap()).p
    assert.ok(Math.hypot(after.x - chart.x, after.z - chart.z) < 2.1)
    await quest(8)
    await enter()
    await quest(8)
    console.log('Passed both dungeons, starfall, tracing, express and return to Yrsa', name)
    for (const [i, q, title, key, lever, label] of [
      [5, 2, 'Inara', 'forge', 6, 'Stamp the first face'],
      [12, 5, 'Kharon', 'axis', 13, 'Wind the outer chain'],
    ]) {
      await checkpoint(i, q)
      await use('Awaken ' + title)
      await page.waitForSelector('#boss')
      await reach(lever, label)
      await go('#interact')
      await use('solo lever')
      if (i === 12) {
        await use('Wind the middle chain')
        await use('Lock the middle ring')
        await use('Wind the inner chain')
        await use('Lock the inner ring')
      } else await use('Stamp the reverse')
      await page.waitForSelector('#questTitle:has-text("Strike")')
      assert.equal((await snap()).s[key].phase, 'strike')
      await shot(key)
    }
    console.log('Passed timed controls for Inara and Kharon', name)
  },
)
