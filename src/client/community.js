import './community.css'
import { conduct } from './safety-ui.js'
import { mageChoice } from './mage-choice.js'
import { esc } from './expansion.js'
import { ROOMS, interiorAt, VILLAGES } from '../world/places.js'
import { isLocal } from '../net/online.js'

const $ = (s) => document.querySelector(s)
const tab = (id, name, on) =>
  `<button type="button" data-channel="${id}" aria-pressed="${on}">${name}</button>`
const entry = (id, label, who) =>
  `<button type="button" class="framed" data-social="${id}" data-person="${who}">${label}</button>`
const serverURL = 'https://relax.inspaired.tech/dark-dance/?realm=1'

export function gateway(last, login, saved, appearance, accepted, lineage) {
  return `<aside class="gateArt" data-lineage-art="${lineage}" data-mage="${
    appearance === 'woman' ? 'woman' : 'man'
  }"><strong>Dark Dance</strong><span>A Nail for the Sky</span></aside>
  <div class="gateway">
    <div class="census" role="status">Connecting to the Vale…</div>
    <p class="gateLore">Ride the cliff railway from Yewbridge to Othrys. When the dust rises, take cover. The stars are about to fall.</p>
    <div class="socialTabs">
      <button data-do="register" aria-pressed="${!login}">Create account</button>
      <button data-do="login" aria-pressed="${login}">Sign in</button>
    </div>
    ${
      login
        ? !saved
          ? mageChoice(appearance, 'Solo mage', lineage)
          : ''
        : mageChoice(appearance, 'New mage', lineage)
    }
    <form id="accountForm" method="post" hidden>
      <label>${
        login ? 'Account name' : 'Mage name'
      }<input id="accountName" name="username" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="16" minlength="3" required placeholder="3–16 characters" value="${esc(
    last || '',
  )}"></label>
      <label>Password<input id="pass" type="password" name="password" autocomplete="${
        login ? 'current-password' : 'new-password'
      }" placeholder="12–128 characters" minlength="12" maxlength="128" required></label>
      ${
        login
          ? ''
          : `<label>Confirm password<input type="password" autocomplete="new-password" id="passAgain" placeholder="Repeat password" maxlength="128" required></label>`
      }
      <small>${
        login
          ? 'Sign in with your first mage’s name. Enter realm resumes your last character.'
          : 'Your first mage’s public name is your sign-in name. Save your password. There is no email recovery.'
      }</small>
      ${conduct(login && accepted)}
      <div class="notice" role="alert"></div>
      <button type="submit" class="primary">${login ? 'Enter realm' : 'Create & enter'}</button>
      ${
        login
          ? '<button type="submit" class="framed" id="chooseCharacters">Choose or create a character</button>'
          : ''
      }
    </form>
    <a class="onlinePortal" href="${serverURL}" ${isLocal ? '' : 'hidden'}>Play on inspaired.tech ↗</a>
    <div class="otherModes"><button class="separate" data-do="enter">${
      saved ? 'Continue solo' : 'Play solo'
    }</button>
      <button class="separate" data-do="coop">Private party</button>
      <button class="separate" data-do="help">How to play</button></div>
      <button class="separate" data-do="privacy">Privacy & safety</button>
  </div>`
}

export function mountGateway(login, connect) {
  const form = $('#accountForm'),
    census = $('.census')
  function status(s) {
    if (!form.isConnected) return
    const available = s?.available && (location.protocol === 'https:' || isLocal)
    census.textContent = available
      ? `${isLocal ? 'Local server' : 'Public realm'}  ·  ${s.online} / ${s.capacity} online`
      : 'The Ashen Vale is unavailable here'
    census.classList.toggle('ready', Boolean(available))
    form.hidden = !available
    if (available && !matchMedia('(pointer:coarse)').matches && document.activeElement === document.body) {
      $(login && $('#accountName').value ? '#pass' : '#accountName').focus({ preventScroll: true })
    }
    if (!available) $('.gateway .onlinePortal').hidden = false
  }
  fetch(new URL('realm-status', location.href), { cache: 'no-store' })
    .then((r) => r.json())
    .then(status)
    .catch(() => status(null))
  form.onsubmit = (e) => {
    e.preventDefault()
    const name = $('#accountName').value.trim(),
      password = $('#pass').value
    if (!/^[a-zA-Z][a-zA-Z0-9_-]{2,15}$/.test(name)) {
      $('.notice').textContent = 'Start with A–Z. Use 3–16 letters, numbers, dashes or underscores.'
      return
    }
    if (!login && password !== $('#passAgain').value) {
      $('.notice').textContent = 'The two passwords must match.'
      return
    }
    const choose = login && e.submitter?.id === 'chooseCharacters'
    for (const submit of form.querySelectorAll('button[type=submit]')) submit.disabled = true
    connect(false, null, {
      type: 'account',
      name,
      password,
      conduct: true,
      action: login ? 'login' : 'register',
      characters: choose,
    })
  }
}

