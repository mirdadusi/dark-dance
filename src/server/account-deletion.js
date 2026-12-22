import { indexCitizens, sendFriends, sendPeer } from './citizens.js'
import { refreshMarket } from './market.js'
import { CASTLES } from '../world/places.js'
import { validWarSave } from '../core/siege.js'
import { leave } from '../core/sim.js'
import { copyArenaState } from '../core/arena.js'
import { checkTrades } from './trade.js'

function withdraw(world, hero, bench = []) {
  const { id, name } = hero
  const names = new Set([name, ...bench.map((other) => other.hero.name)])
  leave(world, id)
  const clan = world.clans[hero.clan]
  if (clan) {
    clan.members = clan.members.filter((member) => member !== id)
    if (!clan.members.length) delete world.clans[clan.id]
  }
  world.crowns = world.crowns.map((crown) => {
    if (!crown || !world.clans[crown.clan]) return null
    if (names.has(crown.by)) crown.by = world.clans[crown.clan].name
    return crown
  })
  const { war } = world
  if (!war) return
  war.roster = war.roster.filter((member) => member !== id)
  if (validWarSave(world)) return
  // The challenger or a whole side disappeared. Unwind the siege without
  // awarding an uncontested victory. Offline fighters recover on resume.
  if (war.phase === 'siege') {
    world.bolts = world.bolts.filter((b) => !war.roster.includes(b.owner))
    const gate = CASTLES[war.castle]
    if (!world.crowns[war.castle]) world.entered[war.castle] = false
    for (const fighter of war.roster) {
      const p = world.players[fighter]
      if (!p) continue
      if (!p.hp) p.hp = p.maxHp
      p.frozen = p.hurt = p.combat = p.rescue = p.respawn = 0
      if (!world.entered[war.castle]) Object.assign(p, { x: gate.x, z: gate.z })
    }
  }
  world.war = null
}

// Password verification and hash lookup happen in admitCitizens. Build the
// replacement checkpoint off to the side. Never disconnect or forget anyone
// before the atomic rename succeeds, including when erasing the last mage.
export function deleteAccount(room, hash, checkpoint) {
  const account = room.accounts.get(hash)
  if (!room.world.publicRealm || !account) return false
  const { id } = account.hero
  const world = structuredClone(room.world)
  world.players = Object.assign(Object.create(null), world.players)
  copyArenaState(room.world, world)
  withdraw(world, world.players[id] || account.hero, account.bench)
  const accounts = new Map(room.accounts)
  accounts.delete(hash)
  const linked = new Set()
  for (const [key, record] of accounts) {
    const profile = { ...record.profile }
    for (const list of ['friends', 'requests', 'blocked']) {
      if (!profile[list].includes(id)) continue
      profile[list] = profile[list].filter((member) => member !== id)
      linked.add(record.hero.id)
    }
    if (linked.has(record.hero.id)) accounts.set(key, { ...record, profile })
  }
  for (const sender of account.profile.requests) linked.add(sender)
  const market = room.market && {
    lots: room.market.lots.filter((lot) => lot.seller !== id),
    sales: room.market.sales.filter((sale) => sale.seller !== id),
  }
  const reports = room.reports?.filter((r) => r.reporter !== id && r.target !== id)
  const replacement = { world, accounts, market, reports }
  if (!checkpoint({ ...room, ...replacement })) return false
  Object.assign(room, replacement)
  indexCitizens(room)
  room.priorRows?.delete(id)
  for (const member of room.members) {
    if (member.id === id) {
      room.members.delete(member)
      member.room = null
      if (member.ws.readyState === 1) {
        member.ws.send(JSON.stringify({ type: 'accountDeleted' }))
        member.ws.close(1000)
      }
      continue
    }
    member.received = member.received?.filter((m) => m.id !== id)
    sendPeer(member, { type: 'forget', id })
    if (linked.has(member.id)) sendFriends(member)
  }
  checkTrades(room)
  refreshMarket(room)
  return true
}
