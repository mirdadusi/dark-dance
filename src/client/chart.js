import { t as tr } from '../i18n/index.js'
import { rifts, RIFT_RANGE } from '../expeditions/rifts/rifts.js'
import { arenaZone, ring as arena } from '../world/arena.js'
import { finishNow, runSlices } from '../render/slices.js'
import { reaches } from '../world/frontier.js'
import { vaultAt, vaultTask, vaultBoss } from '../expeditions/vaults/vaults.js'
import { expeditionAt } from '../expeditions/regions.js'
import { journeys } from '../expeditions/expedition-ui.js'
import { floorAt } from '../expeditions/abyss/abyss-plan.js'
import { drawAbyss, floorPlaces } from '../expeditions/abyss/abyss-ui.js'
import { palaceFloors, cathedralFloors, palaceEdges, cathedralEdges, palacePillars } from '../world/palace-plan.js'
import { caveAt, fallAt, elders, FALLS, CAVES } from '../world/caverns.js'
import { caveWidth, caveRocks } from '../world/cave-floor.js'
import { springs, shrines } from '../core/pilgrimage.js'
import { BUILDINGS } from '../world/houses.js'
import { speakers, storyProps, storyMask, storyTargets } from '../world/stories.js'
import { isFighter, opponent, siegeTarget } from '../core/siege.js'
import { villagers } from '../core/quests.js'
import { hunts, ranks } from '../core/almanac.js'
import { SITES, roads, trail, clear, river, height } from '../world/land.js'

import {
  LIMIT,
  VILLAGES,
  CASTLES,
  DUNGEONS,
  ROOMS,
  buildingAt,
  WAYPOINTS,
  WILDS,
  interiorAt,
  entrance,
  throne,
  bossPoint,
  wingPoint,
} from '../world/places.js'
import { blueprint, depthFloors, depthEdges, houses, stalls } from '../world/plan.js'

const TAU = Math.PI * 2
const radius = LIMIT + 30
const scale = 3
let chart, drawing, preparing

function line(ctx, points, width, ink, closed = false, fill = null) {
  ctx.beginPath()
  ctx.moveTo(...points[0])
  for (let i = 1; i < points.length; ++i) ctx.lineTo(...points[i])
  if (closed) ctx.closePath()
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  ctx.strokeStyle = ink
  ctx.lineWidth = width
  ctx.stroke()
}
function ring(ctx, x, y, r, ink, width = 0, border = null) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  if (ink) {
    ctx.fillStyle = ink
    ctx.fill()
  }
  if (width) {
    ctx.lineWidth = width
    ctx.strokeStyle = border
    ctx.stroke()
  }
}

// Ink the fixed terrain only once. The miniature and the atlas crop from the
// same plate, so a change of map scale never moves a trail or river crossing.
export function prepareChart() {
  if (chart || preparing) return preparing
  drawing = makeChart()
  preparing = runSlices(drawing).catch((error) => {
    drawing = preparing = undefined
    throw error
  })
  return preparing
}

// Keep the high-volume paper grain loop out of the suspended iterator and
// return the exact random state used for the rest of the terrain engraving.
function grainRows(texture, width, row, end, seed) {
  for (let y = row; y < end; ++y) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    const grain = 22 + (seed >>> 0) * (2 / 4294967296)
    const stop = (y + 1) * width * 4
    for (let i = y * width * 4; i < stop; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0
      const light = grain + ((seed >>> 0) / 4294967296 - 0.5) * 15
      texture[i] = light
      texture[i + 1] = light + 8
      texture[i + 2] = light + 14
      texture[i + 3] = 255
    }
  }
  return seed
}

