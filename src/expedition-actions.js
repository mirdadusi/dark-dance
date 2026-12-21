import { boarding, coastAction } from './eirn.js'
import { barge, sunAction } from './orsava.js'
import { icebreaker, visitNorth } from './norrveil.js'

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
register('coast', 1, 11, coastAction)
register('sun', 1, 13, sunAction, [4, 5, 9, 10])
register('north', 1, 15, visitNorth, [4, 5, 10, 11])

export const expeditionCommand = (action) => commands.get(action)
export const crossing = (action) => commands.get(action)?.crossing === true
