import { visualEvent, projectile, equipped } from './packed.js'
// A projection is valid for one broadcast only. Neighbours may reuse it if
// and only if the previous public row IDs are the very same set. Changing
// cells, dropping a packet, and joining mid-stream each get the right base.
const idleStatuses = ',0,0,0,0,0,0]'
function rowJSON(entry, packed) {
  // Preserve the established 22-field tuple when possible. New optional
  // cosmetics and active rides use the regular public object.
  const row = entry.row
  if (
    packed &&
    (entry.shot || (!row.kind && row.leap == null && !row.sunMantle && !row.starMantle && !row.darkElf && !row.dwarf && !row.gust))
  ) {
    return (entry.birth ??= JSON.stringify(entry.shot ? projectile(row) : equipped(row)))
  }
  return (entry.full ??= JSON.stringify(row))
}
function project(idSet, previous, players, foes, shots, packed) {
  function encode(list) {
    const changes = []
    for (const entry of list) {
      entry.prepare()
      let change
      if (entry.replace || !previous?.has(entry.id)) change = rowJSON(entry, packed)
      else if (packed && !entry.row.kind && entry.delta?.endsWith(idleStatuses)) {
        // The fixed six trailing status flags default to zero on the reader.
        change = entry.short ??= entry.delta.slice(0, -idleStatuses.length) + ']'
      } else change = entry.delta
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

function rowFields(visible, own) {
  return (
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
  let plainEvents, compactEvents
  const base = ids(players, scene.foes, missiles)
  const publicRows = Object.freeze({ base, local: none })
  const plainCache = new Map(),
    compactCache = new Map()
  return (peer, extra, privateEvents, world) => {
    const prior = peer.rows
    const packed = peer.packed
    const cache = packed ? compactCache : plainCache
    const publicEvents = packed
      ? (compactEvents ??= JSON.stringify(events.map(visualEvent)).slice(1, -1))
      : (plainEvents ??= JSON.stringify(events).slice(1, -1))
    let visible = cache.get(prior?.base)
    if (!visible) {
      visible = project(base, prior?.base, players, scene.foes, missiles, packed)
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
        own = project(local, prior?.local, add, [], bolts, packed)
      }
    }
    if (local === none && prior?.local.size) own = project(none, prior.local, [], [], [])
    // Replace membership wholesale. A peer can return to public membership
    // on the same frame that still carries its own local removals.
    peer.rows = local === none ? publicRows : { base, local }
    const fields = own === empty ? (visible.fields ??= rowFields(visible, empty)) : rowFields(visible, own)
    if (privateEvents) (extras ??= []).push(...privateEvents)
    const added = extras ? JSON.stringify(packed ? extras.map(visualEvent) : extras).slice(1, -1) : ''
    return (
      ',"events":[' +
      join(publicEvents, added) +
      '],"patch":{"v":2,"reset":' +
      !prior +
      ',"world":' +
      world +
      fields
    )
  }
}
