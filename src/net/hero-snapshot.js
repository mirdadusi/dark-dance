// Fields which may change on every physics step. The other fields are
// compared to the last private snapshot without copying or encoding every
// inventory every 100 ms. A transport reset sends all fields.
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

// An id-less update is merged into the previous private hero. A missing
// property cannot clear an old value, even if its key still exists in JS.
function sameLayout(p, keys, previous) {
  if (!previous || p.id !== previous.id || keys.length !== previous.keys.length) return false
  for (let i = 0; i < keys.length; i++) if (keys[i] !== previous.keys[i]) return false
  for (const { key, defined } of previous.motion)
    if ((p[key] !== undefined) !== defined) return false
  return true
}

// The field names define their own layout for this peer. Clone the cold
// values together once. Subsequent changes only copy the affected subtree,
// so an XP or gold gain does not clone every other inventory and quest.
function changed(p, peer) {
  const keys = Object.keys(p)
  const prev = peer.cold
  if (!sameLayout(p, keys, prev)) {
    const fields = keys.filter((k) => !moving.has(k))
    const motion = keys.filter((k) => moving.has(k)).map((key) => ({ key, defined: p[key] !== undefined }))
    peer.cold = { id: p.id, keys, motion, fields, values: structuredClone(fields.map((k) => p[k])) }
    return p
  }
  // Update every changed field before returning, including simultaneous gains.
  let updates, full = false
  for (let i = 0; i < prev.fields.length; i++) {
    const key = prev.fields[i]
    const value = p[key]
    if (value !== prev.values[i] && !equal(value, prev.values[i])) {
      if (!peer.packed || value === undefined || prev.values[i] === undefined) full = true
      if (!full) (updates ??= Object.create(null))[key] = value
      prev.values[i] = value !== null && typeof value === 'object' ? structuredClone(value) : value
    }
  }
  return full ? p : updates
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
  const updates = changed(p, peer)
  // The reader merges an id-less hero with its preceding private view.
  // Keep the movement and spell controls available on every packet. Store
  // only status scalars. An active echo can mutate in place between steps.
  const prior = peer.packed && peer.cold.status
  if (peer.packed) {
    const { hurt, safe, rescue, signatureCd, weaveUntil, frozen, respawn } = p
    peer.cold.status = { hurt, safe, rescue, signatureCd, weaveUntil, frozen, respawn, idle: p.echo === null }
  }
  if (updates === p) return p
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
    hurt: prior && hurt === prior.hurt ? undefined : hurt,
    safe: prior && safe === prior.safe ? undefined : safe,
    rescue: prior && rescue === prior.rescue ? undefined : rescue,
    cd,
    potionCd,
    signatureCd: prior && signatureCd === prior.signatureCd ? undefined : signatureCd,
    weaveUntil: prior && weaveUntil === prior.weaveUntil ? undefined : weaveUntil,
    frozen: prior && frozen === prior.frozen ? undefined : frozen,
    respawn: prior && respawn === prior.respawn ? undefined : respawn,
    echo: prior?.idle && echo === null ? undefined : echo,
  }
  if (reportFlight) fields.gust = p.gust
  return updates ? { ...fields, ...updates } : fields
}
