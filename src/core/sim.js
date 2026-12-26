import notices from '../i18n/en/notices.json' with { type: 'json' }
import { airborne, tickLeap, sweepContact } from './leap.js'
import { mageNeighborhood, stationaryTargets } from './battle-grid.js'
import { arenaZone } from '../world/arena.js'
import {
  counterPower, dueling, duelAction, endDuel, endedThisStep, frostWard, parryBolt,
  persistArena, recoverArena, tickDuel, validDuelAction,
} from './arena.js'
import { repairBreakables, restoreBreakables, shatterBolt, shatterArea } from './breakables.js'
import { restoreVows, vaults, vaultAction, applyVows, vaultDefeat, vaultVolley } from '../expeditions/vaults/vaults.js'
import { appearanceChange, mageLook } from './lineage.js'
import {
  createExpeditions, validExpeditions, restoreExpeditions, tickExpeditions, expeditionProgress,
  expeditionBonuses, emptyRuns, resumeExpeditions, expeditionRest, expeditionSpeed, recordSpell,
  releaseLantern, advanceFlight,
} from '../expeditions/expedition-state.js'
import { expeditionBoss, followReflection } from '../expeditions/expedition-combat.js'
import { expeditionCommand } from '../expeditions/expedition-actions.js'
import { floors, floorAt } from '../expeditions/abyss/abyss-plan.js'
import { validAbyss, enterFloor, seal, depthStats, floorDefeat, floorVolley, phaseHit } from '../expeditions/abyss/abyss.js'
import {
  rifts, RIFT_RANGE, inRift, riftProfile, startRift, tickRifts, skipRiftTime, riftVolley, validRifts,
} from '../expeditions/rifts/rifts.js'
import { setAttunement, weave } from './attunement.js'
import { upgradeMap } from '../world/geography.js'
import { frontierPosts, reaches } from '../world/frontier.js'
import { bloodMoon } from '../world/climate.js'
import { hiddenAt, vigil, defenseRun, finishVigil, cartNear, atTrove, troves } from '../world/vigil.js'
import { schooling, schoolStats, train, isRite, signatureTime } from './disciplines.js'
import { signature, pulseRite } from './rites.js'
import { CAVES, FALLS, caveAt } from '../world/caverns.js'
import { gateAt, restorePilgrimage, validPilgrimage, pilgrimage } from './pilgrimage.js'
import {
  MAX_LEVEL, XP_CURVE, restoreXP, xpFor, xpUntil, combatXP, questXP, applyMastery, restoreMastery, milestones, masteryAction, talentCap,
} from './ascent.js'
export { MAX_LEVEL, xpFor }
import { BUILDINGS } from '../world/houses.js'
import { restoreStories, validStoryAction, storyAction, storyKill, storyVisit } from '../world/stories.js'
// Velthrain combat rules. Both the local campaign and the host run this model.
// Distances use world units and all clock values are in simulation seconds.
import { SITES, walkable, obstacle, actorRadius, clearShot } from '../world/land.js'
import {
  LIMIT,
  VILLAGES,
  CASTLES,
  DUNGEONS,
  INTERIORS,
  ROOMS,
  doorAt,
  WAYPOINTS,
  WILDS,
  interiorAt,
  entrance,
  atExit,
  throne,
  bossPoint,
  wingPoint,
} from '../world/places.js'

import { scrolls, SCROLL_CAP, restoreRewards, improvement, rewardAction, rollLoot, spireWarden } from './rewards.js'
import { questAction, questKill, questVisit } from './quests.js'
import { recordCharacterChoice } from './progress.js'
import { relicWeapons, relicArmors, relicCast } from './relics.js'
import {
  validWarAction,
  warAction,
  tickWar,
  isFighter,
  opponent,
  siegeDamage,
  resumeSiege,
  validWarSave,
} from './siege.js'
import {
  hunts,
  fieldHealth,
  fieldFighter,
  rankEnemy,
  ranks,
  advanceHunts,
  restoreHunts,
  huntLanding,
  worldDay,
  untilHunt,
  schedule,
} from './almanac.js'

export const TALENTS = [
  { name: 'Arcana', description: '+3 spell power per rank.' },
  { name: 'Vitality', description: '+12 maximum health per rank.' },
  {
    name: 'Focus',
    description: '+10 maximum mana and +0.75 mana regeneration per second per rank.',
  },
]

export const SPELLS = [
  {
    name: 'Arc Bolt',
    cost: 0,
    cd: 0.34,
    range: 15,
    level: 1,
    description: 'Fire a shard of aether. Hold to cast continuously.',
  },
  {
    name: 'Fireball',
    cost: 19,
    cd: 1.6,
    range: 14,
    level: 1,
    description: 'Launch a blazing orb that bursts on impact for triple damage.',
  },
  {
    name: 'Frost Nova',
    cost: 26,
    cd: 6,
    range: 5.8,
    level: 1,
    description:
      'Freeze nearby foes, interrupting their attacks. Shatter them with Arc Bolt for double damage.',
  },
  {
    name: 'Blink',
    cost: 14,
    cd: 3,
    range: 6.5,
    level: 1,
    description: 'Slip through the veil in your chosen direction. Evade all damage for half a second.',
  },
  {
    name: 'Tempest',
    cost: 42,
    cd: 9,
    range: 13,
    level: 2,
    description: 'Call down lightning on the target area for four times your usual damage.',
  },
]

export const RUNES = [
  { name: 'Unbound', description: 'Original damage, mana cost and cooldown.' },
  {
    name: 'Potency',
    description: '35% more damage or Blink distance. Costs 25% more mana and recovers 20% slower.',
  },
  {
    name: 'Haste',
    description: '30% shorter cooldown. Costs 15% more mana and deals 15% less damage.',
  },
]

export function spellFor(p, i) {
  const base = SPELLS[i]
  if (!base) return
  const rune = p?.runes?.[i] || 0
  const hue = p?.hues?.[i] || 0
  const multiplier = [1, 1.35, 0.85][rune]
  return {
    ...base,
    rune,
    hue,
    style: p?.styles?.[i] || 0,
    multiplier,
    range: i === 3 && rune === 1 ? base.range * 1.35 : base.range,
    cost: Math.round(base.cost * [1, 1.25, 1.15][rune]),
    cd: Math.round(base.cd * [1, 1.2, 0.7][rune] * 1000) / 1000,
  }
}

export const WEAPONS = [
  {
    name: 'Pilgrim’s Staff',
    bonus: 0,
    description: 'A weathered ash staff wound with copper wire.',
  },
  { name: 'Emberwood', bonus: 5, description: 'The wood holds the heat of a long-dead hearth.' },
  {
    name: 'Spire of Rime',
    bonus: 11,
    description: 'Blue ice blooms on its tarnished silver crown.',
  },
  { name: 'Nightfall', bonus: 19, description: 'A splinter of the moon bound in black iron.' },
  {
    name: 'Scepter of the Drowned',
    bonus: 30,
    description: 'Green witchfire coils through the Bone Prior’s silver crown.',
  },
  {
    name: 'Cinderbrand',
    bonus: 42,
    description: 'The fire at the heart of Embervault burns beneath its blackened steel.',
  },
  ...relicWeapons,
]
export const ARMORS = [
  { name: 'Pilgrim’s Mantle', bonus: 0, description: 'A woolen cloak mended many times.' },
  { name: 'Gravecloth', bonus: 2, description: 'Small iron scales line the heavy folds.' },
  { name: 'Witchmail', bonus: 5, description: 'A coat of interwoven steel and warding thread.' },
  {
    name: 'Shroud of Stars',
    bonus: 9,
    description: 'A mantle sewn with silver from the Warden’s crown.',
  },
  {
    name: 'Pall of the Deep',
    bonus: 13,
    description: 'The drowned kings of the crypt wore these spectral scales.',
  },
  {
    name: 'Obsidian Regalia',
    bonus: 17,
    description: 'Molten seams trace a broken crown across the black cuirass.',
  },
  ...relicArmors,
]

const stockItem = (slot, tier, price) => ({
  ...(slot === 'armor' ? ARMORS : WEAPONS)[tier],
  slot,
  tier,
  price,
})
const tonic = {
  name: 'Healing Potion',
  price: 12,
  description: 'Restores 55% health. Carry up to five.',
  slot: 'potion',
  tier: 0,
}
export const STOCK = [
  [tonic, stockItem('weapon', 1, 45), stockItem('armor', 1, 40), stockItem('armor', 2, 120)],
  [tonic, stockItem('weapon', 2, 130), stockItem('armor', 2, 120), stockItem('weapon', 3, 265)],
]

// Keep input validation identical for local and networked games. Ownership,
// proximity, price and combat checks still happen on the authoritative world.
const actions =
  /^(pickup|revive|potion|restart|continue|exit|claim|(weapon|armor):[0-7]|quest:[0-3]|talent:[0-2]|enter:[0-3]|buy:[0-3]|rune:[0-4]:[0-2]|hue:[0-4]:[0-5]|style:[0-4]:[0-2]|upgrade:(training:[0-2]|(weapon|armor):[0-7])|stock:[0-2]|rest:[0-2]|scroll:(0|2:[0-2]))$/
const doors = new Set(BUILDINGS.map((_, i) => 'door:' + i))
const passages = new Set(WAYPOINTS.flatMap((_, i) => [`travel:${i}`, `scroll:1:${i}`]))
export const validAction = (action) =>
  typeof action === 'string' &&
  (actions.test(action) ||
    validDuelAction(action) ||
    doors.has(action) ||
    !!expeditionCommand(action) ||
    /^(cache:[0-2]|supply:[01]|hidden:0)$/.test(action) ||
    /^vow:[0-467]$/.test(action) ||
    /^(abyss:[0-5]|bind:[0-2])$/.test(action) ||
    /^(rift:[0-2]|rift:2:ascend|attune:(-1|[0-2]))$/.test(action) ||
    validPilgrimage(action) ||
    !!appearanceChange(action) ||
    isRite(action) ||
    masteryAction(action) ||
    validStoryAction(action) ||
    passages.has(action) ||
    validWarAction(action))

export const BESTIARY = {
  wraith: {
    name: 'Hollow',
    health: 54,
    power: 12,
    speed: 3.65,
    reach: 1.65,
    radius: 1.65,
    delay: 0.4,
    cd: 1,
  },
  knight: {
    name: 'Ash Knight',
    health: 132,
    power: 22,
    speed: 2.55,
    reach: 2.1,
    radius: 2.4,
    delay: 0.8,
    cd: 1.55,
  },
  archer: {
    name: 'Pale Hunter',
    health: 66,
    power: 13,
    speed: 2.9,
    reach: 10,
    radius: 0,
    delay: 0.58,
    cd: 1.8,
  },
  warden: {
    name: 'The Warden',
    health: 2250,
    power: 43,
    speed: 3.4,
    reach: 15,
    radius: 3.35,
    delay: 1.15,
    cd: 1.05,
  },
}

const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const alive = (a) => a.hp > 0
const event = (type, a, extra) => ({ type, id: a.id, x: a.x, z: a.z, ...extra })
const vector = (a, b) => {
  const d = dist(a, b) || 1
  return { x: (b.x - a.x) / d, z: (b.z - a.z) / d }
}

function openSpot(x, z) {
  if (walkable(x, z)) return { x, z }
  for (let r = 0.5; r <= 12; r += 0.5) {
    for (let j = 0; j < 20; j++) {
      const px = x + r * Math.cos(j * 0.31416)
      const pz = z + r * Math.sin(j * 0.31416)
      if (walkable(px, pz)) return { x: px, z: pz }
    }
  }
  return { x: 0, z: 0 }
}

