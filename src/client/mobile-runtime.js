import pkg from '../../package.json' with { type: 'json' }

// The original shells advertise their release line only. Newer clients may
// supply a patch as well. This label is informational, never an access check.
export function clientBuild(userAgent) {
  const match = /(?:^|\s)DarkDance(Android|iOS)\/(\d{1,4}\.\d{1,4}(?:\.\d{1,4})?)(?=\s|$)/.exec(userAgent)
  const release = match?.[2] === '0.11' ? '0.11.0' : match?.[2]
  return { game: pkg.version, shell: match ? match[1] + ' ' + release : 'Web' }
}

// Device settings are carried over a small, first-party bridge. Never send
// world state, chat, identity, or credentials to a native callback.
export const qualities = [0.75, 1, 1.25, 2]

export function mobileDevice(win) {
  const version = /DarkDance(?:Android|iOS)\/(\d+)\.(\d+)/.exec(win.navigator.userAgent)
  const native = !!version && (Number(version[1]) > 0 || Number(version[2]) >= 11)
  return {
    native,
    mobile:
      !!version ||
      win.matchMedia('(pointer:coarse)').matches ||
      (win.navigator.maxTouchPoints > 1 && /Macintosh/.test(win.navigator.userAgent)),
  }
}

export function nativeBridge(win, apply) {
  const { native } = mobileDevice(win)
  let haptics = true,
    last = -Infinity
  function send(command) {
    if (!native || typeof win.DarkDanceNative !== 'function') return false
    try {
      win.DarkDanceNative(command)
      return true
    } catch {
      return false
    }
  }
  if (native) {
    win.addEventListener('dd-native-settings', ({ detail: d }) => {
      if (
        !d ||
        !qualities.includes(d.quality) ||
        !Number.isFinite(d.volume) ||
        d.volume < 0 ||
        d.volume > 1 ||
        typeof d.haptics !== 'boolean'
      )
        return
      haptics = d.haptics
      apply(d)
    })
    send('sync')
  }
  return {
    settings: () => send('settings'),
    save: ({ quality, volume }) => send('prefs:' + quality + ':' + volume),
    feedback(events, id, now) {
      if (!native || !haptics || win.document.hidden || !events.length) return
      let rank = 0
      for (const e of events) {
        if (e.id === id && e.type === 'level') rank = 4
        if (e.id === id && e.type === 'hit') rank = Math.max(rank, 3)
        if (e.id === id && e.type === 'cast') rank = Math.max(rank, 2)
        if (e.source === id && e.type === 'hit') rank = Math.max(rank, 1)
      }
      if (!rank || (rank < 4 && now - last < 115)) return
      if (send(['', 'hit', 'cast', 'hurt', 'level'][rank])) last = now
    },
  }
}

// Lower one step at a time. Recover much more slowly to prevent oscillation.
// A long interruption (e.g. backgrounding) is never treated as GPU pressure.
export function adaptiveGraphics() {
  const levels = [0.6, ...qualities]
  let ceiling, index, elapsed, frames, smooth, cooldown, capped, stalls
  function reset(quality) {
    ceiling = index = levels.indexOf(quality)
    if (index < 0) ceiling = index = 2
    elapsed = frames = smooth = capped = stalls = 0
    cooldown = 1.5
    return levels[index]
  }
  function sample(delta) {
    if (!Number.isFinite(delta) || delta <= 0 || delta > 0.5) {
      elapsed = frames = smooth = capped = stalls = 0
      cooldown = 1
      return
    }
    if (cooldown > 0) {
      cooldown -= delta
      return
    }
    elapsed += delta
    frames++
    if (delta >= 0.031 && delta <= 0.036) capped++
    if (delta > 0.05) stalls++
    if (elapsed < 2) return
    const fps = frames / elapsed
    // A stable 30 Hz display or power-saving mode gains nothing by
    // descending to a blurry emergency scale. Uneven delivery still counts.
    const limited = capped >= 0.94 * frames && index <= 2
    const uneven = stalls >= 4
    frames = elapsed = capped = stalls = 0
    smooth = fps >= 54 && !uneven ? smooth + 1 : 0
    if (!limited && (uneven || fps < (index >= 2 ? 43 : 32)) && index > 0) index--
    else if (smooth >= 4 && index < ceiling) index++
    else return
    smooth = 0
    cooldown = 3
    return levels[index]
  }
  return { reset, sample }
}

export function renderScale(quality, width, height, dpr, mobile, percent = 100) {
  // CSS size and mouse/touch coordinates stay independent of these limits.
  // Even the lowest tiers need distinct budgets on a large Retina display.
  const budget = mobile
    ? quality >= 2
      ? 3000000
      : quality >= 1.25
      ? 2100000
      : quality >= 1
      ? 1350000
      : quality >= 0.75
      ? 810000
      : 540000
    : quality >= 2
    ? 6000000
    : quality >= 1.25
    ? 3200000
    : quality >= 1
    ? 2000000
    : quality >= 0.75
    ? 1180000
    : 760000
  const scale = percent === 125 ? 1.25 : percent === 75 ? 0.75 : 1
  const pixels = Math.min(mobile ? 3000000 : 6000000, budget * scale ** 2)
  return Math.min(quality * scale, dpr, Math.sqrt(pixels / Math.max(1, width * height)))
}
