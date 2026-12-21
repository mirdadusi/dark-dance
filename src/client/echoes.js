import { CAVES, FALLS, caveAt, elders, fallAt } from '../world/caverns.js'
import { WAYPOINTS, entrance, interiorAt, atExit } from '../world/places.js'
import { atWaystone } from '../core/sim.js'
import { chapters, boons, chapterIndex, elderAt, nextStep, shrines, springs } from '../core/pilgrimage.js'
import { MAX_LEVEL, COMBAT_RATE, xpFor, xpUntil, milestones, rankTitle, masteryAvailable } from '../core/ascent.js'
import './echoes.css'

const reward = (q, i, j) => q.gold + ' gold · ' + q.xp + ' XP' + (j === 2 ? ' · ' + boons[i] : '')
export function riverGoal(p, id) {
  const i = fallAt(p),
    c = caveAt(p.x)
  if (c >= 0) {
    if (id === 'out') return { ...entrance(interiorAt(p.x)), name: 'South exit', range: 1.55 }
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
  if (elderAt(p) === i && [0, 2, 5].includes(phase)) return btn('elder', 'Talk to ' + elders[i].name)
  if (caveAt(p.x) >= 0 || (fallAt(p) >= 0 && fallAt(p) !== i)) return btn('map', 'Open map')
  if (fallAt(p) === i) {
    const id = phase === 1 ? 'spring' : phase === 3 || phase === 4 ? 'gate' : 'elder'
    return btn('guide:river' + id, 'Walk to ' + riverGoal(p, id).name, p.combat > 0)
  }
  return atWaystone(p) ? travel(p, i) : btn('map', 'Find a waystone')
}

export function elderJournal(p, w) {
  return (
    '<div class="riverTales">' +
    CAVES.map((c, i) => {
      const { phase } = p.pilgrimage[i],
        j = chapterIndex(phase)

      return `<article style="--river:${c.color}"><small>${elders[i].name} · ${FALLS[i].name}</small>
      <h3>${c.name}</h3>
      <div class="riverRange">Cave defenders · Lv. ${c.level + 4 * w.cycle}–${c.level + 2 + 4 * w.cycle}</div>
      ${chapters[i]
        .map((q, k) => {
          const done = k < j || phase === 6
          return `<div class="riverStep ${done ? 'recorded' : j === k ? 'current' : ''}"><b>${done ? '✓' : k + 1 + ' ·'} ${q.name}</b>
         ${k === j && !done ? `<p>${q.task}</p>` : ''}<small>${done ? 'Completed' : reward(q, i, k)}</small></div>`
        })
        .join('')}
      <div class="riverHint">${phase === 6 ? boons[i] : nextStep(p, i, w).hint}</div>${cue(p, i, w)}</article>`
    }).join('') +
    '</div><small>Travel from a waystone is free. Meet each elder by the falls. The shrines and blessings remember your mage’s progress.</small>'
  )
}
export function elderTalk(p, w, i) {
  const n = elders[i],
    { phase } = p.pilgrimage[i],
    j = chapterIndex(phase),
    q = chapters[i][j]
  const line = [
    q.line,
    'Follow the sound. Stand in the spray where the river hits the stone.',
    i
      ? 'Still hot. I feared as much. Will you go down and speak for me?'
      : 'There it is. One quiet syllable. Will you go into the hollow and find the rest?',
    q.line,
    q.line,
    i
      ? 'I heard two hammers ringing, one after the other. My boys are free. Take this ember.'
      : 'I heard my sister call me by the name she gave me as a child. Come, let me bless your staff.',
    i
      ? 'Whenever the steel sings, I know they have found each other.'
      : 'Sometimes I sit here all morning. Now the river has a thousand stories.',
  ][phase]
  const label =
    phase === 0 ? 'Accept quest' : phase === 2 ? 'Claim & continue' : phase === 5 ? 'Claim blessing' : null
  const role = i ? 'Smith of the drowned court' : 'Keeper of the river'
  const topic = i ? 'Who was Veyrath?' : 'Who silenced the river?'
  const answer = i
    ? 'Our king, once. He promised to pay each smith his weight in gold. He never said how he would weigh them.'
    : 'Istriel was once the keeper of our bells. When the flood came, she hid their song in the ice so no one would hear the warning.'
  return `<div class="cityTalk" style="--story:${n.color}"><aside><div class="speakerPortrait"><canvas id="speaker" width="456" height="512" aria-label="${n.name}"></canvas></div><strong>${role}</strong><small>${FALLS[i].name}</small></aside>
 <section><q>${line}</q>
 <details class="cityTopic"><summary>${topic}</summary><q>${answer}</q></details>
 <div class="cityContract"><div class="cityTitle"><h3>${q.name}</h3><small>${phase === 6 ? 'Fulfilled' : j + 1 + ' / 3'}</small></div>
 <div class="cityGoal">${phase === 6 ? boons[i] : phase === 2 ? 'Water gathered. Next · ' + chapters[i][1].task : phase === 5 ? 'The northern shrine has answered.' : q.task}</div>
 <div class="cityFoot"><small>${phase === 6 ? 'Blessing received' : reward(q, i, j)}</small>${label ? btn('pledge:' + i, label) : cue(p, i, w)}</div></div></section></div>
 <div class="cityExit"><small>${CAVES[i].name} · Recommended level ${CAVES[i].level + w.cycle * 4}+</small><button data-do="pilgrims">Elder tales</button>${btn('done', 'Farewell')}</div>`
}
export function riverside(p, w) {
  const c = caveAt(p.x),
    i = c >= 0 ? c : fallAt(p)
  if (i < 0) return ''
  const cave = CAVES[i],
    f = FALLS[i],
    h = p.pilgrimage[i]
  const color = f.color
  let html = `<h3>${c >= 0 ? cave.name : f.name}</h3><small>${p.combat > 0 ? 'Fight or retreat. Guides pause in combat.' : nextStep(p, i, w).hint}</small>`
  if (c >= 0) {
    html += shrines[i]
      .map((s, k) =>
        walk(
          p,
          k,
          s.name,
          h.mask & (1 << k)
            ? 'Complete'
            : k === 2
              ? w.caveReturn[i] > w.time
                ? 'Unsealed'
                : 'Guardian’s hall'
              : k
                ? 'East alcove'
                : 'West alcove',
          color,
        ),
      )
      .join('')
    html += atExit(w, p, interiorAt(p.x))
      ? btn('exit', 'Leave cave')
      : walk(p, 'out', 'South exit', f.name, '#d4c38e')
  } else {
    html += walk(p, 'elder', elders[i].name, 'Speak about the falls', color)
    html += walk(p, 'spring', springs[i].name, 'Water’s edge', color)
    html += walk(p, 'gate', cave.name, 'Cave · Lv. ' + (cave.level + w.cycle * 4) + '+', color)
    html += walk(p, 'stone', 'Waystone', 'World travel', '#d4c38e')
  }
  html += btn('pilgrims', 'Elder tales')
  return `<div class="worldmap townMap"><div><canvas id="chart" width="1040" height="1040"></canvas><small id="mapGoal"></small></div><div class="routes">${html}</div></div>`
}

const stats = { power: 'spell power', hp: 'health', mp: 'mana', defense: 'armor', regen: 'mana / sec' }
export function rankSummary(p) {
  const max = p.level === MAX_LEVEL
  return `<button data-do="ascent" class="rankLine"><b>${rankTitle(p.level)}</b><span>${masteryAvailable(p) ? 'Choose mastery' : max ? 'Mastery' : p.xp + ' / ' + xpFor(p.level) + ' XP'} &nbsp; ›</span><i style="width:${max ? 100 : (100 * p.xp) / xpFor(p.level)}%"></i></button>`
}
export function ascentPanel(p) {
  const max = p.level === MAX_LEVEL
  const next = milestones.find((m) => p.level < m.level)
  const percent = max ? 100 : (p.xp * 100) / xpFor(p.level)
  const format = (n) => n.toLocaleString('en-US')
  const horizon = next
    ? `${next.title} at level ${next.level} · ${format(xpUntil(p, next.level))} XP to go`
    : 'All fourteen mastery ranks unlocked'
  const progress = max ? 'Maximum level' : `${format(xpFor(p.level) - p.xp)} XP to level ${p.level + 1}`
  const track = milestones
    .map(({ level, title, options }, i) => {
      const locked = level > p.level,
        chosen = p.mastery[i]
      return `<div class="rankStep ${locked ? 'locked' : chosen ? 'chosen' : 'eligible'}"><div><small>Lv. ${level}</small><b>${title}</b></div>
    ${options.map(({ name, amount, stat }, k) => `<button data-do="mastery:${i}:${k + 1}" ${locked || chosen ? 'disabled' : ''} class="${chosen === k + 1 ? 'picked' : ''}">${chosen === k + 1 ? '✓ ' : ''}${name}<small>+${amount} ${stats[stat]}</small></button>`).join('')}</div>`
    })
    .join('')
  return `<div class="rankIntro">
   <div class="rankCrest" aria-label="Level ${p.level}">
     <svg viewBox="0 0 64 64" aria-hidden="true">
       <path d="M32 1 63 32 32 63 1 32Z" fill="#081018" stroke="#ad8b56" />
       <circle cx="32" cy="32" r="20" fill="#10212a" stroke="#614e3a" stroke-width="2"/>
       <circle cx="32" cy="32" r="20" fill="none" stroke="#74e2db" stroke-width="2" pathLength="100"
         transform="rotate(-90 32 32)" stroke-dasharray="${percent} 100"/>
     </svg>
     <b>${p.level}</b>
   </div>
   <div><b>${rankTitle(p.level)}</b> · ${progress}<small>${horizon}</small></div>
   <div class="rankRate">${COMBAT_RATE}× combat XP<small>Level ${MAX_LEVEL} cap</small></div>
 </div>
 ${p.level >= 25 ? `<button class="crownPath" data-do="rifts">Crown of Winter <span>${p.riftMarks & 4 ? 'Ascend at your level' : 'Seal the rift to unlock Ascension'} &nbsp; ›</span></button>` : ''}
 <p>Each level grants a talent point. Choose one permanent mastery per rank. Foes three levels below you or weaker yield less XP. Bosses always pay in full.</p>
 <div class="rankSteps">${track}</div>
 <div class="ascentLinks">${btn('hero', 'Talents')}${btn('pilgrims', 'Elder tales')}</div>`
}
