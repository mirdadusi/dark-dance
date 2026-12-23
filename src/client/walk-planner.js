import { interiorAt } from '../world/places.js'
import { pathTo } from '../world/paths.js'
import { cage } from '../expeditions/dhoram/dhoram-plan.js'
import { skiff } from '../expeditions/lethra/lethra-plan.js'
import { prepareOnDevice } from './world-jobs.js'

// Only route coordinates and the identity of special crossing points matter.
// An entity or quest object may contain unrelated state or non-cloneable fields.
export function routeJob(start, goal, range) {
  return {
    kind: 'route', start: { x: start.x, z: start.z }, range,
    goal: { x: goal.x, z: goal.z, i: goal.i },
    crossing: goal === cage ? 'cage' : goal === skiff ? 'skiff' : null,
  }
}

// Keep the pending guide visible and cancellable immediately. Input, combat
// and door changes can invalidate it before the worker returns directions.
export function planWalk(state, goal, onBlocked, prepare = prepareOnDevice) {
  const hero = () => state.world?.players[state.me]
  const current = () => state.guide === guide
  const guide = {
    goal, range: goal.range, name: goal.name, room: interiorAt(hero().x),
    steer: true, steps: [], plan,
  }
  state.guide = guide
  plan(hero())

  function plan(p) {
    const job = routeJob(p, goal, goal.range)
    guide.pending = true
    guide.steps = []
    function complete(steps) {
      if (!current()) return
      const now = hero()
      if (!now || now.hp <= 0 || now.combat > 0 || interiorAt(now.x) !== guide.room ||
          Math.hypot(now.x - job.start.x, now.z - job.start.z) > 1) {
        state.guide = null
        return
      }
      if (steps === undefined) steps = pathTo(job.start, goal, job.range)
      if (!steps?.length) {
        state.guide = null
        if (!steps && !guide.retry) onBlocked()
        return
      }
      Object.assign(guide, { steps, pending: false, best: Infinity })
    }
    const task = prepare(job, current)
    if (task) task.then(complete)
    else complete()
  }
}
