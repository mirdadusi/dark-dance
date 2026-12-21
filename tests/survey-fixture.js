export function stage(count) {
  return {
    count,
    online: count,
    elapsed: 60,
    clockPercent: 100,
    input: 'client',
    perPlayerInputHz: 6,
    samplesHz: 30,
    minFrames: 600,
    p95FrameGapMs: 120,
    unexpected: 0,
    transport: 'loopback WSS + Caddy',
    chat: count,
    moved: count,
    cast: count,
    pass: true,
    activity: Array.from({ length: 6 }, () => ({ moved: count, cast: count })),
  }
}
