import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createActor } from '../src/render/actors/actors.js'

test('both portrait meshes have a continuous nose, lower jaw and gently recessed temples', () => {
  const avatar = createActor('mage')
  try {
    for (const appearance of ['woman', 'man']) {
      avatar.animate(0, 0.02, { portrait: true, appearance })
      const mesh = avatar.root.getObjectByName('mageHead')
      const { position, finish } = mesh.geometry.attributes
      const skin = []
      for (let i = 0; i < position.count; i++) {
        if (Math.abs(finish.getY(i) + 2.14) < 0.001)
          skin.push([Math.abs(position.getX(i)), position.getY(i), position.getZ(i)])
      }
      const top = (x, y) =>
        Math.max(
          ...skin.filter(([r, v]) => Math.abs(x - r) < 0.004 && Math.abs(y - v) < 0.004).map((r) => r[2]),
        )
      const width = (y) => Math.max(...skin.filter(([, v]) => Math.abs(v - y) < 0.003).map((r) => r[0]))
      assert.ok(width(1.957) > width(2.013) + 0.002, appearance + ' cheekbone')
      assert.ok(top(0, 1.937) > top(0.025, 1.937) + 0.028, appearance + ' nose')
      assert.ok(top(0, 1.839) > top(0.045, 1.839) + 0.012, appearance + ' chin')
      assert.ok(top(0.055, 1.985) < top(0.055, 2.016), appearance + ' orbital rim')
    }
  } finally {
    avatar.dispose()
  }
})

test('all mages reuse one mipmapped microdetail field with separate pigment, relief, hair and undertone', async () => {
  const { dermis } = await import('../src/render/actors/dermis.js')
  const field = dermis()
  assert.equal(dermis(), field)
  assert.ok(field.generateMipmaps)
  assert.equal(field.image.width, field.image.height)
  assert.ok(field.image.data.byteLength <= 1024 * 1024)
  const { data } = field.image
  const fingerprints = new Set()
  for (let i = 0; i < 4; i++) {
    const values = new Set()
    let sum = 0
    for (let j = i; j < data.length; j += 4) {
      values.add(data[j])
      sum += data[j]
    }
    assert.ok(values.size > 30)
    fingerprints.add(sum)
  }
  assert.equal(fingerprints.size, 4)
})

test('relief and rivets stay within the shared equipment mesh budget for every weapon and armor combination', () => {
  const actor = createActor('mage')
  try {
    for (let armor = 0; armor < 8; armor++) {
      for (let weapon = 0; weapon < 8; weapon++) {
        actor.animate(0.4, 0.03, { armor, weapon, portrait: true })
        const { geometry } = actor.root.children[0]
        assert.ok(geometry.attributes.position.count < 33000)
        assert.ok(geometry.index.array instanceof Uint16Array)
      }
    }
  } finally {
    actor.dispose()
  }
})
