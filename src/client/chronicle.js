import { t as tr, plural, message, label as localLabel } from '../i18n/index.js'
import { threatened, caravan, troves } from '../world/vigil.js'
import { skyNames, climate } from '../world/climate.js'
import { VILLAGES } from '../world/places.js'
import { hunts, clock, ranks, schedule } from '../core/almanac.js'
import { scrolls, rates, SCROLL_CAP, improvement } from '../core/rewards.js'
import { WEAPONS, ARMORS, atWaystone, canRest, nextHunt } from '../core/sim.js'
import { itemTile, market } from './expansion.js'
import { WAYPOINTS, interiorAt } from '../world/places.js'
import { gearColors } from '../render/palette.js'

const hour = (n) => String(n).padStart(2, '0') + ':00'
const remaining = (n) => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')
const art = (i, isScroll = false) =>
  `<span class="huntArt" style="background-position:${i * 50}% ${isScroll ? 100 : 0}%"></span>`
const control = (key, label, locked = false, css = 'framed') =>
  `<button class="${css}" data-do="${key}" ${locked ? 'disabled' : ''}>${label}</button>`

export function dial(w) {
  const c = clock(w)
  const count = w.worldNews?.hunts.length ?? w.enemies.filter((e) => e.hunt != null && e.hp > 0).length
  return { clock: c, count, label: c.label + ' · ' + localLabel(c.phase) }
}

export function huntJournal(w, p, online) {
  const next = nextHunt(w)
  const table = ranks
    .map(({ name, color }, i) => {
      const row = rates[i]
      return `<tr><th style="color:${color}">${localLabel(name)}</th>${['potion', 'gear', 'scroll'].map((t) => `<td>${Math.round(row[t] * 100)}%</td>`).join('')}</tr>`
    })
    .join('')
  return `<div class="chronicle">
    <div class="clockRow"><i data-icon="SunMoon"></i><span id="worldTime"></span> <small>${online ? tr('world.sharedPartyTime') : tr('world.pausedInMenus')}</small></div>
    <div class="bounties">${hunts
      .map(
        (h, i) => `<section class="bounty" style="--boss:${h.color}">
      <div class="likeness">${art(i)}<span>${hour(h.hour)}</span></div>
      <h3>${h.name}</h3><small>${h.place} ${tr('world.lv')} ${h.level + w.cycle * 4}</small>
      <button data-do="scroll:2:${i}" class="track" disabled></button></section>`,
      )
      .join('')}</div>
    <div class="huntNotes"><small>${art(2, true)} <span>${plural('labels.gear.hunt', p.scrolls[2])} ${tr('world.travelToALivingBoss')}</span></small>
      ${next && canRest(p) && !online ? control('rest:' + next.i, `${tr('world.restUntil')} ` + hour(next.hour)) : control('map', tr('world.viewMap'))}</div>
    <small>${online ? tr('world.aDayLasts12MinutesWhile') : canRest(p) ? tr('world.restAtTheSanctuaryToSkip') : tr('world.returnToTheSanctuaryAndLeave')} ${tr('world.bossesRemainUntilSlain')}</small>
    <section class="worldNews">
    <p id="conditions"></p><div>
    <button class="framed" data-do="guide:vigil" id="defense"></button>
    <button class="framed" data-do="guide:wagon" id="westRoad"></button>
    </div>
    <small>${tr('world.from2100ToMidnightOutdoor')}</small></section>
    <details class="odds"><summary>${tr('world.rumorsOfHiddenTreasure')}</summary><p>${troves.map((o, i) => (p.caches & (1 << i) ? `${tr('world.found')} ` : '') + localLabel(o.clue)).join('<br>')}</p><small>${tr('world.exploreOnFootAndPressT')}</small></details>
    <details class="odds"><summary>${tr('world.monsterRanksDropChances')}</summary>
      <table><thead><tr><th>${tr('world.enemy')}</th><th>${tr('world.potion')}</th><th>${tr('world.gear')}</th><th>${tr('world.scroll')}</th></tr></thead><tbody>${table}</tbody></table>
      <small>${tr('world.everyKillAwardsGoldAfterThe')}</small>
    </details>
  </div>`
}
export function updateJournal(w, p) {
  const c = clock(w)
  const time = `${tr('world.day')} ` + c.day + '  ·  ' + c.label + '  ·  ' + localLabel(c.phase)
  const current = w.vigil,
    road = caravan(w)
  const town = VILLAGES[threatened(w).town].name
  const n = w.worldNews?.raiders ?? w.enemies.filter((e) => e.raid && e.hp > 0).length
  const news = {
    conditions:
      localLabel(skyNames[climate(w, p).kind]) +
      ' · ' +
      (current?.outcome === 'active'
        ? message(current.name) + ' · ' + tr('labels.caravan.enemies', { count: n })
        : current?.outcome === 'won'
          ? `${tr('world.victory')} ` + (current.type === 'moon' ? town + ` ${tr('world.isSafe')}` : tr('world.theRoadIsClear'))
          : tr('world.bloodMoonAt2100')),
    defense: town + ' · ' + (current?.type === 'moon' && n ? tr('world.defend') : tr('world.visitGate')),
    westRoad:
      current?.type === 'road' && n
        ? tr('world.rescueCaravan')
        : road.open
          ? tr('world.tradeAtAlderwick')
          : tr('world.caravanStop0619'),
  }
  for (const [id, value] of Object.entries(news)) {
    const el = document.getElementById(id)
    if (el && el.textContent !== value) el.textContent = value
  }
  const label = document.getElementById('worldTime')
  if (label.textContent !== time) label.textContent = time
  document.querySelectorAll('.bounty .track').forEach((btn, i) => {
    const s = schedule(w, i)
    const lock = !s.active
      ? `${tr('world.in')} ` + remaining(s.seconds)
      : !p.scrolls[2]
        ? tr('world.aliveNoScroll')
        : interiorAt(p.x) >= 0
          ? tr('world.aliveGoOutside')
          : p.combat > 0
            ? tr('world.aliveInCombat')
            : ''
    const status = lock || tr('world.useHuntScroll')
    if (btn.textContent !== status) btn.textContent = status
    btn.disabled = !!lock
    btn.closest('.bounty').classList.toggle('alive', s.active)
  })
}

