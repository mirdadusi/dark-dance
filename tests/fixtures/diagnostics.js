export function exampleReport() {
  return {
    version: 1, issue: 'performance', game: '0.32.0', shell: 'Android 0.32.0', revision: 'CsOYr1v1', mode: 'online',
    timing: { startupMs: 900, rendererMs: 2000, longestGapMs: 90, gaps: 0 },
    graphics: {
      preset: 0.75, quality: 0.6, resolution: 100, adaptive: true, priority: 'auto', shadow: -1,
      weather: 'auto', effects: 'minimal', scenery: 'auto', characters: 'auto', width: 658, height: 395,
    },
    session: { seconds: 59, p95: 117, p99: 134, stalls: 2, longest: 251 },
    timeline: [{
      ms: 1000, frames: 15, worst: 150, stalls: 0, loop: 23.1, draws: 89,
      triangles: 135000, width: 658, height: 395, effects: 'minimal',
    }],
  }
}