function* makeChart() {
  const plate = document.createElement('canvas')
  const s = (plate.width = plate.height = radius * 2 * scale)
  const ctx = plate.getContext('2d')
  let seed = 907184
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
  const paper = ctx.createImageData(s, s)
  for (let y = 0; y < s; y += 24) {
    yield
    seed = grainRows(paper.data, s, y, Math.min(s, y + 24), seed)
  }
  ctx.putImageData(paper, 0, 0)
  yield
  ctx.translate(s / 2, s / 2)
  ctx.scale(scale, scale)
  ctx.lineJoin = ctx.lineCap = 'round'
  for (let i = 0; i < 850; ++i) {
    if (i % 50 === 0) yield
    const x = (rand() * 2 - 1) * radius,
      z = (rand() * 2 - 1) * radius,
      r = 2 + rand() * 18
    const wash = ctx.createRadialGradient(x, z, 0, x, z, r)
    wash.addColorStop(0, i % 3 ? '#78899521' : '#03070bc2')
    wash.addColorStop(1, '#2b414700')
    ctx.fillStyle = wash
    ctx.fillRect(x - r, z - r, r * 2, r * 2)
  }

  for (const [x, z, color] of [
    [-257, 58, '#a2603377'],
    [-19, 266, '#3b846b55'],
    [269, 38, '#91372a82'],
  ]) {
    const wash = ctx.createRadialGradient(x, z, 24, x, z, 174)
    wash.addColorStop(0, color)
    wash.addColorStop(1, '#00000000')
    ctx.fillStyle = wash
    ctx.fillRect(x - 174, z - 174, 348, 348)
  }
  const frost = ctx.createLinearGradient(0, -84, 0, -LIMIT)
  frost.addColorStop(0, '#42617a00')
  frost.addColorStop(1, '#82b2d867')
  ctx.fillStyle = frost
  ctx.fillRect(-LIMIT, -LIMIT, 2 * LIMIT, LIMIT - 84)
  const grid = Math.floor(LIMIT / 20) * 20
  for (let i = -grid; i <= grid; i += 20) {
    line(
      ctx,
      [
        [i, -LIMIT],
        [i, LIMIT],
      ],
      0.1,
      '#dae2d722',
    )
    line(
      ctx,
      [
        [-LIMIT, i],
        [LIMIT, i],
      ],
      0.1,
      '#dae2d722',
    )
  }
  const banks = []
  for (let z = -radius; z <= radius; z += 0.4) banks.push([river(z) + (rand() - 0.5) * 0.24, z])
  for (const [width, ink] of [
    [5.3, '#4e819055'],
    [4.5, '#a3a79276'],
    [4.1, '#1b2e37'],
    [3.6, '#377188'],
    [3.1, '#264e62'],
    [2, '#183a50'],
  ]) {
    line(ctx, banks, width, ink)
  }
  for (let i = 0; i < 270; ++i) {
    const z = (rand() - 0.5) * 2 * LIMIT,
      dx = rand() * 3 - 1.5
    const mark = [0, 0.45, 0.95].map((d) => [river(z + d) + dx + 0.09 * rand(), z + d])
    line(ctx, mark, 0.11, '#9ccfe788')
  }

  for (let z = -LIMIT - 4; z < LIMIT + 4; z += 3.78) {
    yield
    for (let x = -LIMIT - 4; x < LIMIT + 4; x += 3.96) {
      const a = x + rand() * 1.64,
        b = z + rand() * 1.46
      const road = trail(a, b)
      if (road < 2.4 || clear(a, b) < -0.5 || Math.abs(a - river(b)) < 3.25) continue
      const elevation = height(a, b, road)
      const alpine = elevation > 4.5
      const forest = !alpine && Math.max(Math.abs(a), b) > 106
      const hill = !forest && elevation > 0.85
      if (alpine && rand() > 0.21) continue
      if (rand() > 0.71 + Math.sin(a * 0.31) * Math.cos(b * 0.36) * 0.49 && !hill) continue
      ctx.save()
      ctx.translate(a, b)
      const size = 0.52 + rand() * 0.54
      ctx.scale(size, size)
      if (hill) {
        const h = alpine ? 3 + elevation * 0.25 : Math.min(elevation * 1.9, 3.45)
        const stroke = alpine ? '#aecce8ce' : '#9b9e8d70'
        line(
          ctx,
          [
            [-2.45, 0.61],
            [-0.86, -h * 0.6],
            [0, -h],
            [0.87, -h * 0.32],
            [1.71, 0.6],
          ],
          0.19,
          stroke,
          false,
          '#172027',
        )
        for (let k = 0; k < 5; k++) {
          const t = k / 5
          line(
            ctx,
            [
              [t * 1.2, -h * (1 - t)],
              [t * 2.1, 0.42],
            ],
            0.12,
            alpine ? '#b8e4f892' : '#a4ab965e',
          )
        }
      } else {
        const tree = [
          [0, -1.68],
          [0.64, -0.32],
          [0.31, -0.47],
          [0.91, 0.53],
          [0, 0.34],
          [-0.91, 0.53],
          [-0.28, -0.47],
          [-0.55, -0.32],
        ]
        line(ctx, tree, 0.16, forest ? '#75bba38a' : '#9da68b59', true, forest ? '#0c2927' : '#0f1d22')
        line(
          ctx,
          [
            [0, -0.51],
            [0, 1.02],
          ],
          0.16,
          '#77867a70',
        )
      }
      ctx.restore()
    }
  }

  for (const road of roads) {
    yield
    const edge = [road[0]]
    for (let k = 1; k < road.length; ++k) {
      const [x0, z0] = road[k - 1],
        [x, z] = road[k]
      const n = Math.ceil(Math.hypot(x - x0, z - z0) * 1.75)
      for (let j = 1; j <= n; ++j) {
        edge.push([x0 + ((x - x0) * j) / n + 0.16 * rand(), z0 + ((z - z0) * j) / n + 0.16 * rand()])
      }
    }
    for (const [width, ink] of [
      [3.48, '#14191f91'],
      [2.67, '#aba07a7a'],
      [2.37, '#373834a8'],
      [0.97, '#978565a6'],
      [0.42, '#d7bc89'],
    ]) {
      line(ctx, edge, width, ink)
    }
  }
  VILLAGES.forEach(({ x, z }, i) => {
    ctx.fillStyle = '#50483b'
    ctx.strokeStyle = '#cbaa71'
    ctx.lineWidth = 0.21
    for (const [dx, dz, w, h] of [...houses[i], ...stalls]) {
      ctx.fillRect(x + dx - w / 2, z + dz - h / 2, w, h)
      ctx.strokeRect(x + dx - w / 2, z + dz - h / 2, w, h)
    }
  })
  for (const { x, z } of CASTLES) {
    ctx.fillStyle = '#20202e'
    ctx.strokeStyle = '#ac97c4'
    ctx.lineWidth = 0.26
    ctx.fillRect(x - 12, z - 15, 24, 12)
    ctx.strokeRect(x - 12, z - 15, 24, 12)
    for (const s of [-1, 1])
      for (const d of [4, 14]) ring(ctx, x + s * 10, z - d, 2.4, '#222332', 0.3, '#ac97c4')
  }
  for (const site of [...WAYPOINTS, ...SITES]) {
    const { x, z } = site
    ring(ctx, x, z, 4.7, '#13202ac5', 0.1, '#d6bc8c')
    ctx.setLineDash([0.13, 0.35])
    ring(ctx, x, z, 5.2, null, 0.36, '#c19e62')
    ctx.setLineDash([])
    ring(ctx, x, z, 3.6, null, 0.14, '#d6bc8c65')
  }
  ctx.setLineDash([0.6, 0.45])
  line(
    ctx,
    [
      [-LIMIT, -LIMIT],
      [LIMIT, -LIMIT],
      [LIMIT, LIMIT],
      [-LIMIT, LIMIT],
    ],
    0.16,
    '#dcb98985',
    true,
  )
  ctx.setLineDash([])
  chart = plate
  drawing = undefined
}

