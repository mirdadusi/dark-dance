import { atSkallvik } from '../lethra/lethra.js'
import { beacons, northZone, northRegion } from './norrveil-plan.js'
import { ridge, atRidge, nearBeacon, northAction, GLYPHS, starSafe } from './norrveil.js'
import { encounter, inChoir } from './norrveil-encounters.js'
import { travelCard, travelBook, routeList } from '../expedition-book.js'

const station = (p) => beacons.findIndex((_, i) => nearBeacon(p, i))
const chapters = ['Where the Stars Fell', 'The Last Chord', 'A Sky Restored']
const chapterFor = (q) => (q < 3 ? 0 : q === 3 ? 1 : 2)
const laneName = ['west', 'middle', 'east']
export function iceButton(p, free) {
  return travelCard(p, free, atRidge(p), {
    dock: ridge,
    command: 'ice:0',
    style: 'north',
    destination: 'Norrveil',
    crossing: 'Icebreaker to Hushwater',
    levels: '21–25',
  })
}
export function northPrompt(w, p) {
  if (atSkallvik(p)) return ['skiff:0', 'Board the ice skiff to Lethra']
  if (atRidge(p)) return ['ice:0', 'Board the icebreaker to Norrveil']
  const i = station(p)
  if (i < 0) return
  if (i === 1 || i === 3) return ['starbook', 'Talk to ' + beacons[i].name]
  const text = northAction(w, p, i)
  if (text) return [i ? 'north:' + i : 'ice:1', text]
  if ((i === 9 && w.norrveil.abbey.fighting) || (i === 15 && w.norrveil.meridian.fighting)) return
  if ([2, 4, 9, 10, 15].includes(i)) return ['starbook', 'Consult the star chart']
}
function bossTask(p, zone, fight) {
  const i = zone === 1 ? 9 : 15
  const name = zone === 1 ? 'The Hollow Cantor' : 'Hadrun, Eater of Stars'
  if (!inChoir(p, zone)) return { i, name, hint: 'Step into the arena to join' }
  const { phase, remaining, lane } = fight
  const clock = ' · ' + Math.ceil(remaining) + 's'
  const warning = 'Leave the ' + laneName[lane] + ' lane'
  const hint = {
    sing: 'Strike before the chord',
    chord: warning,
    surface: 'Shielded · Wait for the wake',
    wake: warning,
    dive: 'Cast at the reflection · Avoid ' + laneName[lane],
  }[phase]
  const title = { sing: 'Choir', chord: 'Chord', surface: 'Surface', wake: 'Wake', dive: 'Dive' }
  return { i, name: title[phase], hint: hint + clock }
}
export function northTask(w, p) {
  const q = p.northQuest
  const zone = northZone(p.x)
  const { organ, lantern } = w.norrveil
  const go = (i, hint, name = chapters[chapterFor(q)]) => ({ i, name, hint })
  if (zone > 0) {
    const fight = encounter(w, zone)
    if (fight.fighting) return bossTask(p, zone, fight)
    if (q > zone + 2) return go(zone === 1 ? 5 : 11, 'Return to Skallvik', 'Victory')
    if (fight.until > w.time)
      return go(zone === 1 ? 9 : 15, 'Resets in ' + Math.ceil(fight.until - w.time) + 's')
    if (zone === 1) {
      const pipe = GLYPHS[organ]
      return pipe
        ? go(pipe, 'Play the ' + beacons[pipe].name + ' · ' + organ + '/3')
        : go(9, 'Call the Cantor at the lectern')
    }
    const { stand, carrier } = lantern
    if (stand === 2) return go(15, 'Awaken Hadrun at the star well')
    if (carrier === p.id) return go(13 + stand, 'Set the light on the ' + beacons[13 + stand].name)
    if (carrier) return go(13 + stand, 'Meet the lantern bearer at the next stand')
    return go(12 + stand, 'Lift the light at the ' + beacons[12 + stand].name)
  }
  switch (q) {
    case 0:
      return go(1, 'Meet Navigator Yrsa in Hushwater')
    case 1:
      return go(2, starSafe(w) ? 'Recover the fallen star' : 'Slay the Rimebound Guards')
    case 2:
      return go(3, 'Find Torven in Skallvik')
    case 3:
      return go(4, 'Enter the Tilted Abbey · West')
    case 4:
      return go(10, 'Enter the Black Meridian · East')
    case 5:
      return go(3, 'Take the last star to Torven')
    default:
      return go(0, 'Sail home or challenge the lords', 'Star mantle')
  }
}
export function northObjective(w, p) {
  if (atSkallvik(p)) return ['Lethra · Lv. 38–43', 'Skiff to Stillglass']
  const { name, hint } = northTask(w, p)
  return [name, hint]
}
export function starSpeaker(p) {
  const i = station(p)
  return i === 1 || (i !== 3 && p.northQuest < 2) ? 'yrsa' : 'torven'
}
export function starBook(w, p) {
  const q = p.northQuest,
    i = station(p),
    chapter = chapterFor(q)
  const yrsa = starSpeaker(p) === 'yrsa'
  const speech = yrsa
    ? [
        'Soren sent this chart from Alderwick. Last night a star came down just where his ink had blotted. Can you bring it back?',
        'You’ll hear it under the ice. The guards heard it too.',
        'My father made that lantern. Ask Torven what he left inside.',
      ][Math.min(q, 2)]
    : [
        'Yrsa keeps the charts in Hushwater. Tell her the organ has gone quiet.',
        'An empty lantern will do us little good. Look for the star on the ice.',
        'A little warmth, after all these winters. Hold it close. Do you hear those three notes?',
        'Moon, Sun, Star. I taught the choir that tune before the glacier took the abbey.',
        'Stay off the broken ice. When Hadrun dives, the water will show you where to strike.',
        'Give it here. One thread for every star we lost, and one for the road home.',
        'Look up. I never thought I’d see the Hunter’s belt again.',
      ][q]
  const hint = [
    'Defeat the Rimebound Guards on the Starwake. Recover the fallen star and take it north to Torven in Skallvik.',
    'Play Moon, Sun, Star at the abbey organ. Call the Cantor at the lectern. Move out of the lit aisle before the chord lands.',
    'Relay the light across three stands. One mage can carry it in stages. Dodge the wake and strike Hadrun’s reflection during each dive.',
  ][chapter]
  const text = (i === 1 || i === 3) && northAction(w, p, i)
  const finish =
    q === 5
      ? 'Return to Torven in Skallvik to claim your mantle.'
      : 'The star mantle grants 7 spell power. You can fight both lords again.'
  return travelBook(p, {
    style: 'north',
    speaker: beacons[yrsa ? 1 : 3].name,
    continent: 'Norrveil',
    chapter,
    title: chapters[chapter],
    dialogue: speech,
    hint: q >= 5 ? finish : hint,
    reward: [
      [180, 360],
      [240, 480],
      [450, 700, 7],
    ][chapter],
    claimed: q === 6 && 'Claimed · Star mantle',
    action: text && ['north:' + i, text],
    goal: northTask(w, p),
  })
}
export function starRoutes(w, p) {
  return routeList(w, p, {
    zone: northZone(p.x),
    points: beacons,
    goal: northTask(w, p),
    near: nearBeacon,
    prompt: northPrompt,
    guide: 'ice',
    connecting:
      northZone(p.x) === 0
        ? `<button class="skiffCross" data-do="${atSkallvik(p) ? 'skiff:0' : 'guide:ice' + beacons.length}" ${
            p.combat > 0 ? 'disabled' : ''
          }>
      ${atSkallvik(p) ? 'Board for Lethra' : 'Lethra · Lv. 38–43'}<small>${
            atSkallvik(p) ? 'Free crossing to Stillglass' : 'Walk to the ice skiff in Skallvik →'
          }</small></button>`
        : '',
    gates: [0, 4, 5, 10, 11],
    action: 'starbook',
    label: 'Star chart · ' + northRegion(p),
    style: 'north',
    attribute: 'beacon',
    status(i) {
      if (GLYPHS.includes(i)) return [GLYPHS.indexOf(i) < w.norrveil.organ]
      if (i >= 12 && i <= 14) return [i < 12 + w.norrveil.lantern.stand]
      return [{ 1: 1, 2: 2, 4: 4, 10: 5, 3: 6 }[i] <= p.northQuest]
    },
  })
}
export function northPanelKey(w, p) {
  const { organ, lantern, abbey, meridian } = w.norrveil
  return [
    p.northQuest,
    northZone(p.x),
    station(p),
    atSkallvik(p),
    p.combat > 0,
    starSafe(w),
    organ,
    lantern.stand,
    lantern.carrier,
    abbey.fighting,
    meridian.fighting,
    abbey.until > w.time,
    meridian.until > w.time,
  ].join()
}
