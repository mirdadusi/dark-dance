import { t as tr } from '../../i18n/index.js'
// Display coordinates on a nautical chart. Air and sea passages stop at
// the parchment edge. None of these coordinates enter the simulation.
export const charts = [
  {
    label: [134, 341],
    coast: '#baa77b',
    glow: '#58b697',
    border: [
      [27, 241],
      [75, 253],
      [82, 285],
      [108, 254],
      [146, 230],
      [160, 249],
      [143, 283],
      [185, 267],
      [212, 291],
      [205, 338],
      [237, 350],
      [233, 376],
      [197, 399],
      [170, 391],
      [168, 427],
      [131, 452],
      [80, 423],
      [45, 414],
      [67, 369],
      [41, 341],
      [58, 322],
      [32, 307],
    ],
    ridges: [
      [87, 380],
      [117, 400],
      [153, 395],
      [178, 369],
    ],
    woods: [105, 303],
    start: [262, 271],
    bend: [242, 278],
    stops: [
      [196, 302],
      [131, 275],
      [76, 319],
    ],
  },
  {
    label: [536, 348],
    coast: '#b78a5d',
    glow: '#d57a4d',
    border: [
      [395, 310],
      [427, 288],
      [419, 253],
      [450, 226],
      [463, 242],
      [494, 193],
      [515, 224],
      [568, 183],
      [570, 228],
      [595, 211],
      [620, 230],
      [615, 269],
      [658, 265],
      [642, 308],
      [668, 375],
      [619, 413],
      [603, 392],
      [576, 437],
      [506, 421],
      [514, 402],
      [483, 374],
      [443, 400],
      [413, 381],
      [443, 340],
    ],
    ridges: [
      [490, 390],
      [534, 371],
      [560, 401],
      [581, 411],
      [614, 365],
      [637, 317],
    ],
    start: [344, 257],
    bend: [413, 233],
    stops: [
      [453, 288],
      [521, 251],
      [592, 284],
    ],
  },
  {
    label: [461, 115],
    coast: '#97aaac',
    glow: '#8fccee',
    border: [
      [279, 47],
      [330, 65],
      [331, 31],
      [387, 45],
      [408, 15],
      [445, 34],
      [482, 21],
      [522, 46],
      [558, 16],
      [616, 34],
      [607, 78],
      [626, 109],
      [588, 115],
      [611, 138],
      [554, 155],
      [572, 122],
      [504, 162],
      [537, 125],
      [489, 146],
      [459, 164],
      [433, 139],
      [395, 166],
      [411, 129],
      [365, 151],
      [382, 121],
      [344, 128],
      [315, 88],
    ],
    ridges: [
      [332, 77],
      [382, 60],
      [425, 53],
      [470, 76],
      [529, 55],
      [576, 72],
      [587, 99],
    ],
    start: [269, 176],
    bend: [241, 94],
    stops: [
      [337, 95],
      [427, 74],
      [535, 78],
    ],
  },
]
const vale = {
  label: [290, 224],
  coast: '#b1a67b',
  glow: '#fbd793',
  border: [
    [190, 155],
    [237, 122],
    [266, 151],
    [288, 128],
    [327, 160],
    [314, 181],
    [367, 204],
    [352, 246],
    [384, 273],
    [342, 301],
    [291, 281],
    [276, 305],
    [237, 259],
    [218, 205],
    [179, 194],
  ],
  ridges: [
    [204, 174],
    [237, 144],
    [259, 164],
    [302, 161],
    [335, 200],
  ],
  woods: [288, 243],
}
const fullCircle = 2 * Math.PI
const width = 700,
  height = 480