function marker(ctx, x, z, size, kind, done = false, accent) {
  ctx.save()
  ctx.translate(x, z)
  ctx.scale(size, size)
  const ink = done
    ? '#81eac9'
    : accent || (kind === 'boss' ? '#f2846a' : kind === 'home' ? '#fcf2d4' : '#ffd685')
  const fill = '#15181d'
  if (kind==='rift') {
    ring(ctx,0,0,.98,fill,.12,ink)
    line(ctx,[[0,-.8],[.49,0],[0,.8],[-.49,0]],.12,ink,true)
    ring(ctx,0,0,.15,ink,.05,ink)
  } else if (kind === 'door') {
    ring(ctx, 0, 0, 1.08, fill, 0.1, ink)
    line(
      ctx,
      [
        [-0.58, 0.65],
        [-0.58, -0.32],
        [-0.36, -0.63],
        [0, -0.8],
        [0.36, -0.63],
        [0.58, -0.32],
        [0.58, 0.65],
      ],
      0.13,
      ink,
      true,
    )
    ring(ctx, 0.23, 0.09, 0.12, ink)
  } else if (kind === 'home') {
    ring(ctx, 0, 0, 0.73, fill, 0.13, ink)
    const star = Array.from({ length: 16 }, (_, i) => {
      const a = (TAU * i) / 16,
        r = i % 2 ? 0.26 : i % 4 ? 0.63 : 1.07
      return [Math.sin(a) * r, Math.cos(a) * r]
    })
    line(ctx, star, 0.06, ink, true, ink)
  } else if (kind === 'pine' || kind === 'pass') {
    ring(ctx, 0, 0, 1.12, fill, 0.11, ink)
    if (kind === 'pine') {
      for (let i = 0; i < 3; i++) {
        const w = 0.36 + 0.14 * i,
          y = -0.85 + i * 0.35
        line(
          ctx,
          [
            [0, y],
            [-w, y + 0.64],
            [w, y + 0.64],
          ],
          0.08,
          ink,
          true,
          ink,
        )
      }
      line(
        ctx,
        [
          [0, 0.2],
          [0, 0.8],
        ],
        0.16,
        ink,
      )
    } else {
      line(
        ctx,
        [
          [-0.86, 0.48],
          [-0.18, -0.71],
          [0.52, 0.48],
        ],
        0.13,
        ink,
        true,
      )
      line(
        ctx,
        [
          [0.16, -0.11],
          [0.42, -0.38],
          [0.87, 0.48],
          [0.49, 0.48],
        ],
        0.11,
        ink,
      )
      line(
        ctx,
        [
          [-0.43, -0.23],
          [-0.18, -0.71],
          [0.09, -0.23],
        ],
        0.09,
        ink,
        true,
        ink,
      )
    }
  } else if (kind === 'village') {
    ring(ctx, 0, 0, 1.14, fill, 0.09, ink)
    line(
      ctx,
      [
        [-0.8, -0.04],
        [0, -0.76],
        [0.8, -0.04],
      ],
      0.14,
      ink,
    )
    line(
      ctx,
      [
        [-0.55, -0.15],
        [-0.55, 0.61],
        [0.55, 0.61],
        [0.55, -0.15],
      ],
      0.12,
      ink,
    )
    ctx.fillStyle = ink
    ctx.fillRect(-0.2, 0.01, 0.4, 0.59)
  } else if (kind === 'castle') {
    ring(ctx, 0, 0, 1.15, fill, 0.09, ink)
    line(
      ctx,
      [
        [-0.75, -0.69],
        [-0.4, -0.69],
        [-0.4, -0.32],
        [-0.16, -0.32],
        [-0.16, -0.69],
        [0.16, -0.69],
        [0.16, -0.32],
        [0.4, -0.32],
        [0.4, -0.69],
        [0.75, -0.69],
        [0.75, -0.06],
        [0.57, 0.14],
        [0.57, 0.66],
        [-0.57, 0.66],
        [-0.57, 0.14],
        [-0.75, -0.06],
      ],
      0.05,
      ink,
      true,
      ink,
    )
    ring(ctx, 0, 0.29, 0.2, fill)
    ctx.fillStyle = fill
    ctx.fillRect(-0.2, 0.29, 0.4, 0.48)
  } else if (kind === 'dungeon') {
    ring(ctx, 0, 0, 1.13, fill, 0.09, ink)
    line(
      ctx,
      [
        [-0.6, 0.24],
        [-0.6, -0.25],
        [-0.42, -0.57],
        [0, -0.86],
        [0.42, -0.57],
        [0.6, -0.25],
        [0.6, 0.24],
      ],
      0.17,
      ink,
    )
    for (let i = 0; i < 3; i++) {
      const w = 0.23 + i * 0.18
      line(
        ctx,
        [
          [-w, 0.65 - i * 0.23],
          [w, 0.65 - i * 0.23],
        ],
        0.12,
        ink,
      )
    }
  } else if (kind === 'exit') {
    ring(ctx, 0, 0, 1.08, fill, 0.1, ink)
    line(
      ctx,
      [
        [-0.64, 0.17],
        [-0.64, -0.67],
        [0.64, -0.67],
        [0.64, 0.17],
      ],
      0.14,
      ink,
    )
    line(
      ctx,
      [
        [0, -0.25],
        [0, 0.7],
      ],
      0.14,
      ink,
    )
    line(
      ctx,
      [
        [-0.36, 0.34],
        [0, 0.7],
        [0.36, 0.34],
      ],
      0.15,
      ink,
    )
  } else if (kind === 'boss') {
    ring(ctx, 0, 0, 1.05, fill, 0.1, ink)
    ring(ctx, 0, -0.12, 0.64, ink)
    ctx.fillStyle = ink
    ctx.fillRect(-0.4, 0.21, 0.8, 0.47)
    ring(ctx, -0.27, -0.04, 0.18, fill)
    ring(ctx, 0.27, -0.04, 0.18, fill)
    line(
      ctx,
      [
        [-0.09, 0.31],
        [0, 0.17],
        [0.09, 0.31],
      ],
      0.06,
      fill,
      true,
      fill,
    )
    for (const t of [-0.14, 0.14])
      line(
        ctx,
        [
          [t, 0.53],
          [t, 0.72],
        ],
        0.08,
        fill,
      )
  } else {
    const facets = [
      [0, -1.15],
      [0.88, 0],
      [0, 1.15],
      [-0.88, 0],
    ]
    line(ctx, facets, 0.32, '#0d0f11', true)
    line(ctx, facets, 0.14, ink, true, fill)
    if (done)
      line(
        ctx,
        [
          [-0.39, -0.01],
          [-0.08, 0.29],
          [0.45, -0.32],
        ],
        0.17,
        ink,
      )
    else
      line(
        ctx,
        facets.map(([x, y]) => [x * 0.52, y * 0.52]),
        0.08,
        ink,
        true,
        ink,
      )
  }
  ctx.restore()
}