function spawnBase(w, kind, x, z, level, site = -1) {
  const home = openSpot(x, z)
  const spec = BESTIARY[kind]
  level += w.cycle * 4
  const guard = site >= 0 && site < 3
  const maxHp = Math.round(spec.health * (1 + 0.15 * (level - 1)) * (guard ? 1.5 : 1))
  w.enemies.push({
    id: 'enemy' + ++w.serial,
    kind,
    name: spec.name,
    ...home,
    home,
    site,
    level,
    hp: maxHp,
    maxHp,
    yaw: Math.atan2(-home.x, -home.z),
    frozen: 0,
    windup: 0,
    tx: 0,
    tz: 0,
    radius: 0,
    cd: 0,
    attacks: 0,
    aggro: false,
  })
  return rankEnemy(w.enemies.at(-1))
}

// Scripted encounters that set health after spawning apply the floor last.
function spawn(...args) {
  return fieldHealth(spawnBase(...args))
}

// Only patrols close to an explorer move.
const routes = [
  [-91, -83, -83, -95],
  [-49, -69, -40, -79],
  [-11, -90, 1, -91],
  [35, -77, 42, -83],
  [79, -87, 95, -90],
  [58, -35, 71, -37],
  [103, -9, 97, 3],
  [48, 10, 54, 17],
  [77, 51, 91, 51],
  [94, 92, 83, 97],
  [19, 76, 31, 81],
  [-32, 91, -44, 83],
  [-58, 41, -48, 48],
  [-98, 29, -93, 17],
  [-66, -6, -61, -17],
  [-104, -41, -97, -53],
]
const originalRouteCount = routes.length
// Posts are persisted by index. Append new routes to preserve earlier kills.
routes.push(
  [-58, -96, -64, -105, 8],
  [-65, -121, -56, -117, 10],
  [-88, -132, -99, -126, 11],
  [-39, -144, -28, -135, 12],
  [4, -124, 15, -128, 8],
  [60, -142, 73, -140, 12],
  [100, -118, 110, -110, 11],
  [136, -121, 143, -111, 11],
  [131, -71, 134, -58, 9],
  [123, -3, 125, -14, 8],
  [140, 33, 145, 48, 8],
  [140, 86, 146, 101, 9],
  [105, 126, 94, 133, 10],
  [59, 135, 49, 143, 10],
  [-6, 141, 7, 141, 9],
  [-53, 142, -66, 134, 9],
  [-105, 122, -113, 115, 8],
  [-136, 80, -147, 71, 7],
  [-120, 61, -109, 56, 7],
  [-131, 23, -120, 19, 7],
  [-144, -25, -133, -13, 8],
  [-131, -72, -129, -86, 9],
)
const frontierStart = routes.length
routes.push(...frontierPosts)
function postIndex(e) {
  let nearest = Infinity,
    index = 0
  routes.forEach(([x, z], i) => {
    for (let j = 0; j < 2; j++) {
      const d = dist(e.home, { x: x + 2 * j, z })
      if (d < nearest) {
        nearest = d
        index = 2 * i + j
      }
    }
  })
  return index
}
function populateOutskirts(w, replenish = false, first = 0) {
  routes.forEach(([x, z, tx, tz, level = Math.hypot(x, z) > 85 ? 7 : 4], i) => {
    if (i < first) return
    for (const [j, kind] of ['knight', i % 2 ? 'archer' : 'wraith'].entries()) {
      const post = i * 2 + j
      const origin = { x: x + j * 2, z }
      if (
        replenish &&
        (w.enemies.some((e) => e.post === post) || Object.values(w.players).some((p) => dist(p, origin) < 24))
      )
        continue
      const e = spawnBase(w, kind, origin.x, z, level)
      if (i >= originalRouteCount) {
        const name =
          z > 175 && Math.abs(x + 9) < 169
            ? ['Bog Knight', 'Mire Stalker', 'Drowned Shade']
            : x > 174 && z > -90
              ? ['Cinder Guard', 'Ash Strider', 'Scorched Shade']
              : x < -174 && z > -90
                ? ['Amber Knight', 'Autumn Hunter', 'Russet Wisp']
                : z < -90
                  ? ['Rimebound', 'Iceveil', 'Whiteout']
                  : ['Thorn Guard', 'Briar Hunter', 'Pine Shade']
        e.name = name[kind === 'knight' ? 0 : kind === 'archer' ? 1 : 2]
      }
      e.post = post
      e.patrol = openSpot(tx + j * 2, tz)
      fieldHealth(e)
    }
  })
}

function populateCave(w, i) {
  const c = CAVES[i]
  if (w.caveReturn[i] > w.time || w.enemies.some((e) => e.cave === i && e.kind === 'warden' && alive(e)))
    return
  const names = i
    ? ['Pyre Keeper', 'Coal Revenant', 'Flint Bowman', 'Ashbound Sentinel']
    : ['Rime Guard', 'Mist Revenant', 'Shard Bowman', 'Glass Sentinel']
  for (const [j, [kind, x, z]] of [
    ['knight', -5, 3],
    ['wraith', 5, 3],
    ['archer', -7, -15],
    ['knight', 7, -15],
    ['warden', 0, -26],
  ].entries()) {
    const e = spawn(w, kind, c.cx + x, z, c.level + (j === 4 ? 2 : j < 2 ? 0 : 1))
    e.name = names[j] ?? c.boss
    e.cave = i
    e.yaw = 0
    if (j === 4) e.hp = e.maxHp = Math.round(e.maxHp * (i ? 2.45 : 1.55))
  }
}

function populateInterior(w, i) {
  if (w.entered[i]) return
  w.entered[i] = true
  const { cx } = INTERIORS[i]
  if (i < CASTLES.length) {
    for (const side of [-1, 1]) {
      const guard = spawnBase(w, side === 1 ? 'archer' : 'knight', cx + side * 4, -2, 4 + 2 * i)
      guard.castle = i
      fieldHealth(guard)
    }
    const captain = spawnBase(w, 'knight', cx, -5, 6 + 2 * i)
    captain.castle = i
    captain.name = 'Captain of the Guard'
    captain.maxHp *= 3
    captain.hp = captain.maxHp
    fieldHealth(captain)
    return
  }
  const dungeon = i - CASTLES.length
  const level = 4 + 3 * dungeon
  for (const z of [13, 1]) {
    const pack = ['wraith', z === 1 ? 'knight' : 'wraith', 'archer']
    if (dungeon) pack.push('knight')
    pack.forEach((kind, j) => {
      const e = spawn(w, kind, cx + (j - 1) * 3, z + (j % 2 ? 1 : -1), level)
      e.dungeon = dungeon
    })
  }
  const { x, z } = bossPoint(dungeon)
  const boss = spawn(w, 'warden', x, z, level + 2)
  boss.name = DUNGEONS[dungeon].boss
  boss.dungeon = dungeon
  boss.maxHp = Math.round(boss.maxHp * (dungeon === 0 ? 0.62 : 0.86))
  boss.hp = boss.maxHp
  populateWings(w, boss)
}

function populateWings(w, boss) {
  const d = boss.dungeon
  const { cx, wings } = DUNGEONS[d]
  const level = 4 + 3 * d
  // The west keeper lends the lord its strength, the east one its armour.
  // A group can split up at the crossroads or risk a direct push north.
  boss.wards = [true, true]
  wings.forEach((name, wing) => {
    const { x, z } = wingPoint(d, wing)
    const keeper = spawn(w, 'warden', x, z, level + 1)
    keeper.dungeon = d
    keeper.wing = wing
    keeper.name = name
    keeper.maxHp = Math.round(keeper.maxHp * (d ? 0.38 : 0.27))
    keeper.hp = keeper.maxHp
    keeper.yaw = wing ? -Math.PI / 2 : Math.PI / 2
  })
  for (const [z, kind] of [
    [-18, 'wraith'],
    [-36, 'knight'],
  ]) {
    if (Math.abs(boss.home.z - z) < 10) continue
    for (const side of [-1, 1]) {
      const e = spawn(w, side === 1 ? 'archer' : kind, cx + 2.4 * side, z, level)
      e.dungeon = d
    }
  }
}

function populateCamps(w, replenish = false) {
  let camp = 0
  const add = (kind, x, z, level) => {
    const slot = camp++
    if (
      replenish &&
      (w.enemies.some((e) => e.camp === slot) || Object.values(w.players).some((p) => dist(p, { x, z }) < 6))
    )
      return
    const e = spawnBase(w, kind, x, z, level)
    e.camp = slot
    fieldHealth(e)
  }
  add('wraith', 4.7, -6.8, 1)
  add('wraith', 7.5, -8.7, 1)
  add('archer', 2.4, -10.5, 1)
  for (const [x, z] of [
    [-13, -4],
    [-6, 14],
    [14, 11],
    [-40, -36],
    [39, -35],
    [0, 45],
    [45, 37],
    [-41, 39],
  ]) {
    if (SITES.some((site) => dist(site, { x, z }) < 12)) continue
    const level = Math.hypot(x, z) < 20 ? 1 : 3
    add('wraith', x, z, level)
    add(level === 1 ? 'archer' : 'knight', x + 3, z + 1, level)
  }
}

function populateSeals(w) {
  for (let i = 0; i < 3; i++) {
    const { x, z } = SITES[i]
    const kinds = ['knight', 'wraith', 'archer', 'wraith', ['wraith', 'archer', 'knight'][i]]
    kinds.forEach((kind, j) => {
      const angle = (j * Math.PI * 2) / kinds.length + i
      spawn(w, kind, x + Math.sin(angle) * 4, z + Math.cos(angle) * 4, 2 + i, i)
    })
  }
}

function populate(w) {
  populateCamps(w)
  populateSeals(w)
  populateOutskirts(w)
}

function expansionState(w) {
  return {
    highlands: true,
    expanse: true,
    caveReturn: [0, 0],
    vigil: null,
    rifts: rifts.map(() => null),
    abyss: floors.map(() => null),
    ...createExpeditions(),
    completed: w.won,
    entered: INTERIORS.map(() => false),
    dungeons: DUNGEONS.map(() => false),
    clans: {},
    crowns: CASTLES.map(() => null),
    war: null,
  }
}

export function createWorld() {
  const w = {
    players: Object.create(null),
    enemies: [],
    bolts: [],
    drops: [],
    broken: {},
    seals: [false, false, false],
    won: false,
    time: 0,
    lootSeed: Math.floor(Math.random() * 4294967296),
    huntDays: hunts.map(() => 0),
    cycle: 0,
    serial: 0,
  }
  Object.assign(w, expansionState(w))
  populate(w)
  return w
}

// Profiles deliberately exclude transient combat state and derived stats.
export function profileOf(p) {
  return {
    version: 2,
    level: p.level,
    xpCurve: XP_CURVE,
    xp: p.xp,
    kills: p.kills,
    potions: p.potions,
    weapon: p.weapon,
    armor: p.armor,
    weapons: [...p.weapons],
    armors: [...p.armors],
    talents: [...p.talents],
    gold: p.gold,
    runes: [...p.runes],
    hues: [...p.hues],
    styles: [...p.styles],
    ...restoreRewards(p),
    ...riftProfile(p.level, p),
    depths: p.depths,
    ...expeditionProgress(p),
    vows: restoreVows(p.vows),
    stories: restoreStories(p.stories),
    caches: p.caches,
    pilgrimage: restorePilgrimage(p.pilgrimage),
    mastery: restoreMastery(p.level, p.mastery),
    ...mageLook(p),
    ...schooling(p.level, p),
  }
}

function stats(p) {
  const [arcana, vitality, focus] = p.talents
  p.points = p.level - 1 - arcana - vitality - focus
  p.power =
    22 +
    (p.level - 1) * 4 +
    WEAPONS[p.weapon].bonus +
    3 * arcana +
    improvement(p, 'training', 0).bonus +
    improvement(p, 'weapon', p.weapon).bonus
  p.defense = ARMORS[p.armor].bonus + improvement(p, 'armor', p.armor).bonus
  p.maxHp = 120 + 13 * (p.level - 1) + 12 * vitality + improvement(p, 'training', 1).bonus
  p.maxMp = 100 + 5 * (p.level - 1) + 10 * focus + improvement(p, 'training', 2).bonus
  p.mpRegen = 8 + 0.75 * focus
  applyMastery(p)
  expeditionBonuses(p)
  schoolStats(p)
  applyVows(p)
  depthStats(p)
}

