export const ring = {
  x: 10000,
  z: 0,
  cx: 10000,
  entryZ: 10,
  halfWidth: 24,
  name: 'The Cinder Ring',
  color: '#ffc080',
  radius: 17,
}
export const arenaZone = (x) => Math.abs(x - ring.cx) < ring.halfWidth
export const inArena = (p) => (p.x - ring.cx) ** 2 + p.z ** 2 <= ring.radius ** 2
