// Extended scenarios for the disposable, direct-socket test only. Every
// command during the measured interval goes through an ordinary client.
import assert from 'node:assert/strict'
import { join } from '../src/core/sim.js'
import { emptyOffer } from '../src/core/barter.js'
import { WAYPOINTS } from '../src/world/places.js'
import { reeds } from '../src/expeditions/selka/selka-plan.js'
import { selkaCommand } from '../src/expeditions/selka/selka.js'

const both = (list, goal = true) => Array.isArray(list) && list.length === 2 && list.every(x => x === goal)

// The server refuses registration before creating an account if a gameplay
// write is in flight. Never replay a command that might have been committed.
export function saveRetryDelay(packet, attempt) {
  return packet.type === 'error' && packet.reason === 'saving' ? [250, 500][attempt] ?? 0 : 0
}

export function scenarioPassed(kind, result, seconds) {
  if (!result || result.kind !== kind) return false
  if (kind === 'trade') return both(result.settlements, seconds / 10) && result.balances === 4
  return kind === 'boss' && result.simultaneous === true && both(result.handoffs) &&
    both(result.strikes) && both(result.victories)
}

// One actual pair in each town exchanges a gold piece once every ten
// seconds. Both players must see the final decision, and all four updated
// balances must arrive in owner state before the measurement ends.
function cities(seconds) {
  let seats
  const completed = [0, 0, 0, 0]
  return {
    points: WAYPOINTS,
    destination: index => 1 + index % 2,
    prepare(clients) {
      seats = [...clients].sort((a, b) => a.index - b.index)
    },
    input(c, input, ms) {
      if (c.index > 1 || ms < 2000 + (c.invites ?? 0) * 10000) return
      c.invites = (c.invites ?? 0) + 1
      c.ws.send(JSON.stringify({ type: 'trade', action: 'invite', target: seats[c.index + 2].id }))
    },
    message(c, m) {
      if (c.index > 3) return
      if (m.type === 'welcome') c.initialGold = c.gold = m.world.players[c.id].gold
      if (m.type === 'state') c.gold = m.hero.gold ?? c.gold
      if (m.type !== 'trade') return
      if (m.complete) completed[c.index]++
      if (!m.trade) return
      const { id, rev, open, ready } = m.trade
      const sender = c.index < 2
      const send = (action, offer) => c.ws.send(JSON.stringify({ type: 'trade', id, rev, action, offer }))
      if (!open && !sender) send('accept')
      else if (open && rev === 1 && sender) send('offer', { ...emptyOffer(), gold: 1 })
      else if (open && rev === 2 && !ready[0] && !ready[1]) send('confirm')
    },
    result() {
      const settlements = [0, 1].map(i => Math.min(completed[i], completed[i + 2]))
      const balances = seats.slice(0, 4).filter(c =>
        c.gold === c.initialGold + (c.index < 2 ? -1 : 1) * seconds / 10).length
      return { kind: 'trade', settlements, balances }
    },
  }
}

const roomOf = i => i % 2
const altar = i => roomOf(i) ? 12 : 5
const station = i => altar(i) + (i < 6 ? Math.floor(i / 2) : 0)

// Only setup is synthetic. Stage two equally sized groups at their
// existing quest, levels and stations before the measurement clock.
export function prepareBossRooms(world) {
  for (const { id, name } of Object.values(world.players)) {
    assert.match(name, /^Guest\d+$/)
    const i = Number(name.slice(5))
    const { x, z } = reeds[station(i)]
    const p = join(world, id, name, {
      level: 35, talents: [10, 12, 12], armors: [0, 5], version: 2, selkaQuest: roomOf(i) ? 5 : 2,
    })
    Object.assign(p, { x, z })
  }
}

// Two players answer the wheels in each dungeon. During the drill one
// mage tests each vulnerability window, others defend the entrance. The
// group turns toward its boss for the final 18 seconds of live combat.
function dungeons(seconds) {
  const handoffs = [false, false], strikes = [false, false]
  const operators = new Set()
  const active = [false, false]
  let simultaneous = false
  return {
    points: reeds,
    destination: station,
    prepare: () => {},
    input(c, input, ms) {
      const i = c.index
      const key = roomOf(i)
      const fight = c.fight
      if (i < 2 && !c.summoned && ms >= 300) {
        input.action = 'reed:' + altar(i)
        c.summoned = true
      }
      if (i >= 2 && i < 6 && fight?.fighting && c.sentNonce !== fight.nonce) {
        const first = ['inlet', 'ford', 'back'].includes(fight.phase)
        const second = ['drain', 'gate'].includes(fight.phase)
        if ((first && i < 4) || (second && i >= 4)) {
          c.sentNonce = fight.nonce
          input.action = selkaCommand({ selka: { [key ? 'vault' : 'mill']: fight } }, station(i))
        }
      }
      if (ms >= seconds * 1000 - 18000) {
        if (input.cast === 0 && ms % 2000 < 500) input.cast = 1
      } else if (!(i < 2 && ms % 5000 < 700)) {
        input.auto = false
        input.ax = reeds[altar(i)].x
        input.az = 18
      }
    },
    message(c, m) {
      if (m.type !== 'state' || c.index >= 6) return
      const key = roomOf(c.index)
      const state = m.patch.world.selka
      if (state) {
        const fight = c.fight = state[key ? 'vault' : 'mill']
        active[key] = fight.fighting
        if (active.every(Boolean)) simultaneous = true
        if (fight.duo && fight.first && ['drain', 'gate'].includes(fight.phase)) handoffs[key] = true
        if (fight.duo && fight.phase === 'strike') strikes[key] = true
      }
      if (m.hero.selkaQuest === (key ? 6 : 3)) operators.add(c.index)
    },
    result: () => ({
      kind: 'boss', simultaneous, handoffs, strikes,
      victories: [0, 1].map(key => operators.has(key + 2) && operators.has(key + 4)),
    }),
  }
}

export function localScenario(kind, count, seconds) {
  assert.ok(['trade', 'boss'].includes(kind) && count >= 6 && seconds <= 60)
  return kind === 'trade' ? cities(seconds) : dungeons(seconds)
}
