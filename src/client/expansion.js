import { t as tr, plural, message, label as localLabel } from '../i18n/index.js'
import { journeyAt, departureAt, voyageCards } from '../expeditions/expedition-ui.js'
import { rifts, riftAt } from '../expeditions/rifts/rifts.js'
import { vaultRoutes } from '../expeditions/vaults/vault-ui.js'
import { floorPrompt, floorTask, gateAt } from '../expeditions/abyss/abyss.js'
import { floorAt } from '../expeditions/abyss/abyss-plan.js'
import { stairChoices, floorRoutes } from '../expeditions/abyss/abyss-ui.js'
import { vaultInteraction, vaultAt, vaultTask } from '../expeditions/vaults/vaults.js'
import { hiddenAt, troves, cartNear, atTrove } from '../world/vigil.js'
import { riverInteraction, localQuest } from '../core/pilgrimage.js'
import { doorAt, buildingAt } from '../world/places.js'
import { BUILDINGS } from '../world/houses.js'
import { streetPeople, passerby } from '../world/streets.js'
import { storyInteraction, activeStory, speakers, storyProgress } from '../world/stories.js'
import { villagers, villagerAt, activeQuest } from '../core/quests.js'
import { isFighter, siegeTarget } from '../core/siege.js'
import { improvement } from '../core/rewards.js'
import { atWaystone, ARMORS, WEAPONS, SPELLS, STOCK, RUNES, spellFor } from '../core/sim.js'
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
} from '../world/places.js'
import { hueColors, spellColors, gearColors } from '../render/palette.js'
import { bindings } from './controls.js'

export const esc = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const tile = (i) => `<span class="tile" data-tile="${i}"></span>`
const rarity = [tr('world.common'), tr('world.uncommon'), tr('world.rare'), tr('world.epic'), tr('world.legendary'), tr('world.legendary'), tr('world.legendary'), tr('world.legendary')]
export const itemTile = (slot, i) =>
  i >= 6
    ? `<span class="tile oathArt" data-oath="${(i - 6) * 3 + (slot === 'weapon' ? 1 : 2)}"></span>`
    : i >= 4
      ? `<span class="tile relic" style="background-position:${i === 4 ? 0 : 100}% ${slot === 'weapon' ? 0 : 100}%"></span>`
      : tile(slot === 'potion' ? 5 : (slot === 'weapon' ? 8 : 12) + i)
