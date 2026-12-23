import questText from '../i18n/en/quests.json' with { type: 'json' }
// City stories use independent, per-mage progress. The server and solo game
// derive every interaction from the same world coordinates and quest state.
import { BUILDINGS } from './houses.js'
import { VILLAGES, WILDS, regionAt, wingPoint, interiorAt } from './places.js'
import { scrolls } from '../core/rewards.js'
import { questXP } from '../core/ascent.js'

export const speakers = [
  ['Sister Elian', 'sister', questText['quest.tales.keeperOfTheVigil'], -2.2, 10],
  ['Soren', 'astronomer', questText['quest.tales.courtAstronomer'], -2.5, 6],
  ['Calder', 'innkeeper', questText['quest.tales.keeperOfTheLantern'], -2.2, -1],
  ['Iona', 'chronicler', questText['quest.tales.archivistOfTheMissing'], -2.2, -1],
  ['Linnet', 'weaver', questText['quest.tales.masterOfTheLooms'], -2.2, -1],
  ['Bram', 'armorer', questText['quest.tales.brassFounder'], -2.2, -1],
].map(([name, kind, role, dx, z], building) => {
  const b = BUILDINGS[building]
  return { name, kind, role, x: b.cx + dx, z, building, color: b.color, town: VILLAGES[b.town].name }
})

export const storyProps = [
  [
    [questText['quest.tales.westShrine'], questText['quest.tales.light'], -16, -4],
    [questText['quest.tales.eastShrine'], questText['quest.tales.light'], 16, -4],
    [questText['quest.tales.highAltar'], questText['quest.tales.light'], 0, -14],
  ],
  [
    [questText['quest.tales.starChart'], questText['quest.tales.read'], -10, 0],
    [questText['quest.tales.prism'], questText['quest.tales.align'], 10, 0],
    [questText['quest.tales.telescope'], questText['quest.tales.focus'], 0, -10],
  ],
].flatMap((set, building) =>
  set.map(([name, verb, dx, z], index) => ({
    name,
    verb,
    building,
    index,
    x: BUILDINGS[building].cx + dx,
    z,
  })),
)

const rubbings = [questText['quest.tales.westWard'], questText['quest.tales.eastWard']].map((name, side) => ({ name, ...wingPoint(1, side) }))