let paper
function engrave() {
  const plate = document.createElement('canvas')
  plate.width = 2 * width
  plate.height = 2 * height
  const c = plate.getContext('2d')
  c.scale(2, 2)
  c.lineCap = c.lineJoin = 'round'
  let seed = 50111
  const roll = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const line = (points, ink, size = 1, fill) => {
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    c.strokeStyle = ink
    c.lineWidth = size
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    c.stroke()
  }
  const sea = c.createRadialGradient(330, 226, 8, 330, 226, 443)
  sea.addColorStop(0, '#1b4754')
  sea.addColorStop(1, '#06161f')
  c.fillStyle = sea
  c.fillRect(0, 0, width, height)
  for (let i = 0; i < 2400; i++) {
    const x = roll() * width,
      y = roll() * height
    line(
      [
        [x, y],
        [x + 2, y - 0.8],
        [x + 4, y],
        [x + 6, y - 0.8],
        [x + 8, y],
      ],
      '#a9d8d629',
      0.45,
    )
  }
  for (const [x, y] of [
    [114, 102],
    [579, 393],
  ]) {
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * fullCircle
      line(
        [
          [x, y],
          [x + 800 * Math.sin(a), y + 800 * Math.cos(a)],
        ],
        '#e8c68932',
        0.65,
      )
    }
  }
  for (let x = 28; x < width; x += 46)
    line(
      [
        [x, 0],
        [x, height],
      ],
      '#d5debe1c',
      0.66,
    )
  for (let y = 10; y < height; y += 46)
    line(
      [
        [0, y],
        [width, y],
      ],
      '#d5debe1c',
      0.66,
    )
  // Vary the coast down to the finest inlet. Every render shares one plate.
  function coast([x, y], [a, b], n) {
    if (!n) return c.lineTo(a, b)
    const v = (roll() - 0.5) * 0.51
    const m = [(x + a) / 2 + v * (y - b), (y + b) / 2 + v * (a - x)]
    coast([x, y], m, n - 1)
    coast(m, [a, b], n - 1)
  }
  for (const region of [...charts, vale]) {
    const { coast: tint, border, ridges, woods } = region
    c.save()
    c.beginPath()
    c.moveTo(...border[0])
    border.forEach((start, i) => coast(start, border[(i + 1) % border.length], 5))
    c.closePath()
    for (const [n, color] of [
      [17, tint + '15'],
      [10, tint + '30'],
      [5, '#08171f'],
      [3.5, tint],
    ]) {
      c.strokeStyle = color
      c.lineWidth = n
      c.stroke()
    }
    const land = c.createRadialGradient(...region.label, 5, ...region.label, 141)
    land.addColorStop(0, '#403730')
    land.addColorStop(1, tint)
    c.fillStyle = land
    c.fill()
    c.clip()
    c.lineWidth = 7
    c.strokeStyle = '#2d3027bb'
    c.stroke()
    c.lineWidth = 4
    c.strokeStyle = tint
    c.stroke()
    for (let i = 0; i < 7000; i++) {
      const x = roll() * 700,
        y = roll() * 480
      line(
        [
          [x, y],
          [x + 3, y - 3],
        ],
        roll() > 0.5 ? '#240f0d57' : '#eee2b42b',
        0.65,
      )
    }
    if (woods) {
      for (let j = 0; j < 90; j++) {
        const x = woods[0] + (roll() - 0.5) * 139,
          y = woods[1] + (roll() - 0.5) * 55
        line(
          [
            [x - 2, y],
            [x, y - 6],
            [x + 1.9, y],
          ],
          '#23392f',
          0.7,
          '#405545',
        )
      }
    }
    for (let i = 0; i < ridges.length - 1; i++) {
      const [x, y] = ridges[i],
        [a, b] = ridges[i + 1]
      for (let k = 0; k < 5; k++) {
        const u = x + ((a - x) * k) / 5,
          v = y + ((b - y) * k) / 5 + roll() * 14
        const h = 7 + roll() * 18
        line(
          [
            [u - h * 0.73, v],
            [u, v - h],
            [u + h * 0.68, v],
          ],
          '#282722',
          1,
          tint,
        )
        line(
          [
            [u, v - h],
            [u + h * 0.69, v],
            [u - h * 0.18, v],
          ],
          '#2a262460',
          0.7,
          '#1e2b2bbd',
        )
        for (let l = 0.3; l <= 1; l += 0.21)
          line(
            [
              [u - h * l * 0.68, v - h + h * l],
              [u - h * l * 0.15, v - h + h * l * 0.66],
            ],
            '#211a1388',
            0.5,
          )
      }
    }
    c.restore()
  }
  for (let j = 0; j < 70; j++) {
    const [x, y] = [
      [200, 411],
      [605, 182],
      [223, 243],
      [414, 218],
      [323, 137],
    ][j % 5]
    const a = x + roll() * 56 - 28,
      b = y + roll() * 44 - 22,
      r = roll() * 3
    line(
      [
        [a - r, b],
        [a, b - r * 1.6],
        [a + r, b],
        [a - r, b],
      ],
      '#c5b68f',
      0.6,
      '#675a49',
    )
  }
  // Compass rose and graduation marks
  c.save()
  c.translate(114, 102)
  for (const r of [33, 37, 44, 51]) {
    c.strokeStyle = '#c9a971b3'
    c.lineWidth = r === 37 ? 2 : 0.8
    c.beginPath()
    c.arc(0, 0, r, 0, fullCircle)
    c.stroke()
  }
  for (let i = 0; i < 64; i++) {
    c.rotate(fullCircle / 64)
    line(
      [
        [0, 37],
        [0, i % 4 === 0 ? 44 : 40],
      ],
      '#d6ba81',
      0.8,
    )
    if (i % 8 === 7) {
      const h = i % 16 === 15 ? 63 : 36
      line(
        [
          [0, 0],
          [-7, 7],
          [0, h],
          [7, 7],
          [0, 0],
        ],
        '#f7d8a1',
        0.8,
        '#091519',
      )
      line(
        [
          [0, 0],
          [7, 7],
          [0, h],
        ],
        '#b5986d',
        0.5,
        '#d4b37a',
      )
    }
  }
  c.restore()
  c.textAlign = 'center'
  c.fillStyle = '#ffdea2'
  c.font = 'bold 14px Georgia'
  c.fillText(tr('map.north'), 114, 33)
  c.font = 'italic 19px Georgia'
  c.fillStyle = '#bfdbd3bc'
  c.save()
  c.translate(324, 392)
  c.rotate(-0.16)
  c.fillText('Sea of Exiles', 0, 0)
  c.restore()
  c.save()
  c.translate(326, 355)
  c.rotate(-0.07)
  line(
    [
      [-30, 0],
      [-23, 10],
      [14, 10],
      [31, -3],
      [17, 0],
      [-30, 0],
    ],
    '#ddb985',
    1.2,
    '#171c1e',
  )
  for (const [x, h] of [
    [-18, 24],
    [-3, 42],
    [13, 26],
  ]) {
    line(
      [
        [x, 0],
        [x, -h],
      ],
      '#dbc390',
    )
    line(
      [
        [x, -h],
        [x + 11, -7],
        [x, -6],
      ],
      '#fce1a7',
      0.6,
      '#c7ab75',
    )
    line(
      [
        [x, -h],
        [x - 8, -h + 2],
        [x, -h + 5],
      ],
      '#d9b477',
      0.55,
      '#863921',
    )
  }
  c.restore()
  const grain = c.getImageData(0, 0, plate.width, plate.height)
  for (let i = 0; i < grain.data.length; i += 4) {
    const value = (roll() - 0.5) * 24
    for (let j = 0; j < 3; j++) grain.data[i + j] += value
  }
  c.putImageData(grain, 0, 0)
  return plate
}

