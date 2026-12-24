// Fork this helper from recovery-drill.test.js with the desired release as
// its working directory. Fresh process memory is part of the exercise.
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { setImmediate as nextTurn } from 'node:timers/promises'

if (!process.send || !process.argv[2]) throw Error('A parent test and scratch directory are required.')
const { attachRooms } = await import(pathToFileURL(resolve('src/rooms.js')))
let store
if (process.env.VELTHRAIN_SESSION_DRILL === '1') {
  const { partyStore } = await import(pathToFileURL(resolve('src/server/party-store.js')))
  const source = partyStore(process.argv[2])
  let room, previous = []
  store = { ...source, realm: () => (room = source.realm()) }
  process.on('message', async command => {
    if (command !== 'sessions') return
    // Weak references are kept alive within the turn that created them.
    // Collect only in this opt-in child after callbacks have unwound.
    await nextTurn()
    globalThis.gc()
    await nextTurn()
    globalThis.gc()
    const usage = process.memoryUsage()
    const mib = key => Math.round(usage[key] / 1048576 * 10) / 10
    const retained = previous.filter(ref => ref.deref() !== undefined).length
    previous = []
    let listeners = 0, queuedBytes = 0
    for (const peer of room.members) {
      for (const item of [peer, peer.ws, peer.cold, peer.rows]) previous.push(new WeakRef(item))
      for (const event of peer.ws.eventNames()) listeners += peer.ws.listenerCount(event)
      queuedBytes += peer.ws.bufferedAmount
    }
    process.send({
      peers: room.members.size, listeners, queuedBytes, tracked: previous.length, retained,
      heapMiB: mib('heapUsed'), rssMiB: mib('rss'), buffersMiB: mib('arrayBuffers'),
    })
  })
}
const http = createServer()
http.listen(0, '127.0.0.1', () => {
  const host = '127.0.0.1:' + http.address().port
  const stop = attachRooms(http, {
    dataDir: process.argv[2], store, published: new URL('http://' + host), trustProxy: true, capacity: 200,
  })
  process.once('disconnect', () => {
    stop()
    http.close()
  })
  process.send(host)
})