export const stories = [
  {
    name: 'A Light for the Lost',
    opening:
      questText['quest.tales.iPromisedACandleForEvery'],
    waiting: questText['quest.tales.theWaxIsColdWarmIt'],
    ready: questText['quest.tales.forAMomentIThoughtI'],
    end: questText['quest.tales.theRiverHasCarriedThoseLights'],
    task: questText['quest.tales.lightACandleAtBothSide'],
    targets: storyProps.filter((o) => o.building === 0).map((o) => o.name),
    clues: [
      questText['quest.tales.aLittleBoatTakesShapeIn'],
      questText['quest.tales.youHearOarsInTheDark'],
      questText['quest.tales.theStoneFillsWithReflectedLight'],
    ],
    topic: questText['quest.tales.whoWasSaintOrra'],
    answer:
      questText['quest.tales.ourFerrymanWhenTheBridgeFell'],
    gold: 38,
    xp: 30,
    level: 1,
    slot: 'potion',
    tier: 0,
  },
  {
    name: 'The Uncounted Star',
    opening:
      questText['quest.tales.iDrewEveryLightInThis'],
    waiting: questText['quest.tales.chartPrismTelescopeTheOrderMatters'],
    ready: questText['quest.tales.aRowOfWarmWindowsIn'],
    end: questText['quest.tales.iHaveMarkedThatTownOn'],
    task: questText['quest.tales.studyTheChartToTheWest'],
    targets: storyProps.filter((o) => o.building === 1).map((o) => o.name),
    ordered: true,
    clues: [
      questText['quest.tales.theChartPointsToTheEastern'],
      questText['quest.tales.aThreadOfBlueReachesThe'],
      questText['quest.tales.youSeeWindowsLitAgainstThe'],
    ],
    topic: questText['quest.tales.whyLeaveABlankInThe'],
    answer:
      questText['quest.tales.thatWasMyMothersRuleIf'],
    gold: 44,
    xp: 36,
    level: 1,
    slot: 'scroll',
    tier: 1,
  },
  {
    name: 'A Place at the Table',
    opening:
      questText['quest.tales.mySisterLinnetWontSetFoot'],
    waiting:
      questText['quest.tales.youllFindHerAtTheSilk'],
    ready: questText['quest.tales.sheSentBackANapkinAnd'],
    end: questText['quest.tales.twoBowlsThenIHadBetter'],
    task: questText['quest.tales.giveLinnetTheRecipeAtThe'],
    targets: ['Linnet · The Silk House'],
    deliveries: [
      {
        to: 4,
        button: questText['quest.tales.giveCaldersRecipe'],
        reply: questText['quest.tales.heKeptThePageAllThis'],
      },
    ],
    topic: questText['quest.tales.whatsInTheSoup'],
    answer:
      questText['quest.tales.barleyMushroomsAndTheHeelOf'],
    gold: 58,
    xp: 42,
    level: 3,
    slot: 'scroll',
    tier: 0,
  },
  {
    name: 'The Names in the Bark',
    opening:
      questText['quest.tales.theHollowpinePatrolsNailTheirWarrants'],
    waiting:
      questText['quest.tales.lookWestAmongThePinesThe'],
    ready: questText['quest.tales.giveThemHereALittleWax'],
    end: questText['quest.tales.iMadeAPardonForEvery'],
    task: questText['quest.tales.defeatAThornGuardAndA'],
    targets: ['Thorn Guard', 'Briar Hunter'],
    gold: 108,
    xp: 100,
    level: 7,
    slot: 'scroll',
    tier: 2,
    topic: questText['quest.tales.whoTaughtYouToCopySeals'],
    answer:
      questText['quest.tales.theSameManWhoTaughtMe'],
  },
  {
    name: 'A Hem of Silver',
    opening:
      questText['quest.tales.thisShroudBearsTheNamesOf'],
    waiting:
      questText['quest.tales.elianKeptTheFerryLedgerIona'],
    ready: questText['quest.tales.orraValeAndJoryReedTwo'],
    end: questText['quest.tales.thereNoOneWillHaveTo'],
    task: questText['quest.tales.askSisterElianAndIonaIn'],
    targets: ['Sister Elian · Cathedral', 'Iona · Scriptorium'],
    deliveries: [
      {
        to: 0,
        button: questText['quest.tales.askAboutTheFerryLedger'],
        reply: questText['quest.tales.theLastEntryReadsOrraVale'],
      },
      {
        to: 3,
        button: questText['quest.tales.askAboutTheApprentices'],
        reply: questText['quest.tales.joryReedHeWasTheOnly'],
      },
    ],
    topic: questText['quest.tales.howDoYouMakeSilverThread'],
    answer:
      questText['quest.tales.iBeatACoinUntilIt'],
    gold: 84,
    xp: 68,
    level: 4,
    slot: 'scroll',
    tier: 1,
  },
  {
    name: 'The Founders’ Marks',
    opening:
      questText['quest.tales.myFatherCastBothWardRings'],
    waiting: questText['quest.tales.useTheCharcoalOnTheScored'],
    ready: questText['quest.tales.thoseTwoPatternsFitTogetherPerfectly'],
    end: questText['quest.tales.fatherLeftAWayToOpen'],
    task: questText['quest.tales.standInEachOfEmbervaultsTwo'],
    targets: rubbings.map((o) => o.name),
    topic: questText['quest.tales.whyDidYourFatherHideA'],
    answer:
      questText['quest.tales.theFoundryKeptAJackdawShe'],
    gold: 132,
    xp: 116,
    level: 8,
    slot: 'scroll',
    tier: 2,
  },
]

