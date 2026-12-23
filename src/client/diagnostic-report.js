import { clientBuild } from './mobile-runtime.js'
import { weatherQuality } from '../render/frame-budget.js'

const duration = value => Math.min(86400000, Math.max(0, Math.round(value)))
const percentile = value => value === '≥1023' ? 1023 : value

// Aggregate receipt times only. The game loop can delay dispatch, so these
// gaps describe what the client saw and are never presented as network RTT.
export function diagnosticTiming() {
  let startupMs = 0, rendererMs = 0, last, longestGapMs = 0, gaps = 0
  return {
    ready(ms) { startupMs = duration(ms) },
    prepared(ms) { rendererMs = duration(ms) },
    pause() { last = undefined },
    reset() {
      last = undefined
      longestGapMs = gaps = 0
    },
    received(now) {
      if (last !== undefined) {
        const gap = now - last
        longestGapMs = Math.max(longestGapMs, duration(gap))
        if (gap >= 250) gaps++
      }
      last = now
    },
    snapshot() { return { startupMs, rendererMs, longestGapMs, gaps } },
  }
}

// Take a detached snapshot only on request. The input objects also contain
// game preferences that must never appear in a diagnostic report.
export function snapshot({ frames, timing, mode, settings, canvas, userAgent, revision }) {
  const { preset, quality, resolution, adaptive, priority, shadow, weather, scenery, characters } = settings
  const { seconds, p95, p99 } = frames.tails()
  const { stalls, longest } = frames.session()
  const playing = mode !== 'menu'
  const menu = playing && frames.menu()
  return {
    version: 1, issue: 'performance', ...clientBuild(userAgent), revision: revision ?? 'dev', mode,
    timing: timing.snapshot(),
    graphics: {
      preset, quality, resolution, adaptive, priority, shadow, weather, effects: weatherQuality(settings),
      scenery, characters, width: playing ? canvas.width : 0, height: playing ? canvas.height : 0,
    },
    session: playing ? {
      seconds, p95: percentile(p95), p99: percentile(p99), stalls, longest: duration(longest),
      ...(menu && { menu }),
    } : null,
    timeline: playing ? frames.history() : [],
  }
}
