import { t as tr, message as systemText, language } from '../i18n/index.js'
import { esc } from './expansion.js'
import { isLocal } from '../net/online.js'
import './styles/safety.css'

const rules =
  tr('entry.respectOtherPlayersNoHateHarassment')
export function conduct(accepted) {
  return `<details class="rules"><summary>${tr('entry.realmRules')}</summary>${rules}</details>
    <label class="pledge"><input type="checkbox" required id="conduct" ${
      accepted ? 'checked' : ''
    }> ${tr('entry.iAgreeToTheRealmRules')}</label>`
}

const options = (label, key, value) => `<label>${label}<select id="${key}">
  ${[
    ['all', tr('entry.everyone')],
    ['friends', tr('entry.friendsOnly')],
    ['off', tr('entry.noOne')],
  ]
    .map(([k, v]) => `<option value="${k}" ${k === value ? 'selected' : ''}>${v}</option>`)
    .join('')}
  </select></label>`
export function privacyPanel(privacy, native = false) {
  return `<div class="safety">
  ${
    privacy
      ? `<form id="privacyForm">
    ${options(tr('entry.readChatFrom'), 'chatPrivacy', privacy.chat)}
    ${options(tr('entry.allowInvitationsFrom'), 'invitePrivacy', privacy.invites)}
    <small>${tr('entry.worldMessagesYouSendArePublic')}</small>
    <small>${tr('entry.friendsOnlyAllowsTradesWithFriends')}</small>
    <button class="framed" type="submit">${tr('entry.savePrivacySettings')}</button>
    <div role="status" id="safetyStatus"></div>
  </form>`
      : ''
  }
  <h3>${tr('entry.gamePrivacy')}</h3>
  <a id="privacyPolicy" href="./privacy.html${language === 'cs' ? '#cs' : ''}"
     target="${native ? '_self' : '_blank'}" rel="noopener noreferrer">${tr('entry.fullPolicy')} ↗</a>
  <p>${tr('entry.privacyContact')}<br>Miroslav Dusek · <a href="mailto:mirda.dusi@gmail.com">mirda.dusi@gmail.com</a></p>
  <p>${tr('entry.soloProgressGuideChoicesPreferencesPrivate')}</p>
  <p>${tr('diagnostic.privacy')}</p>
  <p>${tr('entry.toSignYouInAndSave')}</p>
  <p>${tr('entry.recoveryPrivacy')}</p>
  <p>${tr('entry.worldAndClanChatGoTo')}</p>
  <p>${tr('entry.privatePartyHostsStoreSeparateCharacters')}</p>
  <h3>${tr('entry.realmRules')}</h3>
  <p>${rules}</p>
  <p>${tr('entry.selectReportBesideAMessageIn')}</p>
  <button class="framed danger" data-do="deleteAccount">${tr('entry.deletePublicAccount')}</button>
  </div>`
}
export function deletePanel(name, signedIn) {
  return `<div class="safety">
  <h3>Velthrain · The Ashen Vale</h3>
  <p>${tr('entry.thisPermanentlyRemovesEveryPublicCharacter')}</p>
  <form id="deletion" method="post">
    <label>${tr('entry.accountName')}<input id="deleteName" autocomplete="username" autocapitalize="off" spellcheck="false" minlength="3" maxlength="16" required ${
      signedIn ? 'readonly' : ''
    } value="${esc(name || '')}"></label>
    <label>${tr('entry.password')}<input id="deletePass" type="password" maxlength="128" required autocomplete="current-password"></label>
    <label class="pledge"><input type="checkbox" required id="eraseConfirm"> ${tr('entry.iUnderstandThisCannotBeUndone')}</label>
    <div id="safetyStatus" role="alert"></div>
    <button type="submit" class="framed danger">${tr('entry.permanentlyDeleteAccount')}</button>
    <button type="button" class="framed" data-do="back">${tr('entry.cancel')}</button>
  </form></div>`
}
export function reportPanel(person) {
  return `<div class="safety">
    <h3>${esc(person.name)}</h3>
    ${person.messageId ? `<blockquote>${esc(person.text)}</blockquote>` : ''}
    <p>${tr('entry.yourAccountIdIsStoredWith')}</p>
    <form id="reportForm">
      <label>${tr('entry.reason')}<select id="reason" required>
        <option value="">${tr('entry.selectAReason')}</option>
        <option value="harassment">${tr('entry.harassment')}</option><option value="hate">${tr('entry.hateSpeech')}</option>
        <option value="spam">${tr('entry.spam')}</option><option value="cheating">${tr('entry.cheating')}</option>
        <option value="other">${tr('entry.otherViolation')}</option>
      </select></label>
      <label class="pledge"><input type="checkbox" id="alsoBlock"> ${tr('entry.alsoBlockThisPlayer')}</label>
      <div id="safetyStatus" role="alert"></div>
      <button type="submit" class="framed">${tr('entry.sendReport')}</button>
      <button type="button" class="framed" data-do="back">${tr('entry.cancel')}</button>
    </form></div>`
}

