import { grove } from '../src/world/grove.js'
import { VILLAGES } from '../src/world/places.js'
import { marketHouses } from '../src/world/plan.js'

// Approach in +Z from a clear strip of ground. All three are real solid
// footprints from the game plan, including the registered collision radii.
export function contactRoute() {
  const tree = grove(0, 0).trees.find(t => t.kind === 3 && t.x > 9 && t.z < 2)
  const rock = grove(1, -1).rocks.find(t => t.h > 3 && t.x < 13)
  const [dx, dz, w, d] = marketHouses[0][0]
  return [
    { type: 'fir', ...tree },
    { type: 'granite', ...rock },
    { type: 'house', x: VILLAGES[0].x + dx, z: VILLAGES[0].z + dz, w, d, r: d / 2 },
  ]
}
