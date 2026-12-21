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
  return { clock: c, count, label: c.label + ' · ' + c.phase }
}

export function huntJournal(w, p, online) {
  const next = nextHunt(w)
  const table = ranks
    .map(({ name, color }, i) => {
      const row = rates[i]
      return `<tr><th style="color:${color}">${name}</th>${['potion', 'gear', 'scroll'].map((t) => `<td>${Math.round(row[t] * 100)}%</td>`).join('')}</tr>`
    })
    .join('')
  return `<div class="chronicle">
    <div class="clockRow"><i data-icon="SunMoon"></i><span id="worldTime"></span> <small>${online ? 'Shared party time' : 'Paused in menus'}</small></div>
    <div class="bounties">${hunts
      .map(
        (h, i) => `<section class="bounty" style="--boss:${h.color}">
      <div class="likeness">${art(i)}<span>${hour(h.hour)}</span></div>
      <h3>${h.name}</h3><small>${h.place} · Lv. ${h.level + w.cycle * 4}</small>
      <button data-do="scroll:2:${i}" class="track" disabled></button></section>`,
      )
      .join('')}</div>
    <div class="huntNotes"><small>${art(2, true)} <span>${p.scrolls[2]} Hunt scroll${p.scrolls[2] === 1 ? '' : 's'} · Travel to a living boss</span></small>
      ${next && canRest(p) && !online ? control('rest:' + next.i, 'Rest until ' + hour(next.hour)) : control('map', 'View map')}</div>
    <small>${online ? 'A day lasts 12 minutes while the party is in play.' : canRest(p) ? 'Rest at the Sanctuary to skip to the next hunt.' : 'Return to the Sanctuary and leave combat to rest.'} Bosses remain until slain.</small>
    <section class="worldNews">
    <p id="conditions"></p><div>
    <button class="framed" data-do="guide:vigil" id="defense"></button>
    <button class="framed" data-do="guide:wagon" id="westRoad"></button>
    </div>
    <small>From 21:00 to midnight, outdoor enemies hit 20% harder. Defend the gates or rescue the wagon at noon for a group reward.</small></section>
    <details class="odds"><summary>Rumors of hidden treasure</summary><p>${troves.map((o, i) => (p.caches & (1 << i) ? '✓ Found · ' : '') + o.clue).join('<br>')}</p><small>Explore on foot and press T near the golden light. Find all three caches to open a secret passage between the two cities. At dusk townsfolk gather in the Lantern Inn and Silk House.</small></details>
    <details class="odds"><summary>Monster ranks &amp; drop chances</summary>
      <table><thead><tr><th>Enemy</th><th>Potion</th><th>Gear</th><th>Scroll</th></tr></thead><tbody>${table}</tbody></table>
      <small>Every kill awards gold. After the starter drops, each category rolls separately. Duplicate gear becomes gold. Dungeon lords also award their legendary sets.</small>
    </details>
  </div>`
}
export function updateJournal(w, p) {
  const c = clock(w)
  const time = 'Day ' + c.day + '  ·  ' + c.label + '  ·  ' + c.phase
  const current = w.vigil,
    road = caravan(w)
  const town = VILLAGES[threatened(w).town].name
  const n = w.worldNews?.raiders ?? w.enemies.filter((e) => e.raid && e.hp > 0).length
  const news = {
    conditions:
      skyNames[climate(w, p).kind] +
      ' · ' +
      (current?.outcome === 'active'
        ? current.name + ' · ' + n + ' left'
        : current?.outcome === 'won'
          ? 'Victory · ' + (current.type === 'moon' ? town + ' is safe' : 'The road is clear')
          : 'Blood moon at 21:00'),
    defense: town + ' · ' + (current?.type === 'moon' && n ? 'Defend' : 'Visit gate'),
    westRoad:
      current?.type === 'road' && n
        ? 'Rescue caravan'
        : road.open
          ? 'Trade at Alderwick'
          : 'Caravan stop · 06–19',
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
      ? 'In ' + remaining(s.seconds)
      : !p.scrolls[2]
        ? 'Alive · No scroll'
        : interiorAt(p.x) >= 0
          ? 'Alive · Go outside'
          : p.combat > 0
            ? 'Alive · In combat'
            : ''
    const status = lock || 'Use Hunt scroll'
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
          ? 'Full'
          : s.price + ' gold'
        : here
          ? 'At home'
          : free
            ? 'Free travel'
            : i === 0
              ? 'Recall'
              : i === 1
                ? 'Choose'
                : 'Hunts'
      const disabled = trade
        ? p.scrolls[i] >= SCROLL_CAP || p.gold < s.price
        : here || (!free && i !== 2 && !p.scrolls[i])
      return `<button data-do="${trade ? 'stock:' + i : ['scroll:0', 'passage', 'hunts'][i]}" class="item scrollItem" style="--shine:${s.color}" ${disabled ? 'disabled' : ''}>
      ${art(i, true)}<span><b>${s.name} × ${p.scrolls[i]}</b><small>${s.description}</small></span><strong>${label}</strong></button>`
    })
    .join('')
  return `<div class="scrollList">${entries}</div><small>${trade ? 'Carry up to nine of each type.' : 'Scrolls drop from monsters and are sold by village merchants.'}</small>`
}
export function passage(p) {
  const free = atWaystone(p)
  return `<small>${p.combat ? 'Travel unlocks after combat.' : free ? 'Free travel from this waystone.' : 'Each journey uses one Scroll of Passage. You have ' + p.scrolls[1] + '.'}</small>
    <div class="passage">${WAYPOINTS.map((v, n) => control((free ? 'travel:' : 'scroll:1:') + n, v.name, p.combat > 0 || (!free && !p.scrolls[1]) || Math.hypot(v.x - p.x, v.z - p.z) < 2)).join('')}</div>`
}

