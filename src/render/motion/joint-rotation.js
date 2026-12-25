import { Quaternion } from 'three'

const local = new Quaternion()

// Object3D converts each quaternion write back into Euler angles. Publish
// only the solved rotation, never the temporary inverse parent transform.
export function setRelativeRotation(joint, parent, target) {
  joint.quaternion.copy(local.copy(parent).invert().multiply(target))
}
