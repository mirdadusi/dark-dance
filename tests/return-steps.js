import assert from 'node:assert/strict'
import { Group } from 'three'
import { createWorld, join, step } from '../src/core/sim.js'
import { commitClan, changeClan } from '../src/server/party-store.js'
import { dormantDrops, packDrops, unpackRoster } from '../src/server/drop-pages.js'
import { rotateRecovery, matchesRecovery } from '../src/server/account-recovery.js'
import { moderate } from '../src/server/moderation.js'
import { prepareActor } from '../src/render/actors/actors.js'
import { runSlices } from '../src/render/slices.js'
import { textureJobs } from '../src/render/loading.js'
import { prismMount, prismSource } from '../src/expeditions/dhoram/prism.js'
import { dhoramAction } from '../src/expeditions/dhoram/dhoram.js'
import { clientBuild } from '../src/client/mobile-runtime.js'
import pkg from '../package.json' with { type: 'json' }
import cs from '../src/i18n/cs/index.js'

export const returnSteps = {
  'the last member of Ravens owns a crown'(c) {
    c.world = createWorld()
    c.hero = join(c.world, 'me', 'Mora')
    changeClan(c.world, c.hero, { action: 'create', name: 'Ravens', color: '#304080' })
    c.clan = c.hero.clan
    assert.ok(c.clan)
    c.world.crowns[0] = { clan: c.clan }
  },
  'the leave checkpoint fails'(c) {
    c.leave = save => commitClan(c, c.hero.id, { action: 'leave' }, save)
    assert.match(c.leave(() => false), /Could not save/)
  },
  'the member and crown survive and a retry succeeds once'(c) {
    assert.equal(c.hero.clan, c.clan)
    assert.deepEqual(c.world.clans[c.clan].members, [c.hero.id])
    assert.equal(c.world.crowns[0].clan, c.clan)
    let writes = 0
    assert.equal(c.leave(() => ++writes), 'Left Ravens.')
    assert.match(c.leave(() => ++writes), /not in a clan/)
    assert.equal(writes, 1)
    assert.equal(c.world.crowns[0], null)
  },
  'a dormant character with a stack of unclaimed scrolls'(c) {
    c.drops = dormantDrops(Array.from({ length: 9 }, (_, i) =>
      ({ owner: 'mage', id: 'drop' + i, slot: 'scroll', tier: 1, name: 'Scroll of Passage', x: 20, z: 20 })))
  },
  'the host packs and restores the roster'(c) {
    const stored = packDrops(c.drops)
    assert.equal(typeof stored, 'string')
    c.snapshot = { world: { drops: [] } }
    unpackRoster([{ hero: { id: 'mage' }, stored }], c.snapshot)
  },
  'every drop keeps its original identity and owner'(c) {
    assert.deepEqual(c.snapshot.world.drops, c.drops)
  },
  'a signed-out account holding a saved code'(c) {
    c.account = { hero: { id: 'rye', gold: 231 }, profile: { verifier: 'old' } }
    c.room = { world: { players: {} }, accounts: new Map([['handle', c.account]]) }
    c.first = rotateRecovery(c.room, 'handle', undefined, () => true).code
    assert.ok(matchesRecovery(c.first, c.account.profile))
  },
  'a replacement password and code are committed'(c) {
    c.next = rotateRecovery(c.room, 'handle', { verifier: 'new' }, () => true)
  },
  'only the replacement code works and the same hero remains'(c) {
    assert.ok(c.next.reset)
    assert.ok(!matchesRecovery(c.first, c.account.profile))
    assert.ok(matchesRecovery(c.next.code, c.account.profile))
    assert.deepEqual(c.account.hero, { id: 'rye', gold: 231 })
  },
  'storage rejects credential rotation'(c) {
    c.next = rotateRecovery(c.room, 'handle', { verifier: 'new' }, () => false)
  },
  'the old verifier and recovery code still work'(c) {
    assert.ok(c.next.error)
    assert.equal(c.account.profile.verifier, 'old')
    assert.ok(matchesRecovery(c.first, c.account.profile))
  },
  'a recovered account with a report that just reached thirty days'(c) {
    const account = { hero: { id: 'rye' }, profile: { verifier: 'old' } }
    c.room = {
      world: { players: {} },
      accounts: new Map([['handle', account]]),
      byId: new Map([['rye', account]]),
      reports: [{ id: 'case', target: 'rye', at: Date.now() - 30 * 86400_000 }],
    }
    assert.ok(rotateRecovery(c.room, 'handle', { verifier: 'new' }, () => true).reset)
  },
  'the running realm receives a queued suspension before cleanup'(c) {
    c.result = moderate(c.room, { action: 'suspend', id: 'case' }, () => true)
  },
  'the decision is stale and the account remains unrestricted'(c) {
    assert.equal(c.result.stale, true)
    assert.equal(c.room.byId.get('rye').profile.suspendedUntil, undefined)
  },
  'a dark elf with forged armor in the second slot'(c) {
    c.chosen = { slot: 1, appearance: 'woman', darkElf: true, weapon: 7, armor: 7, forged: { armor: { 7: 1 } } }
  },
  async 'the actual appearance is prepared in stages'(c) {
    c.actor = await runSlices(prepareActor('mage', c.chosen), 2)
  },
  'the first equipped frame keeps the staged head and armor'(c) {
    const head = c.actor.root.getObjectByName('mageHead')
    const face = head.geometry, armor = head.parent.geometry
    c.actor.animate(1, 1 / 60, c.chosen)
    assert.ok(head.geometry === face && head.parent.geometry === armor)
    assert.ok(c.actor.root.getObjectByName('forgeInlay').visible)
  },
  'two textures with a temporary error on the first'(c) {
    c.uploads = []
    c.jobs = textureJobs({
      initTexture(map) {
        c.uploads.push(map.name)
        if (c.uploads.length === 1) throw Error('temporary error')
      },
    })
    for (const name of ['iron', 'stone'])
      c.jobs.initTexture({ isTexture: true, name, image: { width: 4, height: 4 } })
  },
  async 'the renderer drains the queue and retries once'(c) {
    await c.jobs.drain({ retry: true })
  },
  'the other map succeeds and only the failed map is retried'(c) {
    assert.deepEqual(c.uploads, ['iron', 'stone', 'iron'])
  },
  'Sada’s instrument before the first quest step'(c) {
    c.hero = { dhoramQuest: 0 }
    c.station = new Group()
  },
  async 'the optional model cannot load'(c) {
    const source = prismSource(async () => { throw Error('offline') })
    await source.prepare()
    prismMount(source).update(c.station, 0)
  },
  'the original prism remains usable and nothing was attached'(c) {
    assert.equal(c.station.children.length, 0)
    assert.equal(dhoramAction({}, c.hero, 1), 'Insert Sada’s prism')
  },
  'an existing iPhone launcher on the shared web build'(c) {
    c.userAgent = 'Mobile Safari VelthrainiOS/0.31.0'
  },
  'the player opens version diagnostics'(c) {
    c.build = clientBuild(c.userAgent)
  },
  'the current game and the 0.31.0 shell are identified separately'(c) {
    assert.deepEqual(c.build, { game: pkg.version, shell: 'iOS 0.31.0' })
  },
  'a returning mage carrying a passage scroll during combat'(c) {
    c.world = createWorld()
    c.hero = join(c.world, 'me', 'Rune')
    c.hero.combat = 4
    c.count = c.hero.scrolls[1]
    assert.ok(c.count > 0)
  },
  'the mage tries to travel to the first stone'(c) {
    c.event = step(c.world, { me: { action: 'scroll:1:0' } }, 0.05).find(e => e.type === 'notice')
  },
  'the travel warning has a Czech translation and the scroll is kept'(c) {
    assert.equal(cs.notices[c.event.messageId], 'Po boji počkej pět sekund nebo použij Recall.')
    assert.equal(c.hero.scrolls[1], c.count)
  },
}
