import { inOrsava } from './orsava-plan.js'
import { atScar } from './orsava.js'
import { sunObjective, sunPrompt, bargeButton, compassRoutes } from './orsava-ui.js'
import { onEirn } from './eirn-plan.js'
import { atFen } from './eirn.js'
import { eirnObjective, coastalPrompt, crossingButton, coastRoutes } from './eirn-ui.js'
import { rifts, riftAt } from './rifts.js'
import { vaultRoutes } from './vault-ui.js'
import { floorPrompt, floorTask, gateAt } from './abyss.js'
import { floorAt } from './abyss-plan.js'
import { stairChoices, floorRoutes } from './abyss-ui.js'
import { vaultInteraction, vaultAt, vaultTask } from './vaults.js'
import { hiddenAt, troves, cartNear, atTrove } from './vigil.js'
import { riverInteraction, localQuest } from './pilgrimage.js'
import { doorAt, buildingAt } from './places.js'
import { BUILDINGS } from './houses.js'
import { streetPeople, passerby } from './streets.js'
import { storyInteraction, activeStory, speakers, storyProgress } from './stories.js'
import { villagers, villagerAt, activeQuest } from './quests.js'
import { isFighter, siegeTarget } from './siege.js'
import { improvement } from './rewards.js'
import { atWaystone, ARMORS, WEAPONS, SPELLS, STOCK, RUNES, spellFor } from './sim.js'
import {
  VILLAGES,
  CASTLES,
  DUNGEONS,
  INTERIORS,
  ROOMS,
  WAYPOINTS,
  atExit,
  throne,
  interiorAt,
} from './places.js'
import { hueColors, spellColors, gearColors } from './palette.js'
import { bindings } from './controls.js'

export const esc = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const tile = (i) => `<span class="tile" data-tile="${i}"></span>`
const rarity = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Legendary', 'Legendary', 'Legendary']
export const itemTile = (slot, i) =>
  i >= 6
    ? `<span class="tile oathArt" data-oath="${(i - 6) * 3 + (slot === 'weapon' ? 1 : 2)}"></span>`
    : i >= 4
      ? `<span class="tile relic" style="background-position:${i === 4 ? 0 : 100}% ${slot === 'weapon' ? 0 : 100}%"></span>`
      : tile(slot === 'potion' ? 5 : (slot === 'weapon' ? 8 : 12) + i)
