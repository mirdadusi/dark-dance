// A world invitation and a character's return key are separate capabilities.
// Keep tokens in local storage and private backup files, never in party links.
export const publicGame = 'https://relax.inspaired.tech/velthrain/'

const fragment = new URLSearchParams(location.hash.slice(1))
const entry = new URLSearchParams(location.search).get('party')
export const invited = /^[A-Z]{5}$/i.test(entry || '') ? entry.toUpperCase() : ''
export const inviteKey = fragment.get('invite') || undefined
export const isLocal = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname)
export const hostKey =
  isLocal || location.protocol === 'https:' ? fragment.get('host') || undefined : undefined
if (invited || fragment.has('host') || fragment.has('invite'))
  history.replaceState(null, '', location.pathname)

export function invitation(state) {
  const url = new URL('./', state.publicOrigin || location.href)
  url.searchParams.set('party', state.code)
  if (state.invite) url.hash = 'invite=' + state.invite
  return url.href
}

export function backupMage(code, token) {
  const data = JSON.stringify({ game: 'velthrain', version: 1, code, token })
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
  const link = document.createElement('a')
  link.download = 'Velthrain-' + code + '.mage.json'
  link.href = url
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export async function restoreMage(file) {
  if (!file || file.size > 1024) return
  const key = JSON.parse(await file.text())
  if (
    // Keep previously exported private party keys readable.
    (key?.game === 'velthrain' || key?.game === 'dark-dance') &&
    key.version === 1 &&
    typeof key.code === 'string' &&
    /^[A-Z]{5}$/.test(key.code) &&
    typeof key.token === 'string' &&
    /^[A-Za-z0-9_-]{43}$/.test(key.token)
  ) {
    return { code: key.code, token: key.token }
  }
}