function whereabouts(p) {
  if (!p) return 'Offline'
  const inside = ROOMS[interiorAt(p.x)]
  const village = VILLAGES.find((v) => Math.hypot(p.x - v.x, p.z - v.z) < 11)
  return inside?.name || village?.name || (Math.hypot(p.x, p.z) < 6 ? 'Sanctuary' : 'The Ashen Vale')
}

export function community(state, send, toast, reset, report) {
  const world = () => state.world
  const me = () => world()?.players[state.me]
  const dock = $('#whispers'),
    field = $('#chatInput'),
    feed = $('#chatLog')
  let roster,
    last = '',
    channel = 'world',
    messages = [],
    clan,
    unread,
    mode,
    confirm
  function clear() {
    roster = { friends: [], requests: [], sent: [], blocked: [] }
    messages = []
    mode = 'friends'
    channel = 'world'
    clan = null
    last = ''
    unread = { world: 0, clan: 0 }
    confirm = ''
    field.value = ''
    feed.replaceChildren()
    minimize()
    dock.hidden = true
    $('#friendCount').hidden = true
  }
  function minimize() {
    state.chat = false
    field.blur()
    dock.classList.remove('typing')
    if (!dock.hidden) renderLog()
  }
  function write(channelName = channel) {
    if (!world()?.publicRealm || state.panel) return
    if (roster.privacy?.chat === 'off') return toast('Chat disabled', 'Change it in Privacy & safety.')
    reset()
    if (channelName === 'clan' && !me().clan) {
      toast('Clan chat', 'Join a clan with G first.')
      return
    }
    if (channelName !== channel) field.value = ''
    channel = channelName
    dock.classList.add('typing')
    state.chat = true
    renderLog()
    field.focus()
  }
  function renderLog() {
    if (state.chat) unread[channel] = 0
    const log = messages.filter((m) => m.channel === channel && !roster.blocked.some((p) => p.id === m.id))
    const text = log
      .slice(state.chat ? -75 : -3)
      .map(
        (m) =>
          `<div class="line">${
            state.chat && m.id !== state.me && m.messageId
              ? `<button type="button" data-report="${esc(
                  m.messageId,
                )}" aria-label="Report message from ${esc(m.name)}">Report</button>`
              : ''
          }<b>${esc(m.name)}</b> ${esc(m.text)}</div>`,
      )
      .join('')
    feed.innerHTML =
      text ||
      `<small>${
        channel === 'world'
          ? 'Meet the other mages in the Vale.'
          : 'Only members of your clan can read this channel.'
      }</small>`
    dock.dataset.scope = channel
    for (const [k, v] of [
      ['world', 'World'],
      ['clan', 'Clan'],
    ]) {
      const btn = dock.querySelector('[data-talk=' + k + ']')
      btn.setAttribute('aria-pressed', String(k === channel))
      btn.textContent = v + (unread[k] ? ' · ' + unread[k] : '')
    }
    $('#chatPin').classList.toggle('pending', !!(unread.world + unread.clan))
    field.placeholder = channel === 'clan' ? 'Message your clan…' : 'Message the world…'
    feed.scrollTop = feed.scrollHeight
  }
  function update() {
    if (!world()?.publicRealm) return
    if (dock.hidden || me().clan !== clan) {
      dock.hidden = false
      if (clan && clan !== me().clan) {
        messages = messages.filter((m) => m.channel !== 'clan')
        if (channel === 'clan') {
          field.value = ''
          minimize()
          channel = 'world'
        }
        unread.clan = 0
      }
      clan = me().clan
      renderLog()
    }
    if (state.panel === 'friends') paint()
  }
  function receive(m) {
    if (m.type === 'forget') {
      messages = messages.filter((msg) => msg.id !== m.id)
      unread = { world: 0, clan: 0 }
      renderLog()
      return
    }
    if (m.type === 'chat') {
      messages.push(m)
      if (messages.length > 150) messages.shift()
      if (m.id !== state.me && (m.channel !== channel || !state.chat)) unread[m.channel]++
      renderLog()
      return
    }
    if (m.type === 'friends') {
      roster = m
      const privacy = m.privacy?.chat
      messages = messages.filter(
        (msg) =>
          msg.id === state.me ||
          (!m.blocked.some((p) => p.id === msg.id) &&
            privacy !== 'off' &&
            (privacy !== 'friends' || m.friends.some((p) => p.id === msg.id))),
      )
      if (privacy === 'off') {
        messages = []
        unread = { world: 0, clan: 0 }
        field.value = ''
        minimize()
      }
      $('#friendCount').hidden = !m.requests.length
      $('#friendCount').textContent = m.requests.length
      renderLog()
      last = ''
      paint()
    }
    if (m.type === 'friends' && !m.message && $('#socialStatus')) $('#socialStatus').textContent = ''
    if (m.message) {
      if (state.panel === 'privacy' && m.type === 'friends') return
      const note = $('#socialStatus')
      if (note) note.textContent = m.message
      else if (state.chat) {
        $('#chatError').textContent = m.message
        setTimeout(() => {
          if ($('#chatError').textContent === m.message) $('#chatError').textContent = ''
        }, 4000)
      } else toast(m.message)
    }
  }
  function panel() {
    last = ''
    confirm = ''
    if (roster.requests.length) mode = 'friends'
    return `<div class="companyArt"><span>${esc(me().name)}</span><small>Level ${me().level} · ${esc(
      world().clans[me().clan]?.name || 'Unsworn',
    )}</small></div>
      <div class="socialTabs" id="companyTabs"></div>
      <form id="seekFriend"><input type="text" aria-label="Friend name" maxlength="16" placeholder="Mage name" required autocomplete="off"><button type="submit" class="framed">Add friend</button></form>
      <small role="status" id="socialStatus"></small><div id="companyRows"></div>
      <div class="warActions"><button class="framed" data-do="clans">Clans</button><button class="framed" data-do="market">Marketplace</button>
      <button class="framed" data-do="privacy">Privacy & safety</button><button class="framed" data-do="home">Sign out</button></div>`
  }
  function paint() {
    const rows = $('#companyRows')
    if (!rows) return
    const players = world().players,
      online = Object.values(players)
    const buttons = (id, list) =>
      list
        .map(([act, name]) => entry(act, confirm === act + id ? 'Confirm ' + name.toLowerCase() : name, id))
        .join('')
    function line(p, list) {
      const live = players[p.id]
      return `<div class="person"><div class="presence ${live ? 'here' : ''}"></div>
        <div><b>${esc(p.name)}</b><small>Lv. ${live?.level || p.level} · ${esc(
        whereabouts(live),
      )}</small></div>
        <div>${buttons(p.id, [...list, ['report', 'Report']])}</div></div>`
    }
    const known = (id) =>
      ['friends', 'requests', 'blocked', 'sent'].some((k) => roster[k].some((p) => p.id === id))
    const group = (title, arr, actions) =>
      arr.length ? ' <h3>' + title + '</h3>' + arr.map((p) => line(p, actions)).join('') : ''
    let contents = ''
    if (mode === 'friends') {
      contents =
        group('Requests', roster.requests, [
          ['accept', 'Accept'],
          ['decline', 'Decline'],
        ]) +
        group('Friends', roster.friends, [['remove', 'Remove']]) +
        group('Sent', roster.sent, [['cancel', 'Cancel']])
      if (!contents)
        contents =
          '<p>Find a mage by name or choose someone in the Realm tab. Friends can see where you’re adventuring.</p>'
    } else if (mode === 'realm') {
      for (const p of online) {
        if (p.id === state.me || roster.blocked.some((m) => m.id === p.id)) continue
        contents += line(p, [...(!known(p.id) ? [['request', 'Add']] : []), ['block', 'Block']])
      }
      if (!contents) contents = '<p>No other mages in sight. Share this world with a friend.</p>'
      contents += `<div class="joinRow"><input id="invite" readonly aria-label="World link" value="${esc(
        new URL('./?realm=1', location.href).href,
      )}"><button class="framed" data-do="copy">Copy link</button></div>`
    } else
      contents =
        group('Blocked', roster.blocked, [['unblock', 'Unblock']]) ||
        '<p>Block a mage in the Realm tab to hide their messages and stop requests.</p>'
    const tabs =
      tab('friends', 'Friends · ' + roster.friends.length, mode === 'friends') +
      tab('realm', 'Realm · ' + online.length, mode === 'realm') +
      tab('blocked', 'Blocked', mode === 'blocked')
    if (last === tabs + contents) return
    last = tabs + contents
    $('#companyTabs').innerHTML = tabs
    $('#seekFriend').hidden = mode !== 'friends'
    rows.innerHTML = contents
  }

  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'seekFriend') return
    e.preventDefault()
    send({ type: 'friends', action: 'request', name: e.target.querySelector('input').value })
    e.target.reset()
  })
  document.addEventListener('click', (e) => {
    const button = e.target.closest('button')
    if (!button || !world()?.publicRealm) return
    const { channel: section, social: action, person: id, talk } = button.dataset
    if (button.dataset.report) {
      const m = messages.find((item) => item.messageId === button.dataset.report)
      if (m) report(m)
      return
    }
    if (action === 'report') {
      const person =
        world().players[id] ||
        ['friends', 'requests', 'blocked', 'sent'].flatMap((key) => roster[key]).find((p) => p.id === id)
      if (person) report({ id, name: person.name })
      return
    }
    if (talk) return talk === 'hide' ? minimize() : write(talk === 'open' ? channel : talk)
    if (section) {
      mode = section
      confirm = ''
      $('#socialStatus').textContent = ''
      paint()
    }
    if (action) {
      if (['remove', 'block'].includes(action) && confirm !== action + id) {
        confirm = action + id
        paint()
        return
      }
      confirm = ''
      send({ type: 'friends', action, id })
    }
  })
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (state.chat && !dock.contains(e.target)) minimize()
    },
    true,
  )
  $('#chatForm').onsubmit = (e) => {
    e.preventDefault()
    if (!state.chat || !field.value.trim()) return minimize()
    send({ type: 'chat', text: field.value, channel })
    field.value = ''
    if (!matchMedia('(pointer:coarse)').matches) minimize()
    else field.focus()
  }
  clear()
  return { clear, update, write, minimize, receive, panel, privacy: () => roster.privacy }
}
