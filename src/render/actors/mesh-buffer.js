import {
  BufferGeometry,
  Float32BufferAttribute,
  Uint8BufferAttribute,
  Uint16BufferAttribute,
  Uint32BufferAttribute,
} from 'three'
import { stageNormals } from '../vertex-normals.js'
import { shelterSteps } from './contact-shadow.js'
import { finishNow } from '../slices.js'

// A Suit is built one patch at a time. Borrow the last
// builder's scratch arrays on the first patch. A nested build always gets
// a separate set. Only tightly sized, independent buffers reach the GPU.
let spare

function allocate(capacity, previous) {
  function grow(ArrayType, width, key) {
    const array = new ArrayType(capacity * width)
    if (previous) array.set(previous[key])
    return array
  }
  return {
    capacity,
    // Preserve the original precision until crown fitting and face UVs
    // are final. Finish tags such as -2.14 are compared exactly.
    xyz: grow(Float64Array, 3, 'xyz'),
    finish: grow(Float64Array, 4, 'finish'),
    paint: grow(Float64Array, 3, 'paint'),
    joints: grow(Uint8Array, 4, 'joints'),
    weights: grow(Float32Array, 4, 'weights'),
    indices: grow(Uint32Array, 6, 'indices'),
  }
}

export class MeshBuffer {
  capacity = 0
  vertexCount = 0
  indexCount = 0

  reserve(count) {
    const needed = count + this.vertexCount
    if (!this.capacity && spare) {
      Object.assign(this, spare)
      spare = null
    }
    if (needed <= this.capacity) return
    let size = this.capacity || 2048
    while (size < needed) size *= 2
    Object.assign(this, allocate(size, this.capacity ? this : null))
  }

  geometry() {
    return finishNow(this.stageGeometry())
  }

  *stageGeometry() {
    if (!this.capacity) this.reserve(1)
    const { capacity, xyz, finish, paint, joints, weights, indices, vertexCount } = this
    const g = new BufferGeometry()
    for (const [key, array, width] of [
      ['position', xyz, 3],
      ['color', paint, 3],
      ['finish', finish, 4],
      ['skinWeight', weights, 4],
    ]) {
      g.setAttribute(key, new Float32BufferAttribute(array.subarray(0, width * vertexCount), width))
    }
    g.setAttribute('skinIndex', new Uint8BufferAttribute(joints.subarray(0, 4 * vertexCount), 4))
    const Index = vertexCount > 65535 ? Uint32BufferAttribute : Uint16BufferAttribute
    g.setIndex(new Index(indices.subarray(0, this.indexCount), 1))
    if (capacity <= 65536) spare = { capacity, xyz, finish, paint, joints, weights, indices }
    // Every GPU attribute now owns its bytes. Another rig may safely reuse
    // the scratch arrays while this job is calculating normals and shelter.
    yield
    finishNow(stageNormals(g))
    yield
    yield* shelterSteps(g, this.reduced)
    return g
  }
}