const by = (p, point) => Math.hypot(p.x - point.x, p.z - point.z)
export const trader = (p) => VILLAGES.findIndex((v) => by(p, v) <= 5)
export function interaction(p, w) {
  if (isFighter(w, p)) return null
  if (inOrsava(p.x) || atScar(p)) return sunPrompt(w, p) ?? null
  const prompt = coastalPrompt(w,p) || floorPrompt(w, p)
  if (prompt) return prompt
  const site=riftAt(p)
  if(site>=0 && (!w.rifts?.[site] || w.rifts[site].phase==='cooldown')) return ['rifts',rifts[site].name+' · Inspect']
  const vow = vaultInteraction(w, p)
  if (vow) return vow
  const cache = troves.findIndex((_, i) => atTrove(p, i))
  if (cache !== -1 && p.combat <= 0) return ['cache:' + cache, 'Open ' + troves[cache].name]
  if (cartNear(w, p)) return ['wagon', 'Trade with the caravan']
  const hidden = hiddenAt(p)
  if (hidden) return ['hidden:0', 'Cross to ' + hidden.to.name]
  const story = riverInteraction(p) || storyInteraction(p)
  if (story) return story
  const door = doorAt(p)
  if (door >= 0) return ['door:' + door, 'Enter ' + BUILDINGS[door].name]
  const talk = villagerAt(p)
  if (talk >= 0) return ['quests', 'Talk to ' + villagers[talk].name]
  const v = trader(p)
  if (v >= 0) return ['shop', 'Trade with ' + VILLAGES[v].trader]
  const n = INTERIORS.findIndex((g) => by(p, g) <= 4)
  if (n >= 0) return ['enter:' + n, 'Enter ' + INTERIORS[n].name]
  const r = interiorAt(p.x)
  if (r < 0) {
    const i = passerby(p, w.time)
    return i >= 0 ? ['street', 'Talk to ' + streetPeople[i].name] : null
  }
  if (buildingAt(p.x) >= 0 && !atExit(w, p, r) && passerby(p, w.time) >= 0)
    return ['street', 'Talk to ' + streetPeople[passerby(p, w.time)].name]
  if (buildingAt(p.x) >= 0)
    return atExit(w, p, r) ? ['exit', 'Leave ' + BUILDINGS[buildingAt(p.x)].name] : null
  if (atExit(w, p, r)) return ['exit', 'Return to the Vale']
  if (r < 2 && by(p, throne(r)) <= 3.5) {
    if (p.id !== 'me' && !p.clan) return ['clans', 'Choose a clan']
    if (w.crowns[r]?.clan && w.crowns[r].clan !== p.clan) return ['clans', 'Challenge the ruler']
    if (w.crowns[r]?.clan !== p.clan || !w.crowns[r]) return ['claim', 'Claim the throne']
    return ['clans', 'View your dominion']
  }
  return null
}
export function objective(w, p) {
  if (inOrsava(p.x)) return sunObjective(w,p)
  if (atScar(p)) return ['Orsava · Lv. 19–23', 'Board the barge to Cinder Steps']
  if(onEirn(p.x)) return eirnObjective(w,p)
  if(atFen(p)) return ['Eirn · Lv. 16–20', 'Board the ferry to Widow’s Sound']
  const i = interiorAt(p.x)
  const f = floorAt(p.x)
  if (f) return [f.group + ' · ' + (f.depth + 1) + '/3', floorTask(w, p)?.text]
  if (gateAt(p) >= 0) return ['Lower floors', 'Open map · Descend the stair']
  if (isFighter(w, p))
    return [
      w.war.attack === p.clan ? 'Attacking' : 'Defending',
      siegeTarget(w.war).name + ' · ' + w.war.kills.join(' – ') + ' kills',
    ]
  const vault = vaultAt(p)
  if (vault && !(i < 2 && by(p, throne(i)) <= 3.5)) {
    const task = vaultTask(w, p, vault)
    if (
      task.slots.length &&
      (p.z < -17 ||
        Math.abs(p.x - ROOMS[vault.room].cx) > 19 ||
        p.vows[vault.i] > 0 ||
        (vault.i < 2 && !w.enemies.some((e) => e.castle === vault.i)))
    ) {
      return [
        vault.name,
        task.slots.length === 2 ? task.text : vault.places[task.slots[0]].name + ' · ' + task.text,
      ]
    }
  }
  const river = localQuest(p, w)
  if (river) return river
  const building = buildingAt(p.x)
  if (building >= 0) {
    const status = storyProgress(p, building)
    if (status.taken) return activeStory(p)
    return [status.paid ? 'Story complete' : 'City Stories', 'Speak with ' + speakers[building].name]
  }
  if (i === -1) {
    const story = activeStory(p)
    if (story) return story
    const oath = activeQuest(p)
    if (oath) return oath
    const v = VILLAGES.find((v) => by(p, v) < 11)
    if (v) {
      const n = VILLAGES.indexOf(v)
      return p.quests[n * 2] === -1 && p.quests[n * 2 + 1] === -1
        ? ['Village Market', v.trader + ' · Merchant']
        : ['Village Quests', villagers[n].name + ' · West stall']
    }
    const g = INTERIORS.find((v) => by(p, v) < 11)
    if (g) return [g.boss ? 'Dungeon' : 'Castle', g.boss || 'Claim the throne']
    if (w.renewal?.spire)
      return ['The Black Spire', 'Seals return in ' + Math.ceil(w.renewal.spire - w.time) + 's']
    if (w.completed) return ['Crowns of Ash', w.dungeons.filter(Boolean).length + ' / 2 dungeons cleared']
    return null
  }
  if (i >= 2) {
    const d = i - CASTLES.length
    const due = w.renewal?.dungeons[d]
    const boss = w.enemies.find((e) => e.dungeon === d && e.kind === 'warden' && by(p, e) < 18)
    if (boss?.wing != null)
      return boss.wing ? ['East ward', 'Break the lord’s armor'] : ['West ward', 'Weaken the lord’s strikes']
    if (w.dungeons[d])
      return [
        due ? 'Renews in ' + Math.ceil(due - w.time) + 's' : 'Dungeon Hunt',
        p.z < -35 ? 'Cleared · Exit at rift' : 'Cleared · Exit south',
      ]
    const n = w.enemies.filter((e) => e.dungeon === d && e.wing != null).length
    return ['Wards broken · ' + (2 - n) + '/2', 'Slay ' + INTERIORS[i].boss]
  }
  const guards = w.enemies.filter((e) => e.castle === i && e.hp > 0).length
  return [
    'The Throne',
    guards ? guards + ' guards remain' : w.crowns[i] ? 'Held by ' + w.crowns[i].name : 'Claim the throne',
  ]
}
export function equipment(p) {
  return `<small>${p.power} spell power &nbsp; · &nbsp; ${p.defense} armor &nbsp; · &nbsp; ${p.gold} gold</small>
    <div class="locker">${[
      ['weapon', WEAPONS],
      ['armor', ARMORS],
    ]
      .map(
        ([slot, items]) => `<div><h3>${slot === 'weapon' ? 'Weapons' : 'Armor'}</h3>
      ${items
        .map(({ name, description, bonus }, i) => {
          const worn = p[slot] === i,
            owned = p[slot + 's'].includes(i)
          const upgrade = improvement(p, slot, i)
          const source =
            i >= 6 ? villagers[i - 6].name + ' · Village quest' : i >= 4 ? DUNGEONS[i - 4].name : 'Locked'
          return `<button class="item loot ${worn ? 'active' : ''}" style="--shine:${gearColors[i]}" data-do="${slot}:${i}" title="${description}" ${owned ? '' : 'disabled'}>
        ${itemTile(slot, i)}<div><b>${name}${upgrade.rank ? ' +' + upgrade.rank : ''}</b><small>${rarity[i]} · +${bonus + upgrade.bonus} ${slot === 'weapon' ? 'power' : 'armor'}</small>${i >= 6 ? `<small class="powerDesc">${description}</small>` : ''}<span>${worn ? '◆ Equipped' : owned ? 'Equip' : source}</span></div></button>`
        })
        .join('')}</div>`,
      )
      .join('')}</div>
    <small>Upgrade equipped gear at village forges. Defeat dungeon lords and complete village quests to earn legendaries.</small>`
}
export function market(p, i) {
  return `<small>${VILLAGES[i].name} &nbsp; · &nbsp; <b>${p.gold} gold</b> &nbsp; · &nbsp; ${p.potions} / 5 potions</small><div class="market">${STOCK[
    i
  ]
    .map((s, n) => {
      const potion = s.slot === 'potion',
        full = potion ? p.potions >= 5 : p[s.slot + 's'].includes(s.tier)
      return `<button class="item loot" style="--shine:${gearColors[s.tier]}" data-do="buy:${n}" ${full || s.price > p.gold ? 'disabled' : ''}>
    ${itemTile(s.slot, s.tier)}<div><b>${s.name}</b><small>${potion ? s.description : rarity[s.tier] + ' · +' + s.bonus + (s.slot === 'weapon' ? ' spell power' : ' armor')}</small></div>
    <strong>${full ? (potion ? 'Full' : 'Owned') : s.price + ' gold'}</strong></button>`
    })
    .join('')}</div><small>Defeat enemies to earn gold. Better gear equips on purchase.</small>`
}
export function book(p, i) {
  const s = spellFor(p, i),
    color = hueColors[s.hue] || spellColors[i]
  return `<div class="workshop"><div class="spells">${SPELLS.map((base, n) => {
    const a = spellFor(p, n)
    return `<button class="item ${i === n ? 'active' : ''}" data-do="select:${n}">${tile(n)}<div><b>${a.name}</b><small>${p.level < a.level ? 'Level ' + a.level : bindings[n]} · ${RUNES[a.rune].name}</small></div></button>`
  }).join('')}</div>
  <div class="ritual" style="--magic:${color};--speed:${[12, 18, 6][s.rune]}s;--scale:${[1, 1.21, 0.84][s.rune]}">
    <div class="sigil style-${s.style}"><div class="traces">${Array.from({ length: 12 }, (_, i) => `<i style="--angle:${i * 30}deg;--delay:-${i * 0.16}s"></i>`).join('')}</div><span>${['✧', '☀', '❄', '✥', 'ϟ'][i]}</span></div>
    <h3>${s.name}</h3><small>${s.cost} mana &nbsp; · &nbsp; ${+s.cd.toFixed(3)}s cooldown &nbsp; · &nbsp; ${i === 3 ? +s.range.toFixed(2) + ' range' : Math.round(s.multiplier * 100) + '% power'}</small>
    <p>${s.description}</p>
    <div class="inks">${hueColors.map((c, n) => `<button data-do="hue:${i}:${n}" aria-pressed="${s.hue === n}" style="--ink:${c || spellColors[i]}" title="${['Original', 'Jade', 'Amber', 'Violet', 'Crimson', 'Frost'][n]}" aria-label="${['Original', 'Jade', 'Amber', 'Violet', 'Crimson', 'Frost'][n]}"></button>`).join('')}</div>
    <small class="animationLabel">Animation</small><div class="runes styles" aria-label="Spell animation">${['Classic', 'Spiral', 'Shatter'].map((name, n) => `<button data-do="style:${i}:${n}" aria-pressed="${s.style === n}">${name}</button>`).join('')}</div>
    <div class="runes">${RUNES.map((r, n) => `<button data-do="rune:${i}:${n}" aria-pressed="${s.rune === n}">${r.name}</button>`).join('')}</div>
    <small>${i === 3 && s.rune === 2 ? '30% shorter cooldown. Costs 15% more mana.' : RUNES[s.rune].description}</small>
  </div></div>`
}
const banner = (b) =>
  `<i class="banner" style="--flag:${/^#[\da-f]{6}$/i.test(b.color) ? b.color : '#e8c48a'}"></i>${esc(b.name)}`
