import { t as tr } from '../../i18n/index.js'
import { horizons } from './new-horizons.js'

const romans = ['I', 'II', 'III', 'IV']
const { min, max, sin, cos, hypot, floor, abs, PI } = Math
const ivory = '#fff0ce'
const hills = [
  [
    [11, 48, 1],
    [15, 43, 1.3],
    [19, 48, 0.67],
    [27, 52, 0.93],
    [71, 68, 0.8],
    [81, 65, 1.3],
    [87, 69, 0.65],
  ],
  [
    [49, 14, 1.4],
    [55, 17, 1],
    [60, 14, 0.82],
    [71, 57, 1.2],
    [77, 55, 1],
    [82, 61, 0.6],
  ],
  [
    [9, 56, 0.8],
    [16, 52, 1.26],
    [21, 47, 0.9],
    [47, 20, 0.96],
    [52, 17, 1.12],
    [68, 47, 0.92],
    [75, 82, 0.96],
  ],
]
const pages = new Map()

// Integer lattice interpolation yields a repeatable survey independent of
// the game seed. Coast distance drives shoals, contour ink and dry land.
function hash(x, y) {
  let n = Math.imul(x, 1310713) ^ Math.imul(y, 869971)
  n = Math.imul(n ^ (n >>> 16), 0x9e3779b1)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
function grain(x, y) {
  const i = floor(x),
    j = floor(y)
  const u = x - i,
    v = y - j
  const p = u * u * (3 - 2 * u),
    q = v * v * (3 - 2 * v)
  return (
    (1 - q) * ((1 - p) * hash(i, j) + p * hash(i + 1, j)) +
    q * ((1 - p) * hash(i, j + 1) + p * hash(i + 1, j + 1)) -
    0.5
  )
}
const inks = [
  [176, 131, 69],
  [62, 131, 111],
  [181, 99, 77],
]
function relief(i) {
  if (pages.has(i)) return pages.get(i)
  const paper = document.createElement('canvas'),
    w = (paper.width = 720),
    h = (paper.height = 432)
  const ctx = paper.getContext('2d')
  const image = ctx.createImageData(w, h)
  const previous = new Float32Array(w)
  const palette = inks[i]
  for (let row = 0; row < h; row++) {
    let left = 0
    for (let col = 0; col < w; col++) {
      const x = (col * 100) / w,
        y = (row * 100) / h
      const u = x + i * 91
      const sand = grain(u * 0.26, y * 0.34)
      const gravel = grain(u * 1.14, y * 1.88)
      const n = grain(u * 0.065, y * 0.079) + 0.48 * grain(u * 0.133, y * 0.131) + 0.24 * sand + 0.11 * gravel
      const river = x - 48 - 13 * sin(y * 0.091) - 7 * n
      const reach =
        i === 0
          ? hypot(x - 50 + (y - 50) * 0.38, (y - 50) * 0.81)
          : i === 1
          ? hypot(x - 50 - (y - 50) * 0.33, (y - 50) * 0.83)
          : hypot(x - 50, (y - 50) * 0.99)
      let z = 39 - reach + 17 * n
      if (i === 1) z = min(z, abs(river) - 3 + n * 5, abs(river - 28 * sin(y * 0.084)) - 1 + n * 2)
      if (i === 2)
        z = min(z, hypot(x - 54, y - 70) - 11 + 6 * n, abs(y - 62 - 0.34 * (x - 54) + 7 * n) - 1.75)
      const rock = 22 * n + 5 * gravel + min(z, 7) + 0.09 * z
      const slope = min(1.3, max(-0.68, (2 * rock - left - previous[col]) * 0.085))
      const shore = z <= 0
      const pixel = (row * w + col) * 4
      const level = shore ? max(0, 1 + z * 0.066) : 1
      const band = shore && z > -14 && z % 3 > -0.34
      const fade = 1 - 0.57 * min(1, (hypot(x - 50, y - 50) / 61) ** 3)
      const line = abs(z) < 0.59 ? 116 : band ? 25 : 0
      const texture = hash(col, row) * 13 + 7 * sand
      for (let k = 0; k < 3; k++) {
        const ocean = [9, 26, 38][k] + level * [10, 32, 39][k] + n * 14
        const pigment = palette[k] * (0.72 + slope * 0.58 + n * 0.35) + rock * 0.95
        image.data[pixel + k] = ((shore ? ocean : pigment) + line + texture) * fade
      }
      image.data[pixel + 3] = 255
      left = previous[col] = rock
    }
  }
  ctx.putImageData(image, 0, 0)
  pages.set(i, paper)
  return paper
}

function peak(ctx, x, y, r) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(r, r)
  ctx.lineWidth = 0.85
  ctx.strokeStyle = '#281e19'
  ctx.fillStyle = '#594d3d'
  const ridge = new Path2D('M-28 4 L-17 -8 -12 -9 0 -36 6 -29 9 -20 12 -23 20 -7 28 2Z')
  ctx.fill(ridge)
  ctx.stroke(ridge)
  ctx.fillStyle = '#e2d4b8'
  ctx.fill(new Path2D('M-22 0 L-11 -10 0 -35 5 -25 0 -28 -6 -11 -4 -16 1 -18 -3 -12 -2 -3 -8 -10Z'))
  for (let j = 0; j < 6; j++) {
    ctx.beginPath()
    ctx.moveTo(j * 2.7, -23 + j * 3)
    ctx.lineTo(j * 3.4 + 6, -9 + j * 2)
    ctx.stroke()
  }
  ctx.restore()
}
function rose(ctx, x, y) {
  ctx.save()
  ctx.translate(x, y)
  ctx.strokeStyle = '#e1ca9399'
  ctx.lineWidth = 0.9
  for (const r of [22, 30, 34]) {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, 2 * PI)
    ctx.stroke()
  }
  for (let j = 0; j < 8; j++) {
    const d = j % 2 ? 25 : 41
    ctx.fillStyle = '#fbe0ad'
    ctx.beginPath()
    ctx.moveTo(0, -d)
    ctx.lineTo(-5.4, 0)
    ctx.lineTo(0, 0)
    ctx.fill()
    ctx.rotate(PI / 4)
  }
  ctx.fillStyle = '#ffedcd'
  ctx.font = '600 17px Georgia'
  ctx.textAlign = 'center'
  ctx.fillText(tr('map.north'), 0, -45)
  ctx.restore()
}

