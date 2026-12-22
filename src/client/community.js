import { languageSelect } from './language.js'
import { t as tr, message as systemText } from '../i18n/index.js'
import './community.css'
import { conduct } from './safety-ui.js'
import { mageChoice } from './mage-choice.js'
import { esc } from './expansion.js'
import { ROOMS, interiorAt, VILLAGES } from '../world/places.js'
import { isLocal, publicGame } from '../net/online.js'

const $ = (s) => document.querySelector(s)
const tab = (id, name, on) =>
  `<button type="button" data-channel="${id}" aria-pressed="${on}">${name}</button>`
const entry = (id, label, who) =>
  `<button type="button" class="framed" data-social="${id}" data-person="${who}">${label}</button>`

export function gateway(last, login, saved, appearance, accepted, lineage) {
  return `<aside class="gateArt" data-lineage-art="${lineage}" data-mage="${
    appearance === 'woman' ? 'woman' : 'man'
  }"><strong class="wordmark" role="img" aria-label="Velthrain">VELTHR<b>AI</b>N</strong><span>Safe Return to the Vale</span></aside>
  <div class="gateway">
    ${languageSelect()}
    <div class="census" role="status">${tr('entry.connectingToTheVale')}</div>
    <p class="gateLore">${tr('entry.rideTheCliffRailwayFromYewbridge')}</p>
    <div class="socialTabs">
      <button data-do="register" aria-pressed="${!login}">${tr('entry.createAccount')}</button>
      <button data-do="login" aria-pressed="${login}">${tr('entry.signIn')}</button>
    </div>
    ${
      login
        ? !saved
          ? mageChoice(appearance, tr('entry.soloMage'), lineage)
          : ''
        : mageChoice(appearance, tr('entry.newMage'), lineage)
    }
    <form id="accountForm" method="post" hidden>
      <label>${
        login ? tr('entry.accountName') : tr('entry.mageName')
      }<input id="accountName" name="username" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="16" minlength="3" required placeholder="${tr(
    'entry.316Characters',
  )}" value="${esc(last || '')}"></label>
      <label>${tr('entry.password')}<input id="pass" type="password" name="password" autocomplete="${
    login ? 'current-password' : 'new-password'
  }" placeholder="${tr('entry.12128Characters')}" minlength="12" maxlength="128" required></label>
      ${
        login
          ? ''
          : `<label>${tr(
              'entry.confirmPassword',
            )}<input type="password" autocomplete="new-password" id="passAgain" placeholder="${tr(
              'entry.repeatPassword',
            )}" maxlength="128" required></label>`
      }
      <small>${login ? tr('entry.signInWithYourFirstMage') : tr('entry.yourFirstMageSPublicName')}</small>
      ${conduct(login && accepted)}
      <div class="notice" role="alert"></div>
      <button type="submit" class="primary">${
        login ? tr('entry.enterRealm') : tr('entry.createEnter')
      }</button>
      ${
        login
          ? `<button type="submit" class="framed" id="chooseCharacters">${tr(
              'entry.chooseOrCreateACharacter',
            )}</button>
            <button type="button" class="separate" data-do="recovery">${tr('entry.recovery')}</button>`
          : ''
      }
    </form>
    <a class="onlinePortal" href="${publicGame}?realm=1" ${isLocal ? '' : 'hidden'}>${tr(
    'entry.playOnInspairedTech',
  )}</a>
    <div class="otherModes"><button class="separate" data-do="enter">${
      saved ? tr('entry.continueSolo') : tr('entry.playSolo')
    }</button>
      <button class="separate" data-do="coop">${tr('entry.privateParty')}</button>
      <button class="separate" data-do="help">${tr('entry.howToPlay')}</button></div>
      <button class="separate" data-do="privacy">${tr('entry.privacySafety')}</button>
  </div>`
}

export function mountGateway(login, connect) {
  const form = $('#accountForm'),
    census = $('.census')
  function status(s) {
    if (!form.isConnected) return
    const available = s?.available && (location.protocol === 'https:' || isLocal)
    census.textContent = available
      ? `${isLocal ? tr('entry.localServer') : tr('entry.publicRealm')}  ·  ${s.online} / ${
          s.capacity
        } online`
      : tr('entry.theAshenValeIsUnavailableHere')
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
      $('.notice').textContent = tr('entry.startWithAZUse3')
      return
    }
    if (!login && password !== $('#passAgain').value) {
      $('.notice').textContent = tr('entry.theTwoPasswordsMustMatch')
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
  if (!p) return tr('entry.offline')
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
    if (roster.privacy?.chat === 'off')
      return toast(tr('entry.chatDisabled'), tr('entry.changeItInPrivacySafety'))
    reset()
    if (channelName === 'clan' && !me().clan) {
      toast(tr('entry.clanChat'), tr('entry.joinAClanWithGFirst'))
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
              ? `<button type="button" data-report="${esc(m.messageId)}" aria-label="${tr(
                  'entry.reportMessage',
                  { name: esc(m.name) },
                )}">${tr('entry.report')}</button>`
              : ''
          }<b>${esc(m.name)}</b> ${esc(m.text)}</div>`,
      )
      .join('')
    feed.innerHTML =
      text ||
      `<small>${
        channel === 'world' ? tr('entry.meetTheOtherMagesInThe') : tr('entry.onlyMembersOfYourClanCan')
      }</small>`
    dock.dataset.scope = channel
    for (const [k, v] of [
      ['world', tr('entry.world')],
      ['clan', tr('entry.clan')],
    ]) {
      const btn = dock.querySelector('[data-talk=' + k + ']')
      btn.setAttribute('aria-pressed', String(k === channel))
      btn.textContent = v + (unread[k] ? ' · ' + unread[k] : '')
    }
    $('#chatPin').classList.toggle('pending', !!(unread.world + unread.clan))
    field.placeholder = channel === 'clan' ? tr('entry.messageYourClan') : tr('entry.messageTheWorld')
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
      const status = systemText(m.message)
      if (state.panel === 'privacy' && m.type === 'friends') return
      const note = $('#socialStatus')
      if (note) note.textContent = status
      else if (state.chat) {
        $('#chatError').textContent = status
        setTimeout(() => {
          if ($('#chatError').textContent === status) $('#chatError').textContent = ''
        }, 4000)
      } else toast(status)
    }
  }
  function panel() {
    last = ''
    confirm = ''
    if (roster.requests.length) mode = 'friends'
    return `<div class="companyArt"><span>${esc(me().name)}</span><small>${tr('entry.level')} ${
      me().level
    } · ${esc(world().clans[me().clan]?.name || tr('entry.unsworn'))}</small></div>
      <div class="socialTabs" id="companyTabs"></div>
      <form id="seekFriend"><input type="text" aria-label="${tr(
        'entry.friendName',
      )}" maxlength="16" placeholder="${tr(
      'entry.mageName',
    )}" required autocomplete="off"><button type="submit" class="framed">${tr(
      'entry.addFriend',
    )}</button></form>
      <small role="status" id="socialStatus"></small><div id="companyRows"></div>
      <div class="warActions"><button class="framed" data-do="clans">${tr(
        'entry.clans',
      )}</button><button class="framed" data-do="market">${tr('entry.marketplace')}</button>
      <button class="framed" data-do="privacy">${tr(
        'entry.privacySafety',
      )}</button><button class="framed" data-do="home">${tr('entry.signOut')}</button></div>`
  }
  function paint() {
    const rows = $('#companyRows')
    if (!rows) return
    const players = world().players,
      online = Object.values(players)
    const buttons = (id, list) =>
      list
        .map(([act, name]) =>
          entry(act, confirm === act + id ? `${tr('entry.confirm')} ` + name.toLowerCase() : name, id),
        )
        .join('')
    function line(p, list) {
      const live = players[p.id]
      return `<div class="person"><div class="presence ${live ? 'here' : ''}"></div>
        <div><b>${esc(p.name)}</b><small>${tr('entry.lv')} ${live?.level || p.level} · ${esc(
        whereabouts(live),
      )}</small></div>
        <div>${buttons(p.id, [...list, ['report', tr('entry.report')]])}</div></div>`
    }
    const known = (id) =>
      ['friends', 'requests', 'blocked', 'sent'].some((k) => roster[k].some((p) => p.id === id))
    const group = (title, arr, actions) =>
      arr.length ? ' <h3>' + title + '</h3>' + arr.map((p) => line(p, actions)).join('') : ''
    let contents = ''
    if (mode === 'friends') {
      contents =
        group(tr('entry.requests'), roster.requests, [
          ['accept', tr('entry.accept')],
          ['decline', tr('entry.decline')],
        ]) +
        group(tr('entry.friends'), roster.friends, [['remove', tr('entry.remove')]]) +
        group(tr('entry.sent'), roster.sent, [['cancel', tr('entry.cancel')]])
      if (!contents) contents = `<p>${tr('entry.findAMageByNameOr')}</p>`
    } else if (mode === 'realm') {
      for (const p of online) {
        if (p.id === state.me || roster.blocked.some((m) => m.id === p.id)) continue
        contents += line(p, [
          ...(!known(p.id) ? [['request', tr('entry.add')]] : []),
          ['block', tr('entry.block')],
        ])
      }
      if (!contents) contents = `<p>${tr('entry.noOtherMagesInSightShare')}</p>`
      contents += `<div class="joinRow"><input id="invite" readonly aria-label="${tr(
        'entry.worldLink',
      )}" value="${esc(
        new URL('./?realm=1', location.href).href,
      )}"><button class="framed" data-do="copy">${tr('entry.copyLink')}</button></div>`
    } else
      contents =
        group(tr('entry.blocked'), roster.blocked, [['unblock', tr('entry.unblock')]]) ||
        `<p>${tr('entry.blockAMageInTheRealm')}</p>`
    const tabs =
      tab('friends', `${tr('entry.friends2')} ` + roster.friends.length, mode === 'friends') +
      tab('realm', `${tr('entry.realm')} ` + online.length, mode === 'realm') +
      tab('blocked', tr('entry.blocked'), mode === 'blocked')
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