// 0 = unopened, -1 = claimed, otherwise one plus the objective bitset.
// Preserve the old oaths by keeping these six slots separate from p.quests.
export function restoreStories(saved) {
  return stories.map((q, i) => {
    const value = Array.isArray(saved) ? saved[i] : 0
    if (!Number.isInteger(value) || value < -1 || value > 1 << q.targets.length) return 0
    // Ordered objectives may only have a contiguous prefix of completed steps.
    if (q.ordered && value > 0 && value & (value - 1)) return 0
    return value
  })
}

export function storyMask(p, i) {
  const v = p?.stories?.[i] ?? 0
  return v === -1 ? (1 << stories[i].targets.length) - 1 : Math.max(0, v - 1)
}

export function storyProgress(p, i) {
  const value = p.stories?.[i] ?? 0
  const mask = storyMask(p, i)
  const marks = stories[i].targets.map((_, j) => Boolean(mask & (1 << j)))
  const total = marks.length,
    count = marks.filter(Boolean).length
  return { taken: value > 0, paid: value === -1, ready: value > 0 && count === total, marks, count, total }
}

const near = (p, n, range) => Math.hypot(n.x - p.x, n.z - p.z) <= range
export const speakerAt = (p) => speakers.findIndex((n) => near(p, n, 3.4))
export function speakerLabel(p, i) {
  const { ready, paid, taken } = storyProgress(p, i)
  const status = ready
    ? questText['quest.tales.reward']
    : deliveriesFor(p, i).some((d) => !d.given)
      ? questText['quest.tales.delivery']
      : paid
        ? speakers[i].role
        : taken
          ? questText['quest.tales.talk']
          : questText['quest.tales.quest']
  return speakers[i].name + ' · ' + status
}

export function deliveriesFor(p, speaker) {
  return stories.flatMap((story, i) =>
    (story.deliveries || []).flatMap((delivery, j) => {
      if (delivery.to !== speaker || !(p.stories?.[i] > 0)) return []
      return [{ ...delivery, story: i, given: Boolean(storyMask(p, i) & (1 << j)) }]
    }),
  )
}

// On-screen directions and the map use the same positions as interaction.
export function storyTargets(p, i) {
  const { taken, paid, ready, marks } = storyProgress(p, i)
  if (paid) return []
  if (!taken || ready) return [speakers[i]]
  const { deliveries, ordered } = stories[i]
  if (deliveries) return deliveries.flatMap((d, j) => (marks[j] ? [] : [speakers[d.to]]))
  if (i === 3) return [WILDS[1]]
  if (i === 5) return rubbings.filter((_, j) => !marks[j])
  const objects = storyProps.filter((o) => o.building === i && !marks[o.index])
  return ordered ? objects.slice(0, 1) : objects
}

export function storyInteraction(p) {
  const i = speakerAt(p)
  if (i >= 0) return ['dialogue', questText['quest.tales.talkTo'] + speakers[i].name]
  const prop = storyProps.find(
    (o) => p.stories?.[o.building] > 0 && !(storyMask(p, o.building) & (1 << o.index)) && near(p, o, 3.5),
  )
  if (prop) return [`study:${prop.building}:${prop.index}`, prop.verb + ' the ' + prop.name.toLowerCase()]
  return null
}

function hint(p, i) {
  const { ready, marks, count, total } = storyProgress(p, i)
  if (ready) return questText['quest.tales.returnTo'] + speakers[i].name
  // When either handover can come first, point to the resident in this room.
  const room = interiorAt(p.x)
  const here = stories[i].deliveries?.findIndex((d, j) => !marks[j] && interiorAt(speakers[d.to].x) === room)
  const j = here >= 0 ? here : marks.indexOf(false)
  const target = stories[i].targets[j]
  const label = i === 3 ? target + ' · Hollowpine' : i === 5 ? target + ' · Embervault' : target
  return `${label} · ${count} / ${total}`
}

