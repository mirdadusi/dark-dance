// Reports and sanctions live beside the roster, outside the broadcast world.
// The only way to decide a case is through the owner's private data directory.
import { randomBytes } from 'node:crypto'

const reasons = ['harassment', 'hate', 'spam', 'cheating', 'other']
const hour = 3600_000
const lifetime = 30 * 24 * hour
const inReviewWindow = (entry, now) => now - entry.at < lifetime
const maxPending = 512
const perHour = 5
const timestamp = (n) => Number.isSafeInteger(n) && n > 0 && n <= 8.64e15
const identifier = (s) => typeof s === 'string' && /^[a-f0-9]{24}$/.test(s)

// First-pass filter for obvious abuse and unsolicited links. A human can
// still review evasions or harmful content in any language through reports.
export function acceptableContent(value) {
  const lower = value.normalize('NFKD').toLowerCase().replace(/[\p{M}\p{Cf}]/gu, '')
  if (/(?:https?:|www\.|discord\.(?:gg|com)|\b[\w.-]+\.(?:com|net|org|io|gg)\b|\S@\S+\.\S|(?:\d[ .-]?){9})/u.test(lower))
    return false
  const plain = lower.replace(/[01345@]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', '@': 'a' })[c])
  const compact = plain.replace(/[^a-z]/g, '')
  return !/(?:killyourself|godie|sendnudes|childporn|heilhitler|n[iy]gg[ae]r|faggot|fuck|bitch|asshole)/.test(compact)
}

export function validSafety(p) {
  return (
    [p.mutedUntil, p.suspendedUntil].every((n) => n === undefined || timestamp(n)) &&
    (p.reportTimes === undefined ||
      (Array.isArray(p.reportTimes) && p.reportTimes.length <= perHour && p.reportTimes.every(timestamp)))
  )
}

export function validReports(reports, heroes) {
  if (reports === undefined) return true
  const ids = new Set()
  if (!Array.isArray(reports) || reports.length > maxPending) return false
  for (const r of reports) {
    if (
      !identifier(r?.id) || ids.has(r.id) || !timestamp(r.at) || !reasons.includes(r.reason) ||
      !heroes.has(r.reporter) || !heroes.has(r.target) || r.target === r.reporter
    ) return false
    ids.add(r.id)
    const m = r.message
    if (m !== undefined && (
      !identifier(m?.messageId) || !timestamp(m.at) || !['world', 'clan'].includes(m.channel) ||
      typeof m.text !== 'string' || !m.text.length || m.text.length > 200
    )) return false
  }
  return true
}

// Also run when the server is idle. Audit timestamps only enforce the
// per-player report budget while cases may be resolved or deleted sooner.
export function pruneSafety(room, now = Date.now()) {
  let changed = false
  const reports = room.reports ?? []
  const pending = reports.filter((r) => inReviewWindow(r, now))
  if (pending.length !== reports.length) {
    room.reports = pending
    changed = true
  }
  for (const { profile } of room.accounts.values()) {
    for (const key of ['mutedUntil', 'suspendedUntil']) {
      if (profile[key] <= now) {
        delete profile[key]
        changed = true
      }
    }
    const times = profile.reportTimes
    if (times?.some((at) => now - at >= hour)) {
      profile.reportTimes = times.filter((at) => now - at < hour)
      if (!profile.reportTimes.length) delete profile.reportTimes
      changed = true
    }
  }
  return changed
}

export function reportPlayer(peer, data, checkpoint) {
  const { room, id: reporter } = peer
  const { id: target, reason, messageId } = data
  const error = (message) => ({ type: 'socialError', message })
  if (!room.byId.has(target) || reporter === target || !reasons.includes(reason))
    return error('Choose another mage and a reason for reporting.')
  const at = Date.now()
  let message
  if (messageId !== undefined) {
    const source = peer.received?.find((m) => m.messageId === messageId && m.id === target)
    if (!source || !inReviewWindow(source, at)) return error('That message is no longer available to report.')
    message = { messageId, channel: source.channel, text: source.text, at: source.at }
  }
  const { profile } = room.byId.get(reporter)
  const times = profile.reportTimes
  const recent = (times ?? []).filter((t) => at - t < hour)
  if (recent.length >= perHour) return error('Report limit reached. Try again later.')
  const previous = room.reports
  const reports = (previous ?? []).filter((r) => inReviewWindow(r, at))
  if (reports.some((r) => r.reporter === reporter && r.target === target && r.message?.messageId === messageId))
    return error('Already reported for review.')
  if (reports.length >= maxPending) return error('The review queue is full. Block the mage and try again later.')
  const id = randomBytes(12).toString('hex')
  reports.push({ id, reporter, target, reason, at, message })
  room.reports = reports
  profile.reportTimes = [...recent, at]
  if (!checkpoint(room)) {
    room.reports = previous
    profile.reportTimes = times
    return error('Could not save your report. Please try again.')
  }
  return { type: 'reported', message: 'Report sent for private review.' }
}

// Idempotent on a repeated command after restart. A failed checkpoint leaves
// both the case and the command in place so the server can retry.
export function moderate(room, decision, checkpoint) {
  const { action, id } = decision
  // A queued decision can outlive its case between periodic cleanup passes.
  const now = Date.now()
  const report = room.reports?.find((r) => r.id === id && inReviewWindow(r, now))
  const restoring = action === 'restore'
  if (!restoring && (!report || !['mute', 'suspend', 'dismiss'].includes(action))) return { stale: true }
  const target = restoring ? id : report.target
  const record = room.byId.get(target)
  if (!record) return { stale: true }
  const { profile } = record
  const before = room.reports
  if (!restoring) room.reports = before.filter((r) => r.id !== id)
  record.profile = { ...profile }
  if (action === 'mute') record.profile.mutedUntil = now + 24 * hour
  if (action === 'suspend') record.profile.suspendedUntil = now + 7 * 24 * hour
  if (restoring) {
    delete record.profile.mutedUntil
    delete record.profile.suspendedUntil
  }
  if (!checkpoint(room)) {
    record.profile = profile
    room.reports = before
    return null
  }
  return { action, target }
}
