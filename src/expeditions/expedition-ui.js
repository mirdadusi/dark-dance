import { t as tr } from '../i18n/index.js'
// Client adapters stay outside the rules and replication dependency trees.
import { stations, chart, rail, othrysRegion } from './othrys/othrys-plan.js'
import { ridgePrompt, ridgeObjective, ridgeBook, ridgeRoutes, ridgeSpeaker, ridgeSignature, ridgeUpdate } from './othrys/othrys-ui.js'
import { drawOthrys, ridgePlaces } from './othrys/othrys-map.js'
import { barge, roots, mirethRegion } from './mireth/mireth-plan.js'
import {
  orchardPrompt,
  orchardObjective,
  orchardBook,
  orchardRoutes,
  orchardSpeaker,
  orchardSignature,
  orchardUpdate,
} from './mireth/mireth-ui.js'
import { drawMireth, orchardPlaces } from './mireth/mireth-map.js'
import { ferry, lines, avaraRegion } from './avara/avara-plan.js'
import {
  windPrompt,
  windObjective,
  windBook,
  windRoutes,
  windSpeaker,
  windSignature,
  windUpdate,
} from './avara/avara-ui.js'
import { drawAvara, windPlaces } from './avara/avara-map.js'
import { skiff, dials, lethraRegion } from './lethra/lethra-plan.js'
import {
  lunarPrompt,
  lunarObjective,
  lunarBook,
  lunarRoutes,
  lunarSpeaker,
  lunarSignature,
  lunarUpdate,
} from './lethra/lethra-ui.js'
import { drawLethra, lunarPlaces } from './lethra/lethra-map.js'
import { cage, bells, dhoramRegion } from './dhoram/dhoram-plan.js'
import {
  ironRoutes,
  ironPrompt,
  ironObjective,
  ironBook,
  ironSpeaker,
  ironSignature,
  ironUpdate,
} from './dhoram/dhoram-ui.js'
import { drawDhoram, ironPlaces } from './dhoram/dhoram-map.js'
import { expeditionAt } from './regions.js'
import { atFen } from './eirn/eirn.js'
import { ports, coastName } from './eirn/eirn-plan.js'
import {
  eirnObjective,
  coastalPrompt,
  crossingButton,
  coastRoutes,
  logbook,
  updateTide,
} from './eirn/eirn-ui.js'
import { drawCoast, coastalPlaces } from './eirn/eirn-map.js'
import { atScar } from './orsava/orsava.js'
import { stops, sunRegion } from './orsava/orsava-plan.js'
import {
  sunObjective,
  sunPrompt,
  bargeButton,
  compassRoutes,
  compassBook,
  compassSpeaker,
  sunPanelKey,
  sunTask,
} from './orsava/orsava-ui.js'
import { drawSun, sunPlaces } from './orsava/orsava-map.js'
import { atRidge } from './norrveil/norrveil.js'
import { beacons, northRegion } from './norrveil/norrveil-plan.js'
import {
  northObjective,
  northPrompt,
  iceButton,
  starRoutes,
  starBook,
  starSpeaker,
  northPanelKey,
  northTask,
} from './norrveil/norrveil-ui.js'
import { drawNorth, northPlaces } from './norrveil/norrveil-map.js'

import { cutter, reeds, selkaRegion } from './selka/selka-plan.js'
import {
  riverObjective,
  riverPrompt,
  riverBook,
  riverSpeaker,
  riverRoutes,
  riverSignature,
  riverUpdate,
} from './selka/selka-ui.js'
import { drawSelka, riverPlaces } from './selka/selka-map.js'

