import { t as tr, label, message } from '../../i18n/index.js'
import { vaults, vaultAt, vaultTask, vaultXP } from './vaults.js'
import { entrance } from '../../world/places.js'
import { isFighter } from '../../core/siege.js'

const name = (v, slot) => label(v.places[slot].name)
function hint(v, task) {
  if (task.reward) return tr('journey.vaults.fulfilled') + label(task.reward)
  if (task.slots.length === 2)
    return tr('journey.vaults.chooseOneCellBelowMercyGrants')
  return message(task.text) + ' · ' + name(v, task.slots[0])
}
export function vaultJournal(w, p) {
  const local = vaultAt(p)
  return (
    '<div class="vaultBook">' +
    vaults
      .map((v) => {
        const task = vaultTask(w, p, v)
        const xp = vaultXP(p, v)
        const prize = tr('journey.city.reward', { amount: v.level * 28 }) + (xp ? ' · ' + xp + ' XP' : '')
        return `<article style="--vow:${v.color}"><small>${v.site} · ${tr('journey.abyss.level')}${v.level + w.cycle * 4}</small>
      <h3>${v.name}</h3><p>${label(v.story)}</p>
      <b>${hint(v, task)}</b>
      <p><small>${task.reward ? message(task.text) : v.boss + ' · ' + prize}</small></p>
      ${local === v ? `<button data-do="map" class="framed">${tr('journey.vaults.chambers')}</button>` : ''}
    </article>`
      })
      .join('') +
    `</div><p><small>${tr('journey.vaults.directions')}</small></p>`
  )
}
export function vaultRoutes(w, p) {
  const v = vaultAt(p)
  if (!v || isFighter(w, p)) return ''
  const task = vaultTask(w, p, v)
  const button = (
    slot,
    label,
    active,
  ) => `<button data-do="guide:vault${slot}" class="wayRoute" style="--way:${v.color}">
      <span>${active ? '✧' : '◇'}</span><b>${label}${active ? '<small>' + (slot === 6 ? tr('journey.vaults.15Health') : slot === 7 ? tr('journey.vaults.3SpellPower') : tr('journey.vaults.currentObjective')) + '</small>' : ''}</b></button>`
  const order = [...task.slots, ...v.places.map((a) => a.slot).filter((slot) => !task.slots.includes(slot))]
  return `<section class="vaultRoutes"><h3>${v.name}</h3><small>${hint(v, task)}</small>
    ${order.map((slot) => button(slot, name(v, slot), task.slots.includes(slot))).join('')}
    ${button('exit', tr('journey.city.southExit'), false)}
    <button class="framed" data-do="vows">${tr('journey.vaults.journal')}</button></section>`
}
export function vaultDestination(w, p, id) {
  const v = vaultAt(p)
  if (!v || isFighter(w, p)) return null
  return id === 'exit' ? { ...entrance(v.room), range: 1.55, name: tr('journey.city.southExit') } : v.places[Number(id)]
}
