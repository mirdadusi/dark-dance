import { randomBytes } from 'node:crypto'
import { existsSync, linkSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PUBLIC_CODE } from './citizens.js'

// The operator and game process share this owner-only directory. Publishing a
// complete command by hard link never overwrites an unprocessed decision. The
// server remains the sole writer to the realm save, even during live review.
export function reviewInbox(directory) {
  const save = join(directory, PUBLIC_CODE + '.dd-world.json')
  const file = save + '.review'
  return {
    existing: () => existsSync(save),
    queue(action, id) {
      const temp = file + '.' + randomBytes(8).toString('hex')
      try {
        writeFileSync(temp, JSON.stringify({ action, id }), { mode: 0o600, flag: 'wx', flush: true })
        linkSync(temp, file)
      } finally {
        rmSync(temp, { force: true })
      }
    },
    drain(apply) {
      if (!existsSync(file)) return
      const decision = JSON.parse(readFileSync(file, 'utf8'))
      if (apply(decision)) rmSync(file)
    },
  }
}