export function dominion(w, p, online) {
  const clan = w.clans[p.clan]
  let body = `<div class="holds">${CASTLES.map((v, i) => `<div class="row"><b>${v.name}</b><span>${w.crowns[i] ? banner(w.crowns[i]) : 'Unclaimed'}</span></div>`).join('')}</div>
    <p><small>Defeat the guards and claim an empty throne. Take a rival’s castle by siege.</small></p>`
  if (!online)
    return (
      body +
      '<p class="lore">You rule alone in this Vale.</p><small>Create or join a multiplayer world to form a clan with friends.</small>'
    )
  if (clan) {
    const active = clan.members.map((id) => (w.clanRoster ?? w.players)[id]).filter(Boolean)
    body += `<h3>${banner(clan)}</h3><small>${active.length} online · ${clan.members.length} ${clan.members.length === 1 ? 'member' : 'members'} · ${clan.wins || 0} siege ${clan.wins === 1 ? 'win' : 'wins'}</small>${active.map((m) => `<div class="row"><b>${esc(m.name)}</b><span>Level ${m.level}</span></div>`).join('')}<br>
    <button class="framed" data-do="leaveClan">Leave Clan</button>
    ${clan.members.length === 1 ? '<p><small>Leaving as the last member releases the castles and disbands the clan.</small></p>' : ''}`
  } else {
    const list = Object.values(w.clans)
    if (list.length)
      body +=
        '<h3>Join a clan</h3>' +
        list
          .map(
            (c) =>
              `<button class="row" data-do="joinClan:${c.id}"><b>${banner(c)}</b><span>${c.members.length} members · Join</span></button>`,
          )
          .join('')
    body += `<h3>Found a clan</h3><label>Clan name<input id="clanName" maxlength="24" placeholder="Night Watch" autocomplete="off"></label>
    <label>Banner color<input id="clanColor" type="color" value="#bb4736"></label><button class="framed" data-do="found">Create Clan</button>`
  }
  return body + '<div role="status" class="notice"></div>'
}
function expeditionGuide(w, i) {
  const d = i - CASTLES.length
  const { wings, boss } = DUNGEONS[d]
  const keepers = w.enemies.filter((e) => e.dungeon === d && e.wing != null)
  const north = w.dungeons[d]
    ? 'The return rift is open. Walk eight steps north of it to descend three more floors.'
    : 'Head north to ' + boss + '. Split up at the crossroads to weaken the lord.'
  const tasks = wings.map((name, wing) => {
    const alive = keepers.some((e) => e.wing === wing)
    const benefit = wing ? 'Lord takes 35% more damage' : 'Lord deals 30% less damage'
    const status = !alive ? 'Defeated' : w.dungeons[d] ? '60 bonus gold' : benefit
    return `<p><b style="color:${wing ? '#ffbe6e' : '#91dffe'}">${wing ? 'East' : 'West'} · ${name}</b><br><small>${status}</small></p>`
  })
  return `<p>${north}</p>${tasks.join('')}<small>${w.publicRealm ? 'Stay within 25 steps for rewards. The dungeon returns two minutes after the lord falls.' : 'The southern gate always leads back to the Vale.'}</small>`
}

