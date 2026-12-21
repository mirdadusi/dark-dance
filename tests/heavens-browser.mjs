import assert from 'node:assert/strict'
import { testExpedition } from './expedition-browser.mjs'
import { horizons } from '../src/client/atlas/new-horizons.js'

await testExpedition(
  { key: 'heavens', release: 'dd024', atlas: '[data-surveys]', ports: ['4991', '4992'] },
  async ({ page, go, shot, name, fits, snap, touch }) => {
    const player = async () => {
      const { x, z, level, xp, gold, lethraQuest } = (await snap()).p
      return { x, z, level, xp, gold, lethraQuest }
    }
    const before = await player()
    for (const [i, land] of horizons.entries()) {
      await go('[data-shore="' + i + '"]')
      const key = land.name.toLowerCase()
      for (const [j, stop] of land.stops.entries()) {
        await go('.chartPin[data-way="' + j + '"]')
        assert.equal(await page.locator('.farLeaf h3').textContent(), stop.name)
        assert.equal(await page.locator('.farLeaf strong').textContent(), stop.quest)
        await fits()
        if (j === 0) await shot(key)
        if (!stop.boss) continue
        if (j === 1 && i === 0) await shot('prison')
        await go('[data-rehearse]')
        await page.waitForSelector('.farBoss canvas')
        if (touch) await go('[data-role=duo]')
        await fits()
        if (j === 3) await shot(key + '-guard')
        await go('[data-start]')
        for (const [k, c] of stop.cues.entries()) {
          if (touch && k % 2 === 1 && c.slot !== 2) continue
          await go('[data-cue="' + c.slot + '"].lit:enabled')
        }
        await page.waitForSelector('[data-phase=complete]')
        await go('[data-return]')
        assert.equal(await page.locator('.farLeaf h3').textContent(), stop.name)
      }
      console.log('Passed both rehearsals', land.name, name)
      if (touch && i === 1) {
        await page.setViewportSize({ width: 844, height: 390 })
        await fits()
        assert.ok(
          await page
            .locator('.farRoute')
            .evaluate(
              (r) => r.getBoundingClientRect().bottom <= r.closest('#panel').getBoundingClientRect().bottom,
            ),
        )
        await shot('wide')
        await page.setViewportSize({ width: 390, height: 844 })
      }
    }
    assert.deepEqual(await player(), before)
    await go('[data-live]')
    await go('[data-future]')
    await go('[data-shore="2"]')
    await page.waitForSelector('[data-via-norrveil]')
  },
)
