import { CanvasTexture } from 'three'

// Alchemical heraldry drawn onto the same cloth the skeleton deforms.
// One mask per order, shared by every weapon, armor rank and animation.
// Red controls the metallic thread, green the stones, blue the underweave.
export const vestures = {
  '': [0x154160, 0x57ddff],
  fire: [0x902613, 0xff7629],
  ice: [0x19749c, 0x7be6ff],
  death: [0x104438, 0x67fac6],
  storm: [0x512680, 0xb392ff],
  blood: [0x710622, 0xff2e53],
  time: [0x6a4622, 0xffca65],
}

const masks = new Map()
const gilt = '#ff0000',
  stone = '#00ff00',
  weave = '#0000ff'
export function heraldry(school) {
  if (masks.has(school)) return masks.get(school)
  const c = document.createElement('canvas')
  c.width = 384
  c.height = 576
  const p = c.getContext('2d')
  p.fillStyle = 'black'
  p.fillRect(0, 0, c.width, c.height)
  p.translate(192, 225)
  p.scale(1.05, 0.82)
  const line = (d, width = 3, color = gilt) => {
    p.strokeStyle = color
    p.lineWidth = width
    p.stroke(new Path2D(d))
  }
  const inlay = (d, color = stone) => {
    p.fillStyle = color
    p.fill(new Path2D(d))
  }
  const ring = (r, width = 2, color = gilt) => {
    p.lineWidth = width
    p.strokeStyle = color
    p.beginPath()
    p.arc(0, 0, r, 0, Math.PI * 2)
    p.stroke()
  }
  function spokes(n, draw) {
    p.save()
    for (let i = 0; i < n; i++) {
      draw(i)
      p.rotate((Math.PI * 2) / n)
    }
    p.restore()
  }

  // Silk-on-wool damask, with paired trailing leaves under the collar.
  for (let i = -6; i <= 6; i++) {
    for (let j = -5; j < 10; j++) {
      p.save()
      p.translate(30 * i, 48 * j)
      line('M0 -24 Q1 -6 15 0 Q1 5 0 24 Q-1 5 -15 0 Q-1 -6 0 -24Z', 2, weave)
      inlay('M0 -11 L4 1 L0 10 L-4 1Z', weave)
      p.restore()
    }
  }
  for (const s of [-1, 1]) {
    p.save()
    p.scale(s, 1)
    line('M0 -211 Q21 -116 126 -135 Q98 -57 111 33 Q123 175 0 286', 3)
    line('M0 -202 Q17 -69 112 -119 Q79 -50 102 29 Q123 118 18 250', 1.5)
    line('M49 85 Q138 149 14 224 Q102 136 49 85', 2)
    line('M0 183 Q104 111 131 68 Q129 208 0 287', 2.4)
    line('M20 207 Q119 125 123 113 Q106 211 0 262', 1.8)
    line('M125 196 Q110 213 57 307 Q122 255 125 196Z', 2)
    line('M124 235 Q80 323 0 332', 2.4)
    inlay('M113 -156 L121 -134 L109 -110 L106 -131Z')
    inlay('M87 217 L92 201 L100 197 L94 211Z', gilt)
    for (let j = 0; j < 14; j++) {
      p.save()
      p.translate(152, -178 + j * 39)
      line('M-8 0L0 -16L8 0L0 16Z', 1.8)
      inlay('M0 -9L4 0L0 8L-4 0Z', j % 3 === 0 ? stone : gilt)
      p.restore()
    }
    p.restore()
  }
  line('M0 102 L12 195 L0 246 L-12 195 Z', 3)
  line('M0 125 L0 211', 3, stone)
  inlay('M0 251 L12 284 L0 334 L-12 284Z')
  for (const r of [78, 84, 95]) ring(r, r === 84 ? 3 : 1.75)
  spokes(48, (i) => {
    line('M0 -84 L0 -94', i % 3 === 0 ? 4 : 1.5)
    if (i % 6 === 0) inlay('M0 -105 L5 -95 L0 -88 L-5 -95Z')
  })
  // Each school has a unique seal, readable without relying on hue.
  switch (school) {
    case 'fire':
      inlay(
        'M-20 61 C-64 45 -68 7 -39 -16 Q-48 12 -29 17 C-41 -23 15 -31 -7 -76 C44 -47 7 -8 26 -6 Q41 -4 40 -32 C76 11 47 53 13 61 Q47 34 8 7 Q19 27 -3 39 Q-14 17 -8 0 Q-39 24 -20 61',
      )
      break
    case 'ice':
      spokes(6, () => {
        line('M0 0 L0 -71 M-21 -48 L0 -31 L21 -48 M-13 -60 L0 -47 L13 -60', 5, stone)
        line('M0 -30 L14 -24 L16 -10', 3)
        inlay('M0 -10 L6 -26 L0 -45 L-6 -26 Z', gilt)
      })
      ring(9, 4, stone)
      break
    case 'death':
      inlay(
        'M-24 47 L-29 17 L-46 6 L-36 -6 C-65 -84 65 -84 36 -6 L46 6 L29 17 L24 47 L9 42 L3 55 L0 27 L-8 51 L-13 30 L-14 46 Z',
      )
      for (const s of [-1, 1]) {
        p.save()
        p.scale(s, 1)
        inlay('M5 -4 Q12 14 30 -9 L29 -18 Z M1 5 L10 23 L2 19 Z', 'black')
        line('M17 56 Q95 29 32 -33', 4)
        p.restore()
      }
      break
    case 'storm':
      inlay('M6 -68 L-47 10 L-12 10 L-29 72 L53 -24 L12 -19 L39 -68 Z')
      line('M-50 -40 L-25 -49 L-61 8 M52 36 L28 47 L62 -2', 5)
      break
    case 'blood':
      inlay('M0 -70 C-3 -38 -48 -8 -40 26 C-32 78 33 78 40 26 C48 -8 3 -38 0 -70')
      line('M-8 46 Q-33 38 -27 13', 6, 'black')
      line('M-55 -41 Q-43 -17 -61 -4 Q-79 -17 -55 -41Z M55 -41 Q43 -17 61 -4 Q79 -17 55 -41Z', 4)
      break
    case 'time':
      line('M-41 -54 L41 -54 C42 -19 -42 15 -41 54 L41 54 C42 15 -42 -19 -41 -54 Z', 6)
      inlay('M-26 -34 L26 -34 L0 -4Z M-28 44 L0 22 L28 44Z')
      line('M0 -8V31 M-34 -61H34 M-34 61H34', 3, stone)
      break
    default:
      spokes(8, (i) => {
        inlay('M0 -71 L10 -25 L0 -11 L-10 -25 Z', i % 2 === 0 ? stone : gilt)
      })
      ring(17, 4, stone)
  }
  const texture = new CanvasTexture(c)
  texture.flipY = false
  texture.anisotropy = 2
  masks.set(school, texture)
  return texture
}