export function atlas(p, w) {
  const i = interiorAt(p.x)
  const routes =
    i === -1
      ? `${stairChoices(w, p)}<div class="voyages">${crossingButton(p, atWaystone(p))}${bargeButton(p, atWaystone(p))}</div><h3>${atWaystone(p) ? 'Waystones' : 'Scroll of Passage'}</h3>${WAYPOINTS.map((v, n) => {
          const tag =
            [
              'Safe haven',
              'Mara · Cathedral Close',
              'Orin · Star Court',
              w.crowns[0]?.name || 'Throne hall',
              w.crowns[1]?.name || 'Throne hall',
              'Lower floors · Lv. 4–9',
              'Lower floors · Lv. 9–15',
              'Glacier · Lv. 8–12',
              'Ancient wood · Lv. 7–9',
              'High ridge · Lv. 9–12',
              'Waterfall · Elder Neris',
              'Waterfall · Elder Thane',
            ][n] ?? v.detail
          return `<button class="route" data-do="${atWaystone(p) ? 'travel' : 'scroll:1'}:${n}"><i data-icon="${['Sparkles', 'Store', 'Store', 'Castle', 'Castle', 'Skull', 'Skull', 'Mountain', 'Trees', 'Mountain', 'Waves', 'Waves'][n] ?? v.icon}"></i><span>${v.name}<small>${esc(tag)}</small></span></button>`
        }).join('')}<small id="travelNote"></small>`
      : inOrsava(p.x) ? compassRoutes(w,p)
      : onEirn(p.x) ? coastRoutes(w,p) : floorAt(p.x)
        ? floorRoutes(w, p)
      : isFighter(w, p)
        ? `<h3>${INTERIORS[i].name}</h3><p>${objective(w, p).join(' · ')}</p><small>The gold circle is the active objective. Red arrows mark rival mages. Travel resumes after the siege.</small>`
        : `<h3>${INTERIORS[i].name}</h3>${i >= CASTLES.length ? expeditionGuide(w, i) : `<p>${esc(objective(w, p)[1])}</p><small>Return to the south entrance to leave. You can also use a scroll.</small>`}<br><br><button data-do="scrolls" class="framed">Travel scrolls</button>${atExit(w, p, i) ? '<br><br><button data-do="exit" class="framed">Exit</button>' : ''}`
  return `<div class="worldmap"><div><canvas id="chart" width="1040" height="1040"></canvas><small id="mapGoal"></small></div><div class="routes">${routes}${vaultRoutes(w, p)}</div></div>`
}