export function paintSeas(canvas, active, stop) {
  paper ??= engrave()
  const c = canvas.getContext('2d')
  c.setTransform(2, 0, 0, 2, 0, 0)
  c.drawImage(paper, 0, 0, width, height)
  for (const [index, region] of charts.entries()) {
    const { start, bend, stops } = region
    const selected = index === active
    c.strokeStyle = selected ? '#fff5b7' : '#d6c6a9a8'
    c.shadowColor = '#080c11'
    c.shadowBlur = 4
    c.lineWidth = selected ? 2.3 : 1.75
    c.setLineDash([6, 5])
    c.beginPath()
    c.moveTo(...start)
    c.quadraticCurveTo(...bend, ...stops[0])
    if (selected) for (const to of stops.slice(1)) c.lineTo(...to)
    c.stroke()
    c.setLineDash([])
    const point = (coords, r, color) => {
      c.beginPath()
      c.arc(...coords, r, 0, fullCircle)
      c.strokeStyle = '#171d1f'
      c.lineWidth = 1.6
      c.fillStyle = color
      c.fill()
      c.stroke()
    }
    point(start, 4, '#eccc87')
    if (selected) {
      for (const [i, coords] of stops.entries()) {
        if (i === stop) {
          c.shadowBlur = 20
          c.shadowColor = region.glow
          point(coords, 17, region.glow)
        }
        point(coords, 12, i === stop ? '#fff1c1' : '#101d22')
        c.shadowBlur = 0
        c.fillStyle = i === stop ? '#1a2a27' : '#ffdf95'
        c.font = 'bold 13px Georgia'
        c.textAlign = 'center'
        c.fillText(['I', 'II', 'III'][i], coords[0], coords[1] + 4.3)
      }
    }
    c.shadowBlur = 0
  }
}
