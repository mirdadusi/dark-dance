import { Frustum, Matrix4, Sphere } from 'three'

// Only closed, opaque boxes from permanently baked street facades register.
// A floor plan by itself cannot tell us whether a door or arch is open.
export function actorVisibility(opacity) {
  const view = new Frustum(), projection = new Matrix4(), bounds = new Sphere()
  const walls = [], active = []
  let eye, shadow

  function block(group, plot, x, y, z, width, height, depth) {
    // Stay inside the actual faces, including when vertices round to Float32.
    walls.push({ group, plot, x, y, z, w: width / 2 - .04, h: height / 2 - .04, d: depth / 2 - .04 })
  }

  function update(camera, outdoors, shadowFrustum) {
    eye = camera.position
    shadow = shadowFrustum
    view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    active.length = 0
    if (!outdoors) return
    const near = view.planes[5]
    for (const wall of walls) {
      const { group, plot, x, y, z, w, h, d } = wall
      if (!group.parent || !group.visible || opacity[plot] !== 1) continue
      // Even at a steep angle a wall sliced by the near plane cannot cover
      // reliably. Use the nearest corner of the original box.
      const n = near.normal
      if (n.x*x + n.y*y + n.z*z + near.constant <=
          Math.abs(n.x)*w + Math.abs(n.y)*h + Math.abs(n.z)*d + .1) continue
      const dx = x - eye.x, dz = z - eye.z
      if (dx * dx + dz * dz > 64 ** 2) continue
      const side = Math.abs(dx) - w > Math.abs(dz) - d
      const forward = side ? dx : dz
      const distance = Math.abs(forward) - (side ? w : d) - .04
      if (distance < .5) continue
      // Four planes through the eye and the chosen face's edges. Store
      // slopes and normal lengths once per face, then test many actors.
      const u = side ? dz : dx, half = side ? d : w
      wall.side = side
      wall.sign = Math.sign(forward)
      wall.distance = distance
      wall.left = (u - half) / distance
      wall.right = (u + half) / distance
      wall.bottom = (y - eye.y - h) / distance
      wall.top = (y - eye.y + h) / distance
      wall.l = Math.sqrt(1 + wall.left ** 2)
      wall.r = Math.sqrt(1 + wall.right ** 2)
      wall.b = Math.sqrt(1 + wall.bottom ** 2)
      wall.t = Math.sqrt(1 + wall.top ** 2)
      active.push(wall)
    }
  }

  function draw(position, radius, casts = true) {
    if (!eye) return true
    bounds.center.copy(position)
    bounds.center.y += 1
    bounds.radius = radius
    if (casts && shadow?.intersectsSphere(bounds)) return true
    if (!view.intersectsSphere(bounds)) return false
    const dx = position.x - eye.x, dz = position.z - eye.z, y = bounds.center.y - eye.y
    for (const wall of active) {
      const q = wall.sign * (wall.side ? dx : dz)
      if (q <= wall.distance + radius + .05) continue
      const u = wall.side ? dz : dx
      if (u - q * wall.left > radius * wall.l && q * wall.right - u > radius * wall.r &&
          y - q * wall.bottom > radius * wall.b && q * wall.top - y > radius * wall.t) return false
    }
    return true
  }

  return { block, update, draw }
}