export function scrollCase(p, trade = false) {
  const entries = scrolls
    .map((s, i) => {
      const free = i === 1 && atWaystone(p) && !p.combat
      const here = i === 0 && Math.hypot(p.x, p.z) < 2
      const label = trade
        ? p.scrolls[i] >= SCROLL_CAP
          ? tr('world.full')
          : s.price + ' ' + tr('labels.gear.gold')
        : here
          ? tr('world.atHome')
          : free
            ? tr('world.freeTravel')
            : i === 0
              ? tr('labels.gear.recall')
              : i === 1
                ? tr('world.choose')
                : tr('world.hunts')
      const disabled = trade
        ? p.scrolls[i] >= SCROLL_CAP || p.gold < s.price
        : here || (!free && i !== 2 && !p.scrolls[i])
      return `<button data-do="${trade ? 'stock:' + i : ['scroll:0', 'passage', 'hunts'][i]}" class="item scrollItem" style="--shine:${s.color}" ${disabled ? 'disabled' : ''}>
      ${art(i, true)}<span><b>${s.name} × ${p.scrolls[i]}</b><small>${localLabel(s.description)}</small></span><strong>${label}</strong></button>`
    })
    .join('')
  return `<div class="scrollList">${entries}</div><small>${trade ? tr('world.carryUpToNineOfEach') : tr('world.scrollsDropFromMonstersAndAre')}</small>`
}
export function passage(p) {
  const free = atWaystone(p)
  return `<small>${p.combat ? tr('world.travelUnlocksAfterCombat') : free ? tr('world.freeTravelFromThisWaystone') : `${tr('world.eachJourneyUsesOneScrollOf')} ` + p.scrolls[1] + '.'}</small>
    <div class="passage">${WAYPOINTS.map((v, n) => control((free ? 'travel:' : 'scroll:1:') + n, v.name, p.combat > 0 || (!free && !p.scrolls[1]) || Math.hypot(v.x - p.x, v.z - p.z) < 2)).join('')}</div>`
}

function trainingRow(p, slot, i) {
  const a = improvement(p, slot, i)
  const training = slot === 'training'
  const name = training ? localLabel(a.name) : (slot === 'weapon' ? WEAPONS : ARMORS)[i].name
  const insignia = training
    ? `<span class="discipline"><i data-icon="${['Sparkles', 'Heart', 'Droplet'][i]}"></i></span>`
    : itemTile(slot, i)
  return `<button class="item upgrade" data-do="upgrade:${slot}:${i}" style="--shine:${training ? '#f6d594' : gearColors[i]}" ${!a.cost || a.cost > p.gold ? 'disabled' : ''}>
    ${insignia}<span><b>${name} <em>+${a.rank}</em></b><small>${localLabel(a.description)}</small>
    <span class="pips" aria-label="${tr('labels.gear.rank', { rank: a.rank, max: a.max })}">${Array.from({ length: a.max }, (_, r) => `<i class="${r < a.rank ? 'lit' : ''}"></i>`).join('')}</span></span>
    <strong>${a.cost ? a.cost + ' ' + tr('labels.gear.gold') : tr('world.max')}</strong></button>`
}

export function workshop(p, v, tab) {
  const tabs = [
    ['shop', tr('world.wares')],
    ['forge', tr('world.forgeTraining')],
    ['scrollShop', tr('world.scrolls')],
  ]
  const nav = `<div class="shopNav">${tabs.map(([key, title]) => `<button data-do="${key}" aria-pressed="${tab === key}">${title}</button>`).join('')}</div>`
  if (tab === 'shop') return nav + market(p, v)
  const stats = `<small><b>${p.gold} ${tr('labels.gear.gold')}</b> &nbsp; · &nbsp; ${p.power} ${tr('world.power2')} ${p.defense} ${tr('world.armor')} ${p.maxHp} HP &nbsp; · &nbsp; ${p.maxMp} ${tr('labels.gear.mana')}</small>`
  if (tab === 'scrollShop') return nav + stats + scrollCase(p, true)
  return (
    nav +
    stats +
    `<div class="improvements"><h3>${tr('world.equippedGear')}</h3>${trainingRow(p, 'weapon', p.weapon)}${trainingRow(p, 'armor', p.armor)}
   <h3>${tr('world.permanentTraining')}</h3>${p.training.map((_, i) => trainingRow(p, 'training', i)).join('')}</div>
   <small>${tr('world.clickAPriceToImproveOne')}</small>`
  )
}