const sanctuary = [
  [0, 0],
  [1.45, 0],
  [-1.45, 0],
  [0, -1.45],
  [0, 1.45],
  [-1.45, -1.45],
  [1.45, -1.45],
  [-1.45, 1.45],
  [1.45, 1.45],
]

// Fill the safe radius with spaced arrivals first. When a waystone is
// crowded, distribute overflow without pushing anyone into combat.
const muster = [[0, 0]]
// Fill the wider rings first to leave room for nearby companions in small groups.
for (const ring of [2, 4, 1, 3, 5, 6]) {
  for (let j = 0; j < 6 * ring; j++) {
    const angle = (j * Math.PI) / (3 * ring)
    muster.push([Math.cos(angle) * ring * 0.585, Math.sin(angle) * ring * 0.585])
  }
}

function landing(w, p, destination) {
  // The widest muster ring is 3.51 m plus 0.55 m of clearance. Discard
  // distant mages once before testing up to 127 possible arrival spots.
  const others = []
  let n = 0
  for (const a of mages(w)) {
    if (a === p || !alive(a)) continue
    const d2 = (a.x - destination.x) ** 2 + (a.z - destination.z) ** 2
    if (d2 < 16) n++
    if (d2 < 25) others.push(a)
  }
  if (w.publicRealm && n > 80) {
    // Player bodies don't block each other. Use a sunflower spiral
    // instead of stacking every new arrival at the same coordinate.
    for (let j = 0; j < 20; j++) {
      const angle = n * 2.39996323 + j * 0.31416
      const radius = 0.18 + 2.54 * Math.sqrt((n * 0.75487766) % 1)
      const x = destination.x + radius * Math.cos(angle), z = destination.z + radius * Math.sin(angle)
      if (walkable(x, z)) return { x, z }
    }
  }
  const offsets = w.publicRealm ? muster : sanctuary
  const space = w.publicRealm ? 0.55 : 1
  for (const [dx, dz] of offsets) {
    const point = { x: destination.x + dx, z: destination.z + dz }
    if (!walkable(point.x, point.z)) continue
    const blocked = others.some((a) =>
      Math.abs(point.x - a.x) <= space && Math.abs(point.z - a.z) <= space && dist(point, a) <= space,
    )
    if (!blocked) return point
  }
  return openSpot(destination.x, destination.z)
}

function spawnState(w, p) {
  return {
    ...landing(w, p, WAYPOINTS[0]),
    yaw: Math.PI,
    hp: p.maxHp,
    mp: p.maxMp,
    cd: SPELLS.map(() => 0),
    potionCd: 0,
    safe: 1,
    hurt: 0,
    combat: 0,
    rescue: 0,
    weaveUntil: 0,
    riftRun: 0,
    vigilRun: 0,
    ...emptyRuns,
  }
}

export function join(w, id, name, profile = {}) {
  const readInt = (key, fallback, min, max) =>
    Number.isSafeInteger(profile?.[key]) ? clamp(profile[key], min, max) : fallback
  // Legacy imports predate legendary equipment and have only tiers 0–3.
  const tiers =
    profile?.version === 2 || Array.isArray(profile?.runes) ? WEAPONS.map((_, i) => i) : [0, 1, 2, 3]
  const owned = (key) =>
    tiers.filter((t) => t === 0 || (Array.isArray(profile?.[key]) && profile[key].includes(t)))
  const tuning = (key, max) =>
    SPELLS.map((_, i) => {
      const n = profile?.[key]?.[i]
      return Number.isInteger(n) && n >= 0 && n <= max ? n : 0
    })
  const level = readInt('level', 1, 1, MAX_LEVEL)
  let budget = level - 1
  const talents = TALENTS.map((_, i) => {
    const rank = profile?.talents?.[i]
    const spent = Number.isSafeInteger(rank) ? clamp(rank, 0, Math.min(budget, talentCap(level))) : 0
    budget -= spent
    return spent
  })
  const p = {
    id,
    name: String(name || 'Mage')
      .trim()
      .slice(0, 24),
    level,
    talents,
    xpCurve: XP_CURVE,
    xp: restoreXP(level, profile),
    kills: readInt('kills', 0, 0, 1e9),
    potions: readInt('potions', 3, 0, 5),
    gold: readInt('gold', 25, 0, 1e9),
    runes: tuning('runes', RUNES.length - 1),
    hues: tuning('hues', 5),
    styles: tuning('styles', 2),
    ...restoreRewards(profile),
    ...riftProfile(level, profile),
    ...expeditionProgress(profile),
    depths: Number.isInteger(profile?.depths) && profile.depths >= 0 && profile.depths < 64 ? profile.depths : 0,
    vows: restoreVows(profile?.vows),
    stories: restoreStories(profile?.stories),
    caches: readInt('caches', 0, 0, 7),
    pilgrimage: restorePilgrimage(profile?.pilgrimage),
    mastery: restoreMastery(level, profile?.mastery),
    ...mageLook(profile),
    ...schooling(level, profile),
    signatureCd: 0,
    echo: null,
    clan: null,
    weapons: owned('weapons'),
    armors: owned('armors'),
  }
  for (const slot of ['weapon', 'armor']) {
    const list = p[slot + 's']
    p[slot] = list.includes(profile?.[slot]) ? profile[slot] : list.at(-1)
  }
  stats(p)
  // Compose one complete live record on admission. Adding spawn fields one
  // by one to a large profile put V8 into dictionary mode for every tick.
  const hero = { ...p, ...spawnState(w, p) }
  w.players[id] = hero
  return hero
}

export function leave(w, id) {
  const p = w.players[id]
  if (p) {
    if (p.duel) endDuel(w, p, [], '')
    releaseLantern(w, p)
    p.weaveUntil = 0
  }
  delete w.players[id]
  w.bolts = w.bolts.filter((b) => b.owner !== id)
  w.drops = w.drops.filter((d) => d.owner !== id)
}

function grant(p, slot, tier, events) {
  let name = 'Healing Potion'
  if (slot === 'potion') {
    if (p.potions >= 5) return false
    p.potions++
  } else if (slot === 'scroll') {
    if (p.scrolls[tier] >= SCROLL_CAP) return false
    p.scrolls[tier]++
    name = scrolls[tier].name
  } else {
    const list = p[slot + 's']
    if (list.includes(tier)) return true
    list.push(tier)
    list.sort((a, b) => a - b)
    // IDs identify the two legendary lines. Equipping by ID alone could
    // remove a chosen spell effect or replace a tempered item with weaker gear.
    const items = slot === 'armor' ? ARMORS : WEAPONS
    const score = (i) => items[i].bonus + improvement(p, slot, i).bonus
    if (p[slot] < 6 && score(tier) > score(p[slot])) p[slot] = tier
    stats(p)
    name = (slot === 'armor' ? ARMORS : WEAPONS)[tier].name
  }
  events.push(event('loot', p, { name, slot, tier }))
  return true
}

function drop(w, p, source, slot, tier = 0, unclaimed = w.drops) {
  // A fully stocked player in a persistent realm can farm for days. Keep
  // one spare stack of each consumable on the ground, newest drops first.
  if (w.publicRealm && (slot === 'potion' || slot === 'scroll')) {
    const cap = slot === 'potion' ? 5 : SCROLL_CAP
    const pending = unclaimed.filter((d) => d.owner === p.id && d.slot === slot && d.tier === tier)
    if (pending.length >= cap) w.drops.splice(w.drops.indexOf(pending[0]), 1)
  }
  if (slot === 'weapon' || slot === 'armor') {
    if (
      p[slot + 's'].includes(tier) ||
      unclaimed.some((d) => d.owner === p.id && d.slot === slot && d.tier === tier)
    )
      return
  }
  const name =
    slot === 'scroll'
      ? scrolls[tier].name
      : slot === 'potion'
        ? 'Healing Potion'
        : (slot === 'weapon' ? WEAPONS : ARMORS)[tier].name
  w.drops.push({ id: 'drop' + ++w.serial, x: source.x, z: source.z, owner: p.id, name, slot, tier })
}

function gainXP(p, amount, events) {
  if (p.level < MAX_LEVEL) {
    amount = Math.min(amount, xpUntil(p))
    events.push(event('xp', p, { value: amount }))
    p.xp += amount
    while (p.level < MAX_LEVEL && p.xp >= xpFor(p.level)) {
      p.xp -= xpFor(p.level++)
      if (p.level === MAX_LEVEL) p.xp = 0
      stats(p)
      if (alive(p)) {
        p.hp = p.maxHp
        p.mp = p.maxMp
      }
      events.push(event('level', p, { value: p.level }))
    }
  }
}

function awardLoot(w, p, e, events, unclaimed) {
  if (e.raid && Math.hypot(p.x, p.z) <= 3) return
  p.kills++
  questKill(p, e, events)
  storyKill(p, e, events)
  const { gold: rolled, drops } = rollLoot(w, p, e, unclaimed)
  const gold = Math.min(1e9 - p.gold, rolled)
  p.gold += gold
  events.push(event('gold', p, { value: gold }))
  gainXP(p, combatXP(p, e), events)
  if (e.kind === 'warden' && e.wing == null && e.dungeon != null) {
    grant(p, 'weapon', 4 + e.dungeon, events)
    grant(p, 'armor', 4 + e.dungeon, events)
  } else if (spireWarden(e)) grant(p, 'armor', 3, events)
  for (const item of drops) drop(w, p, e, item.slot, item.tier, unclaimed)
}

// The first six metres in public Sanctuary are a safe place to learn controls.
// Keep the full cast animation, but a practice spell cannot start a real fight.
const sheltered = (w, p) =>
  w.publicRealm && p?.level === 1 && !p.kind && !p.kills && p.x * p.x + p.z * p.z <= 36
const practiceSpell = (w, p) => sheltered(w, p) && !dueling(p)

// One qualifying hit anywhere in this attack includes the defender in
// subsequent kills. The damage, loot and completion radii stay distinct.
const defending = (w, p, run) =>
  run && p.vigilRun === run && alive(p) && !dueling(p) && !sheltered(w, p) && p.x * p.x + p.z * p.z > 9

