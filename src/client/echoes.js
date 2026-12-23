import { t as tr, language, message, label as localLabel } from '../i18n/index.js'
import { CAVES, FALLS, caveAt, elders, fallAt } from '../world/caverns.js'
import { WAYPOINTS, entrance, interiorAt, atExit } from '../world/places.js'
import { atWaystone } from '../core/sim.js'
import { chapters, boons, chapterIndex, elderAt, nextStep, pilgrimageXP, shrines, springs } from '../core/pilgrimage.js'
import { MAX_LEVEL, COMBAT_RATE, xpFor, xpUntil, milestones, rankTitle, masteryAvailable } from '../core/ascent.js'
import './echoes.css'

function reward(p, i, j) {
  const xp = pilgrimageXP(p, i, j)
  const gold = tr('journey.city.reward', { amount: chapters[i][j].gold })
  return gold + (xp ? ' · ' + xp + ' XP' : '') + (j === 2 ? ' · ' + localLabel(boons[i]) : '')
}
export function riverGoal(p, id) {
  const i = fallAt(p),
    c = caveAt(p.x)
  if (c >= 0) {
    if (id === 'out') return { ...entrance(interiorAt(p.x)), name: tr('world.southExit'), range: 1.55 }
    const shrine = shrines[c][Number(id)]
    if (shrine) return { ...shrine, range: 1.96 }
  }
  if (i < 0) return null
  const v = { spring: springs[i], elder: elders[i], gate: CAVES[i], stone: FALLS[i] }[id]
  return v ? { ...v, range: id === 'stone' ? 0.85 : 1.79 } : null
}
const btn = (action, caption, lock = false) =>
  `<button class="framed" data-do="${action}" ${lock ? 'disabled' : ''}>${caption}</button>`
const walk = (p, id, name, desc, color) =>
  `<button class="wayRoute" data-do="guide:river${id}" style="--way:${color}" ${p.combat > 0 ? 'disabled' : ''}><span>◇</span><b>${name}<small>${desc}</small></b></button>`
const travel = (p, i) =>
  btn('travel:' + WAYPOINTS.indexOf(FALLS[i]), FALLS[i].name, !atWaystone(p) || p.combat > 0)
const cue = (p, i, w) => {
  const { phase } = p.pilgrimage[i]
  if (phase === 6) return ''
  if (elderAt(p) === i && [0, 2, 5].includes(phase)) return btn('elder', `${tr('world.talkTo')} ` + elders[i].name)
  if (caveAt(p.x) >= 0 || (fallAt(p) >= 0 && fallAt(p) !== i)) return btn('map', tr('world.openMap'))
  if (fallAt(p) === i) {
    const id = phase === 1 ? 'spring' : phase === 3 || phase === 4 ? 'gate' : 'elder'
    return btn('guide:river' + id, `${tr('world.walkTo')} ` + localLabel(riverGoal(p, id).name), p.combat > 0)
  }
  return atWaystone(p) ? travel(p, i) : btn('map', tr('world.findAWaystone'))
}

