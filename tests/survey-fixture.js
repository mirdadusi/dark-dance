export function stage(count) {
  const receivers = Array.from({ length: count }, (_, index) =>
    ({ index, frames: 600, p95: 120, p99: 130, worstMs: 155, pass: true }))
  return {
    count,
    online: count,
    elapsed: 60,
    clockPercent: 100,
    input: 'client',
    perPlayerInputHz: 6,
    samplesHz: 30,
    minFrames: 600,
    maxFrames: 600,
    p95FrameGapMs: 120,
    delivery: {
      p95FrameGapMs: 120, p99FrameGapMs: 130, worstClientP95Ms: 120, worstClientP99Ms: 130,
      worstGapMs: 155, worstGapAtMs: 45155, missed: 0, receivers,
    },
    unexpected: 0,
    transport: 'loopback WSS + Caddy',
    chat: count,
    moved: count,
    cast: count,
    pass: true,
    activity: Array.from({ length: 6 }, () => ({ moved: count, cast: count })),
  }
}

export function independentStage(count) {
  const measurement = stage(count)
  const runId = 'single-run'
  Object.assign(measurement, {
    runId, available: true, seconds: 60, mode: 'distributed', transport: 'independent WSS + Caddy over SSH',
    serverHealth: {
      windows: 12, elapsedMs: 60000, longestWindowMs: 5000, steps: 1200, deliveries: 600 * count,
      saves: 20, failures: 0, skipped: 0, critical: [],
    },
  })
  for (const window of measurement.activity) Object.assign(window, {
    mode: 'distributed', positioned: count, dead: 0, combat: 0, outOfRange: 0, awaitingTravel: 0,
    deaths: 0, revivals: 0, disengaged: 0, castRequests: count * 20, travelRequests: 0,
  })
  const restart = { runId, capacity: count, online: count, restored: count, matchingHeroes: count, matchingProgress: count, finalSave: true }
  return { measurement, restart }
}