function defeat(w, e, events) {
  const players = mages(w)
  // Rift waves pay on completion only. A rift warden must never advance
  // the main story, summon the Spire guards, or drop the Warden's armor.
  if (e.rift != null) return
  // Each recipient gets one roll per defeat. Snapshot their outstanding
  // items once, before a large party starts adding new drops to the world.
  const pending = w.publicRealm && players.length > 64 ? new Map() : null
  if (pending) {
    for (const item of w.drops) {
      const owned = pending.get(item.owner)
      if (owned) owned.push(item)
      else pending.set(item.owner, [item])
    }
  }
  const award = (world, hero, foe, log) => {
    if (!dueling(hero) && !sheltered(world, hero))
      awardLoot(world, hero, foe, log, pending ? pending.get(hero.id) ?? [] : world.drops)
  }
  const expedition = expeditionBoss(e)
  if (expedition) return expedition.defeat(w, e, events, award, gainXP)
  if (e.vault != null) return vaultDefeat(w, e, events, award)
  if (e.abyss != null) return floorDefeat(w, e, events, award, grant, stats)
  if (e.raid) {
    const run = defenseRun(w, e.raid)
    const defenders = w.publicRealm ? players.filter(p => defending(w, p, run)) : players
    finishVigil(w, e, events, gainXP, grant, defenders)
    for (const p of defenders) if (dist(p, e) <= 25) award(w, p, e, events)
    return
  }
  if (e.cave != null) {
    const i = e.cave
    const boss = e.kind === 'warden'
    if (boss) w.caveReturn[i] = w.time + 180
    for (const p of players) {
      if (caveAt(p.x) !== i || dist(p, e) > 25) continue
      award(w, p, e, events)
      if (boss) {
        grant(p, 'scroll', i ? 2 : 1, events)
        events.push(
          event('quest', p, {
            name: e.name,
            message: 'Guardian defeated · Three minutes to reach the northern shrine.',
          }),
        )
      }
    }
    return
  }
  if (e.hunt != null) {
    for (const p of players) if (dist(p, e) <= 25) award(w, p, e, events)
    events.push(event('hunted', e, { name: e.name, hunt: e.hunt }))
    return
  }
  if (e.kind === 'warden' && e.dungeon != null) {
    const { dungeon, wing } = e
    if (wing != null) {
      const lord = w.enemies.find((a) => a.dungeon === dungeon && a.wards && alive(a))
      if (lord) lord.wards[wing] = false
      const blessing = !lord
        ? 'Ward broken'
        : wing
          ? 'Lord takes 35% more damage'
          : 'Lord deals 30% less damage'
      for (const p of players) {
        if (interiorAt(p.x) !== CASTLES.length + dungeon || dist(p, e) > 25) continue
        award(w, p, e, events)
        p.gold = Math.min(1e9, p.gold + 60)
        events.push(event('wing', p, { dungeon, wing, name: e.name, blessing, gold: 60 }))
      }
      return
    }
    w.dungeons[e.dungeon] = true
    if (w.publicRealm) w.renewal.dungeons[dungeon] = w.time + 120
    for (const p of players) {
      if (interiorAt(p.x) === CASTLES.length + dungeon && (!w.publicRealm || dist(p, e) <= 25)) {
        award(w, p, e, events)
        events.push(event('dungeon', p, { dungeon: e.dungeon, name: DUNGEONS[e.dungeon].name }))
      }
    }
    return
  }
  for (const p of players) {
    if (e.dungeon != null && interiorAt(p.x) !== CASTLES.length + e.dungeon) continue
    if (dist(p, e) <= 25 || (!w.publicRealm && e.kind === 'warden')) award(w, p, e, events)
  }
  if (e.kind === 'warden') {
    w.completed = true
    if (w.publicRealm) {
      w.renewal.spire = w.time + 180
      events.push(event('spire', e, { name: e.name }))
      return
    }
    w.won = true
    events.push(event('win', e))
    return
  }
  if (e.site < 0 || w.enemies.some((a) => a.site === e.site && alive(a))) return
  w.seals[e.site] = true
  const count = w.seals.filter(Boolean).length
  events.push(event('seal', e, { site: e.site, ...SITES[e.site] }))
  for (const p of players) {
    if (w.publicRealm && dist(p, e) > 25) continue
    if (count === 2) grant(p, 'armor', 2, events)
    else grant(p, 'weapon', count === 1 ? 2 : 3, events)
  }
  if (count === 3) {
    const { x, z } = SITES[3]
    spawn(w, 'warden', x, z, 5, 3)
  }
}

// These references are valid only for the current synchronous step. Do
// not store indexes in checkpoints or copy them onto the network.
const liveMages = new WeakMap()
const mages = (w) => liveMages.get(w) ?? Object.values(w.players)
function damage(w, a, power, events, source) {
  if (!alive(a) || a.safe > 0 || w.won) return
  if (a.intro > 0) return
  if (a.kind && sheltered(w, source)) return
  if (!source && dueling(a)) endDuel(w, a, events, 'A monster interrupted the duel.')
  const duel = !a.kind && source
  if (duel && !opponent(w, source, a)) return
  if (source?.markUntil > w.time && source.duel?.mode !== 'ring' && !isFighter(w, source)) power *= 0.75
  if (a.rift != null) {
    if (!inRift(source, a.rift, w.rifts[a.rift])) return
    source.riftRun = w.rifts[a.rift].run
  }
  const expedition = expeditionBoss(a)
  if (expedition && !expedition.hit(w, source)) return
  if (source) source.combat = 5
  if (a.kind) {
    a.aggro = true
    if (a.wards?.[1] === false) power *= 1.35
    const run = a.raid && defenseRun(w, a.raid)
    if (run && source && alive(source)) source.vigilRun = run
    // Scale scripted fights by living contributors. Spectators cannot inflate HP.
    let extra = -1
    for (const p of mages(w)) {
      let active
      if (expedition) active = expedition.active(w, p)
      else if (a.rift != null) active = p.riftRun === source.riftRun && inRift(p, a.rift, w.rifts[a.rift])
      else active = (p.x - a.x) ** 2 + (p.z - a.z) ** 2 < 361 && (run ? defending(w, p, run) : alive(p))
      if (active) extra++
    }
    power /= 1 + 0.52 * Math.max(0, extra)
  } else a.combat = 5
  a.hurt = 5
  let value = Math.min(
    a.hp,
    duel ? siegeDamage(a, power) : Math.max(1, Math.round(power) - (a.defense || 0)),
  )
  if (a.abyss != null && a.kind === 'warden') value = phaseHit(a, value, events)
  a.hp -= value
  events.push(event('hit', a, { value, source: source?.id }))
  if (a.kind === 'warden' && a.wing == null && alive(a) && !a.summoned && a.hp <= a.maxHp * 0.55) {
    a.summoned = true
    // Both flanks open only once, even if a party hits the threshold together.
    for (const sign of [-1, 1]) {
      const kind =
        a.hunt != null
          ? ['wraith', 'archer', 'knight'][a.hunt]
          : a.dungeon === 0
            ? 'archer'
            : a.dungeon === 1
              ? 'knight'
              : 'wraith'
      const guard = spawnBase(
        w,
        kind,
        a.x + sign * 3.5,
        a.z + 1.1,
        CAVES[a.cave]?.level ?? vaults[a.vault]?.level ?? 5,
      )
      guard.reinforcement = true
      fieldHealth(guard)
      if (a.vault != null) guard.vault = a.vault
      if (a.cave != null) guard.cave = a.cave
      guard.aggro = true
      if (a.dungeon != null) guard.dungeon = a.dungeon
      if (a.site === 3) guard.spireGuard = true
    }
    events.push(event('summon', a, { radius: 4.2 }))
  }
  if (!alive(a)) {
    if (duel && dueling(source)) return endDuel(w, a, events, '', source)
    if (duel) {
      w.war.kills[source.clan === w.war.attack ? 0 : 1]++
      a.respawn = 8
      a.frozen = 0
    }
    events.push(event('death', a, { kind: a.kind || 'mage' }))
    if (a.kind) defeat(w, a, events)
  }
}

// Only position and heading change here. Presentation may run this on a
// separate pose without advancing combat, timers, effects or rewards.
export function advanceWalking(p, input, dt, time) {
  const x = Number.isFinite(input.x) ? clamp(input.x, -1, 1) : 0
  const z = Number.isFinite(input.z) ? clamp(input.z, -1, 1) : 0
  if ((x || z) && !p.frozen) {
    const scale = (expeditionSpeed(p, time) * dt) / Math.max(1, Math.hypot(x, z))
    move(p, x * scale, z * scale)
    p.yaw = Math.atan2(x, z)
  }
}

function move(a, dx, dz) {
  if (!dx && !dz) return
  // Each room has its own bounds in walkable(). Some continents extend
  // beyond the length of the starting map on both axes.
  const inside = interiorAt(a.x)
  let x = inside < 0 ? clamp(a.x + dx, -LIMIT, LIMIT) : a.x + dx,
    z = inside < 0 ? clamp(a.z + dz, -LIMIT, LIMIT) : a.z + dz
  // Project the attempted step back onto the outside of each footprint.
  // Recheck the result to avoid pushing through tight gaps between two props.
  for (let pass = 0; pass < 4; pass++) {
    const o = obstacle(x, z)
    if (!o) {
      // Outdoor bounds and obstacle clearance completely define walkability
      // here. Interior hall and cave outlines still need a separate check.
      if ((Math.abs(x) <= LIMIT && Math.abs(z) <= LIMIT) || walkable(x, z)) {
        a.x = x
        a.z = z
      } else if (walkable(x, a.z)) a.x = x
      else if (walkable(a.x, z)) a.z = z
      return
    }
    const normal = vector(o, { x, z })
    const r = o.r + actorRadius + 0.0001
    x = o.x + normal.x * r
    z = o.z + normal.z * r
    if (a.kind && pass === 0) {
      // When chasing directly into a column, sidestep instead of stalling.
      const tangent = normal.x * dz - normal.z * dx
      const shift = Math.max(0, 0.7 * Math.hypot(dx, dz) - Math.abs(tangent))
      const side = tangent < 0 ? -1 : 1
      x -= normal.z * shift * side
      z += normal.x * shift * side
    }
  }
}

function nearest(list, source, limit, visibleOnly = false) {
  let best
  limit *= limit
  for (const a of list) {
    if (!alive(a)) continue
    const d = (a.x - source.x) ** 2 + (a.z - source.z) ** 2
    if (d <= limit && (!visibleOnly || clearShot(source, a))) {
      best = a
      limit = d
    }
  }
  return best
}

function shoot(w, a, kind, dir, speed, range, power, hue = 0, style = 0) {
  const bolt = {
    id: 'bolt' + ++w.serial,
    x: a.x,
    z: a.z,
    owner: a.id,
    kind,
    hue,
    style,
    power,
    hostile: Boolean(a.kind),
    ...(dueling(a) ? { duel: a.duel.id } : sheltered(w, a) ? { practice: true } : {}),
    ...(a.rift != null ? { rift: a.rift } : {}),
    vx: dir.x * speed,
    vz: dir.z * speed,
    life: range / speed,
  }
  w.bolts.push(bolt)
  return bolt
}

function targets(w, p, enemies = w.enemies) {
  if (dueling(p)) {
    const peer = w.players[p.duel.peer]
    return dueling(peer) && peer.duel.id === p.duel.id ? [peer] : []
  }
  if (isFighter(w, p)) return mages(w).filter((q) => opponent(w, p, q))
  if (!w.rifts.some((state) => state?.phase === 'wave')) return enemies
  return enemies.filter((e) => e.rift == null || inRift(p, e.rift, w.rifts[e.rift]))
}

function blast(w, p, type, target, radius, power, events, hue, style = 0) {
  const practice = target.practice || practiceSpell(w, p)
  if (!practice && !dueling(p)) shatterArea(w, p, target, radius, events)
  events.push(event(type, p, { x: target.x, z: target.z, radius, hue, style }))
  if (practice) return
  for (const e of [...targets(w, p)]) {
    if (!alive(e) || dist(e, target) > radius || e.safe > 0) continue
    const expedition = expeditionBoss(e)
    if (type === 'nova' && (!expedition || expedition.canHit(w, p))) {
      e.frozen = !e.kind ? 1.2 : e.kind === 'warden' ? 0.85 : 2.5
      if (e.kind) e.windup = 0
    }
    damage(w, e, power, events, p)
  }
}