export function elderJournal(p, w) {
  return (
    '<div class="riverTales">' +
    CAVES.map((c, i) => {
      const { phase } = p.pilgrimage[i],
        j = chapterIndex(phase)

      return `<article style="--river:${c.color}"><small>${elders[i].name} · ${FALLS[i].name}</small>
      <h3>${c.name}</h3>
      <div class="riverRange">${tr('world.caveDefendersLv')} ${c.level + 4 * w.cycle}–${c.level + 2 + 4 * w.cycle}</div>
      ${chapters[i]
        .map((q, k) => {
          const done = k < j || phase === 6
          return `<div class="riverStep ${done ? 'recorded' : j === k ? 'current' : ''}"><b>${done ? '✓' : k + 1 + ' ·'} ${q.name}</b>
         ${k === j && !done ? `<p>${localLabel(q.task)}</p>` : ''}<small>${done ? tr('world.completed') : reward(p, i, k)}</small></div>`
        })
        .join('')}
      <div class="riverHint">${phase === 6 ? localLabel(boons[i]) : message(nextStep(p, i, w).hint)}</div>${cue(p, i, w)}</article>`
    }).join('') +
    `</div><small>${tr('world.travelFromAWaystoneIsFree')}</small>`
  )
}
export function elderTalk(p, w, i) {
  const n = elders[i],
    { phase } = p.pilgrimage[i],
    j = chapterIndex(phase),
    q = chapters[i][j]
  const line = [
    localLabel(q.line),
    tr('world.followTheSoundStandInThe'),
    i
      ? tr('world.stillHotIFearedAsMuch')
      : tr('world.thereItIsOneQuietSyllable'),
    localLabel(q.line),
    localLabel(q.line),
    i
      ? tr('world.iHeardTwoHammersRingingOne')
      : tr('world.iHeardMySisterCallMe'),
    i
      ? tr('world.wheneverTheSteelSingsIKnow')
      : tr('world.sometimesISitHereAllMorning'),
  ][phase]
  const label =
    phase === 0 ? tr('world.acceptQuest') : phase === 2 ? tr('world.claimContinue') : phase === 5 ? tr('world.claimBlessing') : null
  const role = i ? tr('world.smithOfTheDrownedCourt') : tr('world.keeperOfTheRiver')
  const topic = i ? tr('world.whoWasVeyrath') : tr('world.whoSilencedTheRiver')
  const answer = i
    ? tr('world.ourKingOnceHePromisedTo')
    : tr('world.istrielWasOnceTheKeeperOf')
  return `<div class="cityTalk" style="--story:${n.color}"><aside><div class="speakerPortrait"><canvas id="speaker" width="456" height="512" aria-label="${n.name}"></canvas></div><strong>${role}</strong><small>${FALLS[i].name}</small></aside>
 <section><q>${line}</q>
 <details class="cityTopic"><summary>${topic}</summary><q>${answer}</q></details>
 <div class="cityContract"><div class="cityTitle"><h3>${q.name}</h3><small>${phase === 6 ? tr('world.fulfilled') : j + 1 + ' / 3'}</small></div>
 <div class="cityGoal">${phase === 6 ? localLabel(boons[i]) : phase === 2 ? `${tr('world.waterGatheredNext')} ` + localLabel(chapters[i][1].task) : phase === 5 ? tr('world.theNorthernShrineHasAnswered') : localLabel(q.task)}</div>
 <div class="cityFoot"><small>${phase === 6 ? tr('world.blessingReceived') : reward(p, i, j)}</small>${label ? btn('pledge:' + i, label) : cue(p, i, w)}</div></div></section></div>
 <div class="cityExit"><small>${CAVES[i].name} ${tr('world.recommendedLevel')} ${CAVES[i].level + w.cycle * 4}+</small><button data-do="pilgrims">${tr('world.elderTales')}</button>${btn('done', tr('world.farewell'))}</div>`
}
export function riverside(p, w) {
  const c = caveAt(p.x),
    i = c >= 0 ? c : fallAt(p)
  if (i < 0) return ''
  const cave = CAVES[i],
    f = FALLS[i],
    h = p.pilgrimage[i]
  const color = f.color
  let html = `<h3>${c >= 0 ? cave.name : f.name}</h3><small>${p.combat > 0 ? tr('world.fightOrRetreatGuidesPauseIn') : message(nextStep(p, i, w).hint)}</small>`
  if (c >= 0) {
    html += shrines[i]
      .map((s, k) =>
        walk(
          p,
          k,
          localLabel(s.name),
          h.mask & (1 << k)
            ? tr('world.complete')
            : k === 2
              ? w.caveReturn[i] > w.time
                ? tr('world.unsealed')
                : tr('world.guardianSHall')
              : k
                ? tr('world.eastAlcove')
                : tr('world.westAlcove'),
          color,
        ),
      )
      .join('')
    html += atExit(w, p, interiorAt(p.x))
      ? btn('exit', tr('world.leaveCave'))
      : walk(p, 'out', tr('world.southExit'), f.name, '#d4c38e')
  } else {
    html += walk(p, 'elder', elders[i].name, tr('world.speakAboutTheFalls'), color)
    html += walk(p, 'spring', localLabel(springs[i].name), tr('world.waterSEdge'), color)
    html += walk(p, 'gate', cave.name, `${tr('world.caveLv')} ` + (cave.level + w.cycle * 4) + '+', color)
    html += walk(p, 'stone', tr('world.waystone'), tr('world.worldTravel'), '#d4c38e')
  }
  html += btn('pilgrims', tr('world.elderTales'))
  return `<div class="worldmap townMap"><div><canvas id="chart" width="1040" height="1040"></canvas><small id="mapGoal"></small></div><div class="routes">${html}</div></div>`
}

