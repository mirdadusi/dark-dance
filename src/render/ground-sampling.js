import { height } from '../world/terrain.js'
import { interiorAt } from '../world/places.js'
import { airLift } from '../expeditions/avara/avara-plan.js'

// The camera may lag the actor. Even a small offset can cross a stair.
// Return the caller's scratch vector. Air and jump heights are separate.
export function actorDestination(out, { x, z }, actor, cx, cz, centerY, ground = height) {
  let y = x === cx && z === cz ? centerY : ground(x, z)
  if (interiorAt(x) < 0) y = Math.max(actor.kind ? -0.43 : -0.73, y)
  if (actor.gust) y += airLift(actor)
  return out.set(x, y, z)
}
