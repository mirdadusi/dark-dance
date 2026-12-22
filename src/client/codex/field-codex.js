import { t as tr } from '../../i18n/index.js'
import { turnModel } from './study-controls.js'
import { likeness } from '../../core/lineage.js'
import { BESTIARY, SPELLS, spellFor } from '../../core/sim.js'
import { castDuration } from '../../core/spell-duration.js'

export const entries = [
  {
    kind: 'knight',
    art: 'knight',
    tag: tr('world.shieldGuard'),
    tell: tr('world.theShieldRisesFirstWatchThe'),
    counter:
      tr('world.stepClearOfTheMarkedCircle'),
  },
  {
    kind: 'archer',
    art: 'archer',
    tag: tr('world.bowHunter'),
    tell: tr('world.theBowBendsAndTheHunter'),
    counter:
      tr('world.moveAcrossTheLineOfFire'),
  },
  {
    kind: 'wraith',
    art: 'wraith',
    tag: tr('world.wingedRevenant'),
    tell: tr('world.theWingsLiftAndTheSkull'),
    counter: tr('world.leaveRoomBehindYouFreezeThe'),
  },
  {
    kind: 'mage',
    art: 'woman',
    tag: tr('world.mageIce'),
    spell: 2,
    armor: 6,
    weapon: 6,
    tell: tr('world.aLowSweepOfTheStaff'),
    counter:
      tr('world.waitForEnemiesToGatherWithin'),
  },
  {
    kind: 'mage',
    art: 'man',
    tag: tr('world.mageStorm'),
    spell: 4,
    armor: 5,
    weapon: 5,
    tell: tr('world.theStaffRisesOverheadAsThe'),
    counter:
      tr('world.strikeAGroupAsItGathers'),
  },
]
const name = (e) => (e.kind === 'mage' ? SPELLS[e.spell].name : BESTIARY[e.kind].name)

// Give each demonstration its own local clock. Alter the elapsed time passed
// to the same rig as the battlefield, never the live cooldown or spell state.
export function attackStudy(entry) {
  const enemy = BESTIARY[entry.kind]
  const duration = enemy?.delay ?? castDuration(entry.spell)
  let elapsed = 0
  function play(t, dt) {
    elapsed += dt * play.rate
    play.time = elapsed
    const phase = (elapsed % (duration + 1.65)) - 0.45
    const cast = phase < 0 ? 0 : Math.max(0, 1 - phase / duration)
    return {
      cast,
      alert: true,
      spell: entry.spell,
      portrait: true,
      study: true,
      weapon: entry.weapon,
      armor: entry.armor,
      appearance: entry.art,
      ...entry.gear,
    }
  }
  play.rate = 1
  return play
}

