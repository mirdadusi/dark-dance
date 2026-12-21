import './quest-ui.css'
import { villagers, villagerAt, quests, progress } from '../core/quests.js'

const art = (i) => `<span class="oathArt" data-oath="${i}" aria-hidden="true"></span>`

function entry(p, i, near) {
  const q = quests[i]
  const { paid, taken, ready, marks, count, total } = progress(p, i)
  const tier = 6 + q.speaker
  const known = p[q.slot + 's'].includes(tier)
  const reward = q.gold + (!paid && known ? 100 : 0)
  const status = paid ? 'Fulfilled' : ready ? 'Return' : taken ? count + ' / ' + total : 'Available'
  const talk = !paid && near && (!taken || ready)
  const icon = q.speaker * 3 + (q.slot === 'weapon' ? 1 : 2)
  const targets = q.targets
    .map((name, j) => `<span class="${marks[j] ? 'etched' : ''}">${marks[j] ? '✓' : '◇'} ${name}</span>`)
    .join('')
  const desc = !paid && known ? 'Already owned. The duplicate pays 100 extra gold.' : q.item.description
  const button = talk
    ? `<button data-do="quest:${i}" aria-label="${ready ? 'Claim' : 'Accept'} ${q.name}">${ready ? 'Claim' : 'Accept'}</button>`
    : ''
  return `<article class="oathEntry${taken ? ' sworn' : ''}${talk ? ' talking' : ''}">
    <div class="oathName"><b>${q.name}</b><small>${ready && near ? 'Reward ready' : status}</small></div>
    <p>${paid ? q.end : q.start}</p>
    ${paid ? '' : `<div class="oathTask">${q.task}</div><div class="oathList">${targets}</div>`}
    <div class="oathReward">${art(icon)}
      <div><b>${q.item.name}</b> <span>${paid ? '· Claimed' : '· ' + reward + ' gold'}</span><small>${desc}</small></div>
      ${button}
    </div>
  </article>`
}

function village(p, i, local) {
  const npc = villagers[i]
  const near = i === local
  const list = quests.map((q, j) => (q.speaker === i ? entry(p, j, near) : '')).join('')
  return `<section class="oathPage${near ? ' here' : ''}" style="--oath:${npc.color}">
    <div class="oathSpeaker">${art(i * 3)}
      <div><h3>${npc.name}</h3><span>${npc.role} · ${npc.town}</span>
      <small>${near ? 'Speaking with you' : 'West of the merchant'}</small></div>
    </div>${list}
  </section>`
}

export function questJournal(p) {
  const local = villagerAt(p)
  const order = local === 1 ? [1, 0] : [0, 1]
  return `<div class="oathBook">${order.map((i) => village(p, i, local)).join('')}</div>
    <div class="oathFoot"><small>Accept an oath in person and return for a legendary reward. Each oath pays once per mage.</small>
    <button class="framed" data-do="map">World map</button></div>`
}
