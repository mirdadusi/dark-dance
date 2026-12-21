// A projection is valid for one broadcast only. Neighbours may reuse it if
// and only if the previous public row IDs are the very same set. Changing
// cells, dropping a packet, and joining mid-stream each get the right base.
function rowJSON(entry) {
  return (entry.full ??= JSON.stringify(entry.row))
}
function project(idSet, previous, players, foes, shots) {
  function encode(list) {
    const changes = []
    for (const entry of list) {
      entry.prepare()
      const change = previous?.has(entry.id) ? entry.delta : rowJSON(entry)
      if (change) changes.push(change)
    }
    return changes.join(',')
  }
  const gone = []
  if (previous) for (const id of previous) if (!idSet.has(id)) gone.push(id)
  return {
    players: encode(players),
    foes: encode(foes),
    shots: encode(shots),
    gone: JSON.stringify(gone).slice(1, -1),
  }
}
const ids = (...lists) => {
  const set = new Set()
  for (const list of lists) for (const e of list) set.add(e.id)
  return set
}
const join = (a, b) => (a && b ? a + ',' + b : a || b)
const empty = { players: '', foes: '', shots: '', gone: '' }
const none = new Set()

// The public cache excludes private inventories, drops and private events.
// The owner's own public row, if present, is replaced by readState as usual.
export function sceneDelta(scene, shots, actions) {
  const players = scene.list
  const missiles = scene.dangers.slice()
  const events = scene.effects.slice()
  for (const { id } of players) {
    if (shots.has(id)) missiles.push(...shots.get(id))
    if (actions.has(id)) events.push(...actions.get(id))
  }
  const publicEvents = JSON.stringify(events).slice(1, -1)
  const base = ids(players, scene.foes, missiles)
  const cache = new Map()
  return (peer, extra, privateEvents, world) => {
    const prior = peer.rows
    let visible = cache.get(prior?.base)
    if (!visible) {
      visible = project(base, prior?.base, players, scene.foes, missiles)
      cache.set(prior?.base, visible)
    }
    // When ownership switches between layers, the old ID is removed first
    // and the new layer sends a full row, including its type and equipment.
    let local = none,
      own = empty
    let extras
    if (extra?.length) {
      const add = [],
        bolts = []
      for (const row of extra) {
        if (row.id !== peer.id) add.push(row)
        if (shots.has(row.id)) bolts.push(...shots.get(row.id))
        if (actions.has(row.id)) (extras ??= []).push(...actions.get(row.id))
      }
      if (add.length || bolts.length) {
        local = ids(add, bolts)
        own = project(local, prior?.local, add, [], bolts)
      }
    }
    if (local === none && prior?.local.size) own = project(none, prior.local, [], [], [])
    peer.rows = { base, local }
    if (privateEvents) (extras ??= []).push(...privateEvents)
    const added = extras ? JSON.stringify(extras).slice(1, -1) : ''
    return (
      ',"events":[' +
      join(publicEvents, added) +
      '],"patch":{"v":2,"reset":' +
      !prior +
      ',"world":' +
      world +
      ',"gone":[' +
      join(visible.gone, own.gone) +
      '],"players":[' +
      join(visible.players, own.players) +
      '],"enemies":[' +
      visible.foes +
      '],"bolts":[' +
      join(visible.shots, own.shots) +
      ']}}'
    )
  }
}
