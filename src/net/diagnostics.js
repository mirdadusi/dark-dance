// Shared by the preview, the write-only HTTP endpoint and the private review tool.
// Reject extra keys at every level. Never spread a settings object or game state
// into the wire format, even when the recipient is the first-party game server.
export const diagnosticIssues = ['performance', 'graphics', 'controls', 'network', 'loading', 'other']
const oneOf = (...choices) => value => choices.includes(value)
const int = (min, max) => value => Number.isSafeInteger(value) && value >= min && value <= max
const text = pattern => value => typeof value === 'string' && pattern.test(value)
function exact(schema) {
  const keys = Object.keys(schema)
  return value => value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length &&
    keys.every(key => Object.hasOwn(value, key) && schema[key](value[key]))
}

const size = int(0, 32768)
const duration = int(0, 86400000)
const effects = oneOf('full', 'light', 'minimal')
const detail = oneOf('auto', 'light', 'full')
const graphics = exact({
  preset: oneOf(0.6, 0.75, 1, 1.25, 2), quality: oneOf(0.6, 0.75, 1, 1.25, 2),
  resolution: oneOf(75, 100, 125), adaptive: oneOf(true, false),
  priority: oneOf('auto', 'sharp', 'speed'), shadow: oneOf(-1, 0, 1024, 1536, 2048),
  weather: oneOf('auto', 'minimal', 'light', 'full'), effects,
  scenery: detail, characters: detail, width: size, height: size,
})
const sessionFields = {
  seconds: int(0, 31536000), p95: int(0, 1023), p99: int(0, 1023),
  stalls: int(0, 126144000), longest: int(0, 86400000),
}
const menuFields = exact({
  stalls: int(0, 126144000), longestFrameMs: int(0, 60000),
  responses: int(0, 126144000), slowResponses: int(0, 126144000), longestResponseMs: int(0, 60000),
})
// Older clients and saves have no menu counters. Keep both shapes closed.
const session = exact(sessionFields)
const sessionWithMenu = exact({
  ...sessionFields,
  menu: m => menuFields(m) && m.slowResponses <= m.responses && (m.responses > 0 || !m.longestResponseMs) &&
    (!m.stalls || m.longestFrameMs >= 250) && (!m.slowResponses || m.longestResponseMs >= 250),
})
const interval = exact({
  ms: int(1, 60000), frames: int(1, 1000), worst: int(1, 60000), stalls: int(0, 1000),
  loop: value => typeof value === 'number' && value >= 0 && value <= 60000 && Number.isInteger(value * 10),
  draws: int(0, 1000000), triangles: int(0, 1000000000), width: size, height: size, effects,
})
const schema = exact({
  version: oneOf(1), issue: oneOf(...diagnosticIssues),
  game: text(/^\d{1,4}\.\d{1,4}\.\d{1,4}$/),
  shell: text(/^(Web|(Android|iOS) \d{1,4}\.\d{1,4}(\.\d{1,4})?)$/),
  revision: text(/^(dev|[\w-]{8})$/), mode: oneOf('menu', 'solo', 'online'),
  timing: exact({ startupMs: duration, rendererMs: duration, longestGapMs: duration, gaps: int(0, 126144000) }),
  graphics, session: data => data === null || ((session(data) || sessionWithMenu(data)) && data.p95 <= data.p99),
  timeline: data => Array.isArray(data) && data.length <= 60 &&
    data.every(row => interval(row) && row.worst <= row.ms && row.stalls <= row.frames),
})

export function validReport(data) {
  if (!schema(data)) return false
  return data.mode === 'menu'
    ? data.session === null && data.timeline.length === 0
    : data.session !== null
}
