import english from './en/index.js'

// User preferences are local. Never put translated strings on the wire or in a save.
export function preferredLanguage(saved, browser) {
  if (saved === 'en' || saved === 'cs') return saved
  return /^cs(?:-|$)/i.test(browser) ? 'cs' : 'en'
}
function preference() {
  try {
    // Node's native storage accessor is unavailable to server-side tests.
    if (typeof window === 'undefined' && !Object.getOwnPropertyDescriptor(globalThis, 'localStorage')?.value)
      return null
    return JSON.parse(globalThis.localStorage?.getItem('dd.language'))
  } catch {
    return null
  }
}
const requested = preferredLanguage(preference(), globalThis.window?.navigator?.language)
const catalogs =
  requested === 'cs'
    ? await import('./cs/index.js')
        .then((module) => module.default)
        .catch(() => english)
    : english
export const language = catalogs === english ? 'en' : requested

const flatten = (groups) => Object.assign(Object.create(null), ...Object.values(groups))
const fallback = flatten(english)
const strings = catalogs === english ? fallback : flatten(catalogs)
const rules = new Intl.PluralRules(language)
const slot = /\{([a-zA-Z]\w*)\}/g

// Interpolate once. Escaping belongs at the output boundary (textContent or esc).
export function t(id, params = {}) {
  const pattern = strings[id] ?? fallback[id] ?? id
  if (!pattern.includes('{')) return pattern
  return pattern.replace(slot, (token, key) => (Object.hasOwn(params, key) ? String(params[key]) : token))
}
export function plural(id, count, params = {}) {
  const key = id + '.' + rules.select(count)
  return t(key in strings ? key : id + '.other', { ...params, count })
}

// Only allowlisted system text goes through this adapter. Stable English
// descriptions are shared with older servers. Player names and chat bypass it.
const labels = new Map(),
  templates = new Map()
if (catalogs !== english) {
  for (const domain of ['quests', 'labels', 'notices']) {
    for (const [id, source] of Object.entries(english[domain] || {})) {
      if (!source.includes('{')) {
        labels.set(source, strings[id] ?? source)
        continue
      }
      const keys = Array.from(source.matchAll(slot), (m) => m[1])
      const pieces = source.split(/\{[a-zA-Z]\w*\}/)
      if (!keys.length) continue
      const start = pieces[0][0] || ''
      if (!templates.has(start)) templates.set(start, [])
      templates.get(start).push({ id, keys, parts: pieces })
    }
  }
}

export const label = (source) => labels.get(source) ?? source
// Match fixed separators linearly. Never interpret received strings as patterns.
function match(text, { keys, parts, id }) {
  if (!text.startsWith(parts[0]) || !text.endsWith(parts.at(-1))) return
  const params = Object.create(null)
  let pos = parts[0].length
  for (let i = 0; i < keys.length; i++) {
    const end = i === keys.length - 1 ? text.length - parts[i + 1].length : text.indexOf(parts[i + 1], pos)
    if (end < pos) return
    params[keys[i]] = text.slice(pos, end)
    pos = end + parts[i + 1].length
  }
  return t(id, params)
}
export function message(text) {
  if (typeof text !== 'string' || catalogs === english) return text
  if (labels.has(text)) return label(text)
  for (const group of [templates.get(text[0]), templates.get('')]) {
    if (group)
      for (const template of group) {
        const translated = match(text, template)
        if (translated !== undefined) return translated
      }
  }
  return text
}

// Only game notices may supply a translation key. Old hosts send just
// message and newer hosts can have IDs this version does not know yet.
export function renderNotice(event) {
  const { messageId, params } = event
  if (typeof messageId === 'string' && Object.hasOwn(english.notices, messageId))
    return t(messageId, params ?? {})
  return message(event.message)
}
