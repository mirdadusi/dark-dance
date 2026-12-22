import { t as tr } from '../i18n/index.js'
// Load the legal texts only when requested. Keep the player in the same game session.
import license from '../../LICENSE?raw'
import philosophy from '../../PHILOSOPHY.md?raw'
import notices from '../../THIRD_PARTY_NOTICES.md?raw'

export function showCredits(target) {
  const source = document.createElement('a')
  source.href = 'https://github.com/mirdadusi/velthrain'
  source.target = '_blank'
  source.rel = 'noopener noreferrer'
  source.textContent = tr('game.sourceCode')
  target.replaceChildren(source)
  for (const [label, text] of [
    ['Velthrain · MIT', license],
    ['M.I.R.D.A.', philosophy],
    [tr('map.notices'), notices],
  ]) {
    const section = document.createElement('details')
    const title = document.createElement('summary')
    title.textContent = label
    const content = document.createElement('pre')
    content.tabIndex = 0
    content.textContent = text
    section.append(title, content)
    target.append(section)
  }
}
