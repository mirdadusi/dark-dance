import { esc } from './expansion.js'
import { isLocal } from '../net/online.js'
import './styles/safety.css'

const rules =
  'Respect other players. No hate, harassment, sexual content, spam, cheating, or sharing personal information. These rules cover names, clans and chat. Moderators can mute or suspend accounts.'
export function conduct(accepted) {
  return `<details class="rules"><summary>Realm rules</summary>${rules}</details>
    <label class="pledge"><input type="checkbox" required id="conduct" ${
      accepted ? 'checked' : ''
    }> I agree to the realm rules</label>`
}

const options = (label, key, value) => `<label>${label}<select id="${key}">
  ${[
    ['all', 'Everyone'],
    ['friends', 'Friends only'],
    ['off', 'No one'],
  ]
    .map(([k, v]) => `<option value="${k}" ${k === value ? 'selected' : ''}>${v}</option>`)
    .join('')}
  </select></label>`
export function privacyPanel(privacy) {
  return `<div class="safety">
  ${
    privacy
      ? `<form id="privacyForm">
    ${options('Read chat from', 'chatPrivacy', privacy.chat)}
    ${options('Allow invitations from', 'invitePrivacy', privacy.invites)}
    <small>World messages you send are public. Clan messages go to your clan. Choosing no one also turns off sending.</small>
    <small>Friends only allows trades with friends and stops new friend requests. Invitation settings cover friend requests, trading and duels. Restricting them can cancel pending requests and trades.</small>
    <button class="framed" type="submit">Save privacy settings</button>
    <div role="status" id="safetyStatus"></div>
  </form>`
      : ''
  }
  <h3>Dark Dance · Privacy</h3>
  <p>Solo progress, guide choices, preferences, private party keys and the last public account name stay on this device. The game contacts the host to load assets and check realm availability, even in solo play.</p>
  <p>To sign you in and save your public characters, the realm stores your mage names, account ID, password verifier, progress, equipment, clan, social links and marketplace activity until you remove the account. Other players see your active name and game actions. All characters share a public player ID, friends, blocks and clan. Friends can see where you play. The game uses network addresses for abuse prevention.</p>
  <p>World and clan chat go to eligible players. Recent messages are held in memory. Reports include the accounts involved, reason and any reported message. Moderators can review them privately for up to 30 days or until resolved or either account is deleted.</p>
  <p>Private party hosts store separate characters and access records. Keep any exported mage file private. Deleting a public account leaves private parties, exported files and solo saves intact.</p>
  <h3>Realm rules</h3>
  <p>${rules}</p>
  <p>Select Report beside a message in open chat or a player under Friends → Realm. Use Block in the Realm list to hide their messages and stop requests.</p>
  <button class="framed danger" data-do="deleteAccount">Delete public account</button>
  </div>`
}
export function deletePanel(name, signedIn) {
  return `<div class="safety">
  <h3>Dark Dance · The Ashen Vale</h3>
  <p>This permanently removes every public character on this account, the sign-in record, gear, progress, social links, listings and associated reports from this realm. You will be signed out on every device. Solo saves and separate private parties stay intact.</p>
  <form id="deletion" method="post">
    <label>Account name<input id="deleteName" autocomplete="username" autocapitalize="off" spellcheck="false" minlength="3" maxlength="16" required ${
      signedIn ? 'readonly' : ''
    } value="${esc(name || '')}"></label>
    <label>Password<input id="deletePass" type="password" maxlength="128" required autocomplete="current-password"></label>
    <label class="pledge"><input type="checkbox" required id="eraseConfirm"> I understand this cannot be undone.</label>
    <div id="safetyStatus" role="alert"></div>
    <button type="submit" class="framed danger">Permanently delete account</button>
    <button type="button" class="framed" data-do="back">Cancel</button>
  </form></div>`
}
export function reportPanel(person) {
  return `<div class="safety">
    <h3>${esc(person.name)}</h3>
    ${person.messageId ? `<blockquote>${esc(person.text)}</blockquote>` : ''}
    <p>Your account ID is stored with this case. Moderators see the reported mage, your reason and any message shown above.</p>
    <form id="reportForm">
      <label>Reason<select id="reason" required>
        <option value="">Select a reason</option>
        <option value="harassment">Harassment</option><option value="hate">Hate speech</option>
        <option value="spam">Spam</option><option value="cheating">Cheating</option>
        <option value="other">Other violation</option>
      </select></label>
      <label class="pledge"><input type="checkbox" id="alsoBlock"> Also block this player</label>
      <div id="safetyStatus" role="alert"></div>
      <button type="submit" class="framed">Send report</button>
      <button type="button" class="framed" data-do="back">Cancel</button>
    </form></div>`
}

// A separate account request works without joining a full realm or loading WebGL.
function directDeletion(name, password, success, failure) {
  if (location.protocol !== 'https:' && !isLocal) return failure('Use the secure link to your realm.')
  const url = new URL('party', location.href)
  url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
  let ws
  try {
    ws = new WebSocket(url)
  } catch {
    return failure('Unable to connect to the realm. Check your connection.')
  }
  const timeout = setTimeout(() => finish('No reply. Check your connection before trying again.'), 12000)
  function finish(error) {
    clearTimeout(timeout)
    ws.onclose = ws.onmessage = ws.onopen = null
    password = ''
    ws.close()
    if (error) failure(error)
    else success(name)
  }
  ws.onopen = () => {
    ws.send(JSON.stringify({ type: 'account', action: 'delete', name, password }))
    password = ''
  }
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data)
    if (m.type === 'accountDeleted') finish()
    else if (m.type === 'error') finish(m.message || 'Deletion failed.')
  }
  ws.onclose = () => finish('Disconnected. Could not confirm deletion.')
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
    note.textContent = 'Waiting for the realm…'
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
    else
      directDeletion(get('deleteName').value.trim(), password, deleted, (error) => {
        if (form.isConnected) deletionPending(panel, false)
        note.textContent = error
        pending.disabled = false
      })
  }
}

// A sent deletion cannot be cancelled by closing the sheet.
export function deletionPending(panel, busy) {
  if (!panel.querySelector('#deletion')) return
  for (const element of panel.querySelectorAll('button, input')) element.disabled = busy
  panel.querySelector('#deletion').setAttribute('aria-busy', String(busy))
}
