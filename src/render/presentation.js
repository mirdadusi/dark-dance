// Interpolate only the displayed position. The collision, input and damage
// paths still read the most recent authoritative coordinates. One small
// track belongs to the actor (or projectile), never to a saved player.
export function present(track, point, stamp, dt, distance = 3) {
  const { x, z } = point
  const gap = stamp - track.stamp
  if (
    !(gap >= 0 && gap <= 0.25) ||
    dt >= 0.099 ||
    (track.toX - x) ** 2 + (track.toZ - z) ** 2 > distance * distance
  ) {
    track.time = track.stamp = stamp
    track.leap = point.leap
    track.x = track.toX = x
    track.z = track.toZ = z
    track.left = track.speed = 0
    return track
  }
  if (gap > 0) {
    // The landing packet can precede the displayed end of the arc.
    // Retain takeoff until the interpolated clock reaches the ground.
    if (point.leap != null || point.hp <= 0 || point.gust) track.leap = point.leap
    // Pace the remaining path at the last measured server velocity.
    // Quantizing packet arrival to a display frame otherwise makes the
    // mage lurch every other tick at 30 Hz. Reserve one frame on initial
    // motion. A stop settles quickly, and a late burst cannot queue debt.
    const speed = Math.hypot(track.toX - x, track.toZ - z) / gap
    const distanceLeft = Math.hypot(track.x - x, track.z - z)
    track.left =
      speed < 0.001
        ? distanceLeft < 0.001 ? gap : Math.min(gap, 1 / 30)
        : track.speed < 0.001
        ? gap + 1 / 60
        : Math.min(gap + 1 / 30, distanceLeft / speed)
    track.speed = speed
    track.stamp = stamp
    track.toX = x
    track.toZ = z
  }
  if (track.left > 0) {
    const blend = Math.min(1, dt / track.left)
    // Sample height and horizontal position at one display time, even
    // when the server combines two or more simulation ticks per packet.
    track.time += (stamp - track.time) * blend
    track.x += (track.toX - track.x) * blend
    track.z += (track.toZ - track.z) * blend
    track.left = Math.max(0, track.left - dt)
  }
  return track
}
