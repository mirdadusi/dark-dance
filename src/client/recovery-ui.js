import { t as tr } from '../i18n/index.js'
import { esc } from './expansion.js'
import { directAccount } from './safety-ui.js'

// Both tools work from the signed-out gateway. Switching tabs recreates the
// panel so only the public account name can carry over.
export function recoveryPanel(name, issue) {
  return `<div class="safety recovery">
    <div class="socialTabs">
      <button data-do="recovery" aria-pressed="${!issue}">${tr('entry.redeemCode')}</button>
      <button data-do="issueRecovery" aria-pressed="${issue}">${tr('entry.generateCode')}</button>
    </div>
    <p>${issue ? tr('entry.setupRecovery') : tr('entry.useRecovery')}</p>
    <form id="recoveryForm" method="post">
      <label>${tr('entry.accountName')}<input id="accountName" autocomplete="username" autocapitalize="off"
        spellcheck="false" minlength="3" maxlength="16" required value="${esc(name || '')}"></label>
      ${issue ? '' : `<label>${tr('entry.recoveryCode')}<input id="recoveryCode" type="password"
        autocapitalize="off" spellcheck="false" autocomplete="off" maxlength="96" required></label>`}
      <label>${issue ? tr('entry.password') : tr('entry.newPassword')}
        <input id="recoveryPass" type="password" minlength="12" maxlength="128" required
          autocomplete="${issue ? 'current-password' : 'new-password'}" placeholder="${tr('entry.12128Characters')}"></label>
      ${issue ? '' : `<label>${tr('entry.confirmPassword')}<input type="password" id="recoveryAgain"
        autocomplete="new-password" maxlength="128" required></label>`}
      <div id="recoveryStatus" role="alert"></div>
      <button type="submit" class="primary">${issue ? tr('entry.generateCode') : tr('entry.resetPassword')}</button>
    </form>
    <button class="framed" data-do="login">${tr('entry.backToSignIn')}</button>
  </div>`
}

function receipt(panel, name, reply) {
  const box = panel.querySelector('.recovery')
  box.innerHTML = `<input type="hidden" id="accountName" value="${esc(name)}">
    <h3 role="status">${reply.reset ? tr('entry.resetDone') : tr('entry.recoveryReady')}</h3>
    <p>${tr('entry.recordCode')}</p>
    <code tabindex="0" id="savedRecovery"></code>
    <button type="button" class="framed" id="copyRecovery">${tr('entry.copyCode')}</button>
    <button class="framed" data-do="login">${tr('entry.backToSignIn')}</button>`
  // Never send the code to a toast, URL, WebView bridge or browser storage.
  const code = box.querySelector('#savedRecovery')
  code.textContent = reply.code
  panel.scrollTop = 0
  code.focus({ preventScroll: true })
  const copy = box.querySelector('#copyRecovery')
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(code.textContent)
      copy.textContent = tr('game.copied')
    } catch {
      const selection = window.getSelection()
      selection?.selectAllChildren(code)
      copy.textContent = tr('game.manualCopyNeeded')
    }
  }
}

export function mountRecovery(panel) {
  const form = panel.querySelector('#recoveryForm')
  const field = id => form.querySelector('#' + id)
  const code = field('recoveryCode')
  const status = field('recoveryStatus')
  function busy(value) {
    form.setAttribute('aria-busy', String(value))
    for (const control of panel.querySelectorAll('button,input')) control.disabled = value
  }
  form.onsubmit = event => {
    event.preventDefault()
    if (form.getAttribute('aria-busy') === 'true') return
    const name = field('accountName').value.trim()
    const password = field('recoveryPass').value
    if (code && password !== field('recoveryAgain').value) {
      status.textContent = tr('entry.theTwoPasswordsMustMatch')
      return
    }
    const request = { name, password, action: code ? 'resetPassword' : 'issueRecovery' }
    if (code) request.recoveryCode = code.value
    for (const secret of form.querySelectorAll('[type=password]')) secret.value = ''
    busy(true)
    status.textContent = tr('entry.waitingForTheRealm')
    directAccount(
      request,
      reply => {
        if (!form.isConnected) return
        busy(false)
        receipt(panel, name, reply)
      },
      error => {
        if (!form.isConnected) return
        busy(false)
        status.textContent = error
      },
    )
  }
}