function trainingRow(p, slot, i) {
  const a = improvement(p, slot, i)
  const training = slot === 'training'
  const name = training ? a.name : (slot === 'weapon' ? WEAPONS : ARMORS)[i].name
  const insignia = training
    ? `<span class="discipline"><i data-icon="${['Sparkles', 'Heart', 'Droplet'][i]}"></i></span>`
    : itemTile(slot, i)
  return `<button class="item upgrade" data-do="upgrade:${slot}:${i}" style="--shine:${training ? '#f6d594' : gearColors[i]}" ${!a.cost || a.cost > p.gold ? 'disabled' : ''}>
    ${insignia}<span><b>${name} <em>+${a.rank}</em></b><small>${a.description}</small>
    <span class="pips" aria-label="Rank ${a.rank} of ${a.max}">${Array.from({ length: a.max }, (_, r) => `<i class="${r < a.rank ? 'lit' : ''}"></i>`).join('')}</span></span>
    <strong>${a.cost ? a.cost + ' gold' : 'Max'}</strong></button>`
}

export function workshop(p, v, tab) {
  const tabs = [
    ['shop', 'Wares'],
    ['forge', 'Forge & Training'],
    ['scrollShop', 'Scrolls'],
  ]
  const nav = `<div class="shopNav">${tabs.map(([key, title]) => `<button data-do="${key}" aria-pressed="${tab === key}">${title}</button>`).join('')}</div>`
  if (tab === 'shop') return nav + market(p, v)
  const stats = `<small><b>${p.gold} gold</b> &nbsp; · &nbsp; ${p.power} power &nbsp; · &nbsp; ${p.defense} armor &nbsp; · &nbsp; ${p.maxHp} HP &nbsp; · &nbsp; ${p.maxMp} mana</small>`
  if (tab === 'scrollShop') return nav + stats + scrollCase(p, true)
  return (
    nav +
    stats +
    `<div class="improvements"><h3>Equipped gear</h3>${trainingRow(p, 'weapon', p.weapon)}${trainingRow(p, 'armor', p.armor)}
   <h3>Permanent training</h3>${p.training.map((_, i) => trainingRow(p, 'training', i)).join('')}</div>
   <small>Click a price to improve one rank. Forging stays with the item.</small>`
  )
}
