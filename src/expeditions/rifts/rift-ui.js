import './rift.css'
import { rifts, RIFT_RANGE, RIFT_TOUCH, riftAt, riftPayout, inRift, mayAscend, riftLevel } from './rifts.js'
import { weaves, WEAVE_WINDOW } from '../../core/attunement.js'
import { WAYPOINTS, interiorAt } from '../../world/places.js'
import { isFighter } from '../../core/siege.js'
import { SPELLS, atWaystone } from '../../core/sim.js'

const paths = [
  'M24 4 35 20 24 44 13 20ZM24 16 28 24 24 32 20 24ZM7 17 10 30 18 37M41 17 38 30 30 37',
  'M24 43V7M17 15 24 7 31 15M9 10 15 26 24 33 33 26 39 10M8 25 15 32 24 37 33 32 40 25M15 5 18 20 24 25 30 20 33 5',
  'M24 3V45M6 13 42 35M6 35 42 13M18 7 24 13 30 7M18 41 24 35 30 41M7 20 14 18 12 10M36 38 34 30 41 28M7 28 14 30 12 38M36 10 34 18 41 20M24 14 33 19 33 29 24 34 15 29 15 19Z',
]
export const sigil = (i) =>
  `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" aria-hidden="true"><path d="${paths[i]}"/></svg>`
const lore = [
  'Orven rang the warning bell until the bronze ran molten. The scorched earth still answers each toll.',
  'Sythra wove a crown of thorns to shield the forest. Its roots are feeding on the living.',
  'Veyrith sealed a winter inside the mountain. Now each fracture in the ice takes another breath from the pass.',
]
const danger = [
  'Move off the burning circle before the bell strikes.',
  'Dodge across the line of thorns before it erupts.',
  'Slip between the six ice bursts or blink beyond the ring.',
]
const distance = (p, point) => Math.hypot(p.x - point.x, p.z - point.z)
const cleared = (p, i) => Boolean(p.riftMarks & (1 << i))
export const nearRift = (p) => rifts.findIndex((r) => distance(p, r) <= RIFT_RANGE)
export const activeRift = (state) => state?.phase === 'opening' || state?.phase === 'wave'
export function recommended(p, tracking) {
  const local = nearRift(p)
  if (local >= 0) return local
  if (rifts[tracking]) return tracking
  const next = rifts.findIndex((r, i) => !cleared(p, i))
  return next < 0 ? Math.max(0, p.attunement) : next
}

export function approach(p, i) {
  const site = rifts[i],
    stone = WAYPOINTS[site.waypoint]
  const goal = { ...site, range: RIFT_TOUCH - 0.55 }
  if (interiorAt(p.x) >= 0) return { hint: 'Step outside to start this route.' }
  if (distance(p, site) < 45) return { goal, label: 'Walk to the rift' }
  if (atWaystone(p)) return { goal, via: site.waypoint, label: 'Travel via ' + stone.name }
  return { hint: 'Use a waystone to reach ' + stone.name + '.' }
}

function availability(w, p, i) {
  const live = w.rifts[i],
    won = cleared(p, i)
  if (p.level < riftLevel(i, live)) return 'Requires level ' + riftLevel(i, live)
  if (live?.phase === 'cooldown') return 'Opens in ' + Math.ceil(live.until - w.time) + 's'
  if (activeRift(live)) return 'Wave ' + live.wave + ' of 3'
  return won ? 'Ready to replay' : 'Ready to open'
}