const by = (p, point) => Math.hypot(p.x - point.x, p.z - point.z)
export const trader = (p) => VILLAGES.findIndex((v) => by(p, v) <= 5)
// Preserve action IDs and quest titles. Only the displayed hint goes through the catalog.
const localHint = (pair) => pair && [pair[0], message(pair[1])]
export function interaction(p, w) {
  if (isFighter(w, p)) return null
  const trip = journeyAt(p) ?? departureAt(p)
  if (trip) return trip.prompt(w,p) ?? null
  const prompt = floorPrompt(w,p)
  if (prompt) return localHint(prompt)
  const site=riftAt(p)
  if(site>=0 && (!w.rifts?.[site] || w.rifts[site].phase==='cooldown')) return ['rifts',rifts[site].name+` ${tr('world.inspect')}`]
  const vow = vaultInteraction(w, p)
  if (vow) return localHint(vow)
  const cache = troves.findIndex((_, i) => atTrove(p, i))
  if (cache !== -1 && p.combat <= 0) return ['cache:' + cache, `${tr('world.open')} ` + localLabel(troves[cache].name)]
  if (cartNear(w, p)) return ['wagon', tr('world.tradeWithTheCaravan')]
  const hidden = hiddenAt(p)
  if (hidden) return ['hidden:0', `${tr('world.crossTo')} ` + hidden.to.name]
  const story = riverInteraction(p) || storyInteraction(p)
  if (story) return localHint(story)
  const door = doorAt(p)
  if (door >= 0) return ['door:' + door, `${tr('world.enter')} ` + BUILDINGS[door].name]
  const talk = villagerAt(p)
  if (talk >= 0) return ['quests', `${tr('world.talkTo')} ` + villagers[talk].name]
  const v = trader(p)
  if (v >= 0) return ['shop', `${tr('world.tradeWith')} ` + VILLAGES[v].trader]
  const n = INTERIORS.findIndex((g) => by(p, g) <= 4)
  if (n >= 0) return ['enter:' + n, `${tr('world.enter')} ` + INTERIORS[n].name]
  const r = interiorAt(p.x)
  if (r < 0) {
    const i = passerby(p, w.time)
    return i >= 0 ? ['street', `${tr('world.talkTo')} ` + streetPeople[i].name] : null
  }
  if (buildingAt(p.x) >= 0 && !atExit(w, p, r) && passerby(p, w.time) >= 0)
    return ['street', `${tr('world.talkTo')} ` + streetPeople[passerby(p, w.time)].name]
  if (buildingAt(p.x) >= 0)
    return atExit(w, p, r) ? ['exit', `${tr('world.leave')} ` + BUILDINGS[buildingAt(p.x)].name] : null
  if (atExit(w, p, r)) return ['exit', tr('world.returnToTheVale')]
  if (r < 2 && by(p, throne(r)) <= 3.5) {
    if (p.id !== 'me' && !p.clan) return ['clans', tr('world.chooseAClan')]
    if (w.crowns[r]?.clan && w.crowns[r].clan !== p.clan) return ['clans', tr('world.challengeTheRuler')]
    if (w.crowns[r]?.clan !== p.clan || !w.crowns[r]) return ['claim', tr('world.claimTheThrone')]
    return ['clans', tr('world.viewYourDominion')]
  }
  return null
}
export function objective(w, p) {
  const trip = journeyAt(p)
  if (trip) return trip.objective(w,p)
  const port = departureAt(p)
  if (port) return port.intro
  const i = interiorAt(p.x)
  const f = floorAt(p.x)
  if (f) return [f.group + ' · ' + (f.depth + 1) + '/3', message(floorTask(w, p)?.text)]
  if (gateAt(p) >= 0) return [tr('world.lowerFloors'), tr('world.openMapDescendTheStair')]
  if (isFighter(w, p))
    return [
      w.war.attack === p.clan ? tr('world.attacking') : tr('world.defending'),
      localLabel(siegeTarget(w.war).name) + ' · ' + tr('labels.siege.kills', { score: w.war.kills.join(' – ') }),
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
        task.slots.length === 2
          ? message(task.text)
          : localLabel(vault.places[task.slots[0]].name) + ' · ' + message(task.text),
      ]
    }
  }
  const river = localQuest(p, w)
  if (river) return localHint(river)
  const building = buildingAt(p.x)
  if (building >= 0) {
    const status = storyProgress(p, building)
    if (status.taken) return localHint(activeStory(p))
    return [status.paid ? tr('world.storyComplete') : tr('world.cityStories'), `${tr('world.speakWith')} ` + speakers[building].name]
  }
  if (i === -1) {
    const story = activeStory(p)
    if (story) return localHint(story)
    const oath = activeQuest(p)
    if (oath) return localHint(oath)
    const v = VILLAGES.find((v) => by(p, v) < 11)
    if (v) {
      const n = VILLAGES.indexOf(v)
      return p.quests[n * 2] === -1 && p.quests[n * 2 + 1] === -1
        ? [tr('world.villageMarket'), v.trader + ` ${tr('world.merchant')}`]
        : [tr('world.villageQuests'), villagers[n].name + ` ${tr('world.westStall')}`]
    }
    const g = INTERIORS.find((v) => by(p, v) < 11)
    if (g) return [g.boss ? tr('world.dungeon') : tr('world.castle'), g.boss || tr('world.claimTheThrone')]
    if (w.renewal?.spire)
      return ['The Black Spire', `${tr('world.sealsReturnIn')} ` + Math.ceil(w.renewal.spire - w.time) + 's']
    if (w.completed) return ['Crowns of Ash', w.dungeons.filter(Boolean).length + ` ${tr('world.2DungeonsCleared')}`]
    return null
  }
  if (i >= 2) {
    const d = i - CASTLES.length
    const due = w.renewal?.dungeons[d]
    const boss = w.enemies.find((e) => e.dungeon === d && e.kind === 'warden' && by(p, e) < 18)
    if (boss?.wing != null)
      return boss.wing ? [tr('world.eastWard'), tr('world.breakTheLordSArmor')] : [tr('world.westWard'), tr('world.weakenTheLordSStrikes')]
    if (w.dungeons[d])
      return [
        due ? `${tr('world.renewsIn')} ` + Math.ceil(due - w.time) + 's' : tr('world.dungeonHunt'),
        p.z < -35 ? tr('world.clearedExitAtRift') : tr('world.clearedExitSouth'),
      ]
    const n = w.enemies.filter((e) => e.dungeon === d && e.wing != null).length
    return [`${tr('world.wardsBroken')} ` + (2 - n) + '/2', `${tr('world.slay')} ` + INTERIORS[i].boss]
  }
  const guards = w.enemies.filter((e) => e.castle === i && e.hp > 0).length
  return [
    tr('world.theThrone'),
    guards ? tr('labels.siege.guards', { count: guards }) : w.crowns[i] ? `${tr('world.heldBy')} ` + w.crowns[i].name : tr('world.claimTheThrone'),
  ]
}
export function equipment(p) {
  return `<small>${p.power} ${tr('world.spellPower')} ${p.defense} ${tr('world.armor')} ${p.gold} ${tr('labels.gear.gold')}</small>
    <div class="locker">${[
      ['weapon', WEAPONS],
      ['armor', ARMORS],
    ]
      .map(
        ([slot, items]) => `<div><h3>${slot === 'weapon' ? tr('world.weapons') : tr('world.armor2')}</h3>
      ${items
        .map(({ name, description, bonus }, i) => {
          const worn = p[slot] === i,
            owned = p[slot + 's'].includes(i)
          const upgrade = improvement(p, slot, i)
          const source =
            i >= 6 ? villagers[i - 6].name + ` ${tr('world.villageQuest')}` : i >= 4 ? DUNGEONS[i - 4].name : tr('world.locked')
          return `<button class="item loot ${worn ? 'active' : ''}" style="--shine:${gearColors[i]}" data-do="${slot}:${i}" title="${esc(localLabel(description))}" ${owned ? '' : 'disabled'}>
        ${itemTile(slot, i)}<div><b>${name}${upgrade.rank ? ' +' + upgrade.rank : ''}</b><small>${rarity[i]} · +${bonus + upgrade.bonus} ${slot === 'weapon' ? tr('labels.gear.power') : tr('labels.gear.armor')}</small>${i >= 6 ? `<small class="powerDesc">${esc(localLabel(description))}</small>` : ''}<span>${worn ? tr('world.equipped') : owned ? tr('world.equip') : source}</span></div></button>`
        })
        .join('')}</div>`,
      )
      .join('')}</div>
    <small>${tr('world.upgradeEquippedGearAtVillageForges')}</small>`
}
export function market(p, i) {
  return `<small>${VILLAGES[i].name} &nbsp; · &nbsp; <b>${p.gold} ${tr('labels.gear.gold')}</b> &nbsp; · &nbsp; ${p.potions} ${tr('world.5Potions')}</small><div class="market">${STOCK[
    i
  ]
    .map((s, n) => {
      const potion = s.slot === 'potion',
        full = potion ? p.potions >= 5 : p[s.slot + 's'].includes(s.tier)
      return `<button class="item loot" style="--shine:${gearColors[s.tier]}" data-do="buy:${n}" ${full || s.price > p.gold ? 'disabled' : ''}>
    ${itemTile(s.slot, s.tier)}<div><b>${s.name}</b><small>${potion ? localLabel(s.description) : rarity[s.tier] + ' · +' + s.bonus + (s.slot === 'weapon' ? ` ${tr('world.spellPower2')}` : ' ' + tr('labels.gear.armor'))}</small></div>
    <strong>${full ? (potion ? tr('world.full') : tr('world.owned')) : s.price + ' ' + tr('labels.gear.gold')}</strong></button>`
    })
    .join('')}</div><small>${tr('world.defeatEnemiesToEarnGoldBetter')}</small>`
}
function spellLabel(p, n) {
  const spell = spellFor(p, n)
  return (p.level < spell.level ? tr('world.level') + ' ' + spell.level : bindings[n]) + ' · ' + RUNES[spell.rune].name
}
export function book(p, i) {
  return `<div class="workshop"><div class="spells">${SPELLS.map((base, n) =>
    `<button class="item ${i === n ? 'active' : ''}" aria-pressed="${i === n}" data-do="select:${n}">${tile(n)}<div><b>${base.name}</b><small>${spellLabel(p, n)}</small></div></button>`
  ).join('')}</div>${spellDetail(p, i)}</div>`
}
export function refreshBook(panel, p, i) {
  // Retain the hit targets across server confirmations and rapid taps.
  panel.querySelectorAll('.spells .item').forEach((button, n) => {
    button.classList.toggle('active', n === i)
    button.setAttribute('aria-pressed', String(n === i))
    const label = button.querySelector('small'), text = spellLabel(p, n)
    if (label.textContent !== text) label.textContent = text
  })
  panel.querySelector('.ritual').outerHTML = spellDetail(p, i)
}
function spellDetail(p, i) {
  const s = spellFor(p, i),
    color = hueColors[s.hue] || spellColors[i]
  return `  <div class="ritual" style="--magic:${color};--speed:${[12, 18, 6][s.rune]}s;--scale:${[1, 1.21, 0.84][s.rune]}">
    <div class="sigil style-${s.style}"><div class="traces">${Array.from({ length: 12 }, (_, i) => `<i style="--angle:${i * 30}deg;--delay:-${i * 0.16}s"></i>`).join('')}</div><span>${['✧', '☀', '❄', '✥', 'ϟ'][i]}</span></div>
    <h3>${s.name}</h3><small>${s.cost} ${tr('world.mana')} ${+s.cd.toFixed(3)}${tr('world.sCooldown')} ${i === 3 ? tr('labels.gear.range', { distance: +s.range.toFixed(2) }) : Math.round(s.multiplier * 100) + tr('world.power')}</small>
    <p>${localLabel(s.description)}</p>
    <div class="inks">${hueColors.map((c, n) => `<button data-do="hue:${i}:${n}" aria-pressed="${s.hue === n}" style="--ink:${c || spellColors[i]}" title="${[tr('world.original'), tr('world.jade'), tr('world.amber'), tr('world.violet'), tr('world.crimson'), tr('world.frost')][n]}" aria-label="${[tr('world.original'), tr('world.jade'), tr('world.amber'), tr('world.violet'), tr('world.crimson'), tr('world.frost')][n]}"></button>`).join('')}</div>
    <small class="animationLabel">${tr('world.animation')}</small><div class="runes styles" aria-label="${tr('world.spellAnimation')}">${[tr('world.classic'), tr('world.spiral'), tr('world.shatter')].map((name, n) => `<button data-do="style:${i}:${n}" aria-pressed="${s.style === n}">${name}</button>`).join('')}</div>
    <div class="runes">${RUNES.map((r, n) => `<button data-do="rune:${i}:${n}" aria-pressed="${s.rune === n}">${r.name}</button>`).join('')}</div>
    <small>${i === 3 && s.rune === 2 ? tr('world.30ShorterCooldownCosts15More') : localLabel(RUNES[s.rune].description)}</small>
  </div>`
}
const banner = (b) =>
  `<i class="banner" style="--flag:${/^#[\da-f]{6}$/i.test(b.color) ? b.color : '#e8c48a'}"></i>${esc(b.name)}`
