import { rifts, RIFT_RANGE } from '../expeditions/rifts/rifts.js'

// The three gates answer the D minor score with bronze, thorns and glass.
// Gate and warning sends pan separately. Only the nearest dangerous patch
// warns the player, even if a whole party triggers overlapping circles.
const timbres = [
  { root: 50, partial: 2.71, wind: 430, chord: [62, 69, 74] },
  { root: 45, partial: 1.49, wind: 795, chord: [57, 65, 69] },
  { root: 53, partial: 3.03, wind: 1590, chord: [65, 74, 81] },
]
const clamp = (n) => Math.max(0, Math.min(1, n))
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

function bearing(p, target, yaw) {
  const horizontal = (target.x - p.x) * Math.cos(yaw) + (target.z - p.z) * Math.sin(yaw)
  return (0.67 * horizontal) / Math.max(3, distance(p, target))
}

export function createRiftSound(ctx, master, hall, note, voice) {
  let output, gate, warning, active, pulseAt, warnedUntil, warningEnd
  const recent = new Map()
  function bus() {
    if (!output) {
      output = ctx.createGain()
      output.connect(master)
      output.connect(hall)
    }
    return output
  }
  function stop() {
    if (output) output.disconnect()
    output = gate = warning = active = undefined
    recent.clear()
  }
  // Existing effects keep their voice budget and finite stop times. These
  // two sends let an already playing sound recede as the player blinks away.
  function send() {
    const level = ctx.createGain()
    const balance = ctx.createStereoPanner()
    level.gain.value = 0
    level.connect(balance).connect(bus())
    let volume = 0,
      position = 0
    return {
      level,
      mix(amount, pan) {
        if (volume !== amount) level.gain.setTargetAtTime(amount, ctx.currentTime, 0.045)
        if (position !== pan) balance.pan.setTargetAtTime(pan, ctx.currentTime, 0.075)
        volume = amount
        position = pan
      },
    }
  }
  function update(world, p, yaw = 0) {
    const now = ctx.currentTime
    const index = rifts.findIndex((site) => distance(p, site) < RIFT_RANGE + 9)
    const site = rifts[index]
    const state = world.rifts?.[index]
    const range = state ? RIFT_RANGE + 9 : RIFT_RANGE
    if (!site || !p.hp || state?.phase === 'cooldown' || distance(p, site) >= range) {
      if (active !== undefined) {
        active = undefined
        gate.mix(0, 0)
        warning?.mix(0, 0)
      }
      return
    }

    if (index !== active) {
      active = index
      pulseAt = now
      warnedUntil = 0
      gate ??= send()
    }
    const { root, wind, partial } = timbres[index]
    const strength = clamp((range - distance(p, site)) / (range - 3))
    gate.mix(strength, bearing(p, site, yaw))
    if (now >= pulseAt) {
      const f = note(root)
      const beat = state?.wave === 3 ? 1.03 : state ? 2.06 : 4.12
      // Short-lived swells die away naturally during a solo pause. A
      // slightly detuned upper partial colors the echo at each location.
      voice('bow', f * 0.496, f * 0.5, 2.9, 0.058, 0.66, 0, now, gate.level)
      voice('air', wind, wind * 0.46, 2.2, 0.14, 0.85, 0, now, gate.level)
      voice('sine', f * partial * 1.012, f * partial, 1.9, 0.022, 0.22, 0, now + 0.32, gate.level)
      pulseAt = now + beat
    }

    let target,
      gap = 7
    for (const h of state?.hazards ?? []) {
      if (h.start > world.time || h.end <= world.time) continue
      const edge = distance(p, h) - h.radius
      if (edge < gap) {
        target = h
        gap = edge
      }
    }
    if (!target) {
      warning?.mix(0, 0)
      return
    }
    warning ??= send()
    warning.mix(clamp(1 - gap / 7) ** 2, bearing(p, target, yaw))
    const left = target.end - world.time
    if (left < 0.08 || (warnedUntil === target.end && now < warningEnd + 0.25)) return
    // Derive pitch from server time, so entering a live warning late does
    // not play a new two-second warning after the impact.
    const progress = clamp(1 - left / (target.end - target.start))
    const f = note(root + 8)
    voice('triangle', f * 3 ** progress, f * 3, left, 0.085, left * 0.91, 0, now, warning.level)
    voice('air', 620 * 4 ** progress, 2480, left, 0.23, left * 0.88, 0, now, warning.level)
    warnedUntil = target.end
    warningEnd = now + left
  }

  function event(e) {
    const timbre = timbres[e.rift]
    if (!timbre) return
    const key = e.type + '/' + e.stage
    const now = ctx.currentTime
    if (now - (recent.get(key) ?? -Infinity) < (e.type === 'weave' ? 0.55 : 0.3)) return
    recent.set(key, now)
    const f = note(timbre.root)
    const play = (wave, hz, to, duration, amp, attack = 0.012, delay = 0) =>
      voice(wave, hz, to, duration, amp, attack, 0, now + delay, bus())
    function ring(offset, delay, amp) {
      const pitch = note(timbre.chord[offset])
      play('sine', pitch * 1.006, pitch, 1.56, amp, 0.009, delay)
      play('sine', pitch * timbre.partial, pitch * timbre.partial, 0.62, amp * 0.26, 0.006, delay)
    }

    if (e.type === 'weave') {
      if (e.stage === 'equip') {
        ring(0, 0, 0.05)
        ring(2, 0.14, 0.036)
      } else if (e.stage === 'ready') {
        play('sine', f * 2, f * 4, 0.39, 0.043, 0.23)
      } else if (e.stage === 'release') {
        // Cinders crackle, the thorn fan snaps, the ice spell rings out.
        if (e.rift === 0) {
          play('air', 1920, 225, 0.26, 0.21)
          play('air', 1220, 145, 0.27, 0.16, 0.01, 0.09)
        } else if (e.rift === 1) play('triangle', 770, f, 0.22, 0.074)
        else ring(2, 0, 0.062)
      }
    } else if (e.type === 'riftReward') {
      ring(0, 0.23, 0.062)
      ring(1, 0.4, 0.053)
      if (e.first) ring(2, 0.64, 0.061)
    } else if (e.stage === 'start') {
      play('air', 185, timbre.wind * 2, 1.55, 0.21, 0.93)
      ring(0, 0.1, 0.072)
    } else if (e.stage === 'wave') {
      const boss = e.wave === 3
      play('bow', f, f / 2, boss ? 1.67 : 0.86, 0.095, 0.035)
      if (boss) {
        ring(0, 0.17, 0.071)
        play('bow', f * 0.76, f * 0.5, 1.51, 0.072, 0.28)
      }
    } else if (e.stage === 'strike') {
      play('air', timbre.wind * 2.5, 119, 0.63, 0.32)
      play('sine', f, 43, 0.46, 0.131)
    } else if (e.stage === 'won') {
      play('air', 1620, 63, 1.72, 0.27)
      play('bow', f * 0.51, f * 0.5, 2.4, 0.11, 0.16)
    } else if (e.stage === 'reset') play('air', timbre.wind, 117, 0.84, 0.16)
  }
  return { update, event, stop }
}