const stats = { power: tr('world.spellPower2'), hp: tr('labels.gear.health'), mp: tr('labels.gear.mana'), defense: tr('labels.gear.armor'), regen: tr('world.manaSec') }
// Limit the compact HUD label even when the remaining step has 11 digits.
// Truncate so a mage still one point short never sees 100%.
const percentLabel = new Intl.NumberFormat(language, { style: 'percent', maximumFractionDigits: 2 }).format
export function xpLabel(p, threshold) {
  if (threshold < 100000) return p.xp + ' / ' + threshold + ' XP'
  return percentLabel(Math.floor(p.xp * 10000 / threshold) / 10000) + ' XP'
}

export function rankSummary(p) {
  const max = p.level === MAX_LEVEL
  return `<button data-do="ascent" class="rankLine"><b>${rankTitle(p.level)}</b><span>${masteryAvailable(p) ? tr('world.chooseMastery') : max ? tr('world.mastery') : xpLabel(p, xpFor(p.level))} &nbsp; ›</span><i style="width:${max ? 100 : (100 * p.xp) / xpFor(p.level)}%"></i></button>`
}
export function ascentPanel(p) {
  const max = p.level === MAX_LEVEL
  const next = milestones.find((m) => p.level < m.level)
  const percent = max ? 100 : (p.xp * 100) / xpFor(p.level)
  const format = new Intl.NumberFormat(language).format
  const horizon = next
    ? `${next.title} ${tr('world.atLevel')} ${next.level} · ${format(xpUntil(p, next.level))} ${tr('world.xpToGo')}`
    : tr('world.allFourteenMasteryRanksUnlocked')
  const progress = max ? tr('world.maximumLevel') : `${format(xpFor(p.level) - p.xp)} ${tr('world.xpToLevel')} ${p.level + 1}`
  const track = milestones
    .map(({ level, title, options }, i) => {
      const locked = level > p.level,
        chosen = p.mastery[i]
      return `<div class="rankStep ${locked ? 'locked' : chosen ? 'chosen' : 'eligible'}"><div><small>${tr('world.lv2')} ${level}</small><b>${title}</b></div>
    ${options.map(({ name, amount, stat }, k) => `<button data-do="mastery:${i}:${k + 1}" ${locked || chosen ? 'disabled' : ''} class="${chosen === k + 1 ? 'picked' : ''}">${chosen === k + 1 ? '✓ ' : ''}${name}<small>+${amount} ${stats[stat]}</small></button>`).join('')}</div>`
    })
    .join('')
  return `<div class="rankIntro">
   <div class="rankCrest" aria-label="${tr('world.level')} ${p.level}">
     <svg viewBox="0 0 64 64" aria-hidden="true">
       <path d="M32 1 63 32 32 63 1 32Z" fill="#081018" stroke="#ad8b56" />
       <circle cx="32" cy="32" r="20" fill="#10212a" stroke="#614e3a" stroke-width="2"/>
       <circle cx="32" cy="32" r="20" fill="none" stroke="#74e2db" stroke-width="2" pathLength="100"
         transform="rotate(-90 32 32)" stroke-dasharray="${percent} 100"/>
     </svg>
     <b>${p.level}</b>
   </div>
   <div><b>${rankTitle(p.level)}</b> · ${progress}<small>${max ? '' : format(p.xp) + ' / ' + format(xpFor(p.level)) + ' XP · '}${horizon}</small></div>
   <div class="rankRate">${COMBAT_RATE}${tr('world.combatXp')}<small>${tr('labels.gear.levelCap', { level: MAX_LEVEL })}</small></div>
 </div>
 ${p.level >= 25 ? `<button class="crownPath" data-do="rifts">Crown of Winter <span>${p.riftMarks & 4 ? tr('world.ascendAtYourLevel') : tr('world.sealTheRiftToUnlockAscension')} &nbsp; ›</span></button>` : ''}
 <p>${tr('world.eachLevelGrantsATalentPoint')}</p>
 <div class="rankSteps">${track}</div>
 <div class="ascentLinks">${btn('hero', tr('world.talents'))}${btn('pilgrims', tr('world.elderTales'))}</div>`
}
