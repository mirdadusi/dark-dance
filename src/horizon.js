import { charts, paintSeas } from './sea-chart.js'
import { WAYPOINTS } from './places.js'

// Eirn and Orsava are playable. Each crossing resolves by name to a live
// waystone. No future site is assigned a world coordinate or a travel ID.
export const continents = [
  {
    name: 'Eirn',
    origin: 'Fen of Bells',
    climate: 'The drowned coast',
    color: '#91e5cb',
    quest: 'The Names Below',
    areas: [
      {
        name: 'Widow’s Sound',
        level: 16,
        story: 'The cormorants bring home wedding rings. Ferryman Linn recognises his own.',
        task: 'Board at the Fen of Bells. Meet Linn, then carry the wedding skiff’s bell rope to Gullwatch.',
      },
      {
        name: 'Orchard of Masts',
        level: 18,
        story: 'Trees grow through the hulls of a lost fleet. Their bark whispers the names of the crew.',
        task: 'Turn the three capstans to raise the flagship. Read the log to find the missing bell.',
      },
      {
        name: 'Salt Cathedral',
        level: 20,
        boss: 'Vessa, the Brine Bride',
        story:
          'Vessa has waited a century beneath the tide, ringing the names of sailors who never came ashore.',
        task: 'Ring the missing bell to expose Vessa. Dodge the flooding aisles and return Linn’s ring.',
      },
    ],
  },
  {
    name: 'Orsava',
    origin: 'The Red Scar',
    climate: 'The glass desert',
    color: '#ffc28a',
    quest: 'A Furnace for the Sun',
    areas: [
      {
        name: 'Cinder Steps',
        level: 19,
        story: 'Three shadows follow the glassmaker Iven. Only one belongs to a living man.',
        task: 'Board the barge at the Red Scar. Follow Iven’s caravan shade to rescue Nima from the mirror hounds.',
      },
      {
        name: 'Kiln of Mirrors',
        level: 21,
        boss: 'The Many-Faced One',
        story: 'An upside-down city hangs beneath a bridge of glass. Its streets catch fire at noon.',
        task: 'Visit Sada in Veyra. Align both mirrors and dodge the spells reflected by the Many-Faced One.',
      },
      {
        name: 'The Inverted Court',
        level: 23,
        boss: 'Azra of the Second Sun',
        story: 'The empress keeps a second dawn in a copper cage. When it rises, the floor becomes the sky.',
        task: 'Hold the lit anchor through each inversion. Turn Azra’s beam against the cage and break the false dawn.',
      },
    ],
  },
  {
    name: 'Norrveil',
    origin: 'Stormglass Ridge',
    climate: 'The polar fjords',
    color: '#abdaff',
    quest: 'Where the Stars Fell',
    areas: [
      {
        name: 'Hushwater',
        level: 21,
        story: 'Soren marked a fallen star here. Under the ice, its light still moves against the current.',
        task: 'Meet Yrsa in Hushwater, reclaim the fallen star and take it to Organist Torven in Skallvik.',
      },
      {
        name: 'The Tilted Abbey',
        level: 23,
        boss: 'The Hollow Cantor',
        story: 'A glacier has carried the abbey a mile inland. The monks are still singing in their sleep.',
        task: 'Trace Soren’s star chart on the glacial organ. Silence the hunting choir before it fractures the vault.',
      },
      {
        name: 'The Black Meridian',
        level: 25,
        boss: 'Hadrun, Eater of Stars',
        story: 'Every night Hadrun swallows another constellation. Tonight the last one hangs over the Vale.',
        task: 'Relay the lantern between safe floes. When Hadrun dives, cast into his reflection to restore the sky.',
      },
    ],
  },
]

const at = (list, i) => (Number.isInteger(i) && i >= 0 && i < list.length ? list[i] : null)
export function crossing(i) {
  const land = at(continents, i)
  return land ? WAYPOINTS.findIndex((w) => w.name === land.origin) : -1
}

export function expedition(i, j) {
  const land = at(continents, i)
  const area = land && at(land.areas, j)
  if (!area) return ''
  return `<div class="seaKicker">${i===0?'Playable coast':i===1?'Playable desert':'Playable fjords'} · Lv. ${land.areas[0].level}–${
    land.areas.at(-1).level
  }</div>
    <h3>${land.name}</h3>
    <div class="seaSubtitle">${land.climate}</div>
    <div class="seaStops" role="group" aria-label="Areas in ${land.name}">
      ${land.areas
        .map(
          (a, n) =>
            `<button data-stop="${n}" aria-pressed="${n === j}"><span>${['I', 'II', 'III'][n]}</span>${
              a.name
            }<small>Lv. ${a.level}</small></button>`,
        )
        .join('')}
    </div>
    <div class="seaTale" aria-live="polite">
      <strong>${area.boss ? 'Boss · ' + area.boss : 'Quest · ' + land.quest}</strong>
      <p>${area.story}</p>
      <div>${area.task}</div>
    </div>
    ${
      crossing(i) === -1
        ? ''
        : `<button class="seaOrigin">Locate ${land.origin}<span aria-hidden="true"> ↗</span><small>Ashen Vale · Show on current map</small></button>`
    }`
}

export function horizonPanel() {
  return `<div class="seaLayout">
    <div class="seaPlate">
      <div class="seaPaper">
        <canvas aria-label="Crossings from the Ashen Vale" width="1400" height="960"></canvas>
        <span class="seaHome">Ashen Vale</span>
        ${continents
          .map(
            (land, i) =>
              `<button data-land="${i}" style="${position(charts[i].label)};--tint:${
                land.color
              }" aria-label="Explore ${land.name}">${land.name}</button>`,
          )
          .join('')}
        <div class="seaPins"></div>
      </div>
      <div class="seaKey"><span>Vale · Eirn · Orsava · Norrveil</span><span>All crossings open</span></div>
    </div>
    <div class="seaBook"></div>
    <div class="seaFoot"></div>
  </div>`
}
const position = ([x, y]) => `left:${x / 7}%;top:${y / 4.8}%`

export function mountHorizon(panel, locate) {
  const page = panel.querySelector('.seaLayout')
  const book = page.querySelector('.seaBook')
  const lands = page.querySelectorAll('[data-land]')
  const pins = page.querySelector('.seaPins')
  let selected = 0
  function display(i, j) {
    const text = expedition(i, j)
    if (!text) return
    selected = i
    book.innerHTML = text
    const footer = page.querySelector('.seaFoot')
    const origin = book.querySelector('.seaOrigin')
    footer.replaceChildren()
    if (origin) footer.append(origin)
    book.style.setProperty('--tint', continents[i].color)
    book.scrollTop = 0
    lands.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)))
    pins.innerHTML = charts[i].stops
      .map(
        (coords, k) =>
          `<button tabindex="-1" aria-label="${
            continents[i].areas[k].name
          }" data-pin="${k}" style="${position(coords)}"></button>`,
      )
      .join('')
    paintSeas(page.querySelector('canvas'), i, j)
  }
  display(0, 0)
  page.onclick = (e) => {
    const button = e.target.closest('button')
    if (!button) return
    const { land, stop, pin } = button.dataset
    if (land != null) return display(Number(land), 0)
    if (stop != null || pin != null) {
      display(selected, Number(stop ?? pin))
      if (stop != null) book.querySelector('[aria-pressed=true]').focus({ preventScroll: true })
    }
    if (button.classList.contains('seaOrigin')) locate(crossing(selected))
  }
}
