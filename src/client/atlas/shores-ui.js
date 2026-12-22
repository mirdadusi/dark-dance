import { horizons } from './new-horizons.js'
import { surveyPage, paintSurvey } from './horizon-charts.js'
import { shores, shoreStop } from './far-shores.js'
import { continents } from './crossings.js'
import { rehearsal } from './rehearsal.js'
import { turnModel } from '../codex/study-controls.js'

const selected = (i, j) => 'aria-pressed="' + (i === j) + '"'
const numerals = ['I', 'II', 'III', 'IV']

export function shorePage(i, j) {
  const site = shoreStop(i, j)
  if (!site) return ''
  const land = shores[i]
  return `<div class="farSpread" style="--tint:${land.color}">
  <div class="farPlate">
    <div class="farPicture" role="img" aria-label="Concept art · ${land.view}" style="--row:${i * 50}%">
      <div><small>${land.climate}</small><strong>${land.name}</strong></div>
    </div>
    <div class="farRoute" role="group" aria-label="${land.name} stops">
      ${land.stops
        .map(
          (stop, k) =>
            `<button data-way="${k}" ${selected(j, k)}><small>${numerals[k]} · ${
              stop.boss ? 'Dungeon' : 'City'
            }</small>${stop.name}</button>`,
        )
        .join('')}
    </div>
  </div>
  <div class="farLeaf" aria-live="polite">
    <small>${land.live ? 'Playable' : 'Planned'} ${site.boss ? 'dungeon' : 'city'} · Lv. ${site.level}</small>
    <h3>${site.name}</h3>
    <p>${site.place}</p>
    <strong>${site.boss ? 'Co-op · ' + site.boss : 'Quest · ' + land.quest}</strong>
    <div>${site.task}</div>
    ${
      site.boss
        ? `<button class="framed" data-rehearse>Rehearse encounter</button>`
        : land.live && j === 0
        ? `<button class="framed" data-via-${land.via.toLowerCase()}>Find the ${land.passage} to ${
            land.via
          } →</button>`
        : `<button class="framed" data-way="${j + 1}">Next · ${land.stops[j + 1].name} →</button>`
    }
  </div>
  </div>`
}
function lessonMarkup(fight) {
  return `<div class="farSpread lesson">
    <div class="farBoss" tabindex="0" aria-label="${fight.boss} · drag or use arrow keys to rotate">
      <canvas aria-label="${fight.boss}"></canvas>
      <span>Drag to turn</span>
    </div>
    <div class="farLeaf">
      <small>Practice only · ${fight.name}</small>
      <h3>${fight.boss}</h3>
      <div class="farRoles" role="group" aria-label="Rehearsal">
        <button data-role="solo" aria-pressed="true">Solo</button>
        <button data-role="duo" aria-pressed="false">Duo · simulated</button>
      </div>
      <div class="farStatus" role="status"></div>
      <div class="farClock"><i></i></div>
      <div class="farActions">${fight.actions
        .map((a, i) => `<button data-cue="${i}">${a}</button>`)
        .join('')}</div>
      <div class="farButtons"><button data-return>← Atlas</button><button class="framed" data-start>Start rehearsal</button></div>
    </div>
  </div>`
}

const parallax = ['moon', 'sun', 'strike']
const crown = ['east', 'west', 'shutterEast', 'shutterWest', 'strike']
const choir = ['low', 'high', 'echo', 'strike']
const crucible = ['vent', 'quench', 'steam', 'strike']

// Feed the existing encounter rigs with local animation data only. No
// roster lookup, input packet, simulation clock or combat action is involved.
export function bossPose(fight, run, time) {
  const active = run.phase === 'active'
  const open = active && run.cue.slot === 2
  const charge = active && !open
  const beat = (time % 2.8) - 0.55
  const pose = { portrait: true, alert: true, cast: charge && beat > 0 ? Math.max(0, 1 - beat / 0.82) : 0 }
  // A repeated bell or vent is a different pose on the third beat.
  // Read the score index rather than the action button number.
  const registers = fight.rig.variant === 'cantor' ? choir : fight.score === 'crucible' ? crucible : null
  if (registers) {
    if (active) pose.foundry = { phase: registers[run.index], remaining: run.remaining }
    pose.cast = 0
    return pose
  }
  switch (fight.rig.variant) {
    case 'vessa':
      pose.unveiled = Number(open)
      break
    case 'hadrun':
      pose.north = {
        meridian: { phase: open ? 'dive' : charge ? 'wake' : 'surface', remaining: run.remaining },
      }
      break
    case 'kiln':
    case 'azra': {
      const sequence = fight.rig.variant === 'kiln' ? parallax : crown
      if (active) pose.lunar = { phase: sequence[run.index], remaining: run.remaining }
      pose.cast = 0
      break
    }
    default:
      if (active && fight.phases)
        pose[fight.encounter ?? 'avara'] = { phase: fight.phases[run.index], remaining: run.remaining }
      pose.abyss = fight.rig.abyss
      pose.phase = open ? 2 : 1
  }
  return pose
}

