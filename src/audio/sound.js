// Velthrain • a slow sarabande in D minor. Everything, including the
// stereo hall response and the bowed-string waveform, is made locally.
import { createRiftSound } from './rift-sound.js'

let ctx, master, hall, score, strings, noise, gates
let level = 0.5,
  inWorld = false,
  beat = 0,
  nextBeat = 0,
  voices = 0
const recent = new Map()
const random = (a, b) => a + Math.random() * (b - a)
const note = (midi) => 440 * 2 ** ((midi - 69) / 12)
const bass = [38, 34, 41, 36, 38, 34, 31, 33]
const chords = [
  [50, 57, 65],
  [46, 53, 62],
  [48, 57, 65],
  [48, 55, 64],
  [50, 57, 65],
  [46, 53, 60],
  [43, 50, 58],
  [45, 52, 61],
]
const melody = [
  [74, 69, null, 65, null, 64],
  [62, null, null, null, null, null],
  [69, null, 72, 77, null, 76],
  [72, null, null, null, 67, 64],
  [65, null, 69, 74, null, 72],
  [70, null, null, 65, null, null],
  [67, null, 62, 70, null, 69],
  [64, null, null, 61, null, null],
]

function volume(value) {
  level = Math.min(1, Math.max(0, Number(value) || 0))
  if (!level) gates?.stop()
  if (master) master.gain.setTargetAtTime(level, ctx.currentTime, 0.028)
}

// A low wash under the river and a brighter hiss at the foot of the falls.
let stream,
  flow = 0
function water(strength) {
  if (!noise) return
  const next = Math.round(Math.min(1, Math.max(0, strength)) * 50) / 50
  if (next === flow) return
  flow = next
  if (!stream) {
    const source = ctx.createBufferSource(),
      tone = ctx.createBiquadFilter(),
      gain = ctx.createGain()
    gain.gain.value = 0
    tone.type = 'lowpass'
    tone.frequency.value = 400
    tone.Q.value = -2
    source.buffer = noise
    source.loop = true
    source.connect(tone).connect(gain).connect(master)
    source.start()
    stream = { tone, gain }
  }
  stream.gain.gain.setTargetAtTime(flow * 0.24, ctx.currentTime, 0.32)
  stream.tone.frequency.setTargetAtTime(420 + flow * 1150, ctx.currentTime, 0.34)
}

function playing(value) {
  if (!value) {
    water(0)
    gates?.stop()
  }
  inWorld = Boolean(value)
  if (score) score.gain.setTargetAtTime(inWorld ? 0.57 : 0.88, ctx.currentTime, 1.3)
}

let unavailable = false
function start() {
  if (unavailable || !level) return
  try {
    initializeSound()
  } catch (error) {
    // Audio hardware may be unavailable to a WebView. A failed constructor
    // must not swallow a click or cause a retry on each subsequent tap.
    unavailable = true
    ctx?.close?.().catch(() => {})
    ctx = master = hall = score = strings = noise = gates = undefined
    console.warn('Audio unavailable', error)
  }
}

function initializeSound() {
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
  if (!Audio) return
  if (!ctx) {
    ctx = new Audio()
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -12
    limiter.knee.value = 9
    limiter.ratio.value = 6
    limiter.attack.value = 0.004
    limiter.release.value = 0.21
    master = ctx.createGain()
    master.gain.value = level
    master.connect(limiter).connect(ctx.destination)
    // An airy early reflection and a darker, diffused tail.
    hall = ctx.createConvolver()
    const impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 2.7), ctx.sampleRate)
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel)
      let last = 0
      for (let i = 0; i < data.length; i++) {
        const t = i / ctx.sampleRate
        last = last * 0.78 + random(-0.22, 0.22)
        if (t > 0.027) data[i] = last * Math.exp(-2.44 * t)
      }
    }
    hall.buffer = impulse
    const wet = ctx.createGain()
    wet.gain.value = 0.25
    hall.connect(wet).connect(master)
    score = ctx.createGain()
    score.gain.value = inWorld ? 0.57 : 0.88
    score.connect(master)
    score.connect(hall)

    const harmonics = new Float32Array([
      0, 1, 0.52, 0.33, 0.15, 0.13, 0.08, 0.07, 0.041, 0.035, 0.02, 0.018, 0.01, 0.004,
    ])
    strings = ctx.createPeriodicWave(new Float32Array(harmonics.length), harmonics)
    noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = random(-1, 1)
    gates = createRiftSound(ctx, master, hall, note, voice)
    nextBeat = ctx.currentTime + 0.05
    schedule()
    setInterval(schedule, 280)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        gates.stop()
        ctx.suspend().catch(() => {})
      } else ctx.resume().catch(() => {})
    })
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {})
}

