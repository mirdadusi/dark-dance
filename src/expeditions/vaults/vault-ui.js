import { vaults, vaultAt, vaultTask } from './vaults.js'
import { entrance } from '../../world/places.js'
import { isFighter } from '../../core/siege.js'

const name = (v, slot) => v.places[slot].name
function hint(v, task) {
  if (task.reward) return 'Fulfilled · ' + task.reward
  if (task.slots.length === 2)
    return 'Choose one cell below · Mercy grants 15 health, Power grants 3 spell power. This choice is permanent.'
  return task.text + ' · ' + name(v, task.slots[0])
}
export function vaultJournal(w, p) {
  const local = vaultAt(p)
  return (
    '<div class="vaultBook">' +
    vaults
      .map((v) => {
        const task = vaultTask(w, p, v)
        return `<article style="--vow:${v.color}"><small>${v.site} · Lv. ${v.level + w.cycle * 4}</small>
      <h3>${v.name}</h3><p>${v.story}</p>
      <b>${hint(v, task)}</b>
      <p><small>${task.reward ? task.text : v.boss + ' · ' + v.level * 28 + ' gold · ' + v.level * 42 + ' XP'}</small></p>
      ${local === v ? '<button data-do="map" class="framed">View chambers</button>' : ''}
    </article>`
      })
      .join('') +
    '</div><p><small>Travel to either castle or find Saint Orra’s Cathedral in Rookhaven. Open the map inside to follow a route. Use T at a glowing seal.</small></p>'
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
      <span>${active ? '✧' : '◇'}</span><b>${label}${active ? '<small>' + (slot === 6 ? '+15 health' : slot === 7 ? '+3 spell power' : 'Current objective') + '</small>' : ''}</b></button>`
  const order = [...task.slots, ...v.places.map((a) => a.slot).filter((slot) => !task.slots.includes(slot))]
  return `<section class="vaultRoutes"><h3>${v.name}</h3><small>${hint(v, task)}</small>
    ${order.map((slot) => button(slot, name(v, slot), task.slots.includes(slot))).join('')}
    ${button('exit', 'South exit', false)}
    <button class="framed" data-do="vows">Read the journal</button></section>`
}
export function vaultDestination(w, p, id) {
  const v = vaultAt(p)
  if (!v || isFighter(w, p)) return null
  return id === 'exit' ? { ...entrance(v.room), range: 1.55, name: 'South exit' } : v.places[Number(id)]
}