function caption(ctx, x, y, name, size, done, accent, limit = Infinity) {
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '600 ' + size + 'px "Cinzel Variable", Georgia, serif'
  const width = Math.min(ctx.measureText(name).width, limit)
  const w = width + size * 2.4
  const wash = ctx.createLinearGradient(x - w / 2, y, x + w / 2, y)
  wash.addColorStop(0, '#0e151d00')
  wash.addColorStop(0.13, '#0e151dee')
  wash.addColorStop(0.87, '#0e151dee')
  wash.addColorStop(1, '#0e151d00')
  ctx.fillStyle = wash
  ctx.fillRect(x - w / 2, y - size * 0.83, w, size * 1.58)
  ctx.lineWidth = size * 0.16
  ctx.strokeStyle = '#090f15'
  ctx.strokeText(name, x, y, width)
  ctx.fillStyle = done ? '#98e4cf' : accent || '#f6dfb4'
  ctx.fillText(name, x, y, width)
}

function drawVault(ctx, vault, originX, originZ, unit) {
  const cathedral = vault.room === 4
  const floors = cathedral ? cathedralFloors : palaceFloors
  const edges = cathedral ? cathedralEdges : palaceEdges
  ctx.save()
  ctx.translate(originX, originZ)
  ctx.scale(unit, unit)
  for (const [x, z, width, depth] of floors) {
    ctx.fillStyle = z < -55 ? '#432c36' : z < -20 ? '#383345' : '#283640'
    ctx.fillRect(x - width / 2, z - depth / 2, width, depth)
  }
  for (const [x, z, a, b] of edges)
    line(
      ctx,
      [
        [x, z],
        [a, b],
      ],
      0.21,
      '#dfbd8e',
    )
  for (let z = -40; z >= -56; z--)
    line(
      ctx,
      [
        [-5, z],
        [5, z],
      ],
      0.13,
      '#c4b8ac98',
    )
  for (const [x, z, r] of palacePillars) ring(ctx, x, z, r, '#13121c', 0.19, '#9b8272')
  if (!cathedral)
    for (const x of [-7, 7]) for (const z of [-8, -3, 3, 8]) ring(ctx, x, z, 0.64, '#11192a', 0.14, '#b39062')
  ctx.restore()
}

function drawBuilding(ctx, b, originX, originZ, unit) {
  ctx.save()
  ctx.translate(originX, originZ)
  ctx.scale(unit, unit)
  ctx.beginPath()
  if (b.radius) ctx.arc(0, 0, b.radius, 0, TAU)
  else for (const [x, z, w, d] of b.floors) ctx.rect(x - w / 2, z - d / 2, w, d)
  ctx.fillStyle = '#283640'
  ctx.strokeStyle = b.color
  ctx.lineWidth = 0.11
  ctx.stroke()
  ctx.fill()
  ctx.clip()
  for (let i = -20; i <= 20; i += 2) {
    line(
      ctx,
      [
        [-20, i],
        [20, i],
      ],
      0.038,
      '#aac1db35',
    )
    line(
      ctx,
      [
        [i, -20],
        [i, 20],
      ],
      0.038,
      '#aac1db35',
    )
  }
  if (b.radius) {
    for (const r of [3.4, 6.6, 12.2, 14.4]) ring(ctx, 0, 0, r, null, 0.06, '#91cee58a')
    for (let i = 0; i < 16; i++) {
      const a = (i * TAU) / 16
      line(
        ctx,
        [
          [0, 0],
          [16 * Math.sin(a), 16 * Math.cos(a)],
        ],
        0.04,
        '#b3dfea68',
      )
    }
  } else if (b.floors.length > 1) {
    ctx.fillStyle = '#9e384748'
    ctx.fillRect(-2, -14, 4, 34)
    for (const s of [-1, 1])
      line(
        ctx,
        [
          [2 * s, -14],
          [2 * s, 20],
        ],
        0.09,
        '#e1ba86a3',
      )
  }
  ctx.fillStyle = '#141b20'
  ctx.strokeStyle = '#c2a778'
  for (const [x, z, w, d] of b.rects) {
    ctx.fillRect(x - w / 2, z - d / 2, w, d)
    ctx.strokeRect(x - w / 2, z - d / 2, w, d)
  }
  for (const [x, z, r] of b.circles) ring(ctx, x, z, r, '#101820', 0.12, '#b39d86')
  ctx.restore()
}

function roomPlaces(p, i, index) {
  const b = BUILDINGS[i],
    npc = speakers[i],
    mask = storyMask(p, i)
  return [
    { ...npc, kind: 'home', accent: npc.color, label: [0, -2.35] },
    ...storyProps
      .filter((o) => o.building === i)
      .map((o) => ({ ...o, kind: 'seal', done: mask & (1 << o.index), accent: b.color, label: [0, -2.05] })),
    { ...entrance(index), kind: 'exit', name: tr('map.exit'), accent: '#afdcec', label: [0, 2.4] },
  ]
}