// Tones use a pitch contour. Noise uses the same contour to sweep a
// resonant band of wind, ice or flame. Every source has a hard stop.
function voice(wave, hz, to, duration, amp, attack, pan, at, bus = master) {
  const effect = bus !== score
  // Keep four extra slots for rift cues during crowded spell volleys.
  if (effect && voices >= (bus === master ? 28 : 32)) return
  const windy = wave === 'air'
  const source = windy ? ctx.createBufferSource() : ctx.createOscillator()
  let out = source
  if (windy) {
    source.buffer = noise
    source.loop = true
    out = ctx.createBiquadFilter()
    out.type = 'bandpass'
    out.Q.value = effect ? 0.73 : 1.4
    source.connect(out)
  } else if (wave === 'bow') source.setPeriodicWave(strings)
  else source.type = wave
  out.frequency.setValueAtTime(hz, at)
  out.frequency.exponentialRampToValueAtTime(to, at + duration)
  const envelope = ctx.createGain(),
    balance = ctx.createStereoPanner()
  balance.pan.value = pan
  const gain = envelope.gain
  gain.setValueAtTime(0, at)
  gain.linearRampToValueAtTime(amp, at + attack)
  if (effect) gain.exponentialRampToValueAtTime(0.00005, at + duration)
  else {
    gain.linearRampToValueAtTime(0.76 * amp, at + (attack + duration) * 0.5)
    gain.linearRampToValueAtTime(0, at + duration)
  }
  out.connect(envelope).connect(balance).connect(bus)
  if (effect) {
    voices++
    source.onended = () => {
      voices--
    }
    if (bus === master) balance.connect(hall)
  }
  if (windy) source.start(at, random(0, 3.8))
  else source.start(at)
  source.stop(at + duration + 0.01)
}

function schedule() {
  if (ctx.state === 'closed' || document.hidden) return
  nextBeat = Math.max(nextBeat, ctx.currentTime + 0.015)
  while (nextBeat < ctx.currentTime + 0.88) {
    const bar = Math.floor(beat / 6) % 8,
      i = beat % 6,
      at = nextBeat
    if (i === 0) {
      const root = note(bass[bar])
      voice('bow', root * 0.996, root * 1.004, 8.29, 0.129, 1.87, -0.08, at, score)
      chords[bar].forEach((m, j) => {
        const pitch = note(m)
        voice('bow', pitch * 0.996, pitch, 8.08, 0.056 - j * 0.01, 2.52, (j - 1) * 0.52, at + j * 0.09, score)
        voice('sine', pitch * 1.006, pitch * 1.001, 7.58, 0.034, 1.67, (1 - j) * 0.44, at + 0.39, score)
      })
    }
    if (i % 3 === 0) {
      const pan = i === 0 ? -0.66 : 0.66
      voice('air', random(240, 370), random(125, 230), 7.51, 0.293, 3.1, pan, at, score)
      voice('air', random(880, 1040), random(490, 740), 6.2, 0.049, 2.57, -pan, at, score)
    }
    const tone = melody[bar][i]
    if (tone && (!inWorld || i % 3 === 0 || beat % 96 < 48)) {
      const f = note(tone),
        pan = random(-0.27, 0.27)
      voice('sine', f * 1.004, f, 2.84, 0.041, 0.12, pan, at, score)
      voice('sine', f * 2.011, f * 2, 1.06, 0.009, 0.023, -pan, at, score)
      voice('bow', f * 0.503, f * 0.5, 3.81, 0.033, 0.84, -pan, at + 0.084, score)
    }
    beat++
    nextBeat += 1.03
  }
}

function updateRifts(world, p, yaw) {
  if (inWorld && level && ctx?.state === 'running' && !document.hidden) gates.update(world, p, yaw)
}

