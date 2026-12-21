import { turnModel } from './study-controls.js'
import { likeness } from '../../core/lineage.js'
import { BESTIARY, SPELLS, spellFor } from '../../core/sim.js'
import { castDuration } from '../../core/spell-duration.js'

export const entries = [
  {
    kind: 'knight',
    art: 'knight',
    tag: 'Shield guard',
    tell: 'The shield rises first. Watch the sword arm draw back behind the rim.',
    counter:
      'Step clear of the marked circle as the blade rises. Cast Frost Nova to interrupt the blow, then shatter the ice with Arc Bolt.',
  },
  {
    kind: 'archer',
    art: 'archer',
    tag: 'Bow hunter',
    tell: 'The bow bends and the hunter fixes an arrow on your position.',
    counter:
      'Move across the line of fire as the string pulls taut. Close the gap while the hunter backs away.',
  },
  {
    kind: 'wraith',
    art: 'wraith',
    tag: 'Winged revenant',
    tell: 'The wings lift and the skull dips before a close strike.',
    counter: 'Leave room behind you. Freeze the Hollow as it closes, or Blink clear before it reaches you.',
  },
  {
    kind: 'mage',
    art: 'woman',
    tag: 'Mage  ·  Ice',
    spell: 2,
    armor: 6,
    weapon: 6,
    tell: 'A low sweep of the staff sends frost out in a ring.',
    counter:
      'Wait for enemies to gather within reach. The freeze breaks a windup, and an Arc Bolt against a frozen foe deals double damage.',
  },
  {
    kind: 'mage',
    art: 'man',
    tag: 'Mage  ·  Storm',
    spell: 4,
    armor: 5,
    weapon: 5,
    tell: 'The staff rises overhead as the mage gathers lightning.',
    counter:
      'Strike a group as it gathers around a single target. Keep enough mana in reserve to Blink out of danger.',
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
  'Watch the wrist turn as the bolt leaves the hand.',
  'The mage plants a foot and drives the staff forward.',
  'A broad sweep carries the frost outwards.',
  'The mage gathers low before slipping through the veil.',
  'The raised staff draws the storm down through the shoulders.',
]
function myEntry(p, spell) {
  const ability = spellFor(p, spell)
  return {
    kind: 'mage',
    tag: 'Your mage · ' + (p.level < ability.level ? 'Unlocks at Lv. ' + ability.level : 'Equipped gear'),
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
        ['Windup', Math.round(foe.delay * 1000) + ' ms'],
        ['Reach', foe.reach + ' m'],
        ['Recovery', foe.cd + ' s'],
      ]
    : [
        ['Mana', ability.cost],
        ['Range', ability.range + ' m'],
        ['Cooldown', ability.cd + ' s'],
      ]
  return `<small>${e.tag}</small><h3>${name(e)}</h3>
 <dl>${stats.map(([stat, value]) => `<div><dt>${stat}</dt><dd>${value}</dd></div>`).join('')}</dl>
 <p class="tell">${e.tell}</p>
 <strong>${foe ? 'How to evade' : 'How to cast'}</strong><p>${e.counter}</p>`
}
export function codex() {
  return `<div class="folio">
 <div class="studyArt">
 <div class="studyPrint" role="img"></div>
 <div class="studyActor" hidden><canvas></canvas></div>
 </div>
 <div class="studyCopy">
 <div class="studyTabs" role="group" aria-label="Combat studies">${entries
   .map(
     (e, i) =>
       `<button data-study="${i}" class="study-${e.art}" title="${name(e)}" aria-label="${name(
         e,
       )}"></button>`,
   )
   .join(
     '',
   )}<button data-self-study title="Your mage" aria-label="Your mage"><i class="likeness"></i></button></div>
 <div class="studySpells" hidden role="group" aria-label="Preview your spells">${SPELLS.map(
   (a, i) =>
     `<button data-replay="${i}" title="${a.name}" aria-label="${a.name}"><span class="tile" data-tile="${i}"></span></button>`,
 ).join('')}</div>
 <div aria-live="polite" class="studyText"></div>
 <div class="studyTools">
 <button class="framed" data-model>View attack</button>
 <button class="framed" data-slow aria-pressed="false" hidden>½ speed</button>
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
    toggle.textContent = personal ? 'Replay cast' : showModel ? 'View portrait' : 'View attack'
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
      canvas.ariaLabel = name(e) + ' · drag or use arrow keys to rotate'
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
