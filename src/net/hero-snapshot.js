// Fields which may change on every physics step. The other fields are
// compared to the last private snapshot without copying or encoding every
// inventory every 100 ms. A change or a transport reset sends all fields.
const moving = new Set([
  'x',
  'z',
  'yaw',
  'hp',
  'mp',
  'combat',
  'hurt',
  'safe',
  'rescue',
  'cd',
  'potionCd',
  'signatureCd',
  'weaveUntil',
  'gust',
  'frozen',
  'respawn',
  'echo',
])

// Hero data is a JSON tree of scalars, arrays and records. Never retain a
// mutable reference from the live world as a snapshot of a previous frame.
function equal(a, b) {
  if (a === b) return true
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return false
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i] && !equal(a[i], b[i])) return false
    return true
  }
  if (Array.isArray(b)) return false
  const keys = Object.keys(a)
  if (keys.length !== Object.keys(b).length) return false
  for (const k of keys) if (!Object.hasOwn(b, k) || !equal(a[k], b[k])) return false
  return true
}

// Even when the field count stays constant a new optional field can take
// another's place (for instance one absent from the previous JSON). A
// reordered record can also be sent in full without changing semantics.
function sameKeys(keys, previous) {
  if (!previous || keys.length !== previous.length) return false
  for (let i = 0; i < keys.length; i++) if (keys[i] !== previous[i]) return false
  return true
}

// The field names define their own layout for this peer. Clone the cold
// values together once. Subsequent changes only copy the affected subtree,
// so an XP or gold gain does not clone every other inventory and quest.
function changed(p, peer) {
  const keys = Object.keys(p)
  const prev = peer.cold
  if (!sameKeys(keys, prev?.keys)) {
    const fields = keys.filter((k) => !moving.has(k))
    peer.cold = { keys, fields, values: structuredClone(fields.map((k) => p[k])) }
    return true
  }
  // Update every changed field before returning, including simultaneous gains.
  let dirty = false
  for (let i = 0; i < prev.fields.length; i++) {
    const value = p[prev.fields[i]]
    if (value !== prev.values[i] && !equal(value, prev.values[i])) {
      prev.values[i] = value !== null && typeof value === 'object' ? structuredClone(value) : value
      dirty = true
    }
  }
  return dirty
}

// Small invitation parties receive a whole-world packet, including the
// other party members. Keep combat clocks owner-only on this path as well.
export function partyView(world, viewer) {
  let players
  for (const mage of Object.values(world.players)) {
    if (mage.id === viewer || !mage.duel) continue
    const { guardUntil, counterUntil, ...duel } = mage.duel
    if (guardUntil == null && counterUntil == null) continue
    players ??= { ...world.players }
    players[mage.id] = { ...mage, duel }
  }
  return players ? { ...world, players } : world
}

// Keep one encoding of the large environment even when several pairs
// duel at once. Only the small roster varies for an owner with a clock.
export function partyFrames(world, events) {
  const view = partyView(world)
  if (view === world) {
    const packet = JSON.stringify({ type: 'state', world, events })
    return () => packet
  }
  const common = JSON.stringify({ type: 'state', events, world: { ...world, players: undefined } })
  const prefix = common.slice(0, -2) + (common.endsWith('{}}') ? '' : ',') + '"players":'
  const frame = (players) => prefix + JSON.stringify(players) + '}}'
  let packet
  return (id) => {
    if (view.players[id] === world.players[id]) return (packet ??= frame(view.players))
    return frame({ ...view.players, [id]: world.players[id] })
  }
}

export function personal(p, peer) {
  // Include one explicit zero on landing. A changing flight clock must
  // never resend the owner's full inventory on every network frame.
  const reportFlight = p.gust || peer.riding
  peer.riding = !!p.gust
  if (changed(p, peer)) return p
  const {
    x,
    z,
    yaw,
    hp,
    mp,
    combat,
    hurt,
    safe,
    rescue,
    cd,
    potionCd,
    signatureCd,
    weaveUntil,
    frozen,
    respawn,
    echo,
  } = p
  const fields = {
    x,
    z,
    yaw,
    hp,
    mp,
    combat,
    hurt,
    safe,
    rescue,
    cd,
    potionCd,
    signatureCd,
    weaveUntil,
    frozen,
    respawn,
    echo,
  }
  if (reportFlight) fields.gust = p.gust
  return fields
}
