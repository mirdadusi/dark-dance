import assert from 'node:assert/strict'
import { createWorld, join as mage } from '../src/core/sim.js'
import { testExpedition } from './expedition-browser.mjs'
import { bells, dhoramZone } from '../src/expeditions/dhoram/dhoram-plan.js'

await testExpedition(
  { key: 'dhoram', release: 'dd022', guide: 'bell', ports: ['4986', '4997'] },
  async ({ page, go, click, name, shot, fits, snap, enter, prompt, reach, touch, rehearse }) => {
    const missing = process.env.DD_MISSING_PRISM === '1'
    const asset = /\/prism-collar-[\w-]{8}\.glb$/
    if (missing) await page.route(asset, route => route.fulfill({ status: 503, body: '' }))
    const collar = page.waitForResponse(asset, { timeout: 90000 })
    await go('[data-shore="1"]')
    await rehearse()
    await go('[data-via-orsava]')
    await go('.seaOrigin')
    await go('.sunCross')
    await prompt('barge to Orsava')
    await go('#interact')
    await prompt('Return to the Red Scar')
    await go('#radar')
    await fits()
    await go('.cageCross')
    await prompt('freight cage to Dhoram')
    await go('#interact')
    await prompt('Return to Veyra')
    assert.equal(dhoramZone((await snap()).p.x), 0)
    const model = await collar
    if (missing) assert.equal(model.status(), 503)
    else {
      assert.ok(model.ok())
      assert.equal(model.headers()['content-type'], 'model/gltf-binary')
      assert.ok((await model.body()).length < 100 * 1024)
    }
    await shot('landing')
    await go('#radar')
    await page.waitForSelector('.ironLog')
    await fits()
    await shot('map')
    await click('guide:bell1')
    await prompt('Insert Sada')
    await go('#interact')
    await page.waitForSelector('.ironStory canvas')
    await fits()
    await shot('journal')
    if (touch) await page.setViewportSize({ width: 844, height: 390 })
    await page.evaluate(() => document.fonts.ready)
    await page.waitForFunction(
      () => {
        const panel = document.querySelector('#panel')
        const portrait = panel.querySelector('.ironStory .sunPortrait')
        const canvas = portrait?.querySelector('#speaker')
        const action = panel.querySelector('.ironStory button')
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
    await click('bell:1')
    assert.equal((await snap()).p.dhoramQuest, 1)
    await enter()
    assert.equal((await snap()).p.dhoramQuest, 1)
    await reach(2, 'Release the bright cable')
    await go('#interact')
    assert.equal((await snap()).p.dhoramQuest, 2)
    await reach(0, 'Return to Veyra')
    await go('#interact')
    await prompt('freight cage to Dhoram')
    console.log('Passed barge and cage, quest, walking and reload', name)
    if (touch) await page.setViewportSize({ width: 844, height: 390 })
    const checkpoint = async (i, q) => {
      const w = createWorld()
      const p = mage(w, 'me', 'Isolde', {
        version: 2,
        level: 37,
        appearance: 'woman',
        darkElf: true,
        dhoramQuest: q,
        armors: [7],
        weapons: [7],
      })
      Object.assign(p, { x: bells[i].x, z: bells[i].z })
      w.dhoram.renew = [900, 900, 900]
      w.time = 96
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
      assert.equal(dhoramZone((await snap()).p.x), bells[i + 1].zone)
      await go('#interact')
      await prompt('Enter')
      assert.equal(dhoramZone((await snap()).p.x), 0)
    }
    await checkpoint(9, 4)
    await prompt('Match Torven')
    await go('#interact')
    await page.waitForSelector('.ironStory .fork')
    await fits()
    for (const [i, k] of [
      [17, 1],
      [17, 0],
      [17, 1],
      [18, 2],
      [17, 0],
    ]) {
      await click('bell:' + i)
      await page.waitForTimeout(125)
      assert.equal((await snap()).p.tuning, k)
    }
    assert.equal((await snap()).p.dhoramQuest, 5)
    await checkpoint(16, 6)
    await prompt('Lift to Karstwatch')
    await go('#interact')
    await prompt('Lift to Garn Hold')
    for (const [i, q, title, key, lever, label, again] of [
      [5, 2, 'the Hollow Cantor', 'choir', 6, 'Ring the low bell', 'Echo the low bell'],
      [12, 5, 'Inara', 'crucible', 14, 'Vent the bed', 'Vent the steam'],
    ]) {
      await checkpoint(i, q)
      await prompt('Awaken ' + title)
      await go('#interact')
      await page.waitForSelector('#boss')
      await reach(lever, label)
      await go('#interact')
      await prompt('solo lever')
      await go('#interact')
      await prompt(again)
      await go('#interact')
      await page.waitForSelector('#goal:has-text("Strike")')
      assert.equal((await snap()).s[key].phase, 'strike')
      await shot(key)
    }
    console.log('Passed both dungeons, tuning, lifts and both timed wards', name)
  },
)