// A separate account request works without joining a full realm or loading WebGL.
export function directAccount(request, success, failure) {
  if (location.protocol !== 'https:' && !isLocal) return failure(tr('entry.useTheSecureLinkToYour'))
  const deleting = request.action === 'delete'
  const uncertain = deleting ? tr('entry.disconnectedCouldNotConfirmDeletion') : tr('entry.recoveryDisconnected')
  const url = new URL('party', location.href)
  url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
  let ws
  try {
    ws = new WebSocket(url)
  } catch {
    return failure(tr('entry.unableToConnectToTheRealm'))
  }
  const timeout = setTimeout(() => finish(uncertain), 12000)
  function finish(error, reply) {
    clearTimeout(timeout)
    ws.onclose = ws.onmessage = ws.onopen = null
    request = null
    ws.close()
    if (error) failure(error)
    else success(reply)
  }
  ws.onopen = () => {
    ws.send(JSON.stringify({ type: 'account', ...request }))
    request = null
  }
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data)
    if (m.type === (deleting ? 'accountDeleted' : 'recovery')) finish(null, m)
    else if (m.type === 'error') finish(systemText(m.message) || uncertain)
  }
  ws.onclose = () => finish(uncertain)
}

export function mountSafety(panel, send, signedIn, person, deleted) {
  const form = panel.querySelector('form')
  if (!form) return
  const get = (id) => form.querySelector('#' + id)
  const pending = form.querySelector('button[type="submit"]')
  const note = get('safetyStatus')
  form.onsubmit = (event) => {
    event.preventDefault()
    if (pending.disabled) return
    pending.disabled = true
    note.textContent = tr('entry.waitingForTheRealm')
    if (form.id === 'privacyForm')
      return send({ type: 'privacy', chat: get('chatPrivacy').value, invites: get('invitePrivacy').value })
    if (form.id === 'reportForm') {
      send({ type: 'report', id: person.id, reason: get('reason').value, messageId: person.messageId })
      if (get('alsoBlock').checked) send({ type: 'friends', action: 'block', id: person.id })
      return
    }
    deletionPending(panel, true)
    const password = get('deletePass').value
    get('deletePass').value = ''
    if (signedIn) send({ type: 'deleteAccount', password })
    else {
      const name = get('deleteName').value.trim()
      directAccount({ action: 'delete', name, password }, () => deleted(name), (error) => {
        if (form.isConnected) deletionPending(panel, false)
        note.textContent = error
        pending.disabled = false
      })
    }
  }
}

// A sent deletion cannot be cancelled by closing the sheet.
export function deletionPending(panel, busy) {
  if (!panel.querySelector('#deletion')) return
  for (const element of panel.querySelectorAll('button, input')) element.disabled = busy
  panel.querySelector('#deletion').setAttribute('aria-busy', String(busy))
}