const aimRange = Math.max(...SPELLS.map((s) => s.range))
function cast(w, p, input, events, byAim, castAt) {
  const i = input.cast
  if (p.cd[i] > 0) return
  const spell = Number.isInteger(i) && spellFor(p, i)
  if (!spell || p.level < spell.level || p.mp < spell.cost) return
  const auto = input.auto || !Number.isFinite(input.ax) || !Number.isFinite(input.az)
  let target
  if (auto && i !== 3) target = nearest(targets(w, p, byAim?.(w.enemies, p)), p, spell.range, i < 2)
  if (!auto) {
    // Limit the cursor relative to the caster. Interior coordinates extend
    // beyond the east edge of the outdoor map.
    const point = {
      x: clamp(input.ax, p.x - 100, p.x + 100),
      z: clamp(input.az, p.z - 100, p.z + 100),
    }
    target = (i < 2 && nearest(targets(w, p, byAim?.(w.enemies, point)), point, 1.25)) || point
  }
  if (!target || dist(target, p) < 0.05) {
    target = { x: p.x + Math.sin(p.yaw) * spell.range, z: p.z + Math.cos(p.yaw) * spell.range }
  }
  const dir = vector(p, target)
  const range = Math.min(spell.range, dist(p, target))
  p.yaw = Math.atan2(dir.x, dir.z)
  p.mp -= spell.cost
  p.cd[i] = spell.cd
  const practice = dueling(p) || sheltered(w, p)
  if (!practice) recordSpell(w, p, i)
  const { hue, style } = spell
  // Snapshot relative strength here. Gear swaps cannot amplify a flying bolt.
  const power = (p.power * spell.multiplier) / (practice || isFighter(w, p) ? p.power + 20 : 1)
  events.push(event('cast', p, { spell: i, yaw: p.yaw, hue, style, rune: spell.rune }))
  relicCast(p, i, events, shoot.bind(null, w, p), dir, power, hue, style)
  if (i === 0 || i === 1) {
    const bolt = i === 0
      ? shoot(w, p, 'arcane', dir, 26, spell.range, counterPower(p, power, castAt, events), hue, style)
      : shoot(w, p, 'fire', dir, 19, range, power * 3, hue, style)
    // Relic side shots cannot consume the ward or inherit the counter.
    if (bolt.duel != null) bolt.parryable = true
  }
  if (i === 2) {
    frostWard(p, castAt, events)
    blast(w, p, 'nova', p, spell.range, power, events, hue, style)
  }
  if (i === 3) {
    const from = { fromX: p.x, fromZ: p.z, hue, style }
    for (let d = range; d > 0; d -= 0.2) {
      const x = p.x + dir.x * d,
        z = p.z + dir.z * d
      if (walkable(x, z)) {
        p.x = x
        p.z = z
        break
      }
    }
    p.safe = Math.max(p.safe, 0.5)
    events.push(event('blink', p, from))
  }
  if (i === 4)
    blast(
      w,
      p,
      'storm',
      { x: p.x + dir.x * range, z: p.z + dir.z * range },
      4.5,
      power * 4,
      events,
      hue,
      style,
    )
  if (!practice && !isFighter(w, p)) weave(w, p, i, events, { shoot, blast, dir, power, hue, style, range })
}

const refuges = [...WILDS, ...FALLS, ...reaches]
const atRefuge = (p) => refuges.some((v) => (v.x - p.x) ** 2 + (v.z - p.z) ** 2 <= 16)
const villageAt = (p) => VILLAGES.findIndex((v) => dist(p, v) <= 5)

export const atWaystone = (p) => WAYPOINTS.some((v) => dist(p, v) <= 5)
function relocate(w, p, destination, name, events, scroll) {
  releaseLantern(w, p)
  p.echo = null
  p.weaveUntil = 0
  const from = { fromX: p.x, fromZ: p.z }
  Object.assign(p, landing(w, p, destination))
  p.safe = 1.5
  p.yaw = Math.PI
  if (scroll != null) {
    p.scrolls[scroll]--
    from.scroll = scroll
  }
  events.push(event('travel', p, { ...from, name }))
}

function teleport(w, p, i, target, events, notice) {
  if (!p.scrolls[i]) return notice('notices.needScroll', { item: scrolls[i].name })
  if (i && p.combat > 0) return notice('notices.scrollCombat')
  if (i === 2 && interiorAt(p.x) >= 0) return notice('notices.scrollOutdoors')
  if (i === 2 && !w.enemies.some((e) => e.hunt === target && alive(e)))
    return notice('notices.bossInactive')
  const dest = i === 2 ? huntLanding(target) : WAYPOINTS[i === 0 ? 0 : target]
  if (dist(p, dest) < 2) return notice('notices.alreadyThere')
  const name = i === 2 ? hunts[target].place : dest.name
  relocate(w, p, dest, name, events, i)
  if (i === 2) p.yaw = Math.atan2(hunts[target].x - p.x, hunts[target].z - p.z)
}

function claimCastle(w, p, notice, events) {
  const i = interiorAt(p.x)
  if (!CASTLES[i] || dist(p, throne(i)) > 3.5) return notice('notices.claimThrone')
  if (w.war?.phase === 'siege' && w.war.castle === i) return notice('notices.siegeDecidesCrown')
  if (w.enemies.some((e) => e.castle === i && alive(e))) return notice('notices.defeatGuard')
  const clan = p.clan && Object.hasOwn(w.clans, p.clan) ? w.clans[p.clan] : null
  if (!clan && p.id !== 'me') return notice('notices.claimClan')
  if (w.crowns[i] && w.crowns[i].clan === p.clan) return notice('notices.claimOwn')
  if (w.crowns[i]?.clan) return notice('notices.challengeRuler')
  w.crowns[i] = {
    clan: p.clan,
    name: clan?.name || p.name,
    color: clan?.color || CASTLES[i].color,
    by: p.name,
  }
  events.push(event('claim', p, { castle: i, name: CASTLES[i].name }))
}

function buy(w, p, index, notice, events) {
  const village = villageAt(p)
  if (village < 0) return notice('notices.merchantNear')
  const item = STOCK[village][index]
  if (!item) return
  const { price, slot, tier, name } = item
  if (slot === 'potion' && p.potions >= 5) return notice('notices.potionBeltFull')
  if (slot !== 'potion' && p[slot + 's'].includes(tier)) return notice('notices.alreadyOwn')
  if (p.gold < price) return notice('notices.goldShort', { count: price - p.gold })
  if (grant(p, slot, tier, events)) {
    p.gold -= price
    // A previous personal drop for a newly purchased item has no remaining value.
    if (slot === 'weapon' || slot === 'armor') {
      w.drops = w.drops.filter((d) => d.owner !== p.id || d.slot !== slot || d.tier !== tier)
    }
    events.push(event('purchase', p, { name, value: price }))
  }
}

function interact(w, p, action, events) {
  if (!validAction(action)) return
  if (action.startsWith('duel:')) return duelAction(w, p, action, events, landing)
  if (dueling(p)) return
  if (action.startsWith('appearance:')) {
    Object.assign(p, appearanceChange(action))
    return
  }
  // Keep the English message for older clients and expedition callbacks.
  // Localized clients render stable keys without parsing player-facing text.
  const notice = (key, params = {}) => {
    if (!Object.hasOwn(notices, key)) return events.push(event('notice', p, { message: key }))
    const message = notices[key].replace(/\{(\w+)\}/g, (_, field) => params[field])
    return events.push(event('notice', p, { message, messageId: key, params }))
  }
  if (w.publicRealm && (action === 'restart' || action === 'continue'))
    return notice('notices.realmRenews')
  if (arenaZone(p.x) && (action.startsWith('scroll:') || action === 'exit'))
    return notice('notices.leaveFromMenu')
  if (action.startsWith('war:')) return warAction(w, p, action, events, notice)
  if (action === 'continue' && w.won) {
    w.won = false
    events.push(event('continue', p))
    return
  }
  if (action === 'restart' && (w.won || w.completed)) {
    if (w.war) return notice('notices.journeyWar')
    if (mages(w).some((q) => dueling(q))) return notice('notices.journeyDuels')
    w.cycle++
    w.won = false
    w.completed = false
    w.seals.fill(false)
    w.dungeons.fill(false)
    w.entered.fill(false)
    w.caveReturn.fill(0)
    w.vigil = null
    w.rifts.fill(null)
    w.broken = {}
    w.abyss.fill(null)
    Object.assign(w, createExpeditions(w))
    w.drops = []
    w.bolts = []
    w.enemies = []
    for (const player of Object.values(w.players)) {
      if (player.duel) endDuel(w, player, events, 'Challenge ended for a new journey.')
      delete player.arenaReturn
      Object.assign(player, spawnState(w, player))
      player.potions = Math.max(3, player.potions)
    }
    restoreHunts(w)
    populate(w)
    events.push(event('restart', p))
    return
  }
  if (isFighter(w, p) && (action === 'exit' || action.startsWith('scroll:') || action === 'revive'))
    return notice('notices.siegeStay')
  if (!alive(p)) {
    if (action === 'revive') {
      Object.assign(p, spawnState(w, p))
      events.push(event('revive', p))
    }
    return
  }
  const [verb, index, option] = action.split(':')
  const i = Number(index)
  const command = expeditionCommand(action)
  if (command) {
    if (w.won || isFighter(w, p)) return notice('notices.finishBattle')
    return command.handler(w, p, command.index, events, {
      spawn, relocate, notice, gainXP, stats, nonce: command.nonce,
    })
  }
  if (verb === 'rift' || verb === 'attune') {
    if (w.won || isFighter(w, p)) return notice('notices.finishBattle')
    if (verb === 'rift') return startRift(w, p, i, events, notice, option === 'ascend')
    if (p.combat > 0) return notice('notices.marksCombat')
    return setAttunement(p, i, events)
  }
  if (verb === 'vow' && !isFighter(w, p)) return vaultAction(w, p, i, events, spawn, gainXP, stats)
  if (verb === 'abyss' || verb === 'bind') {
    if (isFighter(w, p) || w.won) return notice('notices.finishBattle')
    return verb === 'abyss'
      ? enterFloor(w, p, i, events, spawn, relocate, notice)
      : seal(w, p, i, events, spawn, notice)
  }
  if (verb === 'hidden') {
    const passage = hiddenAt(p)
    if (!passage || p.combat > 0 || isFighter(w, p)) return
    return relocate(w, p, { x: passage.to.cx, z: passage.to.entryZ }, passage.to.name, events)
  }
  if (verb === 'cache') {
    if (!atTrove(p, i) || p.combat > 0) return
    p.caches |= 1 << i
    p.gold = Math.min(1e9, p.gold + 85)
    grant(p, 'scroll', i, events)
    const xp = questXP(p, 60, 3)
    gainXP(p, xp, events)
    events.push(
      event('quest', p, {
        name: troves[i].name,
        message:
          p.caches === 7
            ? 'The Hollow Road opens inside the Lantern Inn and Silk House.'
            : '+85 gold' + (xp ? ' · +' + xp + ' XP' : ''),
      }),
    )
    return
  }
  if (verb === 'supply') {
    if (!cartNear(w, p)) return notice('notices.wagonLeft')
    if (p.combat > 0) return notice('notices.tradeAfterCombat')
    const price = i ? 18 : 8
    if (p.gold < price) return notice('notices.lowGold')
    if (!grant(p, i ? 'scroll' : 'potion', i, events)) return notice('notices.packFull')
    p.gold -= price
    events.push(event('purchase', p, { name: i ? 'Scroll of Passage' : 'Healing potion', value: price }))
    return
  }
  if (isRite(action)) {
    if (isFighter(w, p) || w.won) return notice('notices.schoolUnavailable')
    if (action === 'ultimate') return signature(w, p, events, damage, notice)
    return train(p, action, stats, events, notice, atWaystone(p) && interiorAt(p.x) < 0)
  }
  if (verb === 'mastery') {
    if (p.level < milestones[i].level || p.mastery[i]) return
    const { maxHp, maxMp } = p
    p.mastery[i] = Number(option)
    recordCharacterChoice(events)
    stats(p)
    p.hp += p.maxHp - maxHp
    p.mp += p.maxMp - maxMp
    return
  }
  if (validPilgrimage(action)) {
    if (isFighter(w, p)) return
    if (verb === 'grotto') {
      if (gateAt(p) !== i) return notice('notices.caveEntrance')
      if (p.combat > 0) return notice('notices.enterAfterCombat')
      populateCave(w, i)
      return relocate(w, p, entrance(ROOMS.indexOf(CAVES[i])), CAVES[i].name, events)
    }
    return pilgrimage(w, p, action, events, gainXP, stats)
  }
  if (validStoryAction(action)) return storyAction(p, action, events, grant, gainXP)
  if (verb === 'door') {
    if (doorAt(p) !== i) return notice('notices.markedDoor')
    if (p.combat > 0) return notice('notices.buildingAfterCombat')
    return relocate(w, p, entrance(i + INTERIORS.length), BUILDINGS[i].name, events)
  }
  if (verb === 'quest') return questAction(p, i, events, grant)
  if (verb === 'rest') {
    if (!canRest(p) || Object.keys(w.players).length !== 1)
      return notice('notices.soloRest')
    const next = nextHunt(w)
    if (!next || next.i !== i) return notice('notices.huntChanged')
    advanceTime(w, untilHunt(w, i), events)
    w.bolts = []
    p.hp = p.maxHp
    p.mp = p.maxMp
    p.cd.fill(0)
    p.potionCd = 0
    return
  }
  if (verb === 'stock' || verb === 'upgrade') {
    if (villageAt(p) < 0) return notice('notices.visitMerchant')
    const result = rewardAction(p, action)
    if (result.message) return notice(result.message)
    const { maxHp, maxMp } = p
    stats(p)
    p.hp += p.maxHp - maxHp
    p.mp += p.maxMp - maxMp
    events.push(event(verb === 'stock' ? 'purchase' : 'upgrade', p, result))
    return
  }
  if (verb === 'scroll') return teleport(w, p, i, Number(option), events, notice)
  if (verb === 'travel') {
    if (!atWaystone(p)) return notice('notices.findWaystone')
    if (interiorAt(p.x) >= 0) return notice('notices.waystoneOutdoors')
    if (p.combat > 0) return notice('notices.travelOutOfCombat')
    return relocate(w, p, WAYPOINTS[i], WAYPOINTS[i].name, events)
  }
  if (verb === 'enter') {
    if (dist(p, INTERIORS[i]) > 4) return notice('notices.approachEntrance')
    if (w.war?.phase === 'siege' && w.war.castle === i)
      return notice('notices.siegeRally')
    populateInterior(w, i)
    return relocate(w, p, entrance(i), INTERIORS[i].name, events)
  }
  if (verb === 'exit') {
    const current = interiorAt(p.x)
    if (!atExit(w, p, current)) return notice('notices.exitAtEntrance')
    const room = ROOMS[current]
    relocate(w, p, room, room.town == null ? 'The Ashen Vale' : VILLAGES[room.town].name, events)
    if (room.town != null || CAVES.includes(room)) p.yaw = room.exitYaw ?? 0
    return
  }
  if (verb === 'claim') return claimCastle(w, p, notice, events)
  if (verb === 'buy') return buy(w, p, i, notice, events)
  if (verb === 'rune' || verb === 'hue' || verb === 'style') {
    p[verb + 's'][i] = Number(option)
    return
  }
  if (action === 'potion' && p.potions > 0 && p.potionCd === 0 && p.hp < p.maxHp) {
    const value = Math.min(Math.ceil(p.maxHp * 0.55), p.maxHp - p.hp)
    p.hp += value
    p.potions--
    p.potionCd = 5
    events.push(event('potion', p, { value }))
  }
  if (verb === 'weapon' || verb === 'armor') {
    if (p[verb + 's'].includes(i)) {
      p[verb] = i
      stats(p)
    }
  }
  if (verb === 'talent') {
    if (p.points > 0 && p.talents[i] < talentCap(p.level)) {
      const { maxHp, maxMp } = p
      p.talents[i]++
      recordCharacterChoice(events)
      stats(p)
      p.hp += p.maxHp - maxHp
      p.mp += p.maxMp - maxMp
    }
  }
}

