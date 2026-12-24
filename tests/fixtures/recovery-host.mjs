// Fork this helper from recovery-drill.test.js with the desired release as
// its working directory. Fresh process memory is part of the exercise.
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

if (!process.send || !process.argv[2]) throw Error('A parent test and scratch directory are required.')
const { attachRooms } = await import(pathToFileURL(resolve('src/rooms.js')))
const http = createServer()
http.listen(0, '127.0.0.1', () => {
  const host = '127.0.0.1:' + http.address().port
  const stop = attachRooms(http, {
    dataDir: process.argv[2], published: new URL('http://' + host), trustProxy: true, capacity: 200,
  })
  process.once('disconnect', () => {
    stop()
    http.close()
  })
  process.send(host)
})
