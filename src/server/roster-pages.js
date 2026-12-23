// One cache per store, only for the public paged format. Simulation steps
// mutate world.players, never account records. Every transaction that can
// change a dormant record (even in place) clears the whole generation.
// Nothing from this cache is sent over the network.
export function rosterPages() {
  let pages = new WeakMap()
  return {
    clear() { pages = new WeakMap() },
    row(entry, hash, worldCycle, encode) {
      const { hero, drops, profile, slot, bench, cycle } = entry
      const prior = pages.get(entry)
      // A disconnect replaces the hero and drops even when it is too early
      // for a disconnect save. A new world cycle expires unclaimed drops.
      if (prior && prior.hash === hash && prior.worldCycle === worldCycle &&
        prior.hero === hero && prior.drops === drops && prior.profile === profile &&
        prior.slot === slot && prior.bench === bench && prior.cycle === cycle)
        return prior.bytes
      const bytes = encode()
      pages.set(entry, { hash, worldCycle, hero, drops, profile, slot, bench, cycle, bytes })
      return bytes
    },
  }
}