function tickPlayer(w, p, input, dt, events, first, byAim) {
  if (p.duel || p.markUntil) tickDuel(w, p, events, w.time - dt)
  if (first && input.action && !p.gust) interact(w, p, input.action, events)
  if (endedThisStep(events, p)) return
  const fighter = isFighter(w, p)
  if (dueling(p) && p.duel.starts > w.time) return
  if (fighter) p.echo = null
  if (fighter || !alive(p) || p.weaveUntil <= w.time) p.weaveUntil = 0
  if (p.signatureCd || p.echo) pulseRite(w, p, dt, events, damage)
  if (fighter && (w.war.prep || w.war.paused || w.won)) return
  if (!alive(p)) {
    const allies = mages(w).filter((q) =>
      fighter ? isFighter(w, q) && q.clan === p.clan : !isFighter(w, q),
    )
    const ally = nearest(allies, p, 2.7, true)
    p.rescue = ally ? p.rescue + dt : 0
    if (p.rescue >= 2.5) {
      p.hp = Math.ceil(p.maxHp * 0.6)
      p.mp = p.maxMp
      p.hurt = 0
      p.safe = 1.5
      p.rescue = 0
      if (fighter) p.respawn = 0
      events.push(event('revive', p, { ally: ally.id }))
    }
    return
  }
  tickLeap(w, p, first && input.jump === true)
  p.safe = Math.max(0, p.safe - dt)
  p.combat = Math.max(0, p.combat - dt)
  p.hurt = Math.max(0, p.hurt - dt)
  if (p.frozen > 0) p.frozen = Math.max(0, p.frozen - dt)
  p.potionCd = Math.max(0, p.potionCd - dt)
  for (let i = 0; i < p.cd.length; i++) p.cd[i] = Math.max(0, p.cd[i] - dt)
  p.mp = Math.min(p.maxMp, p.mp + dt * p.mpRegen)
  if (!dueling(p) && p.hp !== p.maxHp) {
    const resting = expeditionRest(p) || Math.hypot(p.x, p.z) < 3 || villageAt(p) >= 0 || atRefuge(p)
    if (resting || !p.hurt) p.hp = Math.min(p.maxHp, p.hp + dt * (resting ? 12 : 2))
  }

  // A wind crossing keeps cooldowns running and owns motion until landing.
  if (p.gust) return advanceFlight(p, dt, events)
  advanceWalking(p, input, dt, w.time)
  const practice = dueling(p)
  // Both the cast and the first swept projectile segment begin at the
  // start of this substep. advanceTime has already moved w.time to its end.
  if (input.cast >= 0 && !w.won && !(practice && p.frozen)) cast(w, p, input, events, byAim, w.time - dt)
  if (practice) return
  if (!w.publicRealm) {
    const radius = first && input.action === 'pickup' ? 3.5 : 1.5
    for (let i = w.drops.length - 1; i >= 0; i--) {
      const d = w.drops[i]
      if (d.owner === p.id && dist(d, p) <= radius && grant(p, d.slot, d.tier, events)) w.drops.splice(i, 1)
    }
  }
  if (first) {
    questVisit(p, events)
    storyVisit(p, events)
  }
}

function release(w, e, players, events) {
  const aim = { x: e.tx, z: e.tz }
  const power =
    (BESTIARY[e.kind].power + 2 * (e.level - 1)) *
    ranks[e.rank ?? 0].power *
    (bloodMoon(w) && interiorAt(e.x) < 0 ? 1.2 : 1) *
    (e.wards?.[0] === false ? 0.7 : e.wing != null ? 0.8 : 1) *
    (e.rift == null ? 1 : e.riftBoss ? [0.35, 0.65, 0.9][e.rift] : [0.7, 0.5, 0.5][e.rift])
  if (e.radius > 0) {
    const shelter = expeditionBoss(e)?.shelter
    events.push(event('slam', e, { ...aim, radius: e.radius }))
    for (const p of players) {
      if (dist(p, aim) <= e.radius && !shelter?.(p) && (e.kind === 'warden' || (!airborne(w, p) && clearShot(e, p)))) damage(w, p, power, events)
    }
    return
  }
  if (e.kind === 'archer') {
    shoot(w, e, 'arrow', vector(e, aim), 12, 16, power)
    return
  }
  const expedition = expeditionBoss(e)
  if (expedition) return expedition.volley(w, e, power, shoot)
  if (e.riftBoss) return riftVolley(w, e, power, shoot)
  if (e.abyss != null) return floorVolley(w, e, power, shoot)
  if (e.vault != null) return vaultVolley(w, e, power, shoot)
  if (e.cave != null) {
    // Istriel sends rotating rings, Veyrath splits a pair of accelerating fans.
    const n = e.cave ? 5 : 12
    for (let i = 0; i < n; i++) {
      const angle = e.yaw + (e.cave ? (i - 2) * 0.29 : (i * 2 * Math.PI) / n + e.attacks * 0.19)
      const dir = { x: Math.sin(angle), z: Math.cos(angle) }
      shoot(w, e, 'shadow', dir, e.cave ? 10 : 7, 22, power * 0.55, e.cave ? 3 : 2)
      if (e.cave) shoot(w, e, 'shadow', dir, 6, 16, power * 0.4, 1)
    }
    return
  }
  if (e.wing != null) {
    // West sends a rotating wheel through the whole chapel. East instead
    // forks one volley at each visible mage, so spreading out matters.
    const sources =
      e.wing === 0
        ? [e.yaw + e.attacks * 0.19]
        : players
            .filter((p) => alive(p) && dist(p, e) <= 16 && clearShot(e, p))
            .slice(0, 4)
            .map((p) => Math.atan2(p.x - e.x, p.z - e.z))
    const rays = e.wing === 0 ? 14 : 3
    for (const yaw of sources) {
      for (let j = 0; j < rays; ++j) {
        const a = yaw + (e.wing === 0 ? (j * 2 * Math.PI) / rays : (j - 1) * 0.39)
        shoot(
          w,
          e,
          'shadow',
          { x: Math.sin(a), z: Math.cos(a) },
          e.wing ? 10 : 6,
          18,
          power * 0.64,
          e.wing ? 2 : 5,
        )
      }
    }
    return
  }
  // Alternate a telegraphed fissure with a fan of bolts. A wounded Warden
  // attacks faster and closes the gaps in the fan.
  const count = (e.hp < e.maxHp / 2 ? 3 : 2) + (e.dungeon === 1 || e.hunt === 2 ? 1 : 0)
  for (let n = -count; n <= count; n++) {
    const yaw = e.yaw + n * (e.hunt === 1 ? 0.46 : e.dungeon === 1 ? 0.34 : 0.26)
    shoot(
      w,
      e,
      'shadow',
      { x: Math.sin(yaw), z: Math.cos(yaw) },
      e.hunt === 2 ? 12 : e.dungeon === 0 || e.hunt === 1 ? 7 : 9,
      19,
      power * 0.7,
      e.hunt == null ? 0 : [2, 1, 3][e.hunt],
    )
  }
}

const knightSweep = { reach: 3.2, radius: 3.2, delay: 1.1 }

