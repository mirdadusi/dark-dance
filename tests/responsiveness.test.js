import test from 'node:test'
import assert from 'node:assert/strict'
import { adaptiveGraphics } from '../src/client/mobile-runtime.js'
import { controlChannel } from '../src/net/control-channel.js'
import { acceptInput, inputForStep } from '../src/server/realm-input.js'

function replay(stall, quality, pre = 0) {
  const g = adaptiveGraphics()
  let level = g.reset(quality)
  for (let i = 0; i < pre; i++) level = g.sample(.3) ?? level
  const changes = []
  for (let i = 1; i <= 1800; i++) {
    const next = g.sample(i % 15 ? 1/60 : stall)
    if (next != null) {
      changes.push(next)
      level = next
    }
  }
  return { level, changes }
}

test('repeated long frames reduce detail across the 250 ms boundary and prevent false recovery', () => {
  for (const stall of [.25, .251, .8]) {
    for (const quality of [.75, 1]) assert.equal(replay(stall, quality).level, .6)
    assert.ok(!replay(stall, 1, 3).changes.includes(1))
  }
})

test('steady 30 Hz and an occasional stall do not make a tablet blurry', () => {
  const g = adaptiveGraphics()
  g.reset(.75)
  for (let i = 0; i < 360; i++) assert.equal(g.sample(i === 136 ? .8 : 1/30), undefined)
})

test('a button-only Ultimate preserves movement just like a keyboard command and does not renew the lease', () => {
  for (const touch of [true, false]) {
    const send = controlChannel()
    const peer = { input: {}, actions: [] }
    const ticks = []
    for (let t = 0; t <= 600; t++) {
      if (t % 100 === 0 && t <= 500) {
        const sample = { x: 1, z: 0, cast: -1, action: !touch && t === 100 ? 'ultimate' : undefined }
        if (send(sample, t / 3)) acceptInput(peer, sample, t / 3)
      }
      if (touch && t === 105) acceptInput(peer, {action:'ultimate'}, t / 3)
      if (t && t % 150 === 0) {
        const {x, action} = inputForStep(peer, t/3)
        ticks.push([x,action])
      }
    }
    assert.deepEqual(ticks, [[1,'ultimate'],[1,undefined],[1,undefined],[1,undefined]])
    acceptInput(peer, {action:'ultimate'}, 300)
    assert.equal(inputForStep(peer, 500).x, 0)
    acceptInput(peer, {x: 1, z: 0}, 550)
    acceptInput(peer, {x: 0, z: 0}, 560)
    assert.equal(inputForStep(peer, 565).x, 0)
  }
})

import { motionPrediction, castPreview } from '../src/client/prediction.js'
import { advanceWalking } from '../src/core/sim.js'
import { withAck } from '../src/server/realm-input.js'
import { present } from '../src/render/presentation.js'
import { liftAt } from '../src/core/leap.js'

test('sequenced movement acknowledges only the input used for the tick and only to its sender', () => {
  const peer = {input:{},actions:[]}, row = '{"type":"state","events":[]}'
  acceptInput(peer, {seq:1,x:1}, 10)
  assert.equal(withAck(peer, row), row)
  inputForStep(peer, 50)
  acceptInput(peer, {seq:2,x:0}, 70)
  assert.equal(JSON.parse(withAck(peer,row)).ack, 1)
  inputForStep(peer, 100)
  assert.equal(JSON.parse(withAck(peer,row)).ack, 2)
  assert.equal(withAck({},row), row)
})

const scene = (time=0, x=0, attrs={}) => ({
  time, players:{me:Object.freeze({id:'me',x,z:0,yaw:0,hp:100, ...attrs})}
})

test('walking predicts before the first acknowledgement, replays a turn and settles with the server', () => {
  const motion = motionPrediction(), w = scene()
  motion.snapshot(w,'me',0,0)
  const seq = motion.sent({x:1,z:0},0)
  const expected = {x:0,z:0}
  for (let i=1;i<=2;i++) advanceWalking(expected,{x:1},.025,i*.025)
  const {x} = motion.position(50)
  assert.ok(x > 0)
  assert.equal(x,expected.x)
  assert.equal(w.players.me.x,0)
  const turn = motion.sent({x:0,z:1},50)
  motion.snapshot(scene(.05,x),'me',seq,80)
  assert.ok(motion.position(130).z > .3)
  motion.sent({x:0,z:0},140)
  motion.snapshot(scene(.1,x,{z:.3}),'me',turn,150)
  motion.snapshot(scene(.15,x,{z:.5}),'me',turn+1,200)
  const final = motion.position(290)
  assert.ok(!final || (final.x===x && final.z===.5))
})

test('a late first ack restores prediction, stale updates hold bounded motion and transfers snap', () => {
  const motion = motionPrediction()
  motion.snapshot(scene(),'me',0,0)
  motion.sent({x:1},1)
  const edge=motion.position(300).x
  assert.ok(edge > 1)
  assert.equal(motion.position(301).x,edge)
  assert.equal(motion.position(3000).x,edge)
  motion.snapshot(scene(.2), 'me', undefined, 310)
  assert.equal(motion.position(320),undefined)
  motion.snapshot(scene(.25,.3), 'me', 1, 335)
  motion.sent({x:1},340)
  assert.ok(motion.position(370).x>.3)
  motion.snapshot(scene(.3,20), 'me', 2, 400)
  assert.equal(motion.position(401),undefined)
  for(const attrs of [{hp:0},{gust:1},{frozen:1}]) {
    motion.sent({x:1},410)
    motion.snapshot(scene(.35,20,attrs),'me',3,420)
    assert.equal(motion.position(440),undefined)
  }
})

test('local gestures cancel, reject, expire and continue only on a matching cast acknowledgement', () => {
  const casts=castPreview()
  casts.press(0,0)
  casts.cancelUnsent()
  assert.equal(casts.read(5),undefined)
  casts.press(0,5)
  casts.sent(0,2)
  casts.cancelUnsent()
  const e={id:'me',type:'cast',spell:0}
  casts.receive(1,[e],'me')
  assert.equal(e.anticipatedAt,undefined)
  assert.equal(casts.read(70).seq,2)
  casts.receive(2,[e],'me')
  assert.equal(e.anticipatedAt,5)
  assert.equal(casts.read(80),undefined)
  casts.press(1,90)
  casts.sent(1,3)
  casts.receive(3,[{...e,id:'other',spell:1}],'me')
  assert.equal(casts.read(120),undefined)
  casts.press(1,140)
  assert.equal(casts.read(500),undefined)
})

test('jump and projectile tracks progress through landing at 20, 10 and 5 Hz', () => {
  for (const rate of [20,10,5]) {
    const track={}
    let last = 0
    for(let i=0;i<75;i++){
      const time = Math.floor(i/(60/rate))/rate
      const p={x:time*5.8,z:0,leap:time<.74?0:null,hp:100}
      present(track,p,time,1/60)
      assert.ok(Math.abs(track.x/5.8-track.time)<.00001)
      assert.equal(liftAt(track.time,p,track.leap),liftAt(track.time,{...p,leap:0}))
      if(i>60/rate+2) assert.ok(track.time>last)
      last = track.time
    }
    present(track,{x:300,z:0,leap:null},2,1/60)
    assert.equal(track.leap,null)
  }
})
