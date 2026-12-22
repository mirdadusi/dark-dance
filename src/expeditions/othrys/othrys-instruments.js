import { t as tr } from '../../i18n/index.js'
import { weightOf } from './othrys.js'

// Display only the server's committed weights. The ratio survives a reload.
// In SVG a positive angle lowers the right-hand tray.
export function scale(mask) {
  const weight = weightOf(mask),
    tilt = Math.atan((weight - 5) * 0.084),
    dx = 79 * Math.cos(tilt),
    dy = 79 * Math.sin(tilt)
  const pan = (x, y) =>
    `<path d="M${x - 29} ${
      y + 28
    }l29 -28 29 28q-29 17 -58 0h58" fill="none" stroke="#e4b272" stroke-width="1.7"/>`
  const stones = [1, 2, 3]
    .map((n, i) =>
      mask & (1 << i)
        ? `<path d="M${150 + dx - 20 + 14 * i} ${18 + dy}l-1 -8 6 -3 6 3 -1 8Z" fill="#ecd7ad"/>`
        : '',
    )
    .join('')
  return `<div class="starScale">
 <svg viewBox="0 0 300 108" width="300" aria-hidden="true">
 <path d="M118 97h64M139 96l11 -79 11 79M132 28h36" fill="none" stroke="#d59552" stroke-width="3"/>
 <g transform="translate(0 43)">
 <path d="M${150 - dx} ${-dy}L${150 + dx} ${dy}" stroke="#f4d396" stroke-width="4"/>
 <circle cx="150" r="6" fill="#281813" stroke="#f8c56d" stroke-width="3"/>
 ${pan(150 - dx, -dy) + pan(150 + dx, dy)}
 <path transform="translate(${150 - dx} ${-dy + 20})" d="M-8 6L0 -12 8 6Z" fill="#ed9764" stroke="#fff1b7"/>
 ${stones}
 </g></svg>
 <output aria-live="polite">${tr('journey.othrys.seed')} · 5 &nbsp; / &nbsp; ${tr('journey.othrys.stones')} · ${weight} &nbsp; ${
    weight < 5 ? tr('journey.othrys.tooLight') : weight > 5 ? tr('journey.othrys.tooHeavy') : tr('journey.othrys.level')
  }</output>
 </div>
 <div class="ironChoices">${[1, 2, 3]
   .map(
     (v, i) =>
       `<button class="framed" data-do="cog:${24 + i}" aria-pressed="${!!(mask & (1 << i))}">${v} ${
         v === 1 ? tr('journey.othrys.mark') : tr('journey.othrys.marks')
       }</button>`,
   )
   .join('')}</div>`
}
const stars =
  '<path d="M31 9l2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM55 6l1.5 4 4 1.5-4 1.5L55 17l-1.5-4-4-1.5 4-1.5Z"/>'
export function tracing() {
  return `<div class="ironChoices skyTracing">${[-11, 0, 11]
    .map(
      (dx, i) => `
 <button class="framed" data-do="cog:${27 + i}" aria-label="${tr('journey.othrys.tracing')}${i + 1}, ${
        [tr('journey.othrys.starsWestOfTheRings'), tr('journey.othrys.starsCentredInBothRings'), tr('journey.othrys.starsEastOfTheRings')][i]
      }">
 <svg viewBox="0 0 86 66" aria-hidden="true">
 <g stroke="#c1dfed" fill="none"><circle cx="31" cy="16" r="6.8"/><circle cx="55" cy="11.5" r="5.6"/>
 <path d="M10 60a34 34 0 0 1 27 -28v11h12V32a34 34 0 0 1 27 28" stroke-width="3"/>
 <path d="M27 60a16 16 0 0 1 32 0m-16 -23v24m-26 -21l26 20 26-20"/></g>
 <g transform="translate(${dx} 0)" fill="#ffb965">${stars}<path d="M39 28h8v13h-8Z"/><path d="M31 16L43 28 55 11.5" fill="none" stroke="#e79d52"/></g>
 </svg>${[tr('journey.eirn.west'), tr('journey.othrys.centre'), tr('journey.eirn.east')][i]}</button>`,
    )
    .join('')}</div>`
}