function tickEnemy(w, e, players, dt, events, nearby) {
  if (!alive(e) || w.won) return
  if (e.intro > 0) {
    e.intro = Math.max(0, e.intro - dt)
    return
  }
  if (e.frozen > 0) {
    e.frozen = Math.max(0, e.frozen - dt)
    return
  }
  const expedition = expeditionBoss(e)
  if (expedition) {
    if (expedition.paused(w)) return
    players = players.filter(expedition.contains)
    nearby = null
  }
  if (e.rift != null) {
    players = players.filter((p) => inRift(p, e.rift, w.rifts[e.rift]))
    nearby = null
  }
  const boss = e.kind === 'warden'
  const spec = BESTIARY[e.kind]
  if (e.windup > 0) {
    expedition?.sample?.(e, w)
    e.windup = Math.max(0, e.windup - dt)
    if (!e.windup) {
      release(w, e, players, events)
      e.cd = boss && e.hp < e.maxHp / 2 ? 0.6 : spec.cd
    }
    return
  }
  e.cd = Math.max(0, e.cd - dt)
  const reach = e.rift != null ? 2 * RIFT_RANGE : e.aggro ? 20 : boss ? 17 : e.site >= 0 ? 11 : 8.5
  const target = nearby ? nearby.closest(e, reach) : nearest(players, e, reach)
  if (
    !target ||
    (!e.aggro && (Math.hypot(target.x, target.z) <= 3 || villageAt(target) >= 0 || atRefuge(target))) ||
    (e.rift == null && dist(e.home, target) > 22)
  ) {
    e.aggro = false
    if (e.patrol) {
      const awake = nearby ? nearby.awake(e) : players.some((p) => (e.x - p.x) ** 2 + (e.z - p.z) ** 2 < 36 ** 2)
      if (!awake) return
    }
    const goal = e.patrol && w.time % 20 < 10 ? e.patrol : e.home
    if (dist(e, goal) > 0.12) {
      const dir = vector(e, goal)
      e.yaw = Math.atan2(dir.x, dir.z)
      const speed = e.patrol ? 1.65 : spec.speed
      move(e, dir.x * dt * speed, dir.z * dt * speed)
    }
    return
  }
  e.aggro = true
  const d = dist(e, target)
  const dir = vector(e, target)
  e.yaw = Math.atan2(dir.x, dir.z)
  const visible = clearShot(e, target)
  const tactical = fieldFighter(e)
  // Alternate a slow opening sweep with the close cut. Both lock their
  // target on the warning frame so walking, jumping and Nova still counter.
  const attack = tactical && e.kind === 'knight' && e.attacks % 2 === 0 ? knightSweep : spec
  if (e.cd === 0 && d <= attack.reach && visible) {
    e.attacks++
    const fan = boss && e.attacks % 2 === (expedition?.volleyFirst ? 1 : 0)
    expedition?.mark?.(e, fan ? target : null)
    e.windup = fan ? 0.65 : attack.delay
    e.radius = fan ? 0 : e.hunt === 0 ? 4.1 : attack.radius
    const aim = expedition?.aim?.(e, target) ?? target
    e.tx = aim.x
    e.tz = aim.z
    events.push(event('attack', e, { tx: e.tx, tz: e.tz, radius: e.radius, delay: e.windup }))
    return
  }
  // Keep the hunter at bow range, and leave the player room between attackers.
  const approach = boss ? 6 : spec.reach * 0.82
  const speed = !visible || d > approach ? spec.speed : e.kind === 'archer' && d < 5 ? -spec.speed * 0.7 : 0
  const stride = speed * ranks[e.rank ?? 0].speed
  let dx = dir.x * stride,
    dz = dir.z * stride
  if (tactical && visible) {
    // Vary the flank by post and reverse after a strike. Wraiths bank on
    // approach, archers sidestep only while reloading at comfortable range.
    const side = (((e.post ?? e.camp) >> 2) + e.attacks) % 2 ? 1 : -1
    if (e.kind === 'wraith' && d > 3 && d < 8.5) {
      dx = stride * (0.8 * dir.x - side * 0.6 * dir.z)
      dz = stride * (0.8 * dir.z + side * 0.6 * dir.x)
    } else if (e.kind === 'archer' && !speed && e.cd > 0) {
      dx = -side * dir.z * 1.6
      dz = side * dir.x * 1.6
    }
  }
  for (const other of w.enemies) {
    if (other === e || !alive(other) || Math.abs(e.x - other.x) > 1.4 || Math.abs(e.z - other.z) > 1.4)
      continue
    const gap = dist(other, e)
    if (gap > 0 && gap < 1.4) {
      const pull = ((1.4 - gap) * 3) / gap
      dx += (e.x - other.x) * pull
      dz += (e.z - other.z) * pull
    }
  }
  if (e.rift == null || dist({ x: e.x + dx * dt, z: e.z + dz * dt }, rifts[e.rift]) <= RIFT_RANGE - 0.5)
    move(e, dx * dt, dz * dt)
}

function tickBolt(w, b, dt, events, pass) {
  if (b.life <= 0) return false
  const { players, byBolt, byMage, riftWave } = pass
  const owner = w.players[b.owner]
  if (b.duel != null && (!dueling(owner) || owner.duel.id !== b.duel)) return false
  if (isFighter(w, owner) && w.war.paused) return true
  const delta = Math.min(b.life, dt)
  if (b.reflections) followReflection(b, delta)
  const next = { x: b.x + b.vx * delta, z: b.z + b.vz * delta }
  const blocked = !clearShot(b, next)
  let contact
  if (!blocked) {
    // At most a half-metre either side of the midpoint for ordinary shots.
    // Longer segments skip the narrow-phase candidate grid.
    const short = (next.x - b.x) ** 2 + (next.z - b.z) ** 2 <= 1
    const mid = short && (byBolt || byMage) ? { x: (next.x + b.x) / 2, z: (next.z + b.z) / 2 } : null
    let foes
    if (b.hostile) {
      foes = byMage && mid ? byMage(players, mid) : players
      if (b.rift != null) foes = foes.filter((p) => inRift(p, b.rift, w.rifts[b.rift]))
    } else {
      const candidates = byBolt && mid ? byBolt(w.enemies, mid) : w.enemies
      foes = riftWave || dueling(owner) || isFighter(w, owner) ? targets(w, owner, candidates) : candidates
    }
    const hit = sweepContact(foes, b, next.x, next.z, b.hostile ? 0.62 : 0.8, w.time - dt, delta)
    contact = hit?.actor
    // A direct catch extinguishes the projectile before its explosion.
    // A fireball aimed at the ground still bursts and deals splash damage.
    if (contact && b.parryable && parryBolt(contact, b, w.time - dt + hit.fraction * delta, events))
      return false
    b.x += (next.x - b.x) * (hit?.fraction ?? 1)
    b.z += (next.z - b.z) * (hit?.fraction ?? 1)
    if (!b.practice && !dueling(owner) && !sheltered(w, owner)) shatterBolt(w, b, events)
  }
  b.life = blocked ? 0 : b.life - delta
  if (!contact && b.life > 0) return true
  if (b.kind === 'fire') {
    const source = w.players[b.owner]
    if (source) blast(w, source, 'fire', b, 3.5, b.power, events, b.hue || 0, b.style || 0)
  } else if (contact && !b.practice && !practiceSpell(w, owner)) {
    const shatter = contact.frozen > 0 && b.kind === 'arcane'
    if (shatter) contact.frozen = 0
    damage(w, contact, b.power * (shatter ? 2 : 1), events, b.hostile ? null : w.players[b.owner])
  }
  return false
}

function renewRealm(w, previous, events) {
  const due = (w.renewal ??= { spire: 0, dungeons: DUNGEONS.map(() => 0) })
  if (Math.floor(previous / 90) !== Math.floor(w.time / 90)) populateCamps(w, true)
  if (due.spire && due.spire <= w.time) {
    due.spire = 0
    w.completed = false
    w.seals.fill(false)
    w.enemies = w.enemies.filter((e) => !e.spireGuard)
    populateSeals(w)
    events.push({ type: 'reborn', name: 'The Three Seals' })
  }
  for (let d = 0; d < DUNGEONS.length; d++) {
    if (!due.dungeons[d] || due.dungeons[d] > w.time) continue
    due.dungeons[d] = 0
    const i = CASTLES.length + d
    w.entered[i] = w.dungeons[d] = false
    w.enemies = w.enemies.filter((e) => e.dungeon !== d)
    w.bolts = w.bolts.filter((b) => interiorAt(b.x) !== i)
    populateInterior(w, i)
    for (const p of Object.values(w.players)) {
      if (interiorAt(p.x) === i) p.safe = Math.max(5, p.safe)
    }
    events.push({ type: 'reborn', name: DUNGEONS[d].name })
  }
}

export function advanceTime(w, delta, events = [], combatStep = false) {
  const day = worldDay(w)
  const previous = w.time
  w.time += delta
  if (Math.floor(previous) !== Math.floor(w.time)) repairBreakables(w)
  if (!combatStep) skipRiftTime(w, delta)
  if (w.won) return
  if (w.publicRealm) renewRealm(w, previous, events)
  vigil(w, spawnBase, events)
  for (const i of [0, 1]) {
    if (!w.caveReturn[i] || w.caveReturn[i] > w.time) continue
    w.caveReturn[i] = 0
    w.enemies = w.enemies.filter((e) => e.cave !== i)
    w.bolts = w.bolts.filter((b) => caveAt(b.x) !== i)
    const here = Object.values(w.players).filter((p) => caveAt(p.x) === i)
    if (here.length) {
      populateCave(w, i)
      for (const p of here) {
        p.safe = Math.max(5, p.safe)
        events.push(event('quest', p, { name: CAVES[i].name, message: 'The guardian stirs again.' }))
      }
    }
  }
  if (worldDay(w) !== day) populateOutskirts(w, true)
  advanceHunts(w, spawn, events)
}

export function nextHunt(w) {
  return hunts
    .map((h, i) => ({ ...h, i, ...schedule(w, i) }))
    .filter((h) => !h.active)
    .sort((a, b) => a.seconds - b.seconds)[0]
}

export function canRest(p) {
  return p.id === 'me' && Math.hypot(p.x, p.z) <= 3 && p.combat === 0 && alive(p)
}

// The public realm owns one drop list. Scan it once, in reverse award
// order, instead of checking every other mage's loot on every movement.
function collectDrops(w, inputs, first, events) {
  for (let j = w.drops.length - 1; j >= 0; j--) {
    const d = w.drops[j]
    const owner = w.players[d.owner]
    if (!owner || owner.gust || !alive(owner) || dueling(owner) || isFighter(w, owner)) continue
    const radius = first && inputs[owner.id]?.action === 'pickup' ? 3.5 : 1.5
    if (Math.abs(d.x - owner.x) > radius || Math.abs(d.z - owner.z) > radius) continue
    if (dist(d, owner) <= radius && grant(owner, d.slot, d.tier, events)) w.drops.splice(j, 1)
  }
}

// Optional local rehearsal markers contain no simulation objects or clock
// reads. Keep every marker outside the actor and projectile loops.
export function step(w, inputs = {}, dt = 1 / 60, phase) {
  const events = []
  if (!Number.isFinite(dt) || dt <= 0) return events
  const players = Object.values(w.players)
  if (!players.length) return events
  liveMages.set(w, players)
  // At most .87 units per projectile step, even with a slow client.
  const ticks = Math.ceil(Math.min(dt, 1) * 30)
  const delta = Math.min(dt, 1) / ticks
  for (let i = 0; i < ticks; i++) {
    advanceTime(w, delta, events, true)
    phase?.('worldMs')
    // Mages aim before enemies move. After that pass, reuse the final
    // mage positions for both enemy decisions and hostile projectiles.
    const byAim = players.length > 64 ? stationaryTargets(w.enemies, aimRange) : null
    for (const p of players) tickPlayer(w, p, inputs[p.id] || {}, delta, events, i === 0, byAim)
    phase?.('playersMs')
    if (w.publicRealm) collectDrops(w, inputs, i === 0, events)
    phase?.('dropsMs')
    // Exclude sheltered beginners from both threat and projectile searches.
    // Nearby veterans remain targetable, even if a beginner is closer.
    const exposed = w.publicRealm ? players.filter((p) => !sheltered(w, p)) : players
    const nearby = exposed.length > 64 ? mageNeighborhood(exposed) : null
    for (const e of w.enemies) tickEnemy(w, e, exposed, delta, events, nearby)
    phase?.('enemiesMs')
    // Enemy positions are now final. Use a much smaller contact radius.
    if (w.bolts.length) {
      const pass = {
        players: exposed,
        byMage: nearby ? stationaryTargets(exposed, 1.35) : null,
        byBolt: w.bolts.length > 64 ? stationaryTargets(w.enemies, 1.35) : null,
        riftWave: w.rifts.some((s) => s?.phase === 'wave'),
      }
      const shots = w.bolts
      const survivors = shots.filter((b) => !w.won && tickBolt(w, b, delta, events, pass))
      // A late hit can end a duel and cancel shots already kept by filter().
      w.bolts = shots === w.bolts
        ? survivors
        : survivors.filter((b) => b.duel == null || w.players[b.owner]?.duel?.id === b.duel)
    }
    phase?.('projectilesMs')
    w.enemies = w.enemies.filter(alive)
    tickRifts(w, players, events, spawnBase, damage, gainXP)
    tickExpeditions(w, players, delta, events, damage, spawn)
    tickWar(w, delta, events)
    phase?.('encountersMs')
  }
  liveMages.delete(w)
  return events
}

