// The same variant selectors as view.js. Many encounters intentionally share
// one outfit. Exercise each visual branch plus each named boss location.
import { hunts, rankEnemy, ranks } from '../src/core/almanac.js'
import { DUNGEONS } from '../src/world/places.js'
import { CAVES } from '../src/world/caverns.js'
import { vaults } from '../src/expeditions/vaults/vaults.js'
import { floors } from '../src/expeditions/abyss/abyss-plan.js'
import { rifts } from '../src/expeditions/rifts/rifts.js'
import { expeditions } from '../src/expeditions/regions.js'
import { reducedActors, compactActors } from '../src/render/frame-budget.js'
import { finishNow } from '../src/render/slices.js'
import { prepareActor, dungeonColor } from '../src/render/actors/actors.js'
import { expeditionCast } from '../src/render/actors/expedition-cast.js'

export const troops = ['knight', 'wraith', 'archer']
export const rankAt = (kind, level) => rankEnemy({ kind, level, hp: 100, maxHp: 100 }).rank

export function monster(look, settings) {
  return finishNow(prepareActor(look.kind, {
    ...look, reduced: reducedActors(settings), pressure: () => compactActors(settings),
  }))
}

const titles = {
  vessa: 'Vessa', hadrun: 'Hadrun', cantor: 'The Hollow Cantor',
  azra: 'Azra', kiln: 'The Many-Faced One',
}

export function* monsterLooks() {
  for (const kind of troops) {
    for (const rank of [0, 1, 2]) {
      yield { label: ranks[rank].name + ' ' + kind, kind, rank, accent: rank ? ranks[rank].color : undefined }
    }
    yield { label: 'Sailor ' + kind, kind, rank: 2, ...expeditionCast({ sailor: 0 }) }
  }
  yield { label: 'Mirror Hound', kind: 'wraith', rank: 2, ...expeditionCast({ mirrorHound: true }) }
  yield { label: 'Frost Guard', kind: 'knight', rank: 2, ...expeditionCast({ frostGuard: true }) }
  const boss = { kind: 'warden', rank: 3, accent: ranks[3].color }
  yield { label: 'Warden', ...boss }
  for (const v of vaults) yield { label: v.boss, ...boss }
  for (const [hunt, h] of hunts.entries()) yield { label: h.name, ...boss, hunt, accent: h.color }
  for (const [rift, r] of rifts.entries()) yield { label: r.boss, ...boss, rift, accent: r.color }
  for (const [abyss, f] of floors.entries()) yield { label: f.boss, ...boss, abyss, accent: f.color }
  for (const [dungeon, d] of DUNGEONS.entries()) {
    for (const kind of troops) {
      const rank = rankAt(kind, 4 + 3 * dungeon)
      yield { label: d.name + ' ' + kind, dungeon, kind, rank, accent: ranks[rank].color }
    }
    yield { label: d.boss, ...boss, dungeon, accent: dungeonColor(dungeon) }
    for (const [wing, label] of d.wings.entries()) {
      yield { label, ...boss, dungeon, wing, accent: dungeonColor(dungeon, wing) }
    }
  }
  for (const [cave, c] of CAVES.entries()) {
    for (const kind of troops) {
      yield { label: c.name + ' ' + kind, kind, cave, rank: rankAt(kind, c.level), accent: c.color }
    }
    yield { label: c.boss, ...boss, cave, accent: c.color }
  }
  for (const { key, zone } of expeditions) {
    if (!zone && key !== 'eirn') continue
    const flag = { eirn: 'vessa', orsava: 'sunBoss', norrveil: 'northBoss' }[key] ?? key + 'Boss'
    const look = expeditionCast({ [flag]: zone || 1 })
    if (!look.variant && look.abyss == null) throw Error('Missing regional costume for ' + key + ' ' + zone)
    const title = titles[look.variant] ?? floors[look.abyss].boss.split(',')[0]
    const region = key[0].toUpperCase() + key.slice(1)
    yield { label: region + ' · ' + title, ...boss, ...look, region: key }
  }
}

// Supply a live encounter cue for each regional reuse of a shared rig.
export function cueFor({ variant, region }) {
  const cue = { phase: 'strike', remaining: 0.6 }
  const key = { dhoram: 'foundry', lethra: 'lunar', avara: 'avara', mireth: 'mireth', othrys: 'othrys' }[region]
  if (key) return { [key]: cue }
  if (variant === 'hadrun') return { north: { meridian: { phase: 'wake', remaining: 2 } } }
  if (variant === 'cantor') return { north: { abbey: { phase: 'chord', lane: 2 } } }
  if (variant === 'vessa') return { unveiled: 1, mill: region === 'selka' ? cue : undefined }
  if (region === 'orsava') return { sun: { echo: 1, open: 1, turn: 0 } }
  return {}
}