function cityDoors(town = -1) {
  return BUILDINGS.flatMap((b, i) =>
    town >= 0 && b.town !== town
      ? []
      : [
          {
            ...b,
            kind: 'door',
            accent: b.color,
            label: [
              [1.6, 2.4],
              [0, 2.57],
              [0, 2.44],
              [0, -2.2],
              [0, -2.56],
              [0, -2.33],
            ][i],
          },
        ],
  )
}

function drawFloor(ctx, index, originX, originZ, unit) {
  const { walls, columns, tombs, braziers } = blueprint(index)
  const dungeon = index >= CASTLES.length
  const w = dungeon ? 36 : 11,
    h = dungeon ? 76 : 12
  const ink = dungeon ? (index === 2 ? '#82d2c8' : '#f39966') : '#d5b77b'
  ctx.save()
  ctx.translate(originX, originZ)
  ctx.scale(unit, unit)
  ctx.save()
  ctx.beginPath()
  if (dungeon) {
    for (const [x, z, width, depth] of depthFloors) ctx.rect(x - width / 2, z - depth / 2, width, depth)
    ctx.clip()
  }
  ctx.fillStyle = '#28333a'
  ctx.fillRect(-w, -h, 2 * w, 2 * h)
  for (let i = -w; i <= w; i += 2)
    line(
      ctx,
      [
        [i, -h],
        [i, h],
      ],
      0.045,
      '#aec7d626',
    )
  for (let j = -h; j <= h; j += 2)
    line(
      ctx,
      [
        [-w, j],
        [w, j],
      ],
      0.045,
      '#aec7d626',
    )
  if (!dungeon)
    for (const pad of [0.08, 0.44]) {
      const a = w + pad,
        b = h + pad
      line(
        ctx,
        [
          [-1.85, b],
          [-a, b],
          [-a, -b],
          [a, -b],
          [a, b],
          [1.85, b],
        ],
        0.11,
        ink,
      )
    }
  ctx.fillStyle = dungeon ? '#15242d69' : '#863a4787'
  ctx.fillRect(-2.2, -h, 4.4, h * 2)
  for (const side of [-1, 1]) {
    line(
      ctx,
      [
        [2.1 * side, -h],
        [2.1 * side, h],
      ],
      0.05,
      ink,
    )
    line(
      ctx,
      [
        [1.84 * side, -h],
        [1.84 * side, h],
      ],
      0.04,
      ink,
    )
  }
  if (dungeon) {
    for (const side of [-1, 1]) {
      const tint = side < 0 ? '#70d4fb' : '#ffae4f'
      line(
        ctx,
        [
          [side * 2.2, -17],
          [side * 26, -17],
        ],
        0.5,
        tint + '80',
      )
      ring(ctx, side * 26, -17, 5, tint + '1b', 0.25, tint)
      line(
        ctx,
        [
          [side * 2.2, -17],
          [side * 2.2, -56],
        ],
        0.25,
        tint,
      )
    }
    for (const radius of [5.4, 6.5]) ring(ctx, 0, -62, radius === 6.5 ? null : ink + '26', 0.28, ink)
  } else {
    for (let i = 0; i < 5; i++)
      line(
        ctx,
        [
          [-5, -4 - 0.5 * i],
          [5, -4 - 0.5 * i],
        ],
        0.09,
        '#c9b797',
      )
    line(
      ctx,
      [
        [-5, -6],
        [-5, -12],
        [5, -12],
        [5, -6],
      ],
      0.1,
      ink,
      false,
      '#99755238',
    )
  }
  ctx.restore()
  if (dungeon) {
    for (const [x, z, X, Z] of depthEdges)
      line(
        ctx,
        [
          [x, z],
          [X, Z],
        ],
        0.28,
        ink,
      )
    for (const side of [-1, 1])
      line(
        ctx,
        [
          [side * 12, 26],
          [side * 2, 26],
        ],
        0.28,
        ink,
      )
  }
  for (const [x, z, r] of columns) {
    ring(ctx, x, z, r, '#101d23', 0.1, '#daebea')
    ring(ctx, x, z, r * 0.71, '#475459', 0.09, '#a5bac3')
  }
  for (const [x, z, r] of braziers) {
    ring(ctx, x, z, r * 1.35, '#f8934c36')
    ring(ctx, x, z, r * 0.69, '#ffb467', 0.08, '#fff2c6')
  }
  for (const [x, z, width, depth] of [...walls, ...tombs]) {
    ctx.fillStyle = '#0c191f'
    ctx.fillRect(x - width / 2, z - depth / 2, width, depth)
    ctx.lineWidth = 0.095
    ctx.strokeStyle = '#9daeb4'
    ctx.strokeRect(x - width / 2, z - depth / 2, width, depth)
    if (depth > width) {
      line(
        ctx,
        [
          [x, z - 0.9],
          [x, z + 0.9],
        ],
        0.1,
        '#797f80',
      )
      line(
        ctx,
        [
          [x - 0.46, z - 0.32],
          [x + 0.46, z - 0.32],
        ],
        0.1,
        '#797f80',
      )
    }
  }
  ctx.restore()
}

