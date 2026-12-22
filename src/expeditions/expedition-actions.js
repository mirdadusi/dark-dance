import { cliffRailway, visitOthrys } from './othrys/othrys.js'
import { reedBarge, visitMireth } from './mireth/mireth.js'
import { kiteFerry, visitAvara } from './avara/avara.js'
import { iceSkiff, visitLethra } from './lethra/lethra.js'
import { freightCage, visitDhoram } from './dhoram/dhoram.js'
import { riverCutter, visitSelka } from './selka/selka.js'
import { boarding, coastAction } from './eirn/eirn.js'
import { barge, sunAction } from './orsava/orsava.js'
import { icebreaker, visitNorth } from './norrveil/norrveil.js'

// The action whitelist, trade barrier and dispatcher share a single source
// of truth. Only register canonical wire spellings, including gate indices.
const commands = new Map()
function register(verb, from, to, handler, gates = []) {
  for (let i = from; i <= to; i++)
    commands.set(verb + ':' + i, Object.freeze({ handler, index: i, crossing: gates.includes(i) }))
}
function voyage(verb, handler) {
  register(verb, 0, 1, (w, p, i, events, api) => handler(w, p, i === 1, events, api), [0, 1])
}
voyage('sail', (w, p, returning, events, { spawn, relocate, notice }) =>
  boarding(w, p, returning, events, spawn, relocate, notice),
)
voyage('barge', barge)
voyage('ice', icebreaker)
voyage('river', riverCutter)
voyage('cage', freightCage)
voyage('skiff', iceSkiff)
voyage('kite', kiteFerry)
voyage('rush', reedBarge)
voyage('rail', cliffRailway)
register('coast', 1, 11, coastAction)
register('sun', 1, 13, sunAction, [4, 5, 9, 10])
register('north', 1, 15, visitNorth, [4, 5, 10, 11])

register('reed', 1, 5, visitSelka, [3, 4])
register('reed', 8, 12, visitSelka, [10, 11])
register('reed', 15, 16, visitSelka, [15, 16])

register('bell', 1, 5, visitDhoram, [3, 4])
register('bell', 8, 8, visitDhoram)
register('bell', 10, 12, visitDhoram, [10, 11])
register('bell', 15, 18, visitDhoram, [15, 16])

register('dial', 1, 1, visitLethra)
register('dial', 3, 5, visitLethra, [3, 4])
register('dial', 8, 8, visitLethra)
register('dial', 10, 12, visitLethra, [10, 11])
register('dial', 15, 23, visitLethra, [15, 16])

register('line', 1, 1, visitAvara)
register('line', 3, 5, visitAvara, [3, 4])
register('line', 8, 8, visitAvara)
register('line', 10, 12, visitAvara, [10, 11])
register('line', 15, 30, visitAvara, [15, 16, 18, 19])

register('root', 1, 5, visitMireth, [3, 4])
register('root', 8, 8, visitMireth)
register('root', 10, 12, visitMireth, [10, 11])
register('root', 15, 23, visitMireth, [15, 16])
register('root', 26, 28, visitMireth)

register('cog', 1, 1, visitOthrys)
register('cog', 3, 5, visitOthrys, [3, 4])
register('cog', 8, 8, visitOthrys)
register('cog', 10, 12, visitOthrys, [10, 11])
register('cog', 15, 17, visitOthrys, [15, 16])
register('cog', 19, 29, visitOthrys)

// A timed control is bound to the exact cue the player saw.
// Do not cache these short-lived tokens in the shared command table.
const handlers = {
  reed: visitSelka,
  bell: visitDhoram,
  dial: visitLethra,
  line: visitAvara,
  root: visitMireth,
  cog: visitOthrys,
}
const cue = /^(reed|bell|dial|line|root|cog):(6|7|13|14):([1-9]\d{0,15})$/
export function expeditionCommand(action) {
  const command = commands.get(action)
  if (command || typeof action !== 'string') return command
  const match = cue.exec(action)
  if (match && Number.isSafeInteger(+match[3]))
    return {
      handler: handlers[match[1]],
      index: +match[2],
      nonce: +match[3],
      crossing: false,
    }
}
export const crossing = (action) => commands.get(action)?.crossing === true