function mountLesson(root, fight, studio, leave) {
  root.innerHTML = lessonMarkup(fight)
  const find = (s) => root.querySelector(s)
  const status = find('.farStatus'),
    start = find('[data-start]'),
    bar = find('.farClock i')
  const actions = root.querySelectorAll('[data-cue]')
  let duo = false,
    run = rehearsal(fight),
    last = null,
    stamp
  function update() {
    bar.style.transform = 'scaleX(' + run.remaining / run.cue.seconds + ')'
    const key = run.phase + run.index + duo
    if (stamp === key) return
    stamp = key
    const active = run.phase === 'active'
    let label = duo
      ? 'You lead each pair. A partner answers. Deliver the final strike yourself.'
      : 'Follow the highlighted actions before the bar runs out. Take both roles.'
    if (active)
      label =
        run.index + 1 + ' / ' + fight.cues.length + ' · ' + (run.assist ? 'Partner · ' : '') + run.cue.text
    if (run.phase === 'missed') label = run.reason + ' · Try the sequence again.'
    if (run.phase === 'complete') label = 'Opening mastered · The final strike landed.'
    status.textContent = label
    status.dataset.phase = run.phase
    start.textContent = active ? 'Restart' : run.phase === 'ready' ? 'Start rehearsal' : 'Try again'
    actions.forEach((b, i) => {
      b.disabled = !active || run.assist
      b.classList.toggle('lit', active && run.cue.slot === i)
    })
  }
  function advance() {
    const now = performance.now()
    if (last !== null) run.advance((now - last) / 1000)
    last = now
    update()
  }
  const study = (t, dt) => {
    advance()
    study.time += dt
    return bossPose(fight, run, study.time)
  }
  study.rate = 1
  study.time = 0
  const gear = {
    study,
    rig: fight.rig,
    yaw: fight.rig.variant === 'hadrun' ? -0.82 : -0.29,
    light: fight.rig.abyss != null ? 'forge' : 'studio',
  }
  turnModel(find('.farBoss'), () => gear)
  studio.show(find('canvas'), 'warden', gear)
  find('[data-return]').onclick = leave
  const roles = root.querySelectorAll('[data-role]')
  roles.forEach(
    (tab) =>
      (tab.onclick = () => {
        duo = tab.dataset.role === 'duo'
        roles.forEach((b) => b.setAttribute('aria-pressed', String(b === tab)))
        run = rehearsal(fight, duo)
        update()
      }),
  )
  start.onclick = () => {
    run.start()
    last = performance.now()
    update()
  }
  actions.forEach(
    (b, i) =>
      (b.onclick = () => {
        advance()
        run.press(i)
        update()
      }),
  )
  update()
}

export function mountShores(panel, studio) {
  const plate = panel.querySelector('.seaLayout'),
    page = panel.querySelector('.farAtlas')
  const title = panel.querySelector('#heading')
  const home = panel.querySelector('[data-future]')
  const survey = panel.querySelector('[data-surveys]')
  const host = page.querySelector('.farContent')
  let links,
    planned = false
  const bookmarks = [
    [0, 0],
    [0, 0],
  ]
  let land = 0,
    stop = 0
  function open(i, j, focus) {
    const text = planned ? surveyPage(i, j) : shorePage(i, j)
    if (!text) return
    land = i
    stop = j
    bookmarks[Number(planned)] = [i, j]
    const entry = (planned ? horizons : shores)[i]
    page.style.setProperty('--tint', entry.color)
    links.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)))
    page.querySelector('.farCaption').textContent =
      planned && !entry.live
        ? `${entry.quest} · ${entry.passage} from ${entry.origin} · ${entry.cycle}s cycle · Travel unavailable`
        : planned
        ? i === 2
          ? 'Open · Lethra → Avara → Mireth → Cliff railway at Yewbridge'
          : i === 1
          ? 'Open · Norrveil → Lethra → Avara → Reed barge at Tarnholt'
          : 'Open · Norrveil → Lethra → Halion → Kite ferry to Avara'
        : `Open · ${entry.via} → ${entry.origin} → ${entry.name}`
    host.innerHTML = text
    if (planned) paintSurvey(host.querySelector('canvas'), i)
    if (focus) host.querySelector(focus)?.focus({ preventScroll: true })
    panel.scrollTop = 0
  }
  function browse(proposals) {
    planned = proposals
    const entries = planned ? horizons : shores
    page.querySelector('.farPages').innerHTML =
      '<button data-live>← Live routes</button>' +
      entries
        .map(
          (s, i) =>
            `<button data-shore="${i}">${s.name}<small>Lv. ${s.stops[0].level}–${
              s.stops.at(-1).level
            }</small></button>`,
        )
        .join('')
    links = page.querySelectorAll('[data-shore]')
    plate.hidden = true
    page.hidden = false
    title.textContent = planned ? 'New Horizons' : 'The Far Shores'
    open(...bookmarks[Number(planned)])
    links[land].focus({ preventScroll: true })
  }
  home.onclick = () => browse(false)
  survey.onclick = () => browse(true)
  page.onclick = (e) => {
    const button = e.target.closest('button')
    if (!button) return
    const data = button.dataset
    const via = continents.findIndex((route) => button.hasAttribute('data-via-' + route.name.toLowerCase()))
    if (data.live != null || via >= 0) {
      host.replaceChildren()
      page.hidden = true
      plate.hidden = false
      title.textContent = 'Drowned Horizon'
      ;(planned ? survey : home).focus({ preventScroll: true })
      if (via >= 0) {
        plate.querySelector('[data-land="' + via + '"]').click()
        plate.querySelector('.seaOrigin')?.focus()
      }
      panel.scrollTop = 0
    } else if (data.shore != null) open(Number(data.shore), 0)
    else if (data.way != null) open(land, Number(data.way), '.farRoute [aria-pressed=true]')
    else if (data.rehearse != null) {
      mountLesson(host, planned ? horizons[land].stops[stop] : shoreStop(land, stop), studio, () =>
        open(land, stop, '[data-rehearse]'),
      )
      host.querySelector('[data-start]').focus({ preventScroll: true })
      panel.scrollTop = 0
    }
  }
}
export function shorePanel() {
  return `<section class="farAtlas" hidden>
    <div class="farPages" role="group" aria-label="Atlas pages"></div>
    <div class="farContent"></div>
    <div class="farCaption">Expedition charts</div>
  </section>`
}