export function dominion(w, p, online) {
  const clan = w.clans[p.clan]
  let body = `<div class="holds">${CASTLES.map((v, i) => `<div class="row"><b>${v.name}</b><span>${w.crowns[i] ? banner(w.crowns[i]) : tr('world.unclaimed')}</span></div>`).join('')}</div>
    <p><small>${tr('world.defeatTheGuardsAndClaimAn')}</small></p>`
  if (!online)
    return (
      body +
      `<p class="lore">${tr('world.youRuleAloneInThisVale')}</p><small>${tr('world.createOrJoinAMultiplayerWorld')}</small>`
    )
  if (clan) {
    const active = clan.members.map((id) => (w.clanRoster ?? w.players)[id]).filter(Boolean)
    body += `<h3>${banner(clan)}</h3><small>${active.length} ${tr('world.online')} ${plural('labels.clan.members', clan.members.length)} · ${plural('labels.clan.victories', clan.wins || 0)}</small>${active.map((m) => `<div class="row"><b>${esc(m.name)}</b><span>${tr('world.level')} ${m.level}</span></div>`).join('')}<br>
    <button class="framed" data-do="leaveClan">${tr('world.leaveClan')}</button>
    ${clan.members.length === 1 ? `<p><small>${tr('world.leavingAsTheLastMemberReleases')}</small></p>` : ''}`
  } else {
    const list = Object.values(w.clans)
    if (list.length)
      body +=
        `<h3>${tr('world.joinAClan')}</h3>` +
        list
          .map(
            (c) =>
              `<button class="row" data-do="joinClan:${c.id}"><b>${banner(c)}</b><span>${plural('labels.clan.members', c.members.length)} · ${tr('labels.clan.join')}</span></button>`,
          )
          .join('')
    body += `<h3>${tr('world.foundAClan')}</h3><label>${tr('world.clanName')}<input id="clanName" maxlength="24" placeholder="Night Watch" autocomplete="off"></label>
    <label>${tr('world.bannerColor')}<input id="clanColor" type="color" value="#bb4736"></label><button class="framed" data-do="found">${tr('world.createClan')}</button>`
  }
  return body + '<div role="status" class="notice"></div>'
}
function expeditionGuide(w, i) {
  const d = i - CASTLES.length
  const { wings, boss } = DUNGEONS[d]
  const keepers = w.enemies.filter((e) => e.dungeon === d && e.wing != null)
  const north = w.dungeons[d]
    ? tr('world.theReturnRiftIsOpenWalk')
    : tr('labels.vault.weaken', { boss })
  const tasks = wings.map((name, wing) => {
    const alive = keepers.some((e) => e.wing === wing)
    const benefit = wing ? tr('world.lordTakes35MoreDamage') : tr('world.lordDeals30LessDamage')
    const status = !alive ? tr('world.defeated') : w.dungeons[d] ? tr('world.60BonusGold') : benefit
    return `<p><b style="color:${wing ? '#ffbe6e' : '#91dffe'}">${wing ? tr('world.east') : tr('world.west')} · ${name}</b><br><small>${status}</small></p>`
  })
  return `<p>${north}</p>${tasks.join('')}<small>${w.publicRealm ? tr('world.stayWithin25StepsForRewards') : tr('world.theSouthernGateAlwaysLeadsBack')}</small>`
}