// Caption offsets are in marker widths. The crowded central crossroads have
// individual placements, leaving the roads and player marker visible.
function caveMap(ctx, c, X, Z, unit) {
  const v = CAVES[c]
  const banks = [[], []]
  for (let z = -36; z <= 21; z += 0.5) {
    const r = caveWidth(c, z)
    banks[0].push([X({ x: v.cx - r }), Z({ z })])
    banks[1].push([X({ x: v.cx + r }), Z({ z })])
  }
  line(ctx, banks[0].concat(banks[1].reverse()), unit * 0.21, v.color, true, c ? '#40263a' : '#17393e')
  for (const r of caveRocks(c))
    ring(ctx, X({ x: v.cx + r.x }), Z(r), unit * r.r, '#111923', unit * 0.078, '#9b9088')
}
function cavePlaces(world, p, c, index) {
  const v = CAVES[c],
    boss = world.enemies.find((e) => e.cave === c && e.kind === 'warden')
  return [
    ...shrines[c].map((o, j) => ({
      ...o,
      kind: 'seal',
      accent: v.color,
      done: p.pilgrimage[c].mask & (1 << j),
      label: [0, j === 2 ? -1.92 : 2.25],
    })),
    ...(boss
      ? [{ ...boss, kind: 'boss', name: boss.name.split(',')[0], label: [0, 2.1], accent: '#ef7173' }]
      : []),
    { ...entrance(index), kind: 'exit', name: tr('map.exit'), label: [0, 2.1], accent: '#fff1c6' },
  ]
}
function waterfallPlaces(i) {
  if (i < 0) return []
  const f = FALLS[i]
  return [
    { ...elders[i], kind: 'village', accent: '#ead89c', label: [4, 0] },
    { ...CAVES[i], kind: 'door', accent: f.color, label: [0, -2.16] },
    { ...springs[i], kind: 'seal', accent: '#95eaf6', label: [-1, 2.34] },
    { ...f, kind: 'home', name: tr('map.waystone', { place: f.name }), accent: '#ecd194', label: [0, 2.16] },
  ]
}

function destinations(world) {
  const offsets = [
    [-4.6, -1.15],
    [5.2, 1.35],
    [-0.4, 2.5],
    [0, -2.6],
  ]
  return [
    { ...WAYPOINTS[0], kind: 'home', label: [3, 2.6] },
    ...world.enemies
      .filter((e) => e.hunt != null && e.hp > 0)
      .map((e) => ({
        x: e.x,
        z: e.z,
        kind: 'boss',
        accent: hunts[e.hunt].color,
        name: e.name,
        label: e.hunt === 0 ? [5, -0.4] : [0, e.hunt === 2 ? -2.6 : 2.6],
      })),
    ...FALLS.map((f) => ({ ...f, kind: 'door', accent: f.color, label: [0, f.z > 0 ? 2.45 : -2.5] })),
    ...reaches.map((s, i) => ({
      ...s,
      kind: i === 1 || i === 2 ? 'pine' : 'pass',
      accent: s.color,
      label: [0, -2.1],
    })),
    ...WILDS.map((s, i) => ({
      ...s,
      kind: i === 1 ? 'pine' : 'pass',
      accent: s.color,
      label: i === 1 ? [0.65, -2.5] : [0, -2.5],
    })),
    ...SITES.map((s, i) => ({
      ...s,
      kind: i === 3 ? 'boss' : 'seal',
      done: i === 3 ? world.completed : world.seals[i],
      label: offsets[i],
    })),
    ...VILLAGES.map((s, i) => ({
      ...s,
      kind: 'village',
      accent: '#ffcf7e',
      label: i ? [0, 2.6] : [-6.3, 0.3],
    })),
    ...CASTLES.map((s, i) => ({
      ...s,
      kind: 'castle',
      accent: world.crowns[i]?.color || '#dab3fa',
      banner: world.crowns[i]?.name,
      label: [0, -4.65],
    })),
    ...DUNGEONS.map((s, i) => ({
      ...s,
      kind: 'dungeon',
      accent: i ? '#ffa36e' : '#87e6df',
      done: world.dungeons[i],
      label: [0, 2.6],
    })),
  ]
}

function interiorDestinations(world, index) {
  const castle = index < CASTLES.length
  const d = index - CASTLES.length
  const banner = world.crowns[index]
  const bosses = world.enemies.filter((e) => e.kind === 'warden' && e.dungeon === d)
  const boss = bosses.find((e) => e.wing == null)
  const goal = castle
    ? {
        ...throne(index),
        kind: 'castle',
        name: banner?.name || tr('map.throne'),
        accent: banner?.color || '#e7cd92',
        label: [0, -3.65],
      }
    : {
        ...(boss || bossPoint(d)),
        kind: world.dungeons[d] ? 'exit' : 'boss',
        name: world.dungeons[d] ? tr('map.rift') : DUNGEONS[d].boss,
        label: [0, -2.35],
      }
  const wings = castle
    ? []
    : DUNGEONS[d].wings.map((name, wing) => {
        const keeper = bosses.find((e) => e.wing === wing)
        return {
          ...(keeper || wingPoint(d, wing)),
          kind: 'boss',
          name,
          done: !keeper,
          accent: wing ? '#ffbe6e' : '#91dffe',
          label: [0, -2.35],
        }
      })
  return [
    goal,
    ...wings,
    { ...entrance(index), kind: 'exit', name: tr('map.exit'), accent: '#afdcec', label: [0, castle ? 3.8 : 2.1] },
  ]
}

function drawArena(ctx, x, z, unit) {
  const radius = arena.radius * unit
  ring(ctx, x, z, radius + unit, '#221c20', unit * 0.42, '#776364')
  ring(ctx, x, z, radius, '#52352f', unit * 0.21, arena.color)
  ring(ctx, x, z, radius - unit, '#2b2627', unit * 0.08, '#c57249')
  ring(ctx, x, z, unit * 4, '#412e2b', unit * 0.12, '#a26545')
  for (let i = 0; i < 16; ++i) {
    const angle = (i * TAU) / 16
    ring(ctx, x + Math.sin(angle) * radius, z + Math.cos(angle) * radius, 0.39 * unit, arena.color)
  }
}