export function activeStory(p) {
  const active = []
  for (let i = 0; i < stories.length; i++) if (p.stories?.[i] > 0) active.push(i)
  if (!active.length) return null
  const speaker = speakerAt(p)
  const delivery = speaker >= 0 ? deliveriesFor(p, speaker).find((d) => !d.given) : null
  const room = interiorAt(p.x)
  const local = active.find((i) =>
    storyTargets(p, i).some((n) => (room >= 0 ? interiorAt(n.x) === room : near(p, n, 40))),
  )
  const i =
    delivery?.story ??
    local ??
    (active.includes(speaker) ? speaker : (active.find((i) => storyProgress(p, i).ready) ?? active[0]))
  return [stories[i].name, hint(p, i)]
}

function report(p, i, events, message, type = 'quest') {
  events.push({ type, id: p.id, x: p.x, z: p.z, name: stories[i].name, message })
}

function mark(p, i, j, events) {
  if (!(p.stories[i] > 0) || j < 0 || j >= stories[i].targets.length) return
  const { marks, count } = storyProgress(p, i)
  if (marks[j]) return
  const q = stories[i]
  if (q.ordered && count !== j) return report(p, i, events, questText['quest.tales.nextStop'] + q.targets[count], 'notice')
  p.stories[i] += 1 << j
  const clue = q.clues?.[j]
  report(p, i, events, (clue ? clue + '  ' : '') + hint(p, i))
}

export const validStoryAction = (action) =>
  typeof action === 'string' && /^(story:[0-5]|study:[01]:[0-2]|deliver:[24])$/.test(action)

export function storyAction(p, action, events, grant, gainXP) {
  if (!validStoryAction(action) || p.hp <= 0) return
  const [verb, id, step] = action.split(':')
  const i = Number(id),
    q = stories[i]
  const say = (message) => report(p, i, events, message, 'notice')
  const who = speakerAt(p)
  if (verb === 'study') {
    const prop = storyProps.find((o) => o.building === i && o.index === Number(step))
    if (!near(p, prop, 3.5)) return say(questText['quest.tales.moveCloserToThe'] + prop.name.toLowerCase() + '.')
    return mark(p, i, prop.index, events)
  }
  if (verb === 'deliver') {
    const j = q.deliveries.findIndex((d) => d.to === who)
    if (j < 0) return say(questText['quest.tales.speakToThePersonListedIn'])
    return mark(p, i, j, events)
  }
  const n = speakers[i]
  if (who !== i) return say('Speak with ' + n.name + ' in ' + n.town + '.')
  const { paid, taken, ready } = storyProgress(p, i)
  if (paid) return say(questText['quest.tales.youveAlreadyReceivedThisReward'])
  if (!taken) {
    p.stories[i] = 1
    return report(p, i, events, hint(p, i))
  }
  if (!ready) return say(hint(p, i))
  p.stories[i] = -1
  const space = grant(p, q.slot, q.tier, events)
  const name = q.slot === 'potion' ? 'Healing Potion' : scrolls[q.tier].name
  const gold = q.gold + (space ? 0 : 20)
  p.gold = Math.min(1e9, p.gold + gold)
  const earned = questXP(p, q.xp, q.level)
  if (earned) gainXP(p, earned, events)
  const experience = earned ? ` · +${earned} XP` : ''
  report(p, i, events, `${space ? name : questText['quest.tales.fullStackExtraGold']} · +${gold} gold${experience}`)
}

export function storyKill(p, e, events) {
  if (p.hp <= 0 || !(p.stories[3] > 0)) return
  const source = e.home || e
  if (regionAt(source.x, source.z) !== WILDS[1].name) return
  mark(p, 3, ['knight', 'archer'].indexOf(e.kind), events)
}

export function storyVisit(p, events) {
  if (p.hp <= 0 || !(p.stories[5] > 0)) return
  const j = rubbings.findIndex((o) => near(p, o, 4))
  if (j >= 0) mark(p, 5, j, events)
}
