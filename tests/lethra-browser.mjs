import assert from 'node:assert/strict'
import { createWorld, join as mage } from '../src/core/sim.js'
import { testExpedition } from './expedition-browser.mjs'
import { dials, lethraZone } from '../src/expeditions/lethra/lethra-plan.js'

await testExpedition(
  { key: 'lethra', release: 'dd023', guide: 'dial', ports: ['4987', '4998'] },
  async ({ page, go, click, name, shot, fits, snap, enter, prompt, reach, touch, rehearse }) => {
    await go('[data-shore="2"]')
    await rehearse()
    await go('[data-via-norrveil]')
    await go('.seaOrigin')
    await go('.northCross')
    await prompt('icebreaker to Norrveil')
    await go('#interact')
    await prompt('Return to Stormglass Ridge')
    await go('#radar')
    await fits()
    await go('.skiffCross')
    await prompt('ice skiff to Lethra')
    await go('#interact')
    await prompt('Return to Skallvik')
    assert.equal(lethraZone((await snap()).p.x), 0)
    await shot('landing')
    await go('#radar')
    await page.waitForSelector('.lunarLog')
    await fits()
    await shot('map')
    await click('guide:dial1')
    await prompt('Read the drowned dial')
    await go('#interact')
    await page.waitForSelector('.lunarStory canvas')
    await fits()
    await shot('journal')
    if (touch) await page.setViewportSize({ width: 844, height: 390 })
    await page.evaluate(() => document.fonts.ready)
    await page.waitForFunction(
      () => {
        const panel = document.querySelector('#panel')
        const portrait = panel.querySelector('.lunarStory .sunPortrait')
        const canvas = portrait?.querySelector('#speaker')
        const action = panel.querySelector('.lunarStory button')
        return (
          canvas &&
          canvas.clientWidth <= portrait.clientWidth + 1 &&
          action.getBoundingClientRect().bottom <= panel.getBoundingClientRect().bottom + 1
        )
      },
      null,
      { timeout: 3000 },
    )
    if (touch) {
      await shot('journal-wide')
      await page.setViewportSize({ width: 390, height: 844 })
    }
    await click('dial:1')
    assert.equal((await snap()).p.lethraQuest, 1)
    await enter()
    assert.equal((await snap()).p.lethraQuest, 1)
    await reach(2, 'Set the belfry clock')
    await go('#interact')
    await page.waitForSelector('.lunarDial')
    await fits()
    await shot('belfry')
    await click('dial:18')
    assert.equal((await snap()).p.lethraQuest, 1)
    await go('#interact')
    await click('dial:19')
    assert.equal((await snap()).p.lethraQuest, 2)
    await reach(0, 'Return to Skallvik')
    await go('#interact')
    await prompt('ice skiff to Lethra')
    console.log('Passed icebreaker and skiff, quest, walking and reload', name)
    if (touch) await page.setViewportSize({ width: 844, height: 390 })
    const checkpoint = async (i, q) => {
      const w = createWorld()
      const p = mage(w, 'me', 'Isolde', {
        version: 2,
        level: 43,
        appearance: 'woman',
        darkElf: true,
        lethraQuest: q,
        armors: [7],
        weapons: [7],
      })
      Object.assign(p, { x: dials[i].x, z: dials[i].z })
      w.lethra.renew = [900, 900, 900]
      w.time = 32
      await enter(w)
    }
    for (const [i, q] of [
      [3, 2],
      [10, 5],
    ]) {
      await checkpoint(i, q)
      await prompt('Enter')
      await go('#interact')
      await prompt('Return to')
      assert.equal(lethraZone((await snap()).p.x), dials[i + 1].zone)
      await go('#interact')
      await prompt('Enter')
      assert.equal(lethraZone((await snap()).p.x), 0)
    }
    await checkpoint(9, 4)
    await prompt('Set Yrsa')
    await go('#interact')
    await click('dial:22')
    assert.equal((await snap()).p.bearing, 1)
    await click('dial:21')
    await click('dial:21')
    await page.waitForSelector('.lunarDial output:has-text("Needle · NW")')
    await fits()
    await shot('meridian')
    await enter()
    assert.equal((await snap()).p.bearing, 7)
    await prompt('Set Yrsa')
    await go('#interact')
    await click('dial:23')
    assert.equal((await snap()).p.lethraQuest, 5)
    await checkpoint(16, 6)
    await prompt('Star gate to Stillglass')
    await go('#interact')
    await prompt('Star gate to Halion')
    await checkpoint(17, 6)
    await prompt('Align the last shadow')
    await go('#interact')
    await click('dial:17')
    assert.equal((await snap()).p.lethraQuest, 7)
    await checkpoint(0, 7)
    await prompt('Compare the chart')
    await go('#interact')
    await prompt('ice skiff to Lethra')
    assert.equal((await snap()).p.lethraQuest, 8)
    for (const [i, q, title, key, lever, label] of [
      [5, 2, 'the Many-Faced One', 'parallax', 7, 'Turn the moon lens'],
      [12, 5, 'Azra', 'crown', 14, 'Cover the east light'],
    ]) {
      await checkpoint(i, q)
      await prompt('Awaken ' + title)
      await go('#interact')
      await page.waitForSelector('#boss')
      await reach(lever, label)
      await go('#interact')
      await prompt('solo lever')
      await go('#interact')
      if (i === 12) {
        await prompt('Close the east shutter')
        await go('#interact')
        await prompt('Close the west shutter')
        await go('#interact')
      }
      await page.waitForSelector('#goal:has-text("Strike")')
      assert.equal((await snap()).s[key].phase, 'strike')
      if (touch) {
        const bar = await page.locator('#boss').boundingBox()
        assert.ok(bar && bar.y + bar.height < page.viewportSize().height * 0.1, 'keep the boss pose visible')
      }
      await shot(key)
    }
    console.log('Passed meridian, gates, sundial, chart and both timed wards', name)
  },
)
