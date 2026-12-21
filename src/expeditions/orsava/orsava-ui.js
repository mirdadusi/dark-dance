import { atVeyra } from '../dhoram/dhoram.js'
import { stops, orsavaZone, inOrsava, sunRegion } from './orsava-plan.js'
import { atScar, nearStop, scar, guideSafe, stopAction, inArena, sunSpeed } from './orsava.js'
import { travelCard, travelBook, routeList } from '../expedition-book.js'

const station = (p) => stops.findIndex((_, i) => nearStop(p, i))
const speakers = [null, 'iven', 'nima', 'sada']
export function bargeButton(p, free) {
  return travelCard(p, free, atScar(p), {
    dock: scar,
    command: 'barge:0',
    style: 'sun',
    destination: 'Orsava',
    crossing: 'Cross to Cinder Steps',
    levels: '19–23',
  })
}
export function sunPrompt(w, p) {
  if (atScar(p)) return ['barge:0', 'Board the barge to Orsava']
  if (!inOrsava(p.x)) return
  if(atVeyra(p))return ['cage:0','Board the freight cage to Dhoram']
  const i = station(p)
  if (i === -1) return
  if (speakers[i]) return ['compass', 'Talk to ' + stops[i].name]
  const label = stopAction(w, p, i)
  if (label) return [i ? 'sun:' + i : 'barge:1', label]
  if (i === 4 || i === 9)
    return ['compass', i === 4 ? 'Kiln sealed · Read compass' : 'Court sealed · Read compass']
}
const quest = ['Find Nima', 'Kiln of Mirrors', 'A Furnace for the Sun']
const seconds = (t) => Math.max(0, Math.ceil(t)) + 's'
export function sunTask(w, p) {
  const zone = orsavaZone(p.x)
  const q = p.sunQuest
  const { kiln, court, mirrors } = w.orsava
  const go = (i, hint, name = quest[q < 3 ? 0 : q === 3 ? 1 : 2]) => ({ i, name, hint })
  if (zone === 1) {
    if (kiln.fighting) {
      if (!inArena(p, zone)) return go(8, 'Join the fight beyond the lock', quest[1])
      if (kiln.echo > 0)
        return go(
          8,
          'Leave the ' + ['west', 'middle', 'east'][kiln.lane] + ' lane · ' + seconds(kiln.echo),
          ['Bolt', 'Fire', 'Frost', '', 'Storm'][kiln.spell] + ' reflection',
        )
      return go(8, 'Strike the Many-Faced One', 'Dodge the reflection')
    }
    const i = mirrors.findIndex((n) => n < 2)
    if (i >= 0)
      return go(6 + i, 'Turn the ' + stops[6 + i].name.toLowerCase() + ' · ' + mirrors[i] + '/2', quest[1])
    if (q > 3) return go(5, 'Return to Veyra', 'Kiln cleared')
    return go(
      8,
      kiln.until > w.time ? 'Lock resets in ' + seconds(kiln.until - w.time) : 'Open the copper lock',
    )
  }
  if (zone === 2) {
    if (court.fighting) {
      if (!inArena(p, zone)) return go(11, 'Join the fight at the cage')
      if (court.open > 0) return go(11, 'Strike Azra · ' + seconds(court.open), 'Cage broken')
      return go(
        12 + court.anchor,
        p.tether
          ? 'Hold still until the turn'
          : court.held
          ? 'Ally anchored · Stand ready'
          : 'Hold the ' + stops[12 + court.anchor].name.toLowerCase(),
        'Inversion · ' + seconds(court.turn),
      )
    }
    if (q > 4) return go(10, 'Return to Veyra', 'Court cleared')
    return go(
      11,
      court.until > w.time
        ? 'Cage resets in ' + seconds(court.until - w.time)
        : 'Awaken Azra at the solar cage',
    )
  }
  if (!q) return go(1, 'Meet Glassmaker Iven')
  if (q === 1) return go(2, guideSafe(w) ? 'Speak with Nima' : 'Slay the mirror hounds')
  if (q === 2) return go(3, 'Take the compass to Sada')
  if (q === 3) return go(4, 'Enter the west gate')
  if (q === 4) return go(9, 'Enter the east gate')
  if (q === 5) return go(1, 'Bring the ember to Iven')
  return go(0, 'Sail home or challenge the lords', 'Sun-etched mantle')
}
export function sunObjective(w, p) {
  if(atVeyra(p))return ['Dhoram · Lv. 32–37','Freight cage to Karstwatch']
  const task = sunTask(w, p)
  const road = orsavaZone(p.x) === 0 && Math.abs(p.z) < 24
  return [road ? (sunSpeed(p, w.time) < 5 ? 'Hot sand · Find shade' : 'In the shade') : task.name, task.hint]
}
export function compassSpeaker(p) {
  const i = station(p)
  return speakers[i] || (p.sunQuest < 2 || p.sunQuest >= 5 ? 'iven' : 'sada')
}
export function compassBook(w, p) {
  const i = station(p),
    q = p.sunQuest,
    voice = compassSpeaker(p)
  const chapter = q < 3 ? 0 : q === 3 ? 1 : 2
  const goal = sunTask(w, p)
  const action = speakers[i] && stopAction(w, p, i)
  const reward = [
    [160, 330],
    [210, 420],
    [400, 610, 6],
  ][chapter]
  const dialogue = {
    iven:
      q === 6
        ? 'At dusk, look up. There’s only one shadow at your feet again.'
        : q === 5
        ? 'Feel how light it is. All that grief, and it fits in the palm of my hand. Let me set it in your mantle.'
        : 'I counted three shadows this morning. One was mine. Two were hounds made of glass. My guide Nima went after them.',
    nima:
      q === 0
        ? 'Iven sent you? No? Then go south and ask him what’s hunting me.'
        : q === 1 && !guideSafe(w)
        ? 'Behind you! Look for the ripple where the sand turns to glass.'
        : 'Take my compass. The needle is a sliver of the first mirror. Sada will know which way to turn it.',
    sada:
      q < 2
        ? 'My people made the mirrors beneath Veyra. I need Nima’s compass to open the Kiln.'
        : q <= 3
        ? 'We dark elves kept the city cool by turning its light into the river. Then Azra asked us to make a second sun.'
        : 'One of you must hold the anchor when the court turns. Let the beam pass through the copper and the cage will shatter.',
  }
  const guide = [
    'Follow the moving shade north. Defeat the mirror hounds, speak with Nima and carry her compass to Sada in Veyra.',
    'Turn each mirror twice. Open the copper lock and fight beyond it. Your spells return across a marked lane. Move clear before the flash.',
    'Use the glowing anchor and stay beside it until the court turns. One mage can protect the party. Strike Azra for fourteen seconds, then switch sides.',
  ][chapter]
  const hint =
    i === 3 && q === 2
      ? 'Give Sada the glass compass to unseal the Kiln of Mirrors. Its gate stands to the west.'
      : i === 2 && q === 1 && guideSafe(w)
      ? 'Help Nima up. Take her compass north to Lenskeeper Sada in Veyra.'
      : q === 6
      ? 'Your mantle grants 6 spell power. Both gates remain open for another fight.'
      : q === 5
      ? 'Return the ember to Iven at Cinder Steps for the Sun-etched Mantle and 6 permanent spell power.'
      : guide
  return travelBook(p, {
    style: 'glass',
    speaker: stops[speakers.indexOf(voice)].name,
    continent: 'Orsava',
    chapter,
    title: quest[chapter],
    dialogue: dialogue[voice],
    hint,
    reward,
    claimed: q === 6 && 'Claimed · Sun-etched mantle',
    action: action && ['sun:' + i, action],
    goal,
  })
}
export function compassRoutes(w, p) {
  const connecting = orsavaZone(p.x)===0 ? `<button class="cageCross" data-do="${atVeyra(p)?'cage:0':'guide:sun'+stops.length}" ${p.combat>0?'disabled':''}>
    ${atVeyra(p)?'Board for Dhoram':'Dhoram · Lv. 32–37'}<small>${atVeyra(p)?'Free crossing to Karstwatch':'Walk to the freight cage in Veyra →'}</small></button>` : ''
  return routeList(w, p, {
    zone: orsavaZone(p.x),
    points: stops,
    goal: sunTask(w, p),
    near: nearStop,
    prompt: sunPrompt,
    guide: 'sun',
    gates: [0, 4, 5, 9, 10],
    action: 'compass',
    label: 'Glass compass · ' + sunRegion(p),
    style: 'sun',
    connecting,
    attribute: 'stop',
    status(i) {
      if (i === 6 || i === 7) {
        const n = w.orsava.mirrors[i - 6]
        return [n === 2, ' · ' + n + '/2']
      }
      return [(i === 4 && p.sunQuest >= 4) || (i === 9 && p.sunQuest >= 5)]
    },
  })
}
export function sunPanelKey(w, p) {
  const s = w.orsava
  return [
    p.sunQuest,
    atVeyra(p),
    orsavaZone(p.x),
    station(p),
    p.combat > 0,
    p.tether,
    guideSafe(w),
    ...s.mirrors,
    s.kiln.fighting,
    s.court.fighting,
    s.court.anchor,
    s.court.open > 0,
    s.court.held,
    s.kiln.until > w.time,
    s.court.until > w.time,
  ].join()
}
