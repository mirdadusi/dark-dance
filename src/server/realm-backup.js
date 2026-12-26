// Run in a separate operator process. Copy published checkpoints to a
// private backup or a fresh recovery workspace. Never start a world here.
import { createHash, randomBytes } from 'node:crypto'
import {
  closeSync, constants, existsSync, fstatSync, fsyncSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync,
  realpathSync, renameSync, rmdirSync, rmSync, statfsSync, unlinkSync, writeFileSync,
} from 'node:fs'
import { join, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import pkg from '../../package.json' with { type: 'json' }
import { PUBLIC_CODE } from './citizens.js'
import { partyStore, REALM_BYTES } from './party-store.js'

const MiB = 1048576
const realm = PUBLIC_CODE + '.dd-world.json'
const party = /^[ABCDEFGHJKMNPQRSTUVWXYZ]{5}\.dd-world\.json$/
const generation = /^velthrain-\d{13}-[a-f0-9]{8}$/
const manifest = 'manifest.json'
const owner = 'velthrain-backup-v1'
const root = realpathSync(fileURLToPath(new URL('../..', import.meta.url)))
const within = (path, parent) => path === parent || path.startsWith(parent + sep)
const checksum = bytes => createHash('sha256').update(bytes).digest('hex')
const write = (file, bytes) => writeFileSync(file, bytes, { mode: 0o600, flag: 'wx', flush: true })

class Refusal extends Error {}
function requireSafe(condition, reason) {
  if (!condition) throw new Refusal(reason)
}

function privateDir(dir) {
  const stat = lstatSync(dir)
  requireSafe(stat.isDirectory() && !(stat.mode & 0o077), 'Expected a private directory with mode 0700.')
  return realpathSync(dir)
}

function syncDirectory(dir) {
  const fd = openSync(dir, constants.O_RDONLY | constants.O_DIRECTORY)
  try {
    fsyncSync(fd)
  } finally {
    closeSync(fd)
  }
}

// The server publishes a replacement by rename. Holding the opened file
// reads one complete version even if another checkpoint lands mid-copy.
function read(dir, name) {
  const fd = openSync(join(dir, name), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const stat = fstatSync(fd)
    const limit = name === realm ? REALM_BYTES : name === manifest ? 65536 : MiB
    requireSafe(stat.isFile() && !(stat.mode & 0o077) && stat.size > 0 && stat.size <= limit,
      'Expected a private, regular file within the checkpoint size limit.')
    return readFileSync(fd)
  } finally {
    closeSync(fd)
  }
}

function inventory(dir) {
  const names = readdirSync(dir).filter(name => name.endsWith('.dd-world.json')).sort()
  requireSafe(names.includes(realm), 'A committed public world is required.')
  requireSafe(names.length <= 257 && names.every(name => name === realm || party.test(name)),
    'Unexpected checkpoint name or too many worlds.')
  return names
}

function verify(dir, id, restore = true) {
  privateDir(dir)
  const names = inventory(dir)
  const info = JSON.parse(read(dir, manifest))
  requireSafe(
    info.format === owner && info.id === id && Array.isArray(info.files) &&
      info.files.length === names.length && readdirSync(dir).length === names.length + 1,
    'Unrecognized generation or unexpected files. Nothing will be removed.',
  )
  for (const [i, name] of names.entries()) {
    const entry = info.files[i]
    const bytes = read(dir, name)
    requireSafe(entry?.name === name && entry.bytes === bytes.length && entry.sha256 === checksum(bytes),
      'Backup checksum mismatch.')
  }
  if (restore) {
    // Use the same loader as a fresh host, including roster migrations,
    // character slots, escrow, dormant drops and calendar catch-up.
    try {
      const store = partyStore(dir)
      for (const name of names) {
        const room = name === realm ? store.realm() : store.read(name.slice(0, 5))
        if (!room || room.code + '.dd-world.json' !== name) throw Error()
      }
    } catch {
      throw new Refusal('Dry restore failed. Check source data and game version.')
    }
  }
  return names
}

function copyWorlds(source, dir, names, files) {
  const disk = statfsSync(dir)
  let free = disk.bavail * disk.bsize
  for (const name of names) {
    const bytes = read(source, name)
    free -= bytes.length
    requireSafe(free >= 512 * MiB + 2 * MiB, 'Insufficient free space to copy the worlds.')
    write(join(dir, name), bytes)
    files?.push({ name, bytes: bytes.length, sha256: checksum(bytes) })
  }
}

function stageBackup(source, dir, id) {
  const names = inventory(source)
  const files = []
  copyWorlds(source, dir, names, files)
  // An account or new party can appear between independent file captures.
  // Changes in the roster of files require a fresh pass.
  requireSafe(inventory(source).join() === names.join(), 'The list of worlds changed. Retry the backup.')
  write(join(dir, manifest), JSON.stringify({ format: owner, id, gameVersion: pkg.version, files }) + '\n')
  syncDirectory(dir)
  verify(dir, id)
  return files.length
}

// Keep the verified generation immutable. A killed copy job may leave a
// private scratch directory, but only a verified copy can become "worlds".
function stageRecovery(dir, id, stageDir, dataDir) {
  requireSafe(stageDir, 'Choose an empty private staging directory.')
  const target = privateDir(stageDir)
  if (dataDir && existsSync(dataDir)) {
    const live = realpathSync(dataDir)
    requireSafe(!within(target, live) && !within(live, target), 'Separate the live and staging directories.')
  }
  requireSafe(!within(target, root) && !within(target, dir) && !within(dir, target) &&
    lstatSync(target).uid === process.getuid() && readdirSync(target).length === 0,
    'Choose a separate, empty private staging directory outside the installation and backup tree.')
  const source = join(dir, id)
  const names = verify(source, id)
  const pending = mkdtempSync(join(target, '.incoming-'))
  try {
    // Validate the copies against the original manifest, never checksums
    // generated from the destination. Omit the manifest from writable saves.
    write(join(pending, manifest), read(source, manifest))
    copyWorlds(source, pending, names)
    verify(pending, id)
    unlinkSync(join(pending, manifest))
    syncDirectory(pending)
    renameSync(pending, join(target, 'worlds'))
    syncDirectory(target)
    return { snapshot: id, worlds: names.length, verified: true, staged: true }
  } finally {
    rmSync(pending, { recursive: true, force: true })
  }
}

export function backup(action, { dataDir, backupDir, keep = 3, snapshot, stageDir }) {
  requireSafe(['create', 'verify', 'stage'].includes(action), 'Choose create, verify or stage.')
  requireSafe(action === 'stage' || !stageDir, 'Only stage accepts a staging directory.')
  requireSafe(backupDir && (action !== 'create' || (dataDir && !snapshot)), 'Check backup arguments.')
  requireSafe(Number.isInteger(keep) && keep >= 1 && keep <= 5, 'Keep between one and five generations.')
  const dir = privateDir(backupDir)
  requireSafe(!within(dir, root) && lstatSync(dir).uid === process.getuid(),
    'Choose a private backup directory owned by this user outside the game installation.')
  requireSafe(!readdirSync(dir).some(name => name.endsWith('.dd-world.json')), 'Choose a separate backup root.')
  const source = action === 'create' && privateDir(realpathSync(dataDir))
  if (source) requireSafe(!within(dir, source) && !within(source, dir), 'Separate the live and backup directories.')

  const lock = join(dir, '.velthrain-backup.lock')
  mkdirSync(lock, { mode: 0o700 })
  try {
    const all = readdirSync(dir).filter(name => generation.test(name)).sort().reverse()
    if (action === 'stage') {
      requireSafe(snapshot && snapshot === all[0], 'Select the newest generation explicitly before staging.')
      return stageRecovery(dir, snapshot, stageDir, dataDir)
    }
    if (action === 'verify') {
      const id = snapshot ?? all[0]
      requireSafe(all.includes(id), 'No matching backup generation.')
      return { snapshot: id, worlds: verify(join(dir, id), id).length, verified: true }
    }
    const id = 'velthrain-' + Date.now() + '-' + randomBytes(4).toString('hex')
    requireSafe(!all.length || id > all[0], 'Check system clock before rotating backups.')
    const pending = join(lock, 'staging')
    mkdirSync(pending, { mode: 0o700 })
    const worlds = stageBackup(source, pending, id)
    // Validate every planned deletion before publishing or removing anything.
    const expired = all.slice(keep - 1).map(old => {
      const path = join(dir, old)
      return { path, names: verify(path, old, false) }
    })
    renameSync(pending, join(dir, id))
    syncDirectory(dir)
    for (const { path, names } of expired) {
      for (const name of [...names, manifest]) unlinkSync(join(path, name))
      rmdirSync(path)
    }
    syncDirectory(dir)
    return { snapshot: id, worlds, verified: true, rotated: expired.length }
  } finally {
    rmSync(lock, { recursive: true, force: true })
  }
}

const usage = `node src/server/realm-backup.js create --data-dir DIR --backup-dir DIR [--keep 3]
  node src/server/realm-backup.js verify --backup-dir DIR [--snapshot ID]
  node src/server/realm-backup.js stage --backup-dir DIR --snapshot ID --stage-dir EMPTY_PRIVATE_DIR [--data-dir LIVE_DIR]`

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { values, positionals } = parseArgs({ allowPositionals: true, options: {
      'data-dir': { type: 'string' }, 'backup-dir': { type: 'string' }, snapshot: { type: 'string' },
      'stage-dir': { type: 'string' },
      keep: { type: 'string' }, help: { type: 'boolean' },
    } })
    if (values.help) console.log(usage)
    else {
      requireSafe(positionals.length === 1, usage)
      const result = backup(positionals[0], {
        dataDir: values['data-dir'] || process.env.VELTHRAIN_DATA_DIR || process.env.DARK_DANCE_DATA_DIR,
        backupDir: values['backup-dir'], keep: values.keep === undefined ? 3 : Number(values.keep),
        snapshot: values.snapshot, stageDir: values['stage-dir'],
      })
      console.log(JSON.stringify(result))
    }
  } catch (error) {
    // Never print file paths, party codes or malformed save content.
    console.error(error instanceof Refusal ? error.message :
      'Backup failed. Check arguments, permissions, free space and the private lock directory.')
    process.exitCode = 1
  }
}
