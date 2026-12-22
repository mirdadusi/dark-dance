// Select existing render assets without attaching an origin quest or floor
// to the simulated enemy. These descriptors are shared across all frames.
const eirn = { variant: 'vessa', accent: '#70ebda' }
const orsava = [
  { variant: 'kiln', accent: '#70efff' },
  { variant: 'azra', accent: '#ffae45' },
]
const norrveil = [
  { variant: 'cantor', accent: '#83dfff' },
  { variant: 'hadrun', accent: '#b197ff' },
]
const selka = [
  { variant: 'vessa', accent: '#79ebcf', ward: 'mill' },
  { variant: 'hadrun', accent: '#ffc077', ward: 'vault' },
]
const dhoram = [
  { variant: 'cantor', accent: '#99d7ff', ward: 'choir' },
  { abyss: 4, accent: '#f78b42', ward: 'crucible' },
]
const lethra = [
  { variant: 'kiln', accent: '#a3eaff', ward: 'parallax' },
  { variant: 'azra', accent: '#efc183', ward: 'crown' },
]
const avara = [
  { abyss: 3, accent: '#ffa356', ward: 'gaol' },
  { abyss: 0, accent: '#74edd9', ward: 'basilica' },
]
const mireth = [
  { abyss: 1, accent: '#6cb6ff', ward: 'grove' },
  { abyss: 2, accent: '#6affea', ward: 'nursery' },
]
const othrys = [
  { abyss: 4, accent: '#fb8e46', ward: 'forge' },
  { abyss: 5, accent: '#efc985', ward: 'axis' },
]
const frost = { variant: 'frost', accent: '#bde7ff' }
const hound = { variant: 'hound' }
const sailor = { variant: 'sailor' }
const ordinary = {}

export function expeditionCast(actor) {
  if (actor.othrysBoss) return othrys[actor.othrysBoss - 1] ?? ordinary
  if (actor.mirethBoss) return mireth[actor.mirethBoss - 1] ?? ordinary
  if (actor.avaraBoss) return avara[actor.avaraBoss - 1] ?? ordinary
  if (actor.lethraBoss) return lethra[actor.lethraBoss - 1] ?? ordinary
  if (actor.dhoramBoss) return dhoram[actor.dhoramBoss - 1] ?? ordinary
  if (actor.selkaBoss) return selka[actor.selkaBoss - 1] ?? ordinary
  if (actor.northBoss) return norrveil[actor.northBoss - 1] ?? ordinary
  if (actor.frostGuard) return frost
  if (actor.sunBoss) return orsava[actor.sunBoss - 1] ?? ordinary
  if (actor.mirrorHound) return hound
  if (actor.vessa) return eirn
  if (actor.sailor != null) return sailor
  return ordinary
}
