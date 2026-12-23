import { t } from '../i18n/index.js'
import { weatherQuality } from '../render/frame-budget.js'

// Stored preferences are local to the display. They never share the native
// volume/preset bridge or a multiplayer message. Read only known choices.
const levels = {
  auto: 'game.automatic', light: 'game.detailLight', full: 'game.detailFull',
}
const controls = {
  weather: ['game.weatherEffects', { auto: levels.auto, minimal: 'game.detailMinimal', light: levels.light, full: levels.full }],
  scenery: ['game.landscapeDetail', levels],
  characters: ['game.modelDetail', levels],
  priority: ['game.adaptivePriority', { auto: levels.auto, sharp: 'game.preferSharp', speed: 'game.preferFps' }],
}
export function graphicsPreferences(prefs = {}) {
  const values = {}
  for (const [key, [, options]] of Object.entries(controls))
    values[key] = typeof prefs[key] === 'string' && Object.hasOwn(options, prefs[key]) ? prefs[key] : 'auto'
  return values
}

export function detailControls(settings) {
  const select = key => {
    const [label, choices] = controls[key]
    return '<label>' + t(label) + '<select id="detail-' + key + '">' +
      Object.entries(choices).map(([v, name]) =>
        '<option value="' + v + '"' + (settings[key] === v ? ' selected' : '') + '>' + t(name) + '</option>',
      ).join('') + '</select></label>'
  }
  return select('weather') +
    '<details id="visualDetail"><summary>' + t('game.visualDetail') + '</summary>' +
    select('scenery') + select('characters') + select('priority') +
    '<small>' + t('game.detailHint') + '</small></details>'
}

export function detailSummary(settings, workload) {
  const weather = t(controls.weather[1][weatherQuality(settings)])
  return t('game.frameWork', { ...workload, weather })
}

export function mountDetailControls(panel, settings, change) {
  const priority = panel.querySelector('#detail-priority')
  priority.disabled = !settings.adaptive
  for (const [key, [, options]] of Object.entries(controls)) {
    panel.querySelector('#detail-' + key).onchange = e => {
      if (Object.hasOwn(options, e.target.value)) change(key, e.target.value)
    }
  }
  return on => { priority.disabled = !on }
}