export function atlas(p, w) {
  const i = interiorAt(p.x)
  const routes =
    i === -1
      ? `${stairChoices(w, p)}<div class="voyages">${voyageCards(p, atWaystone(p))}</div><h3>${atWaystone(p) ? tr('world.waystones') : 'Scroll of Passage'}</h3>${WAYPOINTS.map((v, n) => {
          const tag =
            [
              tr('world.safeHaven'),
              'Mara · Cathedral Close',
              'Orin · Star Court',
              w.crowns[0]?.name || tr('world.throneHall'),
              w.crowns[1]?.name || tr('world.throneHall'),
              tr('world.lowerFloorsLv49'),
              tr('world.lowerFloorsLv915'),
              tr('world.glacierLv812'),
              tr('world.ancientWoodLv79'),
              tr('world.highRidgeLv912'),
              tr('world.waterfallElderNeris'),
              tr('world.waterfallElderThane'),
            ][n] ?? localLabel(v.detail)
          return `<button class="route" data-do="${atWaystone(p) ? 'travel' : 'scroll:1'}:${n}"><i data-icon="${['Sparkles', 'Store', 'Store', 'Castle', 'Castle', 'Skull', 'Skull', 'Mountain', 'Trees', 'Mountain', 'Waves', 'Waves'][n] ?? v.icon}"></i><span>${v.name}<small>${esc(tag)}</small></span></button>`
        }).join('')}<small id="travelNote"></small>`
      : journeyAt(p) ? journeyAt(p).routes(w,p) : floorAt(p.x)
        ? floorRoutes(w, p)
      : isFighter(w, p)
        ? `<h3>${INTERIORS[i].name}</h3><p>${objective(w, p).join(' · ')}</p><small>${tr('world.theGoldCircleIsTheActive')}</small>`
        : `<h3>${INTERIORS[i].name}</h3>${i >= CASTLES.length ? expeditionGuide(w, i) : `<p>${esc(objective(w, p)[1])}</p><small>${tr('world.returnToTheSouthEntranceTo')}</small>`}<br><br><button data-do="scrolls" class="framed">${tr('world.travelScrolls')}</button>${atExit(w, p, i) ? `<br><br><button data-do="exit" class="framed">${tr('world.exit')}</button>` : ''}`
  return `<div class="worldmap"><div><canvas id="chart" width="1040" height="1040"></canvas><small id="mapGoal"></small></div><div class="routes">${routes}${vaultRoutes(w, p)}</div></div>`
}