export function mageStudy(p, spell) {
  const { appearance, darkElf, dwarf, school, starMantle, sunMantle, eirnQuest, armor, weapon } = p
  // Feed only the equipped levels into the forge overlay, never a live inventory.
  const forged = {
    armor: { [armor]: p.forged?.armor?.[armor] },
    weapon: { [weapon]: p.forged?.weapon?.[weapon] },
  }
  const gear = { darkElf, dwarf, school, starMantle, sunMantle, eirnQuest, forged, hue: p.hues?.[spell] || 0 }
  return attackStudy({ kind: 'mage', spell, art: appearance, weapon, armor, gear })
}
const motions = [
  tr('world.watchTheWristTurnAsThe'),
  tr('world.theMagePlantsAFootAnd'),
  tr('world.aBroadSweepCarriesTheFrost'),
  tr('world.theMageGathersLowBeforeSlipping'),
  tr('world.theRaisedStaffDrawsTheStorm'),
]
function myEntry(p, spell) {
  const ability = spellFor(p, spell)
  return {
    kind: 'mage',
    tag: `${tr('world.yourMage')} ` + (p.level < ability.level ? `${tr('world.unlocksAtLv')} ` + ability.level : tr('world.equippedGear')),
    spell,
    ability,
    tell: motions[spell],
    counter: ability.description,
  }
}
export function profile(e) {
  const foe = BESTIARY[e.kind],
    ability = e.ability ?? SPELLS[e.spell]
  const stats = foe
    ? [
        [tr('world.windup'), Math.round(foe.delay * 1000) + ' ms'],
        [tr('world.reach'), foe.reach + ' m'],
        [tr('world.recovery'), foe.cd + ' s'],
      ]
    : [
        [tr('world.mana3'), ability.cost],
        [tr('world.range'), ability.range + ' m'],
        [tr('world.cooldown'), ability.cd + ' s'],
      ]
  return `<small>${e.tag}</small><h3>${name(e)}</h3>
 <dl>${stats.map(([stat, value]) => `<div><dt>${stat}</dt><dd>${value}</dd></div>`).join('')}</dl>
 <p class="tell">${e.tell}</p>
 <strong>${foe ? tr('world.howToEvade') : tr('world.howToCast')}</strong><p>${e.counter}</p>`
}
export function codex() {
  return `<div class="folio">
 <div class="studyArt">
 <div class="studyPrint" role="img"></div>
 <div class="studyActor" hidden><canvas></canvas></div>
 </div>
 <div class="studyCopy">
 <div class="studyTabs" role="group" aria-label="${tr('world.combatStudies')}">${entries
   .map(
     (e, i) =>
       `<button data-study="${i}" class="study-${e.art}" title="${name(e)}" aria-label="${name(
         e,
       )}"></button>`,
   )
   .join(
     '',
   )}<button data-self-study title="${tr('world.yourMage2')}" aria-label="${tr('world.yourMage2')}"><i class="likeness"></i></button></div>
 <div class="studySpells" hidden role="group" aria-label="${tr('world.previewYourSpells')}">${SPELLS.map(
   (a, i) =>
     `<button data-replay="${i}" title="${a.name}" aria-label="${a.name}"><span class="tile" data-tile="${i}"></span></button>`,
 ).join('')}</div>
 <div aria-live="polite" class="studyText"></div>
 <div class="studyTools">
 <button class="framed" data-model>${tr('world.viewAttack')}</button>
 <button class="framed" data-slow aria-pressed="false" hidden>${tr('world.speed')}</button>
 </div>
 </div></div>`
}
export function mountCodex(panel, studio, hero) {
  const find = (s) => panel.querySelector(s)
  const actor = find('.studyActor'),
    art = find('.studyPrint'),
    toggle = find('[data-model]'),
    slow = find('[data-slow]'),
    tabs = panel.querySelectorAll('[data-study]')
  const self = find('[data-self-study]')
  const spells = find('.studySpells')
  const buttons = spells.querySelectorAll('button')
  self.querySelector('i').className = 'likeness ' + likeness(hero)
  let spell = 0
  let index = 0,
    showModel = false,
    gear
  function select(i) {
    index = i
    const personal = i === -1
    self.setAttribute('aria-pressed', String(personal))
    spells.hidden = !personal
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === spell)))
    const e = personal ? myEntry(hero, spell) : entries[i]
    tabs.forEach((tab, k) => tab.setAttribute('aria-pressed', String(k === i)))
    art.className = 'studyPrint study-' + e.art
    art.setAttribute('aria-label', name(e) + ' illustration')
    find('.studyText').innerHTML = profile(e)
    actor.hidden = !showModel
    art.hidden = showModel
    toggle.textContent = personal ? tr('world.replayCast') : showModel ? tr('world.viewPortrait') : tr('world.viewAttack')
    toggle.setAttribute('aria-pressed', String(showModel))
    slow.hidden = !showModel
    if (showModel) {
      gear = {
        study: personal ? mageStudy(hero, spell) : attackStudy(e),
        yaw: personal && gear?.personal ? gear.yaw : -0.32,
        light: 'studio',
        personal,
        dwarf: personal && hero.dwarf,
        raised: e.spell === 4,
      }
      gear.study.rate = slow.getAttribute('aria-pressed') === 'true' ? 0.5 : 1
      const canvas = find('canvas')
      canvas.ariaLabel = name(e) + ` ${tr('world.dragOrUseArrowKeysTo')}`
      actor.tabIndex = 0
      studio.show(canvas, e.kind, gear)
    }
  }
  tabs.forEach((tab, i) => (tab.onclick = () => select(i)))
  self.onclick = () => {
    showModel = true
    select(-1)
  }
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        spell = i
        select(-1)
      }),
  )
  toggle.onclick = () => {
    showModel = index === -1 || !showModel
    select(index)
  }
  slow.onclick = () => {
    gear.study.rate = gear.study.rate === 1 ? 0.5 : 1
    slow.setAttribute('aria-pressed', String(gear.study.rate === 0.5))
  }
  turnModel(actor, () => gear)
  select(index)
}
