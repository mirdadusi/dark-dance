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
register('coast', 1, 11, coastAction)
register('sun', 1, 13, sunAction, [4, 5, 9, 10])
register('north', 1, 15, visitNorth, [4, 5, 10, 11])

register('reed', 1, 5, visitSelka, [3, 4])
register('reed', 8, 12, visitSelka, [10, 11])
register('reed', 15, 16, visitSelka, [15, 16])

// A wheel or ford command is bound to the exact cue the player saw.
// Do not cache these short-lived tokens in the shared command table.
const cue = /^reed:(6|7|13|14):([1-9]\d{0,15})$/
export function expeditionCommand(action) {
  const command = commands.get(action)
  if (command || typeof action !== 'string' || !action.startsWith('reed:')) return command
  const match = cue.exec(action)
  if (match && Number.isSafeInteger(+match[2]))
    return { handler: visitSelka, index: +match[1], nonce: +match[2], crossing: false }
}
export const crossing = (action) => commands.get(action)?.crossing === true