function event(e) {
  if (!ctx || !level || document.hidden) return
  if (e.type === 'rift' || e.type === 'riftReward' || e.type === 'weave') {
    if (inWorld && ctx.state === 'running') gates.event(e)
    return
  }
  const type = e.type === 'cast' ? 'spell' + e.spell : e.type
  const now = ctx.currentTime
  // Multiple clients can strike the same enemy, level or loot in one frame.
  if (now - (recent.get(type) ?? -1) < (type === 'hit' ? 0.055 : 0.107)) return
  recent.set(type, now)
  const pan = random(-0.19, 0.19)
  const tone = (hz, to, duration, amp, wave = 'sine', attack = 0.005, delay = 0) =>
    voice(wave, hz, to, duration, amp, attack, pan, now + delay)
  const air = (from, to, duration, amp, attack = 0.011, delay = 0) =>
    tone(from, to, duration, amp, 'air', attack, delay)
  function chime(notes, gap, amp) {
    notes.forEach((m, i) => {
      const f = note(m)
      tone(f * 1.002, f, 1.4, amp, 'sine', 0.009, gap * i)
      tone(f * 2.008, f * 2, 0.68, amp * 0.2, 'sine', 0.009, gap * i)
    })
  }
  switch (type) {
    case 'organ': {
      const hz = [146.83, 220, 174.61][e.glyph]
      if (!hz) break
      air(340, 1250, 0.33, 0.036)
      for (const [multiple, volume] of [[0.5, 0.094], [1, 0.16], [2, 0.052], [3, 0.023], [4, 0.016]]) {
        const f = hz * multiple
        tone(f * 0.997, f, 2.45, volume, 'sine', 0.074)
      }
      break
    }
    case 'shatter':
      if (e.kind === 'mana' || e.kind === 'urn') {
        air(3900, 760, 0.21, 0.14, 0.002)
        for (const i of [0, 1, 2, 3, 4]) {
          const hz = random(860, 2780)
          tone(hz, hz * 0.95, 0.21, 0.048, 'sine', 0.002, i * 0.054)
        }
        if (e.mana) tone(523, 1046, 0.42, 0.046, 'sine', 0.028, 0.09)
      } else {
        air(2200, 175, 0.32, 0.18, 0.002)
        tone(155, 48, 0.19, 0.19, 'triangle', 0.002)
        for (const i of [0, 1, 2]) air(940, 177, 0.083, 0.102, 0.002, 0.11 + 0.07 * i)
      }
      break
    case 'thunder':
      air(145, 52, 2.4, 0.42, 0.015)
      tone(68, 31, 2, 0.19, 'sine', 0.04)
      air(225, 67, 2.7, 0.26, 0.12, 0.34)
      break
    case 'signature':
      tone(115, 43, 1.3, 0.19, 'bow', 0.04)
      chime([62, 69, 74, 81], 0.084, 0.111)
      break
    case 'meteor':
      air(1140, 91, 0.71, 0.29)
      tone(91, 29, 0.72, 0.28)
      break
    case 'chain':
      air(3200, 410, 0.3, 0.11)
      break
    case 'door':
      // Wood latch followed by the building's resonance.
      tone(193, 71, 0.265, 0.123, 'triangle')
      air(1050, 143, 0.31, 0.16)
      if (e.room === 0) {
        tone(146.84, 146.83, 3.54, 0.088, 'sine', 0.018, 0.16)
        tone(292.55, 293.66, 2.84, 0.045, 'sine', 0.018, 0.16)
        tone(351.33, 351.24, 2.43, 0.031, 'sine', 0.02, 0.16)
        tone(789, 789, 1.53, 0.031, 'sine', 0.015, 0.16)
      } else if (e.room === 1) chime([74, 81, 86, 88], 0.18, 0.042)
      else if (e.room >= 2) tone(117, 87, 0.43, 0.045, 'bow', 0.04)
      break
    case 'pitch':
      chime([e.high ? 74 : 62], 0, 0.15)
      break
    case 'toll':
      for(const [hz,gain] of [[146.83,.14],[295,.08],[353.3,.04],[787,.022]]) tone(hz,hz*.997,2.95,gain,'sine',.009)
      break
    case 'quest':
      chime([69, 74, 77], 0.105, 0.035)
      break
    case 'travel':
      air(290, 1560, 0.74, 0.36)
      chime([62, 69, 76], 0.09, 0.042)
      break
    case 'hunt':
      tone(110, 73.42, 1.66, 0.08, 'bow', 0.25)
      chime([45, 52, 57], 0.13, 0.043)
      break
    case 'summon':
      if (e.abyss == null) break
      if (!e.act) {
        const key = e.abyss < 3 ? 38 : 36
        tone(note(key), note(key-12), 3.78, 0.16, 'bow', 0.94)
        tone(note(key+7), note(key+7)*0.989, 3.45, 0.095, 'bow', 0.86, 0.32)
        air(140, 1800, 3.55, 0.31, 1.33)
        chime([key+24, key+19, key+12], 0.64, 0.048)
      } else {
        air(130, 910, 1.14, 0.21, 0.38)
        tone(155, 48, 0.88, 0.17, 'bow', 0.09)
      }
      break
    case 'upgrade':
      tone(197, 102, 0.28, 0.085, 'triangle')
      chime([62, 69, 81], 0.084, 0.062)
      break
    case 'purchase':
      chime([81, 88], 0.06, 0.042)
      break
    case 'claim':
    case 'hunted':
    case 'dungeon':
      tone(98, 73, 2, 0.14, 'bow', 0.11)
      chime([50, 57, 62, 65, 69, 74], 0.16, 0.06)
      break
    case 'ui':
      tone(450, 201, 0.09, 0.072, 'triangle')
      tone(881, 879, 0.224, 0.029)
      break
    case 'spell0': {
      const f = random(520, 645)
      air(1450, 348, 0.36, 0.25)
      tone(f, f * 0.192, 0.272, 0.089, 'triangle')
      tone(f * 1.36, f * 0.51, 0.21, 0.036)
      break
    }
    case 'spell1':
      air(217, 1805, 0.66, 0.64, 0.122)
      tone(82, 162, 0.341, 0.118, 'bow', 0.04)
      break
    case 'fire':
      tone(115, 38, 0.68, 0.232)
      air(673, 92, 1.22, 0.97)
      air(2604, 591, 0.32, 0.294)
      break
    case 'nova':
      air(650, 3313, 1.14, 0.459, 0.084)
      tone(407, 76, 0.729, 0.102)
      chime([81, 86, 89, 93], 0.063, 0.039)
      break
    case 'blink':
      tone(120, 696, 0.31, 0.069, 'sine', 0.141)
      air(300, 2153, 0.324, 0.56, 0.11)
      air(2282, 412, 0.424, 0.317, 0.011, 0.164)
      break
    case 'storm':
      air(2553, 114, 0.337, 0.829)
      air(1560, 122, 0.721, 0.61, 0.006, 0.136)
      air(484, 74, 1.96, 0.79, 0.087, 0.239)
      tone(123, 36, 1.64, 0.204, 'bow', 0.039, 0.109)
      break
    case 'attack':
      air(251, 789, 0.52, 0.22, 0.231)
      tone(95, 174, 0.391, 0.078, 'bow', 0.16)
      break
    case 'slam':
      air(1030, 94, 0.42, 0.55)
      tone(98, 39, 0.32, 0.17)
      break
    case 'hit':
      air(1653, 212, 0.193, 0.318)
      tone(random(132, 209), 48, 0.163, 0.141, 'triangle')
      break
    case 'death':
      air(704, 99, 0.782, 0.46)
      if (e.kind === 'mage') tone(146, 49, 2.91, 0.158, 'bow', 0.133)
      else tone(181, 57, 0.636, 0.089, 'bow', 0.05)
      break
    case 'loot':
      chime([76, 81], 0.072, 0.066)
      break
    case 'potion':
      tone(325, 711, 0.28, 0.072)
      tone(629, 931, 0.31, 0.046, 'sine', 0.057, 0.069)
      break
    case 'level':
    case 'revive':
      chime([62, 69, 74, 77], 0.111, 0.087)
      break
    case 'seal':
      tone(146.84, 146.83, 2.8, 0.17, 'bow', 0.413)
      chime([57, 65, 69, 74], 0.19, 0.067)
      break
    case 'win':
      tone(73.43, 73.41, 3.91, 0.24, 'bow', 0.24)
      chime([50, 57, 62, 65, 69, 72, 77, 74], 0.244, 0.103)
      break
  }
}

export const audio = {
  start,
  volume,
  playing,
  water,
  rifts: updateRifts,
  event,
  ui: () => event({ type: 'ui' }),
}