export function paintSurvey(canvas, i) {
  const ctx = canvas.getContext('2d')
  const land = horizons[i]
  const grid = land.stops.map((s) => [s.pin[0] * 7.2, s.pin[1] * 4.32])
  ctx.drawImage(relief(i), 0, 0)
  ctx.strokeStyle = '#fbe3ad28'
  ctx.lineWidth = 0.8
  for (let ring = 58; ring < 550; ring += 58) {
    ctx.beginPath()
    ctx.arc(...grid[0], ring, 0, PI * 2)
    ctx.stroke()
  }
  for (let n = 0; n < 16; n++) {
    ctx.beginPath()
    ctx.moveTo(...grid[0])
    ctx.lineTo(grid[0][0] + 900 * cos((n * PI) / 8), grid[0][1] + 900 * sin((n * PI) / 8))
    ctx.stroke()
  }
  if (i === 1) {
    for (let j = 0; j < 240; j++) {
      const x = 135 + hash(j, 8) * 437,
        y = 63 + hash(j, 4) * 274
      if (hypot(x - 340, y - 204) < 94 || grid.some(([u, v]) => hypot(x - u, y - v) < 40)) continue
      const h = 7 + hash(j, 1) * 18
      ctx.fillStyle = '#122d24c4'
      ctx.beginPath()
      ctx.moveTo(x, y - h)
      ctx.lineTo(x - 5, y)
      ctx.lineTo(x + 6, y)
      ctx.fill()
      ctx.fillStyle = '#b9cc8585'
      ctx.fillRect(x - 2, y - h * 0.51, 1.25, h * 0.43)
    }
  }
  for (const [x, y, r] of hills[i]) peak(ctx, 7.2 * x, 4.32 * y, r)
  rose(ctx, i === 1 ? 640 : 73, 78)
  const route = new Path2D()
  route.moveTo(...grid[0])
  for (let j = 1; j < grid.length; j++) {
    const [x, y] = grid[j],
      [u, v] = grid[j - 1]
    route.bezierCurveTo(u + 0.23 * (x - u), v - 65, x - 0.27 * (x - u), y + 46, x, y)
  }
  ctx.lineWidth = 7
  ctx.strokeStyle = '#110d08af'
  ctx.stroke(route)
  ctx.setLineDash([6, 6])
  ctx.strokeStyle = ivory
  ctx.lineWidth = 2.8
  ctx.stroke(route)
  ctx.setLineDash([])
  ctx.strokeStyle = '#dfbe7d88'
  ctx.lineWidth = 1.5
  ctx.strokeRect(8, 8, 704, 416)
}

export function surveyPage(i, j) {
  const land = horizons[i],
    stop = land?.stops[j]
  if (!stop) return ''
  const buttons = (pin) =>
    land.stops
      .map((s, k) => {
        const label = (s.boss ? tr('map.dungeon') : tr('map.city')) + ' · ' + s.name
        const visual = pin
          ? 'class="chartPin" style="left:' + s.pin[0] + '%;top:' + s.pin[1] + '%" tabindex="-1"'
          : ''
        return (
          '<button data-way="' +
          k +
          '" ' +
          visual +
          ' aria-label="' +
          label +
          '" aria-pressed="' +
          (k === j) +
          '">' +
          (pin
            ? romans[k]
            : '<small>' + romans[k] + ' · ' + (s.boss ? tr('map.dungeon') : tr('map.city')) + '</small>' + s.name) +
          '</button>'
        )
      })
      .join('')
  return `<div class="farSpread survey" style="--tint:${land.color}">
  <div class="farPlate">
    <div class="surveySheet" role="group" aria-label="${tr('map.route', { land: land.name })}">
      <canvas width="720" height="432" aria-hidden="true"></canvas>${buttons(true)}
    </div>
    <div class="farRoute" role="group" aria-label="${tr('map.stops', { land: land.name })}">${buttons(false)}</div>
  </div>
  <div class="farLeaf" aria-live="polite">
    <small>${stop.boss
      ? land.live ? tr('map.openDungeon') : tr('map.plannedDungeon')
      : land.live ? tr('map.openCity') : tr('map.plannedCity')} · ${tr('map.level')} ${stop.level}</small>
    <h3>${stop.name}</h3>
    <p>${stop.place}</p>
    <strong>${stop.quest}</strong>
    <div>${stop.task}</div>
    ${
      stop.boss
        ? `<div class="surveyNote">${stop.counter}</div><button class="framed" data-rehearse>${tr('map.rehearse')} · ${stop.boss}</button>`
        : land.live
        ? `<div class="surveyNote">${land.travel}</div><button class="framed" data-via-norrveil>${tr('map.icebreaker')} →</button>`
        : `<div class="surveyNote">${land.travel}</div><button class="framed" data-way="${j + 1}">${tr('map.next')} · ${
            land.stops[j + 1].name
          } →</button>`
    }
  </div></div>`
}