export function drawMap(canvas, world, id, big = false, cameraYaw = 0, town = -1) {
  const self = world?.players?.[id]
  if (!self) return
  const ctx = canvas.getContext('2d')
  const side = canvas.width,
    mid = side / 2
  const index = interiorAt(self.x),
    hall = ROOMS[index],
    i = buildingAt(self.x),
    building = BUILDINGS[i]
  const c = caveAt(self.x),
    shore = fallAt(self),
    falls = big && town === 2 && shore >= 0
  const city = big && town >= 0 && town < 2 && !hall
  const vault = vaultAt(self)
  const deep = floorAt(self.x)
  const training = arenaZone(self.x)
  const region = expeditionAt(self.x)
  const trip = region && journeys[region.key]
  const zoom = training ? (big ? arena.radius + 6 : 16) : trip ? (big ? region.zoom : 19) : deep && big ? 107 : vault
    ? big
      ? 61
      : 14
    : falls
      ? 18
      : c >= 0
        ? big
          ? 34
          : 14
        : city
          ? 31
          : building
            ? big
              ? ([22.5, 17.4][i] ?? 10.5)
              : i < 2
                ? 14
                : 10
            : hall
              ? big
                ? index < 2
                  ? 17
                  : 62
                : 14
              : big
                ? LIMIT + 6
                : 24
  const unit = mid / zoom,
    icon = side / (big ? (hall || city ? 42 : 52) : 21)
  const cx = falls ? FALLS[shore].x - 1 : city ? (town ? 76 : -37) : big ? hall?.cx || 0 : self.x,
    cz =
      training && big ? arena.z : region && big ? region.chartZ : deep && big ? -66 : vault && big
        ? -32
        : falls
          ? FALLS[shore].z - 5
          : c >= 0 && big
            ? -7
            : city
              ? town
                ? 23
                : 9
              : big
                ? index >= 2 && !building
                  ? -25
                  : 0
                : self.z
  const X = (p) => mid + (p.x - cx) * unit
  const Z = (p) => mid + (p.z - cz) * unit
  ctx.clearRect(0, 0, side, side)
  ctx.save()
  ctx.lineJoin = ctx.lineCap = 'round'
  if (!big) {
    ctx.beginPath()
    ctx.arc(mid, mid, mid, 0, TAU)
    ctx.clip()
  }
  if (hall) {
    ctx.fillStyle = '#101b23'
    ctx.fillRect(0, 0, side, side)
    if (training) drawArena(ctx, X(arena), Z(arena), unit)
    else if (trip) trip.draw(ctx, world, region.zone, mid + (hall.cx - cx) * unit, mid - cz * unit, unit, big)
    else if (deep) drawAbyss(ctx, deep, mid + (hall.cx - cx) * unit, mid - cz * unit, unit)
    else if (c >= 0) caveMap(ctx, c, X, Z, unit)
    else if (vault) drawVault(ctx, vault, mid + (hall.cx - cx) * unit, mid - cz * unit, unit)
    else if (building) drawBuilding(ctx, building, mid + (hall.cx - cx) * unit, mid - cz * unit, unit)
    else drawFloor(ctx, index, mid + (hall.cx - cx) * unit, mid - cz * unit, unit)
  } else {
    if (!chart) finishNow(drawing || makeChart())
    ctx.drawImage(
      chart,
      (cx + radius - zoom) * scale,
      (cz + radius - zoom) * scale,
      2 * zoom * scale,
      2 * zoom * scale,
      0,
      0,
      side,
      side,
    )
  }
  const fade = ctx.createRadialGradient(mid, mid, mid * 0.43, mid, mid, mid * (big ? 1.32 : 1))
  fade.addColorStop(0, '#05091000')
  fade.addColorStop(1, big ? '#05091086' : '#050910b3')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, side, side)

  // Keep the map north-up while the view turns independently of the mage.
  if (!big) {
    ctx.save()
    ctx.translate(mid, mid)
    ctx.rotate(cameraYaw)
    const fan = ctx.createRadialGradient(0, 0, icon, 0, 0, mid * 0.8)
    fan.addColorStop(0, '#b3f2ff61')
    fan.addColorStop(1, '#9dddff00')
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.arc(0, 0, mid * 0.79, -Math.PI * 0.7, -Math.PI * 0.3)
    ctx.fillStyle = fan
    ctx.fill()
    line(
      ctx,
      [
        [-icon * 0.53, -icon * 1.52],
        [0, -icon * 2.08],
        [icon * 0.53, -icon * 1.52],
      ],
      0.17 * icon,
      '#bbf9ff',
    )
    ctx.restore()
  } else if (!hall && !city && !falls) {
    ctx.textAlign = 'center'
    ctx.font = 'italic ' + side * 0.023 + 'px Georgia, serif'
    ctx.fillStyle = '#b9cac8ce'
    ctx.fillText('The Southern Bogs', mid, side * 0.953)
    ctx.fillText('The Whitewater', side * 0.57, side * 0.094)
  }
  if (hall && big && !deep && !trip) caption(ctx, mid, side * 0.046, hall.name, side * 0.033)
  for (const e of world.enemies) {
    if (e.hp <= 0 || e.kind === 'warden' || interiorAt(e.x) !== index) continue
    const x = X(e),
      y = Z(e)
    if (!big && Math.hypot(x - mid, y - mid) > mid - icon * 0.66) continue
    ring(
      ctx,
      x,
      y,
      icon * (e.rank === 2 ? 0.44 : big ? 0.29 : 0.34),
      e.rank > 0 ? ranks[e.rank].color : '#ff765c',
      icon * 0.12,
      '#39181c',
    )
  }
  const places = training ? [] : trip ? trip.places(world,self,big) : deep ? floorPlaces(world, self, big) : falls
    ? waterfallPlaces(shore)
    : c >= 0
      ? cavePlaces(world, self, c, index)
      : building
        ? roomPlaces(self, i, index)
        : hall
          ? interiorDestinations(world, index)
          : city
            ? [
                ...cityDoors(town),
                {
                  ...VILLAGES[town],
                  name: tr('map.market'),
                  kind: 'village',
                  accent: '#f2ce85',
                  label: [0, 2.45],
                },
              ]
            : big
              ? destinations(world)
              : [
                  ...destinations(world).filter((o) => shore < 0 || o.name !== FALLS[shore].name),
                  ...cityDoors(),
                  ...waterfallPlaces(shore),
                ]
  if (vault) {
    const task = vaultTask(world, self, vault)
    const boss = vaultBoss(world, vault)
    for (const point of vault.places) {
      const current = task.slots.includes(point.slot)
      if (!big && !current && (point.slot !== 5 || !boss)) continue
      const danger = point.slot === 5 && boss
      places.push({
        ...(danger || point),
        name: danger ? boss.name : point.name,
        kind: danger ? 'boss' : 'seal',
        accent: current ? '#ffdd83' : danger ? '#ff736a' : '#a7bbc6',
        label: [0, 1.58],
      })
      if (current)
        ring(ctx, X(danger || point), Z(danger || point), icon * 1.04, '#ffb02632', icon * 0.085, '#ffc252')
    }
  }
  if (index === 3 && self.stories?.[5] > 0)
    for (const obj of storyTargets(self, 5)) {
      if (interiorAt(obj.x) === index)
        ring(ctx, X(obj), Z(obj), unit * 4, '#edc86232', icon * 0.11, '#ffde82')
    }
  const atlas = big && !city && !falls && !hall
  if (!hall && !city && !falls) {
    for(const [j,site] of rifts.entries()){
      const live=world.rifts?.[j]
      const open=live?.phase==='wave'||live?.phase==='opening'
      if(!big && open) {
        ring(ctx,X(site),Z(site),RIFT_RANGE*unit,site.color+'12',icon*.09,site.color)
        for(const h of live.hazards) ring(ctx,X(h),Z(h),unit*h.radius,'#e4453b66',icon*.12,'#ffb883')
      }
      places.push({...site,kind:'rift',accent:live?.phase==='cooldown'?'#998f82':site.color,label:[[3,-2],[-1,2.1],[-1,-1.7]][j]})
    }
  }
  const occupied = atlas ? places.map((a) => [X(a), Z(a), icon * 0.84, icon * 0.86]) : []
  const rim = []
  places.forEach((place) => {
    let x = X(place),
      y = Z(place)
    const { kind, done, accent, label } = place
    const d = Math.hypot(x - mid, y - mid),
      edge = mid - icon * 1.46
    const far = !big && d > edge
    if (far && kind === 'door') return
    if (far) {
      // Only main objectives and nearby points of interest go on the rim.
      if (done || kind === 'home') return
      if (!hall && kind !== 'seal' && kind !== 'boss' && d > mid * 1.72) return
      const bearing = Math.atan2(y - mid, x - mid)
      for (let j = 0; j < 11; j++) {
        const a = bearing + Math.ceil(j / 2) * (j % 2 ? 1 : -1) * 0.224
        x = mid + Math.cos(a) * edge
        y = mid + Math.sin(a) * edge
        if (rim.every((p) => Math.hypot(p.x - x, p.y - y) > icon * 1.87)) break
      }
      rim.push({ x, y })
    }
    if (big || d > icon * 1.15) marker(ctx, x, y, icon * (far ? 0.83 : 1), kind, done, accent)
    if (big) {
      let px = x + label[0] * icon,
        py = y + label[1] * icon
      if (atlas) {
        const half = Math.min(side * 0.09, side * 0.006 * place.name.length + 6)
        const height = side * 0.013
        const options = [
          [0, -1.69],
          [0, 1.69],
          [1.11 + half / icon, 0],
          [-1.11 - half / icon, 0],
          [0, 3.2],
          [0, -3.2],
          [-3, 1.89],
          [3, 1.89],
          [-3, -1.89],
          [3, -1.89],
          label,
        ]
        let best = Infinity
        for (const [dx, dy] of options) {
          const a = Math.max(half + 8, Math.min(side - half - 8, x + dx * icon)),
            b = y + dy * icon
          const score = occupied.reduce(
            (sum, [u, v, w, h]) =>
              sum + Math.max(0, half + w - Math.abs(a - u)) * Math.max(0, height + h - Math.abs(b - v)),
            0,
          )
          if (score < best) {
            best = score
            px = a
            py = b
          }
          if (!score) break
        }
        occupied.push([px, py, half, height])
      }
      caption(
        ctx,
        px,
        py,
        place.name,
        side * (place.labelSize ?? (trip ? 0.022 : atlas ? 0.019 : vault ? 0.022 : city ? 0.028 : 0.026)),
        done,
        accent,
        side * (atlas ? 0.18 : vault ? 0.179 : city ? 0.334 : 0.305),
      )
      if (place.banner)
        caption(ctx, px, py - icon * 1.75, place.banner, side * 0.021, false, '#f8eaca', side * 0.24)
    }
  })
  if (isFighter(world, self)) {
    const target = siegeTarget(world.war)
    ring(ctx, X(target), Z(target), target.radius * unit, '#ffd380', icon * 0.19, '#eda53347')
  } else if (!big && !hall) {
    for (const npc of villagers) {
      if (Math.hypot(npc.x - self.x, npc.z - self.z) < 20) {
        ring(ctx, X(npc), Z(npc), icon * 0.45, npc.color, icon * 0.15, '#201e1c')
      }
    }
  }
  function arrow(p, local) {
    if (interiorAt(p.x) !== index) return
    const x = X(p),
      y = Z(p)
    if (!big && Math.hypot(x - mid, y - mid) > mid) return
    const sz = icon * (local ? 1 : 0.84)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(-p.yaw)
    ctx.scale(sz, sz)
    ring(ctx, 0, 0, 1.14, '#07171c8f', 0.06, local ? '#bce9f489' : '#76bfc29c')
    line(
      ctx,
      [
        [0, 1.24],
        [0.77, -0.81],
        [0, -0.49],
        [-0.77, -0.81],
      ],
      0.14,
      '#0b3440',
      true,
      p.hp <= 0 ? '#878b92' : local ? '#e4fcff' : opponent(world, self, p) ? '#ff4a38' : '#52f0cf',
    )
    ctx.restore()
  }
  for (const player of Object.values(world.players)) if (player !== self) arrow(player, false)
  arrow(self, true)
  ctx.restore()
}