function actions(w, p, i) {
  const s = rifts[i],
    live = w.rifts[i],
    open = activeRift(live)
  if (isFighter(w, p)) return '<span>Finish the siege to visit a rift.</span>'
  if (live?.phase === 'cooldown')
    return (
      '<span>' + (p.id === 'me' ? 'Resume play to let the seal cool.' : 'The seal is cooling.') + '</span>'
    )
  if (p.level < riftLevel(i, live))
    return '<span>Reach level ' + riftLevel(i, live) + ' to fight here.</span>'
  if (open && distance(p, s) <= RIFT_RANGE)
    return '<button data-do="resumeRift" class="primary">Return to battle</button>'
  if (!open && riftAt(p) === i) {
    const normal = `<button data-do="rift:${i}" class="primary">Open rift</button>`
    if (!mayAscend(p, i)) return normal
    const { xp } = riftPayout(p, i, false, p.level)
    return (
      normal +
      `<button data-do="rift:2:ascend" class="raiseCrown">
      Ascend · Lv. ${p.level}${xp ? ' · ' + xp + ' XP' : ''}</button>`
    )
  }
  if (p.combat > 0) return '<span>Finish fighting to use the guide.</span>'
  const route = approach(p, i)
  return route.goal
    ? `<button data-do="toRift:${i}" class="primary">${route.label}</button>`
    : `<span>${route.hint}</span>`
}
export function riftPanel(w, p, i, tile) {
  const s = rifts[i],
    stone = WAYPOINTS[s.waypoint],
    mark = weaves[i],
    won = cleared(p, i),
    equipped = p.attunement === i
  const tabs = rifts
    .map(
      (r, j) => `<button style="--flame:${r.color}" aria-pressed="${i === j}" data-do="riftTab:${j}">
    ${sigil(j)}<span>${r.name}<small>${
      cleared(p, j) ? (p.attunement === j ? 'Equipped' : 'Sealed') : 'Level ' + r.level
    }</small></span></button>`,
    )
    .join('')
  const live = w.rifts[i]
  const { xp, gold } = riftPayout(p, i, !won, live?.ascended)
  const note = live?.ascended
    ? `Ascended · Level ${live.ascended}. Mages of level ${riftLevel(i, live)} and above can join.`
    : mayAscend(p, i)
      ? `At the seal, choose Ascend to fight at your level. Allies need level ${riftLevel(i, { ascended: p.level })}.`
      : ''
  const stages = ['I', 'II', 'III']
    .map((n, j) => `<li>${n} · ${j === 2 ? s.boss : 'Wave ' + (j + 1)}</li>`)
    .join('')
  return `<div class="riftPage" style="--flame:${s.color}">
    <div role="group" class="riftTabs" aria-label="Rift locations">${tabs}</div>
    <div class="riftBanner" data-i="${i}">
      <div><small>${stone.name} &nbsp;·&nbsp; Level ${live?.ascended ?? s.level}</small>
      <h3>${s.name}</h3>
      <p>${lore[i]}</p></div>
    </div>
    <ol class="riftSteps">${stages}</ol>
    <div class="riftBrief">
      <div><p>${
        danger[i]
      }</p><small>Fight alone or together. Land a hit and stay alive inside the circle until the boss falls.</small></div>
      <div class="riftPurse"><small>${live?.ascended ? 'Ascended reward' : won ? 'Replay reward' : 'First victory'}</small><b>${gold} gold${
        xp ? ' &nbsp;·&nbsp; ' + xp + ' XP' : ''
      }</b></div>
    </div>
    <section class="weaveInfo">
      <div class="weaveIcon">${sigil(i)}</div>
      <div><small>${equipped ? 'Equipped mark' : won ? 'Mark unlocked' : 'Unlock this mark'}</small><h4>${
        mark.name
      }</h4>
        <div class="weavePair">${tile(mark.primer)} ${SPELLS[mark.primer].name} <b>→</b> ${tile(
          mark.finisher,
        )} ${SPELLS[mark.finisher].name}</div>
        <p>Cast in order within ${WEAVE_WINDOW}s. ${mark.effect}</p>
      </div>
      ${
        won
          ? `<button data-do="attune:${equipped ? -1 : i}" class="framed" ${
              p.combat > 0 || isFighter(w, p) ? 'disabled' : ''
            }>${equipped ? 'Remove' : 'Equip'}</button>`
          : ''
      }
    </section>
    ${
      won
        ? '<small id="riftSwapHint" ' +
          (p.combat > 0 ? '' : 'hidden') +
          '>Resume play and stay out of combat for five seconds to change marks.</small>'
        : ''
    }
    ${note ? `<p class="crownNote">${note}</p>` : ''}
    <div class="riftFooter"><div><b id="riftAvailability">${availability(w, p, i)}</b>
    <small>3 waves &nbsp;·&nbsp; ${openCount(w, p, i)}</small></div>
    <div id="riftAction">${actions(w, p, i)}</div></div>
  </div>`
}
function openCount(w, p, i) {
  const count = w.riftCounts?.[i] ?? Object.values(w.players).filter((m) => inRift(m, i, w.rifts[i])).length
  return count ? count + ' mage' + (count === 1 ? '' : 's') + ' nearby' : 'Solo or co-op'
}
export function updateRiftPanel(w, p, i) {
  const status = document.getElementById('riftAvailability')
  if (!status) return
  const text = availability(w, p, i)
  if (status.textContent !== text) status.textContent = text
  const detail = '3 waves  ·  ' + openCount(w, p, i)
  if (status.nextElementSibling.textContent !== detail) status.nextElementSibling.textContent = detail
  const row = document.getElementById('riftAction')
  const content = actions(w, p, i)
  if (row.dataset.last !== content) {
    if (row.dataset.last !== undefined) row.innerHTML = content
    row.dataset.last = content
  }
  const swap = document.querySelector('.weaveInfo button')
  if (swap) {
    swap.disabled = p.combat > 0 || isFighter(w, p)
    document.getElementById('riftSwapHint').hidden = !swap.disabled
  }
}

