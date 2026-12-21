// Stream 2 clients may request compact combat visuals. Only transient visual
// coordinates are quantized. Simulation, personal state and loot stay exact.
const mm = (n) => Math.round(n * 1000)
export function visualEvent(e) {
  if (e.type === 'hit') return [0, e.id, mm(e.x), mm(e.z), e.value, e.source]
  if (e.type === 'cast') return [1, e.id, mm(e.x), mm(e.z), e.spell, mm(e.yaw), e.hue, e.style, e.rune]
  return e
}
export function decodeEffects(message) {
  if (!message.packed) return
  const events = message.events
  for (let i = 0; i < events.length; i++) {
    const row = events[i]
    if (!Array.isArray(row)) continue
    const [tag, id, x, z, value, a, hue, style, rune] = row
    events[i] =
      tag === 0
        ? { type: 'hit', id, x: x / 1000, z: z / 1000, value, source: a ?? undefined }
        : { type: 'cast', id, x: x / 1000, z: z / 1000, spell: value, yaw: a / 1000, hue, style, rune }
  }
}
export function projectile(b) {
  return [
    b.id,
    mm(b.x),
    mm(b.z),
    mm(b.life),
    b.owner,
    b.kind,
    b.hue,
    b.style,
    b.power,
    b.hostile,
    mm(b.vx),
    mm(b.vz),
    b.rift,
  ]
}
export function readProjectile(row) {
  const [id, x, z, life, owner, kind, hue, style, power, hostile, vx, vz, rift] = row
  const shot = {
    id,
    x: x / 1000,
    z: z / 1000,
    life: life / 1000,
    owner,
    kind,
    hue,
    style,
    power,
    hostile,
    vx: vx / 1000,
    vz: vz / 1000,
  }
  if (rift != null) shot.rift = rift
  return shot
}

// A newly visible mage includes only public fields and two equipped forge ranks.
// The owner receives their exact record through the separate hero envelope.
export function equipped(p) {
  const {
    id,
    name,
    x,
    z,
    yaw,
    level,
    hp,
    maxHp,
    combat,
    weapon,
    armor,
    hurt,
    safe,
    clan,
    rescue,
    frozen,
    respawn,
    school,
    appearance,
    echo,
    forged,
  } = p
  return [
    id,
    name,
    x,
    z,
    yaw,
    level,
    hp,
    maxHp,
    combat,
    weapon,
    armor,
    hurt,
    safe,
    clan,
    rescue,
    frozen,
    respawn,
    school,
    appearance,
    echo,
    forged.weapon[weapon],
    forged.armor[armor],
  ]
}
export function readEquipped(row) {
  const [
    id,
    name,
    x,
    z,
    yaw,
    level,
    hp,
    maxHp,
    combat,
    weapon,
    armor,
    hurt,
    safe,
    clan,
    rescue,
    frozen,
    respawn,
    school,
    appearance,
    echo,
    w,
    a,
  ] = row
  const p = {
    id,
    name,
    x,
    z,
    yaw,
    level,
    hp,
    maxHp,
    combat,
    weapon,
    armor,
    hurt,
    safe,
    clan,
    rescue,
    school,
    appearance,
    echo,
    forged: { weapon: { [weapon]: w }, armor: { [armor]: a } },
  }
  if (frozen != null) p.frozen = frozen
  if (respawn != null) p.respawn = respawn
  return p
}
