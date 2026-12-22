import { language, t } from '../i18n/index.js'

export function languageSelect() {
  return `<label class="localeChoice">${t('locale.language')}<select id="language">
    <option value="en" lang="en" ${language === 'en' ? 'selected' : ''}>English</option>
    <option value="cs" lang="cs" ${language === 'cs' ? 'selected' : ''}>Čeština</option>
  </select></label>`
}

export function localizeShell(root) {
  root.documentElement.lang = language
  for (const [name, attribute] of [
    ['i18n', null],
    ['i18n-title', 'title'],
    ['i18n-aria', 'aria-label'],
  ]) {
    for (const el of root.querySelectorAll('[data-' + name + ']')) {
      const value = t(el.getAttribute('data-' + name))
      if (attribute) el.setAttribute(attribute, value)
      else el.textContent = value
    }
  }
}
