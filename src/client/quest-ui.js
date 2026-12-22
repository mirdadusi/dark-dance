import { t as tr, label } from '../i18n/index.js'
import './quest-ui.css'
import { villagers, villagerAt, quests, progress } from '../core/quests.js'

const art = (i) => `<span class="oathArt" data-oath="${i}" aria-hidden="true"></span>`

function entry(p, i, near) {
  const q = quests[i]
  const { paid, taken, ready, marks, count, total } = progress(p, i)
  const tier = 6 + q.speaker
  const known = p[q.slot + 's'].includes(tier)
  const reward = q.gold + (!paid && known ? 100 : 0)
  const status = paid ? tr('journey.city.fulfilled') : ready ? tr('journey.city.return') : taken ? count + ' / ' + total : tr('journey.city.available')
  const talk = !paid && near && (!taken || ready)
  const icon = q.speaker * 3 + (q.slot === 'weapon' ? 1 : 2)
  const targets = q.targets
    .map((name, j) => `<span class="${marks[j] ? 'etched' : ''}">${marks[j] ? '✓' : '◇'} ${name}</span>`)
    .join('')
  const desc = !paid && known ? tr('journey.city.alreadyOwnedTheDuplicatePays100') : label(q.item.description)
  const button = talk
    ? `<button data-do="quest:${i}" aria-label="${ready ? tr('journey.city.claim') : tr('journey.city.accept')} ${q.name}">${ready ? tr('journey.city.claim') : tr('journey.city.accept')}</button>`
    : ''
  return `<article class="oathEntry${taken ? ' sworn' : ''}${talk ? ' talking' : ''}">
    <div class="oathName"><b>${q.name}</b><small>${ready && near ? tr('journey.city.rewardReady') : status}</small></div>
    <p>${label(paid ? q.end : q.start)}</p>
    ${paid ? '' : `<div class="oathTask">${label(q.task)}</div><div class="oathList">${targets}</div>`}
    <div class="oathReward">${art(icon)}
      <div><b>${q.item.name}</b> <span>${paid ? tr('journey.city.claimed') : '· ' + reward + tr('quest.eirn.gold')}</span><small>${desc}</small></div>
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
      <div><h3>${npc.name}</h3><span>${label(npc.role)} · ${npc.town}</span>
      <small>${near ? tr('journey.city.speakingWithYou') : tr('journey.city.westOfTheMerchant')}</small></div>
    </div>${list}
  </section>`
}

export function questJournal(p) {
  const local = villagerAt(p)
  const order = local === 1 ? [1, 0] : [0, 1]
  return `<div class="oathBook">${order.map((i) => village(p, i, local)).join('')}</div>
    <div class="oathFoot"><small>${tr('journey.city.acceptOath')}</small>
    <button class="framed" data-do="map">${tr('journey.city.worldMap')}</button></div>`
}