export function riftHud(w, p, tracking, skills, yaw) {
  const trigger = document.getElementById('riftTrack')
  const notice = document.getElementById('riftAlert')
  const local = nearRift(p),
    site = rifts[local],
    live = w.rifts[local]
  const battle = activeRift(live)
  const hidden = isFighter(w, p) || p.hp <= 0
  trigger.hidden = hidden || interiorAt(p.x) >= 0
  const choice = recommended(p, tracking)
  const chosen = rifts[choice]
  if (trigger.dataset.site !== String(choice)) {
    trigger.dataset.site = choice
    trigger.style.setProperty('--flame', chosen.color)
    trigger.innerHTML = sigil(choice) + '<span></span><key>N</key>'
  }
  const text = trigger.querySelector('span')
  const angle = Math.atan2(chosen.x - p.x, p.z - chosen.z) - yaw
  const arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][(Math.round((angle * 4) / Math.PI) + 8) % 8]
  const headline = live
    ? availability(w, p, local)
    : site && (riftAt(p) === local || tracking !== local)
      ? site.name
      : rifts[tracking]
        ? arrow + ' ' + chosen.name + ' · ' + Math.ceil(distance(p, chosen)) + 'm'
        : 'Rifts · ' + rifts.filter((_, index) => cleared(p, index)).length + '/3'
  if (text.textContent !== headline) text.textContent = headline
  const mark = weaves[p.attunement],
    primed = !!mark && p.weaveUntil > w.time && !hidden
  for (const [j, key] of skills.entries()) {
    const glow = primed && j === mark.finisher
    if (glow) key.style.setProperty('--flame', rifts[p.attunement].color)
    key.classList.toggle('primed', glow)
  }
  const hazard = battle && live.hazards.find((h) => distance(p, h) <= h.radius)
  let line = '',
    progress = 0
  if (battle && p.level >= riftLevel(local, live)) {
    if (hazard) {
      line = 'Dodge now'
      progress = (hazard.end - w.time) / (hazard.end - hazard.start)
    } else if (distance(p, site) > RIFT_RANGE - 2) line = 'Stay inside the ring'
    else if (live.phase === 'opening') {
      line =
        (live.wave === 3 ? 'Boss incoming' : 'Wave ' + live.wave + ' incoming') +
        ' · ' +
        Math.ceil(live.until - w.time)
      progress = (live.until - w.time) / 2
    }
  }
  if (!line && primed) {
    progress = (p.weaveUntil - w.time) / WEAVE_WINDOW
    line = mark.name + ' · ' + SPELLS[mark.finisher].name + ' ' + Math.ceil(p.weaveUntil - w.time) + 's'
  }
  notice.hidden = !line || hidden
  if (notice.hidden) return
  if (notice.firstElementChild.textContent !== line) notice.firstElementChild.textContent = line
  notice.lastElementChild.style.transform = 'scaleX(' + Math.min(1, Math.max(0, progress)) + ')'
  notice.style.setProperty('--flame', hazard ? '#ff8b67' : battle ? site.color : rifts[p.attunement].color)
}
