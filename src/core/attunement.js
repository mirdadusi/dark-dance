// Combos trigger only after the simulation accepts and pays for a cast.
// Equipment and progress belong to the mage. The short window belongs to this fight.
export const weaves = [
  {
    name: 'Cinderwake',
    primer: 3,
    finisher: 1,
    effect: 'Fireball splits into three. Each side flame deals 40% of its damage.',
  },
  {
    name: 'Briar Volley',
    primer: 2,
    finisher: 0,
    effect: 'Arc Bolt fans into five thorns. Each extra thorn deals 65% damage and can shatter ice.',
  },
  {
    name: 'White Silence',
    primer: 4,
    finisher: 3,
    effect: 'Blink releases a freezing nova where you land. The shock restores 18 mana.',
  },
]
export const WEAVE_WINDOW = 5

function pulse(p, stage) {
  return { type: 'weave', id: p.id, x: p.x, z: p.z, rift: p.attunement, stage }
}

export function setAttunement(p, index, events) {
  if (!Number.isInteger(index) || index < -1 || index >= weaves.length || p.attunement === index) return
  if (index >= 0 && !(p.riftMarks & (1 << index))) {
    events.push({ type: 'notice', id: p.id, x: p.x, z: p.z, message: 'Close this rift to earn its mark.' })
    return
  }
  p.attunement = index
  p.weaveUntil = 0
  if (index >= 0) events.push(pulse(p, 'equip'))
  else events.push({ type: 'notice', id: p.id, x: p.x, z: p.z, message: 'Rift mark removed.' })
}

export function weave(w, p, spell, events, { shoot, blast, dir, power, hue, style, range }) {
  const i = p.attunement
  const mark = weaves[i]
  if (!mark || !(p.riftMarks & (1 << i))) return
  if (spell === mark.primer) {
    p.weaveUntil = w.time + WEAVE_WINDOW
    events.push(pulse(p, 'ready'))
    return
  }
  if (spell !== mark.finisher || !(p.weaveUntil > w.time)) return
  p.weaveUntil = 0
  events.push(pulse(p, 'release'))
  if (i === 2) {
    blast(w, p, 'nova', p, 5.8, p.power, events, hue, style)
    p.mp = Math.min(p.maxMp, p.mp + 18)
    return
  }
  const fire = i === 0
  for (const angle of fire ? [-0.24, 0.24] : [-0.42, -0.21, 0.21, 0.42]) {
    const vx = dir.x * Math.cos(angle) - dir.z * Math.sin(angle)
    const vz = dir.x * Math.sin(angle) + dir.z * Math.cos(angle)
    shoot(
      w,
      p,
      fire ? 'fire' : 'arcane',
      { x: vx, z: vz },
      fire ? 19 : 26,
      fire ? range : 15,
      power * (fire ? 1.2 : 0.65),
      hue,
      style,
    )
  }
}
