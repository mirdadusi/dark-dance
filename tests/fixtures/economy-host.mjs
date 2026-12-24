// This file is run only by economy-recovery.test.js in a disposable process.
import fs from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
import { createServer } from 'node:http'
import { attachRooms } from '../../src/rooms.js'
import { partyStore } from '../../src/server/party-store.js'

if (!process.send || !process.argv[2]) throw Error('Expected the disposable economy fixture.')
const dataDir = process.argv[2]
const store = partyStore(dataDir)
let armed, active
process.on('message', fault => {
  armed = fault
  process.send(fault)
})

// Limit fault injection to one synchronous transaction in this process.
// The simulation clock and all unrelated file operations keep running.
const save = store.save
store.save = (...args) => {
  active = armed
  armed = undefined
  try {
    save(...args)
  } finally {
    active = undefined
  }
}
const { writeFileSync, renameSync } = fs
fs.writeFileSync = (file, data, ...rest) => {
  if (active !== 'ENOSPC') return writeFileSync(file, data, ...rest)
  writeFileSync(file, data.slice(0, 256), ...rest)
  throw Object.assign(Error('Synthetic storage limit'), { code: 'ENOSPC' })
}
fs.renameSync = (from, to) => {
  if (active === 'before') process.kill(process.pid, 'SIGKILL')
  renameSync(from, to)
  if (active === 'after') process.kill(process.pid, 'SIGKILL')
}
syncBuiltinESMExports()

const server = createServer()
attachRooms(server, { dataDir, store })
server.listen(0, '127.0.0.1', () => process.send(server.address().port))
