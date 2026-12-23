import { t as tr, label } from '../i18n/index.js'
import './story-ui.css'
import { BUILDINGS } from '../world/houses.js'
import { VILLAGES, buildingAt } from '../world/places.js'
import { scrolls, SCROLL_CAP } from '../core/rewards.js'
import { questXP } from '../core/ascent.js'
import { speakers, stories, speakerAt, storyProgress, deliveriesFor } from '../world/stories.js'

// Hand-drawn signs echo the votives, apparatus and trades found inside.
const signs = [
  'M4 28h24M7 25V14h4v11m-2-14q-4-1 0-5q4 4 0 5M14 25V11h4v14m-2-17q-5-1 0-6q5 5 0 6M21 25V14h4v11m-2-14q-4-1 0-5q4 4 0 5',
  'M10 12l14-8 5 9-15 6zM8 14l-5 3 2 4 5-3M16 19v9m-6 0 6-9 6 9M21 6l5 8M7 3v6M4 6h6',
  'M6 10v17h16V10H6zm16 4h3q5 0 3 6l-6 3M5 10q-2-6 3-5q2-6 8-1q8-2 7 6M10 14v9m4-9v9m4-9v9',
  'M16 12Q11 7 3 9v17q8-2 13 2q6-4 13-2V15M16 12v16m-9-13 5 1m-5 4 5 1M19 18l7-10m-5 7q-2-10 9-12q-1 11-9 12',
  'M4 5h24M4 27h24M8 5v22M24 5v22M12 5v8m4-8v6m4-6v8M12 19v8m4-6v6m4-8v8M3 16q13-8 26 0q-13 8-26 0zM13 16h6',
  'M3 13h8v-2h18v6q-8 0-8 5v2l4 4H11l4-4v-3Q6 21 3 13M12 15h13M6 3l2 5m5-5v4m6-4-2 4',
]
const sign = (i) =>
  `<svg class="storySign" viewBox="0 0 32 32" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="${signs[i]}"/></svg>`

function reward(p, i, paid) {
  const q = stories[i]
  const potion = q.slot === 'potion'
  const full = potion ? p.potions >= 5 : p.scrolls[q.tier] >= SCROLL_CAP
  const item = potion ? 'Healing Potion' : scrolls[q.tier].name
  if (paid) return tr('journey.city.rewardClaimed')
  const earned = questXP(p, q.xp, q.level)
  const xp = earned ? ` · ${earned} XP` : ''
  return `${tr('journey.city.reward', { amount: q.gold })}${xp} · ${full ? tr('journey.city.fullStack20Gold') : item}`
}
const status = ({ paid, taken, ready, count, total }) =>
  paid ? tr('journey.city.fulfilled') : ready ? tr('journey.city.return') : taken ? count + ' / ' + total : tr('journey.city.available')
function objectives(i, state) {
  const q = stories[i]
  if (state.paid) return ''
  if (state.ready) return `<div class="cityGoal">${tr('journey.city.claimRewardAt', { name: speakers[i].name })}</div>`
  const marks = q.targets
    .map((t, j) => `<li class="${state.marks[j] ? 'recorded' : ''}">${state.marks[j] ? '✓' : '◇'} ${label(t)}</li>`)
    .join('')
  return `<div class="cityGoal">${label(q.task)}</div><ul class="cityMarks">${marks}</ul>`
}

function journalEntry(p, i) {
  const n = speakers[i],
    b = BUILDINGS[i],
    q = stories[i],
    s = storyProgress(p, i)
  const here = speakerAt(p) === i
  const inside = buildingAt(p.x)
  const elsewhere = inside >= 0 && inside !== i
  const call = here ? tr('quest.tales.talk') : elsewhere ? tr('journey.city.findExit') : tr('journey.city.guideMe')
  const action = here ? 'dialogue' : elsewhere ? 'guide:exit' : 'guide:' + i
  return `<article class="cityPage ${s.taken ? 'active' : ''}" style="--story:${n.color}">
    <div class="cityTitle">${sign(i)}<div><h3>${q.name}</h3>
      <span>${n.name} · ${b.name}</span></div>
      <small>${status(s)}</small>
    </div>
    ${s.paid ? `<q>${label(q.end)}</q>` : objectives(i, s)}
    <div class="cityFoot"><small>${reward(p, i, s.paid)}</small>
    <button class="framed" data-do="${action}" aria-label="${call} · ${n.name}">${call}</button></div>
  </article>`
}

export function storyJournal(p) {
  const town =
    BUILDINGS[buildingAt(p.x)]?.town ?? VILLAGES.findIndex((v) => Math.hypot(p.x - v.x, p.z - v.z) <= 45)
  const sections = (town === 1 ? [1, 0] : [0, 1]).map((id) => {
    const residents = speakers.filter((n) => BUILDINGS[n.building].town === id)
    const active = (n) => storyProgress(p, n.building).taken
    residents.sort((a, b) => Number(active(b)) - Number(active(a)))
    return `<section><h3>${VILLAGES[id].name}</h3>${residents.map((n) => journalEntry(p, n.building)).join('')}</section>`
  })
  return `<div class="cityBook">${sections.join('')}</div>
    <div class="oathFoot"><small>${tr('journey.city.meetVillagers')}</small><button class="framed" data-do="map">${tr('journey.city.worldMap')}</button></div>`
}

export function dialogue(p) {
  const i = speakerAt(p)
  if (i < 0)
    return `<p>${tr('journey.city.speakCloser')}</p><button class="framed" data-do="done">${tr('journey.city.return')}</button>`
  const q = stories[i],
    n = speakers[i],
    s = storyProgress(p, i)
  const line = s.paid ? q.end : s.ready ? q.ready : s.taken ? q.waiting : q.opening
  const deliveries = deliveriesFor(p, i)
    .map(
      (d) => `<div class="cityDelivery">
    <strong>${stories[d.story].name}</strong>
    ${d.given ? `<q>${label(d.reply)}</q>` : `<button class="framed" data-do="deliver:${d.story}">${label(d.button)}</button>`}
  </div>`,
    )
    .join('')
  const offer = !s.paid && (!s.taken || s.ready)
  const call = s.ready ? tr('journey.city.claimReward') : tr('journey.city.acceptQuest')
  return `<div class="cityTalk" style="--story:${n.color}">
    <aside><div class="speakerPortrait"><canvas id="speaker" width="456" height="512" aria-label="${n.name}"></canvas></div>
      <div><strong>${label(n.role)}</strong><small>${BUILDINGS[i].name} · ${n.town}</small></div>
    </aside>
    <section>
      ${deliveries}
      <q>${label(line)}</q>
      <details class="cityTopic"><summary>${label(q.topic)}</summary><q>${label(q.answer)}</q></details>
      <div class="cityContract">
        <div class="cityTitle">${sign(i)}<h3>${q.name}</h3><small>${status(s)}</small></div>
        ${s.ready ? '' : objectives(i, s)}
        <div class="cityFoot"><small>${reward(p, i, s.paid)}</small>${offer ? `<button class="framed" data-do="story:${i}">${call}</button>` : ''}</div>
      </div>
    </section>
  </div>
  <div class="cityExit"><small>${tr('journey.city.findObjectives')}</small><button data-do="stories">${tr('journey.city.stories')}</button><button class="framed" data-do="done">${tr('journey.city.farewell')}</button></div>`
}
