import { t as tr, label as localLabel } from '../i18n/index.js'
import { rites, riteOf, fee, unlocks, signatureCost, signatureTime } from '../core/disciplines.js'
import { atWaystone } from '../core/sim.js'
import { interiorAt } from '../world/places.js'
import './grimoire.css'

const marks = [
  'M16 2C17 12 4 11 7 22Q8 26 13 29Q10 22 17 17Q15 23 20 24L21 19Q24 24 19 29Q31 24 23 10L22 15Z',
  'M16 2V30M4 9L28 23M4 23L28 9M12 5L16 9L20 5M12 27L16 23L20 27M5 14L10 12.5L9 7M23 25L22 19.5L27 18M5 18L10 19.5L9 25M23 7L22 12.5L27 14',
  'M10 22Q3 19 5 12C8 0 24 0 27 12Q29 19 22 22L21 28H11ZM10 13L14 15L13 18L9 17ZM22 13L18 15L19 18L23 17ZM14 28V24M18 28V24M16 19V21',
  'M18 2L5 18H14L11 30L27 12H18L22 2ZM5 11Q7 6 12 5M26 21Q24 26 19 27',
  'M16 2C13 10 5 15 7 22C10 32 22 32 25 22C27 15 19 10 16 2ZM12 21Q13 24 16 24M4 5L8 9M28 5L24 9',
  'M6 3H26M6 29H26M9 4C8 13 16 12 16 16C16 20 8 19 9 28M23 4C24 13 16 12 16 16C16 20 24 19 23 28M11 9H21M11 26L16 22L21 26',
]
function crest(i) {
  return `<svg aria-hidden="true" viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="${marks[i]}"/></svg>`
}
export function schoolLink(p) {
  const active = riteOf(p)
  return `<button class="studyMagic" data-do="schools" style="--flame:${active?.color || '#eed6aa'}">${crest(active?.index ?? 5)}<span>${active?.title || tr('world.schoolsOfMagic')}</span><small>${p.level < 10 ? tr('world.level10') : !active ? tr('world.chooseASchool') : active.name} ›</small></button>`
}
export function academy(p, index) {
  const r = rites[index],
    current = riteOf(p),
    chosen = r === current
  const change = current && !chosen
  const lock = p.level < 10 || p.combat > 0 || p.echo
  const blocked = lock || (change && (p.gold < fee || !atWaystone(p) || interiorAt(p.x) >= 0))
  const lessons = unlocks
    .map((min, j) => {
      const done = p.branches[r.index][j]
      const opts = r.perks
        .slice(j * 2, j * 2 + 2)
        .map(
          ([name, perk], k) =>
            `<button data-do="branch:${j}:${k + 1}" class="${done === k + 1 ? 'learned' : ''}" ${!chosen || done || lock || p.level < min ? 'disabled' : ''}>${done === k + 1 ? '✓ ' : ''}${name}<small>${localLabel(perk)}</small></button>`,
        )
        .join('')
      return `<div class="lesson"><small>${tr('world.lv2')} ${min}</small>${opts}</div>`
    })
    .join('')
  return `<div class="academy" style="--flame:${r.color}">
 <div class="orderTabs">${rites.map((t) => `<button data-do="see:${t.index}" aria-pressed="${r === t}" style="--ink:${t.color}">${crest(t.index)}${t.title}</button>`).join('')}</div>
 <div class="study">
 <div class="regalia"><canvas id="speaker" width="456" height="512" aria-label="${tr('labels.gear.inEquipment', { school: r.title })}"></canvas><small>${r.title} · ${chosen ? tr('world.active') : tr('world.preview')}</small></div>
 <section>
 <div class="ritual"><h3>${r.name}</h3><small>${signatureKey()} · ${signatureCost} ${tr('world.mana2')} ${signatureTime}s</small></div>
 <p>${localLabel(r.description)}</p>${lessons}
 ${chosen ? `<small>${tr('world.chooseOnePermanentGiftPerRow')}</small>` : `<button data-do="school:${r.index}" class="primary" ${blocked ? 'disabled' : ''}>${p.level < 10 ? tr('world.unlockAtLevel10') : lock ? tr('world.leaveCombatFirst') : change ? `${tr('world.changeSchool')} ` + fee + ' ' + tr('labels.gear.gold') : `${tr('world.becomeA')} ` + r.title}</button>`}
 <small>${change ? `${tr('world.changeAtAnOutdoorWaystoneYou')} ` + p.gold + ' ' + tr('labels.gear.gold') + '.' : chosen ? tr('world.schoolSpellsAreSealedDuringClan') : tr('world.yourFirstSchoolIsFreeChanging')}</small>
 </section></div></div>`
}
function signatureKey() {
  return document.body.classList.contains('usingPad') ? 'Y' : 'X'
}
export function ultimateButton(el, p, fighter) {
  const r = riteOf(p)
  el.hidden = !r || fighter
  if (el.hidden) return
  const key = signatureKey()
  if (el.dataset.school !== r.key || el.dataset.shortcut !== key) {
    el.dataset.school = r.key
    el.dataset.shortcut = key
    el.style.setProperty('--ink', r.color)
    el.querySelector('span').innerHTML = crest(r.index)
    el.title = el.ariaLabel = r.name + ' (' + key + ') · ' + signatureCost + ' ' + tr('labels.gear.mana')
  }
  el.classList.toggle('dim', p.signatureCd > 0 || p.mp < signatureCost)
  el.querySelector('kbd').textContent = p.signatureCd > 0 ? Math.ceil(p.signatureCd) : key
}
