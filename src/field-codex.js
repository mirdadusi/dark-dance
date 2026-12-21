import { BESTIARY, SPELLS } from './sim.js'
import { castDuration } from './spell-duration.js'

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
      weapon: entry.weapon,
      armor: entry.armor,
      appearance: entry.art,
    }
  }
  play.rate = 1
  return play
}

export function profile(e) {
  const foe = BESTIARY[e.kind],
    ability = SPELLS[e.spell]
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
   .join('')}</div>
 <div aria-live="polite" class="studyText"></div>
 <div class="studyTools">
 <button class="framed" data-model>View attack</button>
 <button class="framed" data-slow aria-pressed="false" hidden>½ speed</button>
 </div>
 </div></div>`
}
export function mountCodex(panel, studio) {
  const find = (s) => panel.querySelector(s)
  const actor = find('.studyActor'),
    art = find('.studyPrint'),
    toggle = find('[data-model]'),
    slow = find('[data-slow]'),
    tabs = panel.querySelectorAll('[data-study]')
  let index = 0,
    showModel = false,
    gear
  function select(i) {
    index = i
    const e = entries[i]
    tabs.forEach((tab, k) => tab.setAttribute('aria-pressed', String(k === i)))
    art.className = 'studyPrint study-' + e.art
    art.setAttribute('aria-label', name(e) + ' illustration')
    find('.studyText').innerHTML = profile(e)
    actor.hidden = !showModel
    art.hidden = showModel
    toggle.textContent = showModel ? 'View portrait' : 'View attack'
    toggle.setAttribute('aria-pressed', String(showModel))
    slow.hidden = !showModel
    if (showModel) {
      gear = { study: attackStudy(e), yaw: -0.32, light: 'studio' }
      gear.study.rate = slow.getAttribute('aria-pressed') === 'true' ? 0.5 : 1
      const canvas = find('canvas')
      canvas.ariaLabel = name(e) + ' · drag or use arrow keys to rotate'
      actor.tabIndex = 0
      studio.show(canvas, e.kind, gear)
    }
  }
  tabs.forEach((tab, i) => (tab.onclick = () => select(i)))
  toggle.onclick = () => {
    showModel = !showModel
    select(index)
  }
  slow.onclick = () => {
    gear.study.rate = gear.study.rate === 1 ? 0.5 : 1
    slow.setAttribute('aria-pressed', String(gear.study.rate === 0.5))
  }
  let start
  actor.onpointerdown = (e) => {
    actor.setPointerCapture(e.pointerId)
    start = e.clientX
  }
  actor.onpointermove = (e) => {
    if (!actor.hasPointerCapture(e.pointerId)) return
    gear.yaw += (e.clientX - start) * 0.017
    start = e.clientX
  }
  actor.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      gear.yaw += e.key === 'ArrowLeft' ? -0.24 : 0.24
    }
  }
  select(index)
}