export const journeys = {
  eirn: {
    departure: atFen,
    board: crossingButton,
    intro: [tr('journey.book.eirnLv1620'), tr('journey.book.boardTheFerryToWidowsSound')],
    region: coastName,
    prompt: coastalPrompt,
    objective: eirnObjective,
    routes: coastRoutes,
    guide: 'port',
    points: [...ports, cutter],
    panel: 'logbook',
    title: tr('journey.book.theShipsJournal'),
    book: logbook,
    draw: (ctx, w, zone, ...args) => drawCoast(ctx, w, ...args),
    places: coastalPlaces,
    update(w) {
      updateTide(w.time)
    },
    signature(w, p) {
      const a = w.eirn
      return [a.mask, a.fighting, a.bell, Boolean(a.exposed), Boolean(p.combat), a.until > w.time].join()
    },
  },
  orsava: {
    departure: atScar,
    board: bargeButton,
    intro: [tr('journey.book.orsavaLv1923'), tr('journey.book.boardTheBargeToCinderSteps')],
    region: sunRegion,
    prompt: sunPrompt,
    objective: sunObjective,
    routes: compassRoutes,
    guide: 'sun',
    points: [...stops, cage],
    panel: 'compass',
    title: tr('journey.book.theGlassCompass'),
    book: compassBook,
    speaker: compassSpeaker,
    draw: drawSun,
    places: sunPlaces,
    signature: sunPanelKey,
    update(w, p, put) {
      put('#sunHint', sunTask(w, p).hint)
    },
  },
  norrveil: {
    departure: atRidge,
    board: iceButton,
    intro: [tr('journey.book.norrveilLv2125'), tr('journey.book.boardTheIcebreakerToHushwater')],
    region: northRegion,
    prompt: northPrompt,
    objective: northObjective,
    routes: starRoutes,
    guide: 'ice',
    points: [...beacons, skiff],
    panel: 'starbook',
    title: tr('journey.book.sorensStarChart'),
    book: starBook,
    speaker: starSpeaker,
    draw: drawNorth,
    places: northPlaces,
    signature: northPanelKey,
    update(w, p, put) {
      put('#northHint', northTask(w, p).hint)
    },
  },
  selka: {
    region: selkaRegion,
    prompt: riverPrompt,
    objective: riverObjective,
    routes: riverRoutes,
    guide: 'reed',
    points: reeds,
    panel: 'soundings',
    title: tr('journey.book.theRiverJournal'),
    book: riverBook,
    speaker: riverSpeaker,
    draw: drawSelka,
    places: riverPlaces,
    signature: riverSignature,
    update: riverUpdate,
  },
  dhoram: {
    region: dhoramRegion,
    prompt: ironPrompt,
    objective: ironObjective,
    routes: ironRoutes,
    guide: 'bell',
    points: bells,
    panel: 'resonance',
    title: tr('journey.book.theBellLedger'),
    book: ironBook,
    speaker: ironSpeaker,
    draw: drawDhoram,
    places: ironPlaces,
    signature: ironSignature,
    update: ironUpdate,
  },
  lethra: {
    region: lethraRegion,
    prompt: lunarPrompt,
    objective: lunarObjective,
    routes: lunarRoutes,
    guide: 'dial',
    points: [...dials, ferry, chart],
    panel: 'orrery',
    title: tr('journey.book.theLunarCharts'),
    book: lunarBook,
    speaker: lunarSpeaker,
    draw: drawLethra,
    places: lunarPlaces,
    signature: lunarSignature,
    update: lunarUpdate,
  },
  avara: {
    region: avaraRegion,
    prompt: windPrompt,
    objective: windObjective,
    routes: windRoutes,
    guide: 'line',
    points: [...lines, barge],
    panel: 'spindle',
    title: tr('journey.book.theWindLedger'),
    book: windBook,
    speaker: windSpeaker,
    draw: drawAvara,
    places: windPlaces,
    signature: windSignature,
    update: windUpdate,
  },
  mireth: {
    region: mirethRegion,
    prompt: orchardPrompt,
    objective: orchardObjective,
    routes: orchardRoutes,
    guide: 'root',
    points: [...roots, rail],
    panel: 'orchard',
    title: tr('journey.book.theOrchardBelow'),
    book: orchardBook,
    speaker: orchardSpeaker,
    draw: drawMireth,
    places: orchardPlaces,
    signature: orchardSignature,
    update: orchardUpdate,
  },
  othrys: {
    region: othrysRegion,
    prompt: ridgePrompt,
    objective: ridgeObjective,
    routes: ridgeRoutes,
    guide: 'cog',
    points: stations,
    panel: 'astrolabe',
    title: tr('journey.book.aNailForTheSky'),
    book: ridgeBook,
    speaker: ridgeSpeaker,
    draw: drawOthrys,
    places: ridgePlaces,
    signature: ridgeSignature,
    update: ridgeUpdate,
  },
}
// The Far Shores connect through another port. Only departures from a
// waystone may add cards to the Vale. Route IDs keep their original order.
const all = Object.values(journeys)
export const books = all.map((j) => j.panel)
export const journeyAt = (p) => p && journeys[expeditionAt(p.x)?.key]
export const departureAt = (p) => all.find((j) => j.departure?.(p))
export const voyageCards = (p, free) => all.map((j) => j.board?.(p, free)).join('')
export function voyageTarget(p, id) {
  const room = expeditionAt(p.x)
  const j = room && journeys[room.key]
  if (!j || !id.startsWith(j.guide)) return
  const target = j.points[id.slice(j.guide.length)]
  if (target && (target.zone ?? 0) === room.zone) return { ...target, range: 1.65 }
}
export function chartChanged(panel, before, prev, world, now) {
  if (panel !== 'map' && !books.includes(panel)) return false
  const j = journeyAt(now)
  if (j !== journeyAt(prev)) return true
  return j && (panel === 'map' || panel === j.panel) && j.signature(before, prev) !== j.signature(world, now)
}