// A checkpoint preserves active projectiles, attack timers and drops so that
// loading in the middle of a fight resumes the same encounter.
function saveProjection(world, hostileOnly) {
  world.bolts = world.bolts.filter(b => b.duel == null && (!hostileOnly || b.hostile))
  return { version: 2, world }
}

export function saveWorld(w) {
  const world = structuredClone(w)
  for (const p of Object.values(w.players)) {
    if (p.duel) world.players[p.id] = structuredClone(persistArena(p))
  }
  return saveProjection(world, false)
}

// For immediate encoding only. A host keeps characters in its roster and
// drops player shots on departure. Nested encounter data is still live.
export function roomSaveView(w) {
  return saveProjection({ ...w, players: {}, drops: w.drops.slice() }, true)
}

const position = (a) => Number.isFinite(a?.x) && Number.isFinite(a?.z)
export function validDrop(d) {
  return (
    position(d) &&
    ['potion', 'armor', 'weapon', 'scroll'].includes(d.slot) &&
    Number.isInteger(d.tier) &&
    d.tier >= 0 &&
    d.tier < (d.slot === 'scroll' ? scrolls.length : WEAPONS.length)
  )
}
const numbers = (a, keys) => keys.every((k) => Number.isFinite(a?.[k]))
const flags = (list, size) =>
  Array.isArray(list) && list.length === size && list.every((v) => typeof v === 'boolean')

export function resumeHero(w, id, player) {
  if (
    !position(player) ||
    typeof player.name !== 'string' ||
    !numbers(player, ['hp', 'mp', 'yaw', 'safe', 'hurt', 'potionCd']) ||
    !Array.isArray(player.cd) ||
    player.cd.length !== SPELLS.length ||
    !player.cd.every(Number.isFinite)
  )
    return null

  // Rebuild derived stats and inventory from a validated profile. A server
  // assigns clan membership from its roster after the hero is restored.
  const hero = join(w, id, player.name, player)
  Object.assign(hero, openSpot(player.x, player.z))
  // An abandoned siege can restore an unopened hall while its fighters are
  // offline. Return them to the gate so the garrison cannot be bypassed.
  const hall = interiorAt(hero.x)
  const reserved = w.war?.phase === 'siege' && w.war.castle === hall && !isFighter(w, hero)
  if (CASTLES[hall] && (!w.entered[hall] || reserved))
    Object.assign(hero, openSpot(CASTLES[hall].x, CASTLES[hall].z))
  const cave = caveAt(hero.x)
  const floor = floorAt(hero.x)
  if (floor && !w.abyss[floor.i]) {
    const gate = DUNGEONS[Number(floor.fire)]
    Object.assign(hero, openSpot(gate.x, gate.z))
  }
  if (cave >= 0) populateCave(w, cave)
  hero.hp = clamp(player.hp, 0, hero.maxHp)
  hero.mp = clamp(player.mp, 0, hero.maxMp)
  for (const key of ['yaw', 'safe', 'hurt', 'potionCd', 'combat', 'rescue']) {
    if (Number.isFinite(player[key])) hero[key] = player[key]
  }
  hero.cd = [...player.cd]
  if (hero.school && Number.isFinite(player.signatureCd))
    hero.signatureCd = clamp(player.signatureCd, 0, signatureTime)
  const q = player.echo
  if (
    hero.signatureCd > 0 &&
    ['fire', 'death'].includes(hero.school) &&
    Number.isInteger(q?.remaining) &&
    q.remaining >= 1 &&
    q.remaining <= 9 &&
    Number.isFinite(q.timer)
  )
    hero.echo = { remaining: q.remaining, timer: clamp(q.timer, 0, 1.3) }
  if (w.rifts.some((state) => state?.run && state.run === player.riftRun)) hero.riftRun = player.riftRun
  if (player.id === id && player.vigilRun && player.vigilRun === defenseRun(w)) hero.vigilRun = player.vigilRun
  resumeExpeditions(w, hero, player)
  resumeSiege(w, hero, player)
  recoverArena(w, hero, player)
  return hero
}

// Before summons carried their own flag, cave and vault adds alone kept
// their stock name. Dungeon, hunt and Spire adds used base level five.
function legacyReinforcement(w, e) {
  if (e.kind === 'warden' || e.name !== BESTIARY[e.kind].name) return false
  if (e.vault != null || e.cave != null) return true
  return e.level === 5 + 4 * w.cycle && e.site < 0 && e.camp == null && !e.patrol &&
    e.rift == null && e.abyss == null && e.castle == null && !e.raid
}

export function loadWorld(snapshot, { party = false } = {}) {
  if (![1, 2].includes(snapshot?.version)) return null
  const w = upgradeMap(snapshot.world, INTERIORS)
  if (
    !w?.players ||
    (w.publicRealm != null && typeof w.publicRealm !== 'boolean') ||
    (w.renewal != null &&
      (!Number.isFinite(w.renewal.spire) ||
        w.renewal.spire < 0 ||
        !Array.isArray(w.renewal.dungeons) ||
        w.renewal.dungeons.length !== DUNGEONS.length ||
        !w.renewal.dungeons.every((due) => Number.isFinite(due) && due >= 0))) ||
    Object.keys(w.players).length !== (party ? 0 : 1) ||
    (!party && w.players.me?.id !== 'me') ||
    !numbers(w, ['time', 'cycle', 'serial']) ||
    (w.vigil != null &&
      (!['moon', 'road'].includes(w.vigil.type) ||
        !Number.isInteger(w.vigil.day) ||
        !['active', 'won'].includes(w.vigil.outcome) ||
        typeof w.vigil.name !== 'string' ||
        (w.vigil.returnAt != null && !Number.isFinite(w.vigil.returnAt)))) ||
    typeof w.won !== 'boolean' ||
    !flags(w.seals, 3) ||
    (w.caveReturn != null &&
      (!Array.isArray(w.caveReturn) ||
        w.caveReturn.length !== 2 ||
        !w.caveReturn.every((t) => Number.isFinite(t) && t >= 0))) ||
    !Array.isArray(w.enemies) ||
    !Array.isArray(w.bolts) ||
    !Array.isArray(w.drops) ||
    !w.enemies.every(
      (e) =>
        position(e) &&
        position(e.home) &&
        (!e.patrol || position(e.patrol)) &&
        Object.hasOwn(BESTIARY, e.kind) &&
        (e.hunt == null || (e.kind === 'warden' && Number.isInteger(e.hunt) && hunts[e.hunt])) &&
        (e.reinforcement == null || typeof e.reinforcement === 'boolean') &&
        (e.rank == null || (Number.isInteger(e.rank) && ranks[e.rank])) &&
        (e.vault == null || (Number.isInteger(e.vault) && vaults[e.vault]?.room === interiorAt(e.x))) &&
        (e.cave == null || ([0, 1].includes(e.cave) && caveAt(e.x) === e.cave)) &&
        (e.dungeon == null || (Number.isInteger(e.dungeon) && DUNGEONS[e.dungeon])) &&
        (e.wing == null || (e.kind === 'warden' && e.dungeon != null && [0, 1].includes(e.wing))) &&
        (e.wards == null ||
          (e.kind === 'warden' && e.dungeon != null && e.wing == null && flags(e.wards, 2))) &&
        numbers(e, ['level', 'yaw', 'hp', 'maxHp', 'cd', 'frozen', 'windup', 'tx', 'tz', 'attacks', 'site']),
    ) ||
    !w.bolts.every((b) => position(b) && numbers(b, ['vx', 'vz', 'life', 'power'])) ||
    !validRifts(w) ||
    !validAbyss(w) ||
    !validExpeditions(w) ||
    !w.drops.every(validDrop)
  )
    return null
  if (
    snapshot.version === 2 &&
    (typeof w.completed !== 'boolean' ||
      !flags(w.entered, INTERIORS.length) ||
      !flags(w.dungeons, DUNGEONS.length) ||
      !w.clans ||
      typeof w.clans !== 'object' ||
      Array.isArray(w.clans) ||
      !validWarSave(w) ||
      !Array.isArray(w.crowns) ||
      w.crowns.length !== CASTLES.length ||
      !w.crowns.every((c) => c === null || (typeof c.name === 'string' && typeof c.color === 'string')))
  )
    return null

  const restored = structuredClone(w)
  restored.war ??= null
  restored.broken = restoreBreakables(w)
  restored.rifts ??= rifts.map(() => null)
  restored.abyss ??= floors.map(() => null)
  restoreExpeditions(restored, party)
  restored.players = Object.create(null)
  if (!Number.isInteger(restored.lootSeed) || restored.lootSeed < 0 || restored.lootSeed > 4294967295)
    restored.lootSeed = Math.floor(Math.random() * 4294967296)
  if (
    !Array.isArray(restored.huntDays) ||
    restored.huntDays.length !== hunts.length ||
    !restored.huntDays.every((d) => Number.isSafeInteger(d) && d >= 0)
  )
    restoreHunts(restored)
  if (snapshot.version === 1) {
    // Migrate in place without refilling cleared encounters. Existing projectile,
    // monster and drop IDs survive, and new IDs start after the previous serial.
    Object.assign(restored, expansionState(w))
    populateOutskirts(restored)
  }
  restored.caveReturn ??= [0, 0]
  if (!restored.highlands) {
    // Migrate 0.5 saves once, including deserted patrols, without reviving
    // any fallen enemies or disturbing their dawn respawn timers.
    populateOutskirts(restored, false, originalRouteCount)
    restored.highlands = true
  }
  if (!restored.expanse) {
    if (w.highlands) populateOutskirts(restored, false, frontierStart)
    restored.expanse = true
  }
  // A 0.4 save can already contain an awakened dungeon lord in the old
  // crossroads. Preserve its HP, summons and in-flight spells. Only an
  // untouched lord moves immediately to the new northern chamber.
  for (const boss of restored.enemies.filter(
    (e) => e.kind === 'warden' && e.dungeon != null && e.wing == null && !e.wards,
  )) {
    if (!boss.aggro && !boss.windup && boss.hp === boss.maxHp) {
      boss.home = bossPoint(boss.dungeon)
      Object.assign(boss, boss.home)
    }
    populateWings(restored, boss)
  }
  if (!party && !resumeHero(restored, 'me', w.players.me)) return null
  // Earlier campaigns have unnumbered patrol routes. Reserve the nearest
  // original post so they don't double up on the first new day.
  for (const e of restored.enemies) {
    rankEnemy(e)
    if (e.reinforcement == null && legacyReinforcement(restored, e)) e.reinforcement = true
    fieldHealth(e)
    if (e.patrol && e.post == null) e.post = postIndex(e)
    Object.assign(e, openSpot(e.x, e.z))
    e.home = openSpot(e.home.x, e.home.z)
    if (e.patrol) e.patrol = openSpot(e.patrol.x, e.patrol.z)
  }
  for (const d of restored.drops) Object.assign(d, openSpot(d.x, d.z))
  return restored
}
