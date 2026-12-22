import { codex, mountCodex } from './client/codex/field-codex.js'
import './client/codex/field-codex.css'
import {
  approach,
  recommended,
  nearRift,
  activeRift,
  riftPanel,
  riftHud,
  updateRiftPanel,
} from './expeditions/rifts/rift-ui.js'
import { rifts, riftLevel } from './expeditions/rifts/rifts.js'
import { weaves, WEAVE_WINDOW } from './core/attunement.js'
import { vaultJournal, vaultDestination } from './expeditions/vaults/vault-ui.js'
import { floorAt, floors } from './expeditions/abyss/abyss-plan.js'
import { floorDestination } from './expeditions/abyss/abyss-ui.js'
import { cartNear, threatened, roadTarget } from './world/vigil.js'
import { academy, schoolLink, ultimateButton } from './client/grimoire.js'
import { riteOf, rites } from './core/disciplines.js'
import { climate, skyNames } from './world/climate.js'
import { controlChannel } from './net/control-channel.js'
import { decodeEffects } from './net/packed.js'
import { readState } from './net/stream.js'
import { elderTalk, elderJournal, rankSummary, ascentPanel, riverside, riverGoal } from './client/echoes.js'
import { elderAt } from './core/pilgrimage.js'
import { caveAt, fallAt, elders, FALLS } from './world/caverns.js'
import { masteryAvailable, milestones, talentCap } from './core/ascent.js'
import {
  mapTabs,
  cityPanel,
  streetPanel,
  nearTown,
  journalTabs,
  floorPanel,
  destination,
} from './client/districts.js'
import { BUILDINGS } from './world/houses.js'
import { walkGuide } from './world/paths.js'
import { storyJournal, dialogue } from './client/story-ui.js'
import { activeStory, speakers, speakerAt } from './world/stories.js'
import { passerby, streetPeople } from './world/streets.js'
import './client/styles/base.css'
import './client/gamepad.css'
import { frameReport } from './client/frame-report.js'
import { adaptiveGraphics, mobileDevice, nativeBridge } from './client/mobile-runtime.js'
import { lineageOf, likeness, mageLook, traits } from './core/lineage.js'
import { mageChoice, mountChoice, mirrorLink, mirrorPanel, mountMirror } from './client/mage-choice.js'
import './client/styles/hud.css'
import './client/styles/panels.css'
import './client/expansion.css'
import './client/chronicle.css'
import './client/styles/frontiers.css'
import { createMarket } from './client/market-ui.js'
import { deletionPending, conduct, privacyPanel, deletePanel, reportPanel, mountSafety } from './client/safety-ui.js'
import { gateway, mountGateway, community } from './client/community.js'
import { invited, inviteKey, hostKey, isLocal, invitation, backupMage, restoreMage } from './net/online.js'
import { questJournal } from './client/quest-ui.js'
import { activeQuest, villagerAt } from './core/quests.js'
import { createExchange } from './client/exchange.js'
import { isFighter } from './core/siege.js'
import { warPanel, updateWar } from './client/war-ui.js'
import { dial, huntJournal, updateJournal, workshop, scrollCase, passage } from './client/chronicle.js'
import { hunts } from './core/almanac.js'
import { SCROLL_CAP, scrolls } from './core/rewards.js'
import { esc, interaction, objective, equipment, trader, book, atlas, dominion } from './client/expansion.js'
import { districtAt } from './world/plan.js'
import { LIMIT, VILLAGES, INTERIORS, ROOMS, buildingAt, interiorAt, regionAt } from './world/places.js'
import { hueColors } from './render/palette.js'
import {
  createElement,
  Backpack,
  BookOpen,
  ArrowLeftRight,
  BookMarked,
  Sparkles,
  Menu,
  X,
  Volume2,
  VolumeX,
  Maximize,
  Users,
  Mountain,
  Waves,
  Trees,
  Send,
  MessageSquare,
  Store,
  Castle,
  Skull,
  Shield,
  ScrollText,
  SunMoon,
  Heart,
  Droplet,
} from 'lucide'
import {
  SPELLS,
  atWaystone,
  spellFor,
  TALENTS,
  MAX_LEVEL,
  createWorld,
  join,
  saveWorld,
  loadWorld,
  step,
  xpFor,
} from './core/sim.js'
import { drawMap, prepareChart } from './client/chart.js'
import { expeditionAt } from './expeditions/regions.js'
import { books, chartChanged, journeyAt, voyageTarget } from './expeditions/expedition-ui.js'
import { expeditionCommand } from './expeditions/expedition-actions.js'
import './expeditions/orsava/orsava.css'
import './expeditions/norrveil/norrveil.css'
import './expeditions/selka/selka.css'
import './expeditions/eirn/eirn.css'
import './expeditions/dhoram/dhoram.css'
import './expeditions/lethra/lethra.css'
import './expeditions/avara/avara.css'
import './expeditions/mireth/mireth.css'
import './expeditions/othrys/othrys.css'
import { horizonPanel, mountHorizon } from './client/atlas/horizon.js'
import './client/atlas/horizon.css'
import './client/styles/shores.css'
import { SITES, river } from './world/land.js'
import './client/styles/arena.css'
import { firstSteps } from './client/first-steps.js'
import { duelObjective, duelPanel, duelKey } from './client/arena-ui.js'
import { inArena } from './world/arena.js'
import { jumpDelay } from './core/leap.js'
import { mountRoster } from './client/roster.js'
import { controls, bindings } from './client/controls.js'
import { audio } from './audio/sound.js'

const $ = (s) => document.querySelector(s)
const show = (s, on) => {
  const node = $(s)
  if (node.hidden !== !on) node.hidden = !on
}
const put = (s, v) => {
  const el = $(s)
  if (el.textContent !== String(v)) el.textContent = v
}
let townMap = -1,
  passer = -1,
  more = false
let selected = 0,
  selectedRift = 0
let token = null
const realms = () => read('realms') || {}
const icons = {
  Backpack,
  BookOpen,
  ArrowLeftRight,
  BookMarked,
  Sparkles,
  Menu,
  X,
  Volume2,
  VolumeX,
  Maximize,
  Users,
  Mountain,
  Waves,
  Trees,
  Send,
  MessageSquare,
  Store,
  Castle,
  Skull,
  Shield,
  ScrollText,
  SunMoon,
  Heart,
  Droplet,
}
function decorate() {
  for (const node of document.querySelectorAll('[data-icon]'))
    node.replaceWith(createElement(icons[node.dataset.icon]))
  for (const el of document.querySelectorAll('[data-tile]')) {
    const i = +el.dataset.tile
    const px = [0.125, 0.375, 0.625, 0.875][i % 4],
      py = [0.117, 0.354, 0.592, 0.852][Math.floor(i / 4)]
    el.style.backgroundPosition = ((px * 4.2 - 0.5) / 3.2) * 100 + '% ' + ((py * 4.2 - 0.5) / 3.2) * 100 + '%'
    delete el.dataset.tile
  }
}
function read(key) {
  try {
    return JSON.parse(localStorage.getItem('dd.' + key))
  } catch {
    return null
  }
}
function save(key, data) {
  try {
    localStorage.setItem('dd.' + key, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
const device = mobileDevice(window)
const prefs = {
  name: 'Vael',
  volume: 0.45,
  quality: device.mobile ? 1 : 1.25,
  adaptive: true,
  shadow: -1,
  resolution: 100,
  ...read('settings'),
}
const governor = adaptiveGraphics()
const performanceReport = frameReport()
function recentFrames() {
  const report = performanceReport.read()
  if (!report || !state.world) return ''
  const { width, height } = $('#realm')
  return '<small id="frameReport">Recent play · ' + report.fps + ' fps · longest frame ' +
    report.worst + ' ms · ' + width + ' × ' + height + ' px</small>'
}
const graphics = { mobile: device.mobile, shadow: prefs.shadow, resolution: prefs.resolution, quality: governor.reset(prefs.quality) }
const newMage = () => (prefs.appearance === 'woman' ? 'woman' : 'man')
const state = { panel: '', world: null, me: 'me', code: '', loading: false, view: null }
const self = () => state.world?.players[state.me]
let socket = null,
  queue = [],
  saved = loadWorld(read('solo')),
  frameTime = 0,
  checkpoint = 0
let preview = 0,
  lastStroke = -1
let backTo = '',
  noticeTimer,
  saveFailed = false,
  oldPoints = null
const online = () => Boolean(state.code)
const allSkills = [
  ...SPELLS,
  {
    name: 'Healing Potion',
    cd: 5,
    description: 'Recover 55% of your maximum health. Carry up to five potions.',
    level: 1,
  },
]
const tile = (i) => '<span class="tile" data-tile="' + i + '"></span>'
const cmd = (id, label, style = 'menuBtn') =>
  '<button class="' + style + '" data-do="' + id + '">' + label + '</button>'
const row = (a, b) => '<div class="row"><b>' + a + '</b><span>' + b + '</span></div>'
const lore = (s) => '<p class="lore">' + s + '</p>'
const titleLabel = () => put('#enter', saved ? 'Continue Journey' : 'Begin Journey')
function toast(title, desc = '', delay = 2900) {
  clearTimeout(noticeTimer)
  $('#toast').innerHTML = esc(title) + (desc ? '<small>' + esc(desc) + '</small>' : '')
  show('#toast', true)
  noticeTimer = setTimeout(() => show('#toast', false), delay)
}
function updateGraphics(quality = governor.reset(prefs.quality)) {
  if (graphics.quality === quality && graphics.shadow === prefs.shadow && graphics.resolution === prefs.resolution) return
  graphics.shadow = prefs.shadow
  graphics.resolution = prefs.resolution
  graphics.quality = quality
  state.view?.resize()
}
function volume(n, sync = true) {
  prefs.volume = n
  audio.volume(n)
  $('#sound').replaceChildren(createElement(n ? Volume2 : VolumeX))
  if ($('#volume')) $('#volume').value = n
  save('settings', prefs)
  if (sync) bridge.save(prefs)
}
for (let n = 0; n < 41; n++) {
  const ember = document.createElement('i')
  ember.style.cssText =
    'left:' +
    Math.random() * 106 +
    '%;--drift:' +
    (6 + Math.random() * 14) +
    's;animation-delay:-' +
    Math.random() * 21 +
    's'
  $('.ash').append(ember)
}
const actions = allSkills.map((s, i) => {
  const el = document.createElement('button')
  el.className = 'skill'
  el.ariaLabel = s.name
  el.innerHTML =
    tile(i) + '<em></em><key>' + bindings[i] + '</key>' + (i === 5 ? '<span class="count"></span>' : '')
  // A menu can close beneath a stationary pointer. Wait for deliberate
  // movement over the spell instead of covering an NPC or boss action.
  el.onpointermove = (e) => {
    if (e.pointerType === 'touch' || !self() || !$('#tip').hidden) return
    const skill = i === 5 ? s : spellFor(self(), i)
    const mark = weaves[self().attunement]
    const combo =
      mark && (mark.primer === i || mark.finisher === i)
        ? '<small class="comboTip">' +
          mark.name +
          ' · ' +
          SPELLS[mark.primer].name +
          ' → ' +
          SPELLS[mark.finisher].name +
          '</small>'
        : ''
    const cost = i === 5 ? self().potions + ' carried' : skill.cost + ' mana'
    $('#tip').innerHTML =
      '<b>' +
      s.name +
      '</b><small>' +
      cost +
      ' &nbsp;·&nbsp; ' +
      skill.cd +
      's cooldown</small>' +
      s.description +
      combo
    show('#tip', true)
  }
  el.onpointerleave = () => show('#tip', false)
  $('#actions').append(el)
  return el
})
decorate()
titleLabel()
volume(prefs.volume, false)
const bridge = nativeBridge(window, (values) => {
  prefs.quality = values.quality
  if ($('#quality')) $('#quality').value = values.quality
  volume(values.volume, false)
  updateGraphics()
})
const exchange = createExchange(
  state,
  (data) => {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(data))
  },
  toast,
  decorate,
)
const control = controls(state, open, back)
const lessons = firstSteps(read, save, toast)
let lastDuelKey
const send = (data) => {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(data))
}
const market = createMarket(state, send, toast, decorate)
let reportedPlayer
const social = community(state, send, toast, control.reset, (person) => {
  reportedPlayer = person
  open('reportPlayer', state.panel)
})
const shared = () => !!state.world?.publicRealm
const gate = (key) => ['register', 'login'].includes(key)
function vista(on, initial = false) {
  if (!state.world || !state.view || state.panel) return
  control.reset()
  state.vista = state.view.vista(on, initial)
  $('#play').classList.toggle('scenic', state.vista)
  const button = $('#openVista')
  button.setAttribute('aria-pressed', String(state.vista))
  button.title =
    (on ? 'Overhead view' : 'Landscape view') + ' (P) · Drag with the right mouse button to look around'
  if (!initial) {
    save(shared() ? 'realmLandscape' : 'localLandscape', state.vista)
    toast(
      on ? 'Landscape' : 'Overhead',
      matchMedia('(pointer:coarse)').matches
        ? 'Swipe up for skies  ·  Pinch to zoom  ·  Tap the compass to reset'
        : 'Right-drag up for skies  ·  Wheel to zoom  ·  Home resets',
      2600,
    )
  }
}

function settingsBody() {
  return (
    '<label>Mage name <input id="name" maxlength="16" spellcheck="false" value="' +
    esc(online() ? self().name : prefs.name) +
    '" ' +
    (online() ? 'disabled' : '') +
    '></label>' +
    (!self() && !saved ? mageChoice(newMage(), 'Solo mage', lineageOf(prefs).id) : '') +
    '<label>Volume <input type="range" min="0" max="1" step=".01" id="volume" value="' +
    prefs.volume +
    '"></label>' +
    '<label>Graphics <select id="quality">' +
    [
      [0.75, 'Low'],
      [1, 'Balanced'],
      [1.25, 'High'],
      [2, 'Ultra'],
    ]
      .map(
        ([n, k]) =>
          '<option value="' + n + '" ' + (n === prefs.quality ? 'selected' : '') + '>' + k + '</option>',
      )
      .join('') +
    '</select></label>' +
    [['resolution', 'Scene resolution', [[75,'75%'],[100,'100%'],[125,'125%']]],
      ['shadow','Shadow detail',[[-1,'Automatic'],[0,'Off'],[1024,'Medium'],[1536,'High'],[2048,'Ultra']]]]
      .map(([id,label,choices]) => '<label>'+label+'<select id="'+id+'">'+choices.map(([value,name]) =>
        '<option value="'+value+'" '+(prefs[id]===value?'selected':'')+'>'+name+'</option>').join('')+'</select></label>').join('') +
    '<small>Scene resolution scales the selected preset up to the device limit. Text and buttons stay sharp.</small>' +
    '<label>Adaptive resolution <input type="checkbox" id="adaptive" ' +
    (prefs.adaptive ? 'checked' : '') +
    '></label><small>Reduce rendering work during slowdowns and restore your chosen quality when motion is smooth.</small>' +
    recentFrames() +
    (device.native ? cmd('nativeSettings', 'Device settings & haptics', 'framed') : '') +
    control.padSettings() +
    cmd('privacy', 'Privacy & safety', 'framed') +
    (device.native ? '' : cmd('full', 'Toggle Fullscreen', 'framed')) +
    '<br>' +
    cmd('done', 'Done', 'primary')
  )
}
function cleanName(value) {
  return (
    value
      .replace(/[^\p{L}\p{M}\p{N} ’'_-]/gu, '')
      .trim()
      .slice(0, 16) || 'Vael'
  )
}
function saveSettings() {
  const el = $('#name')
  if (!el || el.disabled) return
  if (state.panel === 'coop') {
    prefs.onlineName = cleanName(el.value)
    save('settings', prefs)
    return
  }
  prefs.name = cleanName(el.value)
  if (saved && state.panel !== 'coop') saved.players.me.name = prefs.name
  if (self() && !online()) self().name = prefs.name
  save('settings', prefs)
}
function open(key, returnTo = '') {
  if (key === 'schools' && state.panel !== 'schools') preview = riteOf(self())?.index ?? 0
  if (key === 'hideHud') {
    if (!self() || self().combat > 0 || isFighter(state.world, self())) return
    return $('#play').classList.toggle('unframed')
  }
  $('#play').classList.remove('unframed')
  if (key === 'vista') return vista(!state.vista)
  if (key === 'chat') {
    if (state.panel) open('')
    return social.write()
  }
  if (state.chat) social.minimize()
  if (key === 'realmGate') key = read('accountName') ? 'login' : 'register'
  if (key === 'rifts' && state.panel !== 'rifts')
    selectedRift = state.panel === 'ascent' ? 2 : recommended(self(), state.riftGoal)
  if (key === 'map' && !['map', 'horizon'].includes(state.panel)) townMap = fallAt(self()) >= 0 ? 2 : -1
  if (key === 'elder' && elderAt(self()) < 0) key = ''
  if (key === 'dialogue' && speakerAt(self()) < 0) key = ''
  if (key === 'street' && state.panel !== 'street') {
    passer = passerby(self(), state.world.time)
    more = false
    if (passer < 0) key = ''
  }
  if (shared() && key === 'party') key = 'friends'
  if (state.panel === 'market' && key !== 'market') market.leave()
  if (state.panel === 'trade' && key !== 'trade') exchange.leave()
  if (state.panel === 'settings' || state.panel === 'coop') saveSettings()
  if ((state.panel === 'coop' || gate(state.panel)) && !state.code && socket) disconnect()
  if (key !== 'reportPlayer') reportedPlayer = undefined
  state.panel = key
  backTo = returnTo
  control.reset()
  show('#tip', false)
  show('#veil', !!key)
  $('#home').inert = !!key
  $('#home').classList.toggle('realmFirst', gate(key))
  const panel = $('#panel')
  const entered = $('#accountName')?.value
  panel.replaceChildren()
  if (!key) {
    document.activeElement?.blur()
    return
  }
  let heading = '',
    body = '',
    mode = ''
  const p = self(),
    w = state.world
  if (key === 'map') lessons.map()
  if (key === 'tutorial') {
    heading = 'First steps'
    body = lessons.panel(cmd, lore)
  }
  if (key === 'arena') {
    heading = 'The Cinder Ring'
    lastDuelKey = duelKey(w, p)
    body = duelPanel(w, p, online(), cmd, lore)
  }
  if (gate(key)) {
    heading = 'The Ashen Vale'
    mode = 'gate'
    body = gateway(entered || read('accountName'), key === 'login', !!saved, newMage(), read('conduct') === 1, lineageOf(prefs).id)
  }
  if (key === 'privacy') {
    heading = 'Privacy & safety'
    mode = 'wide'
    body = privacyPanel(shared() ? social.privacy() : null)
  }
  if (key === 'deleteAccount') {
    heading = 'Delete account'
    body = deletePanel(shared() ? state.accountName || self().name : read('accountName'), shared())
  }
  if (key === 'deleted') {
    heading = 'Account deleted'
    body =
      lore('Your public characters and account have been removed from the realm.') +
      cmd('realmGate', 'Return to the Vale', 'primary')
  }
  if (key === 'reportPlayer' && reportedPlayer) {
    heading = 'Report player'
    body = reportPanel(reportedPlayer)
  }
  if (key === 'market') {
    heading = 'Marketplace'
    mode = 'market'
    body = market.html()
  }
  if (key === 'friends') {
    heading = 'Friends & Realm'
    mode = 'company'
    body = social.panel()
  }
  if (key === 'coop') {
    heading = 'Private Party'
    mode = 'onlineHall wide'
    const recent = Object.entries(realms())
      .filter(([code]) => /^[A-Z]{5}$/.test(code))
      .sort((a, b) => b[1].at - a[1].at)
    body =
      '<div class="panorama"></div>' +
      lore(
        inviteKey && invited
          ? 'You’re invited to the Vale · ' + invited
          : 'A private party for up to eight mages.',
      ) +
      (!invited && !hostKey ? cmd('realmGate', 'Join the Ashen Vale', 'framed') : '') +
      conduct(read('conduct') === 1) +
      (recent.length
        ? '<h3>Return to your worlds</h3><div class="recent">' +
          recent
            .map(
              ([code, m]) =>
                `<button class="row" data-do="resume:${code}"><b>${code} · ${esc(m.name)}</b><span>Level ${
                  m.level
                } · Resume</span></button>`,
            )
            .join('') +
          '</div>'
        : '') +
      '<label>Mage name <input id="name" value="' +
      esc(prefs.onlineName || prefs.name) +
      '" maxlength="16" spellcheck="false"></label>' +
      mageChoice(newMage(), 'New mage', lineageOf(prefs).id) +
      (inviteKey && invited && !realms()[invited]
        ? '<small>Joining creates a new mage. If you have played here before, restore your mage file below.</small><br>'
        : '<small>Each new world starts you at level 1. This browser keeps your private return key.</small><br>') +
      (inviteKey && invited ? '' : cmd('create', 'Create Party', 'primary')) +
      '<h3>Join a party</h3><div class="joinRow"><input id="code" aria-label="Party code" maxlength="5" autocomplete="off" placeholder="CODE">' +
      cmd('join', 'Join', 'framed') +
      '</div>' +
      '<div class="notice" role="status"></div>' +
      '<div class="restore"><input type="file" id="mageFile" accept=".json" hidden><button class="framed" data-do="restoreKey">Restore mage file</button>' +
      '<small>Returning on a new address or device? Only load your private file on a trusted host.</small></div>' +
      (isLocal && !hostKey
        ? '<small>These worlds stay on this computer.</small><a class="onlinePortal" href="https://relax.inspaired.tech/dark-dance/?online=1">Play online at inspaired.tech ↗</a>'
        : '')
  }
  if (key === 'settings') {
    mode = 'devicePrefs'
    heading = 'Settings'
    body = settingsBody()
  }
  if (key === 'help') {
    heading = 'How to Play'
    body =
      lore(
        'The Warden binds the dead to three seals. Hunt their guardians, then face him at the Black Spire.',
      ) +
      '<p><small>Use the same Ashen Vale sign-in on your computer, Android or iPhone. Leave the realm before switching devices. Solo journeys stay on this device.</small></p>' +
      row('W A S D', 'Move relative to camera') +
      row('Controller', 'Open Settings for gamepad controls') +
      row('P', 'Landscape / Overhead') +
      row('Right-drag or Shift-drag', 'Rotate or drag up to see the sky in either view') +
      row('Arrow keys', 'Look in landscape, move overhead') +
      row('Home', 'Face north and reset tilt') +
      row('Left / Right click', 'Arc Bolt / Fireball') +
      row('Q &nbsp; / &nbsp; Space &nbsp; / &nbsp; E', 'Frost Nova / Blink / Tempest') +
      row('1 – 5', 'Auto-aim spells in bar order') +
      row('Y / X', 'Schools of Magic / signature spell') +
      row('F &nbsp; / &nbsp; R', 'Drink potion / Collect loot') +
      row('C &nbsp; / &nbsp; I &nbsp; / &nbsp; K', 'Talents / Gear / Spells') +
      row('M &nbsp; / &nbsp; Wheel', 'Map & travel / Zoom') +
      row('T &nbsp; / &nbsp; G', 'Trade, enter or claim / Clans') +
      row('H &nbsp; / &nbsp; B', 'Clock & boss hunts / Scrolls') +
      row('N', 'Rifts, routes and spell marks') +
      row('J &nbsp; / &nbsp; V', 'Quest journals / Player trade') +
      row('M → Veilfall', 'Waterfall, elder and cave') +
      row('C → Rank', 'Choose mastery') +
      row('M → City name', 'Walk to a building') +
      row('T', 'Open doors, talk or use objects') +
      row('O &nbsp; / &nbsp; L &nbsp; / &nbsp; Enter', 'Friends / Marketplace / Chat') +
      row('U', 'Hide or show HUD outside combat') +
      row('Esc', 'Menu') +
      '<p><small>Hold a spell to repeat it. Aim with the mouse. On touch, swipe the world to rotate, pinch to zoom, drag the stick to move and press a spell to auto-aim. Walk over loot to collect it. Stronger gear equips automatically. Waystone travel is free within five steps of a stone. Carry scrolls to teleport in the wilds. Spend gold on training and forging at either village. Customize spells in the spellbook.</small></p>' +
      '<details id="licenses"><summary>Licenses &amp; credits</summary><div>Loading…</div></details>' +
      cmd('done', 'Understood', 'framed')
  }
  if (key === 'pause') {
    heading = shared() ? 'Realm Menu' : online() ? 'Party Menu' : 'Paused'
    body =
      (shared()
        ? cmd('friends', 'Friends & Realm') + cmd('market', 'Marketplace') + cmd('chat', 'Chat')
        : online()
        ? '<p class="notice">The party keeps fighting while this menu is open.</p>' +
          cmd('party', 'Party · ' + state.code)
        : '') +
      cmd('done', 'Resume', 'primary') +
      cmd('arena', 'The Cinder Ring · Duels') +
      cmd('tutorial', 'First steps · Optional guide') +
      (shared() ? cmd('switchMage', 'Switch character') : '') +
      cmd('map', 'World Map') +
      cmd('hunts', 'World Hunts') +
      cmd('codex', 'Combat Codex') +
      cmd('rifts', 'Rifts & Spell Marks') +
      cmd('scrolls', 'Travel Scrolls') +
      cmd('quests', 'Village Quests') +
      (online() ? cmd('trade', 'Player Trade') : '') +
      cmd('clans', 'Clans & Castles') +
      (w.completed && !shared() ? cmd('newCycle', 'Next Journey') : '') +
      cmd('help', 'How to Play') +
      cmd('settings', 'Settings') +
      cmd('home', shared() ? 'Sign out' : online() ? 'Leave Party' : 'Save & Exit')
  }
  if (key === 'schools') {
    heading = 'Schools of Magic'
    mode = 'schools'
    body = academy(p, preview)
  }
  if (key === 'ascent') {
    heading = 'Path of the Mage'
    mode = 'wide ascent'
    body = ascentPanel(p)
  }
  if (key === 'pilgrims') {
    heading = 'Elder Tales'
    mode = 'questJournal'
    body = journalTabs(2) + elderJournal(p, w)
  }
  if (key === 'elder') {
    const i = elderAt(p)
    mode = 'dialogue'
    heading = elders[i].name
    body = elderTalk(p, w, i)
  }
  if (key === 'appearance') {
    heading = 'Appearance'
    mode = 'appearance'
    body = mirrorPanel(p)
  }
  if (key === 'hero') {
    heading = esc(p.name)
    mode = 'wide'
    const stat = (n, k) => '<div><b>' + n + '</b><small>' + k + '</small></div>'
    body =
      '<div class="stats">' +
      stat(p.level, 'Level') +
      stat(p.power, 'Spell power') +
      stat(p.defense, 'Armor') +
      stat(p.maxHp, 'Health') +
      stat(p.maxMp, 'Mana') +
      '</div>' +
      '<small>' +
      p.kills +
      ' slain &nbsp; · &nbsp; ' +
      p.mpRegen +
      ' mana per second</small>' +
      rankSummary(p) +
      schoolLink(p) +
      mirrorLink(p) +
      '<h3>Talents &nbsp; · &nbsp; ' +
      p.points +
      ' point' +
      (p.points === 1 ? '' : 's') +
      ' available</h3>' +
      TALENTS.map(
        ({ name, description }, i) =>
          '<div class="talent"><div><b>' +
          name +
          ' &nbsp; ' +
          p.talents[i] +
          ' / ' +
          talentCap(p.level) +
          '</b><br><small>' +
          description +
          '</small></div><button class="framed" aria-label="Raise ' +
          name +
          '" data-do="talent:' +
          i +
          '" ' +
          (!p.points || p.talents[i] >= talentCap(p.level) ? 'disabled' : '') +
          '>+</button></div>',
      ).join('') +
      '<p><small>Gain one point per level. Each path gains a rank every two levels from 26. Choices are permanent.</small></p>' +
      '<p><small>Village training · Spellcraft ' +
      p.training[0] +
      ' · Vigor ' +
      p.training[1] +
      ' · Attunement ' +
      p.training[2] +
      '</small></p>' +
      cmd('gear', 'Equipment', 'framed')
    oldPoints = p.points
  }
  if (key === 'newCycle') {
    heading = 'Next Journey'
    body =
      lore('Begin again with a stronger enemy host?') +
      '<p>All encounters will reset for everyone. Mages keep their levels, spells, equipment and banners.</p>' +
      cmd('restart', 'Begin Again', 'primary') +
      cmd('back', 'Cancel')
  }
  if (key === 'quests') {
    heading = 'Village Oaths'
    mode = 'questJournal'
    body = journalTabs(false) + questJournal(p)
  }
  if (key === 'vows') {
    heading = 'Oaths of the Vaults'
    mode = 'questJournal'
    body = journalTabs(3) + vaultJournal(w, p)
  }
  if (key === 'stories') {
    heading = 'City Stories'
    mode = 'questJournal'
    body = journalTabs(true) + storyJournal(p)
  }
  if (key === 'dialogue') {
    heading = speakers[speakerAt(p)].name
    mode = 'dialogue'
    body = dialogue(p)
  }
  if (key === 'street') {
    heading = streetPeople[passer].name
    mode = 'street'
    body = streetPanel(passer, more, buildingAt(p.x) >= 0)
  }
  if (key === 'trade') {
    heading = 'Player Trade'
    mode = 'exchange'
    body = exchange.html()
  }
  if (key === 'gear') {
    heading = 'Equipment'
    mode = 'arsenal'
    body = equipment(p)
  }
  if (key === 'wagon') {
    heading = 'The Wayfarer'
    body =
      '<p>“A dry seat, a warm meal and a clear road. That’s all I ask of Alderwick.”</p><p>' +
      p.gold +
      ' gold · ' +
      p.potions +
      ' / 5 potions</p>' +
      cmd('supply:0', 'Healing potion · 8 gold', 'framed') +
      cmd('supply:1', 'Scroll of Passage · 18 gold', 'framed') +
      '<small class="receipt" role="status"></small>' +
      cmd('done', 'Farewell')
  }
  if (key === 'rifts') {
    heading = 'Rifts of the Vale'
    mode = 'riftPanel'
    body = riftPanel(w, p, selectedRift, tile)
  }
  if (key === 'codex') {
    heading = 'Combat Codex'
    mode = 'codex'
    body = codex()
  }
  if (key === 'hunts') {
    heading = 'World Hunts'
    mode = 'huntPanel'
    body = huntJournal(w, p, online()) + cmd('rifts', 'Rifts & Spell Marks', 'framed') + cmd('codex', 'Combat Codex', 'framed')
  }
  if (key === 'scrolls') {
    heading = 'Travel Scrolls'
    mode = 'wide'
    body = scrollCase(p)
  }
  if (key === 'passage') {
    heading = atWaystone(p) ? 'Waystones' : 'Scroll of Passage'
    mode = 'wide'
    body = passage(p)
  }
  if (['shop', 'forge', 'scrollShop'].includes(key)) {
    const v = trader(p)
    if (v < 0) return open('')
    heading = VILLAGES[v].trader + '’s Wares'
    mode = 'wide'
    body =
      workshop(p, v, key) +
      '<small class="receipt" role="status"></small>' +
      '<button class="menuBtn" data-do="quests">Village quests · J</button>'
  }
  if (key === 'book') {
    heading = 'Spellbook'
    mode = 'arsenal'
    body =
      book(p, selected) +
      schoolLink(p) +
      cmd('rifts', 'Rift marks · ' + (weaves[p.attunement]?.name || 'View combos'), 'menuBtn')
  }
  if (key === 'clans') {
    heading = 'Clans & Castles'
    mode = 'clanHall wide'
    body =
      (online() && p.clan ? warPanel(w, p) : '<div class="panorama siegeArt"></div>') +
      dominion(w, p, online())
  }
  if (key === 'party') {
    heading = 'Your Party'
    mode = 'onlineHall wide'
    const note =
      isLocal && !state.publicOrigin
        ? 'This address works on this computer. Use Host Friends Online for internet play.'
        : state.invite
        ? 'Send the full invitation link privately. Anyone with it can join.'
        : 'Send this world invitation to trusted friends.'
    body =
      '<div class="panorama"></div><div class="code">' +
      state.code +
      '</div><small>' +
      note +
      '</small><div class="joinRow"><input id="invite" readonly aria-label="Party invite" value="' +
      esc(invitation(state)) +
      '">' +
      cmd('copy', 'Copy link', 'framed') +
      '</div><div id="roster"></div><div class="warActions">' +
      cmd('trade', 'Player Trade', 'framed') +
      cmd('clans', 'Clans & Castles', 'framed') +
      '</div>' +
      '<div class="restore">' +
      cmd('backupKey', 'Save mage file', 'framed') +
      '<small>Keep this file private. It restores your mage on another device or when the host’s address changes.</small></div>' +
      cmd('home', 'Leave Party')
  }
  const trip = journeyAt(p)
  if (trip && key === trip.panel) {
    heading = trip.title
    mode = 'logbook'
    body = trip.book(w,p)
  }
  if (key === 'horizon') {
    heading = 'Drowned Horizon'
    mode = 'horizon'
    body = horizonPanel()
  }
  if (key === 'map') {
    const room = interiorAt(p.x),
      b = buildingAt(p.x)
    heading = ROOMS[room]?.name || 'The Ashen Vale'
    mode = 'map'
    if (room >= 0 || (townMap === 2 && fallAt(p) < 0)) townMap = -1
    body =
      caveAt(p.x) >= 0
        ? riverside(p, w)
        : b >= 0
        ? floorPanel(p, w, b)
        : room >= 0
        ? atlas(p, w)
        : mapTabs(townMap, fallAt(p) >= 0) +
          (townMap === 2 ? riverside(p, w) : townMap >= 0 ? cityPanel(p, townMap) : atlas(p, w))
  }
  if (key === 'death') {
    heading = 'You have fallen'
    body =
      lore('The sanctuary still remembers your name.') +
      (online() ? '<p id="reviveNote"></p>' : '') +
      '<p>Return with your gear and experience intact.</p>' +
      cmd('revive', 'Return to Life', 'primary') +
      cmd('home', 'Main Menu')
  }
  if (key === 'victory') {
    heading = 'The Vale is free'
    body =
      lore('The Warden falls. For the first time in a hundred winters, the dead are silent.') +
      '<p>Level ' +
      p.level +
      ' &nbsp; · &nbsp; ' +
      p.kills +
      ' slain &nbsp; · &nbsp; ' +
      (w.cycle + 1) +
      ' journeys</p><p><small>Begin a harder journey with your current mage, talents and gear.' +
      (online() ? ' This will restart the world for everyone.' : '') +
      '</small></p>' +
      cmd('continue', 'Keep Exploring', 'primary') +
      cmd('restart', 'Next Journey') +
      cmd('home', 'Main Menu')
  }
  panel.className = mode
  panel.innerHTML =
    (['death', 'victory'].includes(key)
      ? ''
      : '<button data-do="back" class="close" aria-label="Close"><i data-icon="X"></i></button>') +
    '<h2 id="heading">' +
    heading +
    '</h2><div class="rule"></div>' +
    body
  decorate()
  panel.scrollTop = 0
  if (key === 'codex') mountCodex(panel, state.view.portrait, p)
  if (key === 'horizon') mountHorizon(panel, (n) => {
    townMap = -1
    open('map')
    const route = panel.querySelectorAll('.route')[n]
    if (!route) return
    route.classList.add('seaTarget')
    route.scrollIntoView({ block: 'nearest' })
    route.focus({ preventScroll: true })
  }, state.view.portrait)
  if (key === 'help') {
    const credits = $('#licenses')
    credits.ontoggle = async () => {
      if (!credits.open) return
      const target = credits.querySelector('div')
      try {
        const { showCredits } = await import('./client/credits.js')
        showCredits(target)
        credits.ontoggle = null
      } catch {
        target.textContent = 'Could not load the notices. Reconnect and reopen this section to try again.'
      }
    }
  }
  if (gate(key) || key === 'coop' || key === 'settings') {
    mountChoice(panel, (appearance, lineage) => {
      Object.assign(prefs, traits(lineage))
      prefs.appearance = appearance
      save('settings', prefs)
    })
  }
  if (key === 'appearance') {
    mountMirror(panel, state.view.portrait, p, (appearance, lineage) => {
      act('appearance:' + likeness({ ...traits(lineage), appearance }))
      back()
    })
  }
  if (['privacy', 'reportPlayer', 'deleteAccount'].includes(key)) {
    mountSafety(panel, send, shared(), reportedPlayer, deleted)
  }
  if (gate(key)) mountGateway(key === 'login', connect)
  if (trip?.speaker && key === trip.panel) state.view.portrait.show($('#speaker'), trip.speaker(p))
  if (key === 'schools') state.view.portrait.show($('#speaker'), 'mage', { ...p, school: rites[preview].key })
  if (key === 'dialogue' || key === 'street' || key === 'elder') {
    const npc =
      key === 'elder'
        ? elders[elderAt(p)]
        : key === 'dialogue'
        ? speakers[speakerAt(p)]
        : streetPeople[passer]
    state.view.portrait.show($('#speaker'), npc.kind)
  }
  if (key === 'settings') {
    $('#volume').oninput = (e) => volume(+e.target.value)
    $('#quality').onchange = (e) => {
      prefs.quality = +e.target.value
      updateGraphics()
      bridge.save(prefs)
      save('settings', prefs)
    }
    for (const setting of ['resolution', 'shadow']) {
      $('#' + setting).onchange = (e) => {
        prefs[setting] = +e.target.value
        updateGraphics(graphics.quality)
        save('settings', prefs)
      }
    }
    if ($('#adaptive'))
      $('#adaptive').onchange = (e) => {
        prefs.adaptive = e.target.checked
        updateGraphics()
        save('settings', prefs)
      }
  }
  if (key === 'coop') {
    if (invited) $('#code').value = invited
    $('#mageFile').onchange = async (e) => {
      const file = e.target.files[0]
      e.target.value = ''
      if (!file) return
      const key = await restoreMage(file).catch(() => null)
      if (state.panel !== 'coop') return
      if (!key || (invited && key.code !== invited))
        return put('.notice', 'Choose a Dark Dance mage file for this world.')
      if (realms()[key.code] && realms()[key.code].token !== key.token)
        return put('.notice', 'This browser already remembers another mage here. Use a separate profile.')
      $('#code').value = key.code
      await connect(false, key.token)
    }
    $('#code').onkeydown = (e) => {
      if (e.key === 'Enter') connect(false)
    }
  }
  if (p) refreshPanel()
}
function refreshPanel() {
  const w = state.world
  if (state.panel === 'wagon' && !cartNear(w, self())) return open('')
  if (state.panel === 'arena' && lastDuelKey !== duelKey(w, self())) return repaint()
  if (state.panel === 'trade') exchange.refresh()
  if (state.panel === 'market') market.refresh()
  social.update()
  updateWar(w, self())
  if (state.panel === 'rifts') updateRiftPanel(w, self(), selectedRift)
  if (state.panel === 'hunts') updateJournal(w, self())
  if (state.panel === 'map') {
    drawMap($('#chart'), w, state.me, true, state.view.yaw, townMap)
    const trip = journeyAt(self())
    if (trip) {
      trip.update(w,self(),put)
      put('#mapGoal', self().combat > 0 ? 'Finish combat to resume guided walking.' : 'Gold marks your next stop. Choose a route to walk there.')
      return
    }
    if (townMap >= 0 || buildingAt(self().x) >= 0 || caveAt(self().x) >= 0 || floorAt(self().x)) {
      put(
        '#mapGoal',
        townMap >= 0 && townMap < 2
          ? 'Follow the street to the marked door. Use T to enter.'
          : 'Choose a destination to walk there. Use T to interact.',
      )
      return
    }
    const inside = interiorAt(self().x) >= 0
    put(
      '#mapGoal',
      inside
        ? isFighter(w, self())
          ? 'Gold marks the capture zone'
          : '↓ Entrance  ·  Red marks enemies'
        : w.completed
        ? 'The Warden has fallen. Explore the Vale.'
        : w.seals.every(Boolean)
        ? 'Defeat the Warden at the Black Spire.'
        : 'Break the three seals marked with gold diamonds.',
    )
    if (!inside) {
      const free = atWaystone(self())
      const lock = self().combat > 0 || (!free && !self().scrolls[1])
      put(
        '#travelNote',
        self().combat > 0
          ? 'Travel available after combat'
          : free
          ? 'Free travel from this waystone.'
          : lock
          ? 'No scrolls. Walk to a waystone.'
          : 'Costs 1 Passage scroll · ' + self().scrolls[1] + ' held',
      )
      for (const b of document.querySelectorAll('.route')) b.disabled = lock
    }
  }
  if (state.panel === 'death' && online()) {
    const progress = self().rescue
    put(
      '#reviveNote',
      progress
        ? 'Ally reviving you · ' + Math.round(progress * 40) + '%'
        : 'An ally can revive you here by staying close for 2.5 seconds.',
    )
  }
  if (state.panel === 'party') {
    $('#roster').innerHTML = Object.values(w.players)
      .map((p) =>
        row(
          esc(p.name) + (p.clan ? ' · ' + esc(w.clans[p.clan].name) : ''),
          'Level ' + p.level + ' · ' + Math.ceil(p.hp) + ' HP',
        ),
      )
      .join('')
  }
}
function back() {
  if ($('#deletion[aria-busy="true"]')) return
  if ($('#play').classList.contains('unframed')) return $('#play').classList.remove('unframed')
  if (state.chat) return social.minimize()
  if (['death', 'victory'].includes(state.panel)) return
  if (state.panel) open(backTo)
  else if (state.world) open('pause')
}
function persist() {
  if (!self() || shared()) return
  const ok = online()
    ? save('realms', {
        ...realms(),
        [state.code]: { token, name: self().name, level: self().level, at: Date.now() },
      })
    : save('solo', saveWorld(state.world))
  if (!ok && !saveFailed) {
    saveFailed = true
    toast('Saving unavailable', 'Browser storage is full or disabled.')
  }
}
function deleted(name) {
  if (name?.toLowerCase() === read('accountName')?.toLowerCase()) {
    try {
      localStorage.removeItem('dd.accountName')
    } catch {}
  }
  if (shared() && name?.toLowerCase() === (state.accountName || self()?.name)?.toLowerCase()) home()
  if (state.panel === 'deleteAccount' || !state.world) open('deleted')
  else toast('Account deleted', 'Your public characters and account were removed.')
}
function disconnect() {
  social.clear()
  market.reset()
  exchange.reset()
  const ws = socket
  socket = null
  ws?.close()
}
function home(message = '') {
  lastHudWorld = null
  performanceReport.reset()
  const menu = shared() ? 'login' : gate(state.panel) ? state.panel : 'coop'
  const enteredName = $('#accountName')?.value
  if (self()) {
    persist()
    if (!online()) saved = state.world
  }
  disconnect()
  state.world = null
  state.vista = false
  state.code = ''
  token = null
  state.loading = false
  state.view?.clearActors()
  queue = []
  audio.playing(false)
  show('#play', false)
  show('#home', true)
  show('#toast', false)
  show('#loading', false)
  titleLabel()
  open(message ? menu : '')
  if (message && enteredName && $('#accountName')) $('#accountName').value = enteredName
  if (message) put('.notice', message)
}
// Start the public renderer download while the user is entering credentials.
// Never initialise WebGL or read form values in this path. Privacy, deletion
// and data-saver visits incur no speculative work.
let rendererModule
const loadRenderer = () => rendererModule ??= import('./render/view.js')
document.addEventListener('focusin', (event) => {
  if (rendererModule || navigator.connection?.saveData || !event.target.matches('#accountForm input')) return
  loadRenderer().catch(() => { rendererModule = null })
  prepareChart()
})

async function initialize(spawn) {
  if (state.view) return
  state.loading = true
  show('#loading', true)
  try {
    const chartReady = prepareChart()
    const { createView, assets } = await loadRenderer()
    const ready = new Promise((resolve) => {
      assets.onLoad = resolve
    })
    const view = createView($('#realm'), $('#labels'), graphics)
    const programs = view.prepare(spawn)
    await Promise.all([chartReady, ready])
    assets.onLoad = undefined
    view.uploadTerrain()
    await programs
    state.view = view
  } catch (e) {
    console.error(e)
    home()
    open('help')
    put('#heading', 'Could not open the Vale')
    $('#panel .lore').textContent =
      'This game needs a WebGL 2 browser with graphics acceleration. Check your browser settings and reload.'
    throw e
  } finally {
    state.loading = false
    show('#loading', false)
  }
}
async function solo() {
  open('')
  await initialize(saved?.players.me)
  const w = saved ?? createWorld()
  if (!saved) join(w, 'me', prefs.name, mageLook(prefs))
  w.players.me.name = prefs.name
  play(w, 'me', '')
}
function play(w, me, code) {
  state.world = w
  state.riftGoal = null
  state.me = me
  state.code = code
  const identity = shared() ? 'realm.' + me + '.' + state.characterSlot : code ? 'party' : 'solo'
  lessons.start(identity, self())
  frameTime = performance.now()
  checkpoint = frameTime
  open('')
  show('#home', false)
  show('#play', true)
  show('#party', !!code)
  show('#tradeTool', !!code)
  show('#communityTools', shared())
  $('#play').classList.toggle('citizen', shared())
  if (shared()) {
    save('accountName', state.accountName || self().name)
    social.update()
  }
  audio.playing(true)
  state.view.resize()
  vista(read(shared() ? 'realmLandscape' : 'localLandscape') ?? shared(), true)
  state.view.render(w, me, 0.016, [], null, online())
  performanceReport.reset()
  hud()
  if (shared())
    toast(
      'Welcome, ' + self().name,
      matchMedia('(pointer:coarse)').matches
        ? 'Swipe to look around  ·  Pinch to zoom  ·  Tap the map to travel'
        : 'N for rifts and spell marks  ·  M map  ·  C character',
      4300,
    )
  else if (code)
    toast(
      'Party · ' + code,
      state.invite
        ? 'Open the party panel to invite friends or save your mage file.'
        : 'Click the party code to invite friends.',
      4700,
    )
  persist()
}
async function connect(create, importedToken, account) {
  if (socket || state.loading) return
  const pledge = $('#conduct')
  if (!pledge?.checked) {
    pledge?.reportValidity()
    return
  }
  save('conduct', 1)
  saveSettings()
  const code = create || account ? '' : $('#code').value.trim().toUpperCase()
  if (!account && !create && !/^[A-Z]{5}$/.test(code)) {
    put('.notice', 'Enter the five-letter party code.')
    return
  }
  await initialize()
  put('.notice', 'Contacting the Vale…')
  const url = new URL('party', location.href)
  url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
  if (account) url.searchParams.set('stream', '2')
  const ws = (socket = new WebSocket(url))
  const deadline = setTimeout(() => {
    if (socket === ws && !state.code) home('No reply from the server. Try again.')
  }, 8000)
  ws.onopen = () => {
    if (socket !== ws) return
    ws.send(
      JSON.stringify(
        account
          ? { ...account, ...mageLook(prefs), stream: 2, packed: 1 }
          : {
              type: 'join',
              conduct: true,
              name: prefs.onlineName || prefs.name,
              ...mageLook(prefs),
              code,
              token: code ? importedToken || realms()[code]?.token : undefined,
              hostKey: create ? hostKey : undefined,
              invite: code && code === invited ? inviteKey : undefined,
            },
      ),
    )
    if (account) {
      account.password = ''
      ws.onopen = null
    }
  }
  ws.onmessage = (e) => {
    if (socket !== ws) return
    const m = JSON.parse(e.data)
    if (m.type === 'market') return market.receive(m)
    if (m.type === 'accountDeleted') return deleted(state.accountName || self()?.name)
    if (m.type === 'reported') {
      if (state.panel === 'reportPlayer') back()
      return toast(m.message)
    }
    if (m.type === 'forget' && m.id === reportedPlayer?.id) back()
    const status = $('#safetyStatus')
    if (
      status &&
      (m.type === 'socialError' || (m.type === 'friends' && state.panel === 'privacy' && m.message))
    ) {
      status.textContent = m.message
      status.closest('form').querySelector('[type=submit]').disabled = false
      if (m.type === 'socialError') {
        deletionPending($('#panel'), false)
        return
      }
    }
    if (['friends', 'chat', 'socialError', 'forget'].includes(m.type)) return social.receive(m)
    if (m.type === 'trade') return exchange.receive(m)
    if (m.type === 'error') return home(m.message)
    if (m.type === 'notice') {
      if (state.panel === 'clans') put('.notice', m.message)
      else toast(m.message)
    }
    if (m.type === 'characters') {
      state.accountName = m.accountName
      clearTimeout(deadline)
      return mountRoster($('#panel'), m, data => ws.send(JSON.stringify(data)))
    }
    if (m.type === 'welcome') {
      state.accountName = m.accountName
      state.characterSlot = m.characterSlot ?? 0
      clearTimeout(deadline)
      token = m.token
      state.invite = m.invite
      state.publicOrigin = m.publicOrigin
      transmit = controlChannel()
      state.capacity = m.capacity || 4
      play(m.world, m.id, m.code)
    }
    if (m.type === 'state') {
      const prev = self(),
        before = state.world
      decodeEffects(m)
      m.world = readState(before, m, state.me)
      state.world = m.world
      const now = self()
      if (isFighter(m.world, now) && !isFighter(before, prev)) open('')
      if (
        state.panel === 'schools' &&
        (prev.level !== now.level ||
          prev.school !== now.school ||
          String(prev.branches) !== String(now.branches) ||
          !!prev.combat !== !!now.combat ||
          !!prev.echo !== !!now.echo)
      )
        repaint()
      if (state.panel === 'wagon' && prev.gold !== now.gold) repaint()
      if (state.panel === 'elder' && elderAt(prev) !== elderAt(now)) open('')
      if (
        ['map', 'elder', 'pilgrims'].includes(state.panel) &&
        (now.pilgrimage.some(
          (q, i) => q.phase !== prev.pilgrimage[i].phase || q.mask !== prev.pilgrimage[i].mask,
        ) ||
          m.world.caveReturn.join() !== before.caveReturn.join())
      )
        repaint()
      if (
        ['ascent', 'hero'].includes(state.panel) &&
        (prev.xp !== now.xp || prev.level !== now.level || prev.mastery.join() !== now.mastery.join())
      )
        repaint()
      if (chartChanged(state.panel,before,prev,m.world,now)) repaint()
      if (state.panel === 'dialogue' && speakerAt(now) !== speakerAt(prev)) open('')
      if (['stories', 'dialogue', 'map'].includes(state.panel) && prev.stories.join() !== now.stories.join())
        repaint()
      if (state.panel === 'map' && townMap >= 0 && Boolean(prev.combat) !== Boolean(now.combat)) repaint()
      if (
        state.panel === 'quests' &&
        (prev.quests.join() !== now.quests.join() || villagerAt(now) !== villagerAt(prev))
      )
        repaint()
      if (!document.hidden) queue.push(...m.events)
      if (
        state.panel === 'book' &&
        (prev.hues.join() !== now.hues.join() ||
          prev.runes.join() !== now.runes.join() ||
          prev.styles.join() !== now.styles.join() ||
          prev.level !== now.level)
      )
        repaint()
      if (
        ['shop', 'forge', 'scrollShop'].includes(state.panel) &&
        (prev.gold !== now.gold || prev.potions !== now.potions || trader(now) < 0)
      )
        repaint()
      if (
        state.panel === 'clans' &&
        (before.clanRoster !== m.world.clanRoster ||
          before.war?.id !== m.world.war?.id ||
          before.war?.phase !== m.world.war?.phase ||
          JSON.stringify(before.clans) !== JSON.stringify(m.world.clans) ||
          JSON.stringify(before.crowns) !== JSON.stringify(m.world.crowns) ||
          (floorAt(now.x) && JSON.stringify(before.abyss) !== JSON.stringify(m.world.abyss)) ||
          Object.keys(before.players).join() !== Object.keys(m.world.players).join())
      )
        repaint()
      if (
        state.panel === 'map' &&
        (interiorAt(now.x) !== interiorAt(prev.x) ||
          JSON.stringify(before.crowns) !== JSON.stringify(m.world.crowns) ||
          before.dungeons.join() !== m.world.dungeons.join())
      )
        repaint()
      if (
        ['hunts', 'scrolls', 'passage'].includes(state.panel) &&
        (prev.scrolls.join() !== now.scrolls.join() ||
          interiorAt(prev.x) !== interiorAt(now.x) ||
          before.cycle !== m.world.cycle ||
          (state.panel === 'passage' && Boolean(prev.combat) !== Boolean(now.combat)))
      )
        repaint()
      if (
        state.panel === 'rifts' &&
        (prev.riftMarks !== now.riftMarks ||
          prev.attunement !== now.attunement ||
          prev.level !== now.level ||
          before.rifts[selectedRift]?.ascended !== m.world.rifts[selectedRift]?.ascended)
      )
        repaint()
      if (state.panel === 'hero' && (now.points !== oldPoints || likeness(prev) !== likeness(now)))
        open('hero')
      if (state.panel === 'gear' && (prev.weapon !== now.weapon || prev.armor !== now.armor)) open('gear')
    }
  }
  ws.onclose = () => {
    clearTimeout(deadline)
    if (socket === ws)
      home(
        account
          ? 'Connection lost. Sign back in to resume.'
          : 'Party disconnected. Create a party or rejoin with its code.',
      )
  }
}
function repaint() {
  const panel = $('#panel'),
    scroll = panel.scrollTop
  const name = $('#clanName')?.value,
    color = $('#clanColor')?.value
  open(state.panel, backTo)
  if ($('#clanName') && name != null) {
    $('#clanName').value = name
    $('#clanColor').value = color
  }
  panel.scrollTop = scroll
}
function startWalk(goal) {
  const p = self()
  if (Math.hypot(p.x - goal.x, p.z - goal.z) <= goal.range)
    return toast(goal.name, 'You are here · Use T to interact')
  state.guide = walkGuide(p, goal, goal.range, goal.name)
  if (!state.guide) toast('No clear path', 'Move to the street and try again.')
}
function toRift(i) {
  const p = self(),
    route = approach(p, i)
  if (!route.goal || p.combat > 0) return
  open('')
  state.riftGoal = i
  if (route.via != null) {
    act('travel:' + route.via)
    state.departure = { ...route.goal, via: route.via, until: performance.now() + 8000 }
  } else startWalk(route.goal)
}
function guide(id) {
  const p = self(),
    goal =
      id === 'vigil'
        ? threatened(state.world)
        : id === 'wagon'
        ? roadTarget(state.world)
        : id.startsWith('river')
        ? riverGoal(p, id.slice(5))
        : id.startsWith('abyss')
        ? floorDestination(p, id.slice(5))
        : id.startsWith('vault')
        ? vaultDestination(state.world, p, id.slice(5))
        : voyageTarget(p,id) ?? destination(p, id)
  open('')
  if (!goal) return toast('Return outside', 'Leave through the south entrance, then open the city map.')
  if (p.combat > 0) return toast('Finish fighting before using a guide.')
  if (Number.isInteger(goal.town) && !nearTown(p, goal.town)) {
    if (!atWaystone(p)) {
      const from = 1 - goal.town
      if (!nearTown(p, from))
        return toast('Find a waystone', 'Travel to ' + VILLAGES[goal.town].name + ' first.')
      startWalk(destination(p, 'market' + from))
      if (state.guide) state.guide.transfer = id
      return
    }
    // Wait for the authoritative travel event before walking, including in
    // multiplayer where the renderer may still be showing the old location.
    act('travel:' + (goal.town + 1))
    state.departure = { ...goal, until: performance.now() + 8000 }
  } else startWalk(goal)
}
function act(action) {
  const tuning = state.panel === 'resonance' && (action === 'bell:17' || action === 'bell:18')
  const turning = state.panel === 'orrery' && (action === 'dial:21' || action === 'dial:22')
  const weaving = state.panel === 'spindle' && /^line:(28|29|30)$/.test(action)
  const weighing = state.panel === 'astrolabe' && /^cog:2[4-6]$/.test(action)
  if (weighing) audio.event({type: 'pitch', high: action === 'cog:26'})
  if (weaving) audio.event({type: 'pitch', high: action !== 'line:28'})
  if (tuning) audio.event({ type: 'pitch', high: action === 'bell:18' })
  if (online()) {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'input', action }))
  } else {
    const events = step(state.world, { me: { action } }, 1 / 120)
    if (
      [
        'hero',
        'ascent',
        'schools',
        'rifts',
        'wagon',
        'elder',
        'pilgrims',
        'gear',
        'book',
        'shop',
        'forge',
        'scrollShop',
        'quests',
        'dialogue',
        'stories',
      ].includes(state.panel) ||
      action.startsWith('rest:')
    )
      repaint()
    // Solo menus pause the frame loop. Give shop feedback immediately.
    if ($('.receipt')) {
      for (const event of events) {
        if (['purchase', 'upgrade', 'notice'].includes(event.type)) feedback(event, events)
        else if (event.type !== 'loot') queue.push(event)
      }
    } else queue.push(...events)
    persist()
    if (tuning || turning || weaving || weighing) repaint()
  }
  if (
    ['revive', 'restart', 'continue', 'exit'].includes(action) ||
    (expeditionCommand(action) && !tuning && !turning && !weaving && !weighing) || /^(abyss|bind|rift|travel|enter|scroll|door|grotto|hidden):/.test(action)
  )
    open('')
}
document.addEventListener('click', async (e) => {
  const id = e.target.closest('[data-do]')?.dataset.do
  if (!id || state.loading) return
  audio.start()
  audio.ui()
  if (id === 'jump') return control.jump()
  if (id === 'beginSteps' || id === 'resumeSteps' || id === 'skipSteps') {
    if (id === 'beginSteps') lessons.begin(self())
    if (id === 'skipSteps') lessons.skip()
    return open('')
  }
  if (id.startsWith('duel:')) {
    open('')
    return act(id)
  }
  if (id.startsWith('riftTab:')) {
    selectedRift = Number(id.split(':')[1])
    return open('rifts', backTo)
  }
  if (id === 'resumeRift') return open('')
  if (id.startsWith('toRift:')) return toRift(Number(id.split(':')[1]))
  if (id === 'rifts') return open('rifts', state.panel)
  if (id.startsWith('atlas:')) {
    townMap = Number(id.split(':')[1])
    return repaint()
  }
  if (id.startsWith('guide:')) return guide(id.slice(6))
  if (id === 'ask') {
    more = true
    return repaint()
  }
  if (id === 'north') return state.view.center()
  if (id === 'enter') return solo()
  if (id === 'back' || id === 'done') return back()
  if (id === 'switchMage') {
    home()
    return open('login')
  }
  if (id === 'home') return home()
  if (id === 'backupKey') return backupMage(state.code, token)
  if (id === 'restoreKey') return $('#mageFile').click()
  if (id === 'copy') {
    const link = $('#invite')
    link.select()
    try {
      if (navigator.clipboard) await navigator.clipboard.writeText(link.value)
      else if (!document.execCommand('copy')) throw new Error('Manual copy needed')
      put('[data-do="copy"]', 'Copied')
    } catch {
      put('[data-do="copy"]', 'Selected')
    }
    return
  }
  if (id === 'sound') return volume(prefs.volume ? 0 : 0.45)
  if (id === 'privacy' || id === 'deleteAccount') return open(id, state.panel)
  if (id === 'nativeSettings') {
    if (!bridge.settings()) toast('Device settings unavailable', 'Try again when the game finishes loading.')
    return
  }
  if (id === 'full') {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      $('[data-do=full]').title = 'Fullscreen unavailable in this browser'
    }
    return
  }
  if (id === 'join' || id === 'create') return connect(id === 'create')
  if (id.startsWith('resume:')) {
    $('#code').value = id.split(':')[1]
    return connect(false)
  }
  if (id.startsWith('see:')) {
    preview = Number(id.slice(4))
    return repaint()
  }
  if (id === 'ultimate') return act(id)
  if (id === 'schools' || id === 'appearance') return open(id, state.panel)
  if (id.startsWith('select:')) {
    selected = Number(id.split(':')[1])
    return repaint()
  }
  if (id === 'interact') {
    if (state.guide || state.departure) {
      state.riftGoal = null
      control.reset()
      return
    }
    if (self().duel || inArena(self())) return open('arena')
    const target = interaction(self(), state.world)?.[0]
    if (!target) return
    return ['map', ...books, 'rifts', 'wagon', 'shop', 'clans', 'quests', 'dialogue', 'street', 'elder', 'pilgrims'].includes(
      target,
    )
      ? open(target)
      : act(target)
  }
  if (id === 'leaveClan') {
    $('#panel [data-do="leaveClan"]').dataset.do = 'confirmLeave'
    put('[data-do="confirmLeave"]', 'Confirm leave')
    return
  }
  if (id === 'confirmLeave' || id === 'found' || id.startsWith('joinClan:')) {
    const packet =
      id === 'found'
        ? { action: 'create', name: $('#clanName').value, color: $('#clanColor').value }
        : id === 'confirmLeave'
        ? { action: 'leave' }
        : { action: 'join', id: id.split(':')[1] }
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'clan', ...packet }))
    return
  }
  if (['forge', 'shop', 'scrollShop'].includes(id)) return open(id)
  if (id.includes(':') || ['revive', 'restart', 'continue', 'exit', 'claim'].includes(id)) return act(id)
  open(id, ['pause', 'party', 'scrolls', 'hunts', 'map'].includes(state.panel) ? state.panel : '')
})
$('#veil').addEventListener('click', (e) => {
  if (e.target === $('#veil')) back()
})
window.addEventListener('pagehide', persist)
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state.world) {
    performanceReport.sample(0, false)
    persist()
    governor.sample(0)
    if (!online() && !state.panel) open('pause')
    control.reset()
  }
})
let transmit = controlChannel()
setInterval(() => {
  if (online() && socket?.readyState === WebSocket.OPEN && socket.bufferedAmount < 64000) {
    const input = control.input()
    if (transmit(input, performance.now())) socket.send(JSON.stringify({ type: 'input', ...input }))
  }
}, 1000 / 30)

function feedback(e, events) {
  // The Hunt journal is still live. Keep distant hunt banners and sounds
  // out of dungeon rooms where they mask the next attack or station cue.
  if ((e.type === 'hunt' || e.type === 'hunted') && expeditionAt(self().x)?.zone > 0) return
  const mine = e.id === state.me
  if (mine && e.type === 'cast') lessons.cast()
  const close = Math.hypot(e.x - self().x, e.z - self().z) < 23
  if (mine && e.type === 'travel' && (buildingAt(e.x) >= 0 || buildingAt(e.fromX) >= 0))
    audio.event({ type: 'door', room: buildingAt(e.x) })
  else if (['weave', 'riftReward'].includes(e.type)) {
    if (mine) audio.event(e)
  } else if (close || ['win', 'seal', 'hunt', 'hunted'].includes(e.type)) audio.event(e)
  if (e.type === 'rift' && close && ['start', 'reset'].includes(e.stage)) {
    if (e.stage === 'start') state.riftGoal = e.rift
    toast(e.name, e.message, 2200)
  }
  if (mine && e.type === 'riftReward') {
    state.riftGoal = null
    const detail = '+' + e.gold + ' gold' + (e.xp ? ' · +' + e.xp + ' XP' : '')
    const mark = weaves[e.rift]
    const tutorial =
      self().attunement === e.rift
        ? SPELLS[mark.primer].name + ' → ' + SPELLS[mark.finisher].name + ' within ' + WEAVE_WINDOW + 's'
        : 'Equip in Rifts'
    toast(
      e.first ? mark.name + ' unlocked' : e.name + ' sealed',
      detail + (e.first ? ' · ' + tutorial : ''),
      5800,
    )
  }
  if (mine && $('.receipt') && ['purchase', 'upgrade', 'notice'].includes(e.type)) {
    put('.receipt', e.message || e.name + ' · −' + e.value + ' gold')
    return
  }
  if (mine && e.type === 'notice') {
    if (state.panel === 'clans') put('.notice', e.message)
    else toast(e.message)
  }
  // The boss bar and live phase prompt already announce this fight. Keep
  // the centre of the arena clear for the opening wind-up on short screens.
  if (mine && e.type === 'quest' && !state.world.enemies.some(b => (b.northBoss || b.selkaBoss || b.dhoramBoss || b.lethraBoss || b.avaraBoss || b.mirethBoss || b.othrysBoss) && b.name === e.name))
    toast(e.name, e.message)
  if (e.type === 'war') {
    if (state.panel === 'clans') put('.notice', e.message)
    if (!['siege', 'challenge'].includes(e.stage))
      toast(
        e.stage === 'victory' ? 'Siege won by ' + state.world.clans[e.winner]?.name : 'Clan war',
        e.message,
        3500,
      )
  }
  if (e.type === 'vigil') toast(e.name, e.message, 5200)
  if (e.type === 'hunt') toast(e.name + ' has risen', hunts[e.hunt].place + ' · Open World Hunts [H]', 4400)
  if (e.type === 'hunted') toast(e.name + ' defeated', 'Returns at the next scheduled hunt.', 3500)
  if (mine && e.type === 'travel') {
    state.guide = null
    if (buildingAt(self().x) >= 0 || caveAt(self().x) >= 0 || fallAt(self()) >= 0 || journeyAt(self()) || floorAt(self().x)) state.view.center()
    else if (buildingAt(e.fromX) >= 0 && state.vista) {
      state.view.center()
      state.view.orbit(Math.PI - self().yaw, 0)
    }
    if (state.departure) {
      const goal = state.departure
      state.departure = null
      if (
        goal.via != null ? Math.hypot(self().x - goal.x, self().z - goal.z) < 45 : nearTown(self(), goal.town)
      )
        startWalk(goal)
    }
    clearTimeout(noticeTimer)
    show('#toast', false)
    if (e.scroll != null)
      toast(e.name, scrolls[e.scroll].name + ' · ' + self().scrolls[e.scroll] + ' left', 1600)
  }
  if (e.type === 'claim') toast(e.name, 'Claimed by ' + state.world.crowns[e.castle]?.name)
  if (mine && e.type === 'dungeon') toast(e.name + ' cleared', 'Legendary equipment earned · I', 4600)
  if (mine && e.type === 'wing') toast(e.name + ' defeated', e.blessing + ' · +' + e.gold + ' gold', 4200)
  if (e.type === 'spire') toast('The Warden has fallen', 'The three seals return in three minutes.', 4300)
  if (e.type === 'reborn') toast(e.name, 'The dead rise again.')
  if (mine && e.type === 'level')
    toast(
      'Level ' + e.value,
      e.value === 10
        ? 'Schools of Magic unlocked · Choose a school [Y]'
        : e.value === 14 || e.value === 20
        ? 'Choose a new school gift [Y] · Spend talent points [C]'
        : e.value === 2
        ? 'Tempest unlocked · Spend your first talent point [C]'
        : milestones.some((m) => m.level === e.value)
        ? 'New mastery · Press C and open your rank'
        : 'New talent point available [C]',
    )
  if (
    mine &&
    e.type === 'loot' &&
    !events.some(
      (o) => o.type === 'seal' || o.type === 'level' || o.type === 'purchase' || o.type === 'dungeon',
    )
  )
    toast(
      e.name,
      e.slot === 'potion'
        ? 'Added to your belt'
        : e.slot === 'scroll'
        ? 'Added to travel scrolls [B]'
        : 'Added to your equipment [I]',
      1900,
    )
  if (mine && e.type === 'hit') $('#hurt').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380 })
  if (e.type === 'seal') {
    const reward = events.find((o) => o.type === 'loot' && o.id === state.me && o.slot !== 'potion')
    const next = state.world.seals.every(Boolean)
      ? 'Face the Warden at the Black Spire.'
      : 'A seal has been broken.'
    toast(SITES[e.site].name + ' freed', (reward ? reward.name + ' · ' : '') + next, 4000)
  }
  if (e.type === 'summon' && close && e.abyss != null && e.act)
    toast(floors[e.abyss].act[e.act], e.act === 2 ? 'Dodge the second wave' : 'Watch the widening volley', 1550)
  if (e.type === 'summon' && close && e.abyss == null)
    toast(
      (state.world.enemies.find((a) => a.id === e.id)?.name || 'The lord') + ' calls the dead',
      'Reinforcements approach from both sides.',
      2200,
    )
  if (
    e.type === 'death' &&
    e.kind === 'mage' &&
    !mine &&
    online() &&
    !isFighter(state.world, state.world.players[e.id])
  )
    toast(
      (state.world.players[e.id]?.name || 'An ally') + ' fell',
      'Stand near them for 2.5 seconds to revive.',
    )
  if (e.type === 'revive' && e.ally) toast((state.world.players[e.id]?.name || 'An ally') + ' rose again')
  if (e.type === 'restart') {
    open('')
    toast('Journey ' + (state.world.cycle + 1), 'The Vale grows darker.')
  }
}
let mapAt = 0
function hud() {
  const w = state.world,
    p = self(),
    me = state.me
  const cap = (x) => Math.ceil(x)
  const threshold = xpFor(p.level)
  const leap = $('#leap')
  const lock = Math.max(0, (p.jumpReady || 0) - w.time)
  if (lock || leap.dataset.cool) {
    leap.dataset.cool = lock ? '1' : ''
    leap.style.setProperty('--delay', 100 * lock / jumpDelay + '%')
  }
  put('#level', p.level)
  put('#coins', p.gold + ' gold')
  put('#heroName', p.name)
  const portrait = $('#hero .portrait .tile')
  const icon = likeness(p)
  if (portrait.dataset.appearance !== icon) portrait.dataset.appearance = icon
  put('#xpText', p.level === MAX_LEVEL ? 'Max level' : p.xp + ' / ' + threshold + ' XP')
  $('#xp').style.width = (p.level === MAX_LEVEL ? 100 : (p.xp / threshold) * 100) + '%'
  show('#credit', p.points > 0 || masteryAvailable(p))
  put('#credit', p.points || '✦')
  put('#hp', cap(p.hp) + '/' + p.maxHp)
  put('#mp', cap(p.mp) + '/' + p.maxMp)
  $('#health').style.clipPath = 'inset(' + (100 - (100 * p.hp) / p.maxHp) + '% 0 0)'
  $('#mana').style.clipPath = 'inset(' + (100 - (100 * p.mp) / p.maxMp) + '% 0 0)'
  put('.count', p.potions)
  if (online())
    put(
      '#party',
      shared()
        ? (w.online ?? Object.keys(w.players).length) + ' online'
        : state.code + '  ·  ' + Object.keys(w.players).length + '/' + state.capacity,
    )
  for (const [i, el] of actions.entries()) {
    const s = i === 5 ? allSkills[i] : spellFor(p, i),
      cd = i === 5 ? p.potionCd : p.cd[i]
    el.style.setProperty('--ink', hueColors[s.hue] || 'transparent')
    const lock = p.level < s.level
    const em = el.querySelector('em')
    el.classList.toggle('locked', lock || s.cost > p.mp || (i === 5 && !p.potions))
    em.style.background = cd ? 'conic-gradient(#020716c9 ' + (cd / s.cd) * 100 + '%,transparent 0)' : ''
    const label = lock ? 'Lv. ' + s.level : cd > 0.1 && i !== 0 ? cap(cd) : ''
    if (em.textContent !== String(label)) em.textContent = label
  }
  const dist = (s) => Math.hypot(p.x - s.x, p.z - s.z)
  const here = SITES.find((s) => dist(s) < 11)
  if (p.combat > 0 || p.hurt > 0 || p.hp <= 0 || isFighter(w, p)) $('#play').classList.remove('unframed')
  const room = interiorAt(p.x)
  ultimateButton($('#ultimate'), p, isFighter(w, p))
  const nearby = ROOMS[room] || [...VILLAGES, ...INTERIORS].find((s) => dist(s) < 11)
  const rival = p.duel?.phase === 'fight' && w.players[p.duel.peer]
  const boss = rival || w.enemies.find((e) => e.kind === 'warden' && dist(e) < (e.sunBoss || e.northBoss || e.selkaBoss || e.dhoramBoss || e.lethraBoss || e.avaraBoss || e.mirethBoss || e.othrysBoss ? 32 : e.vessa ? 25 : 18))
  $('#play').classList.toggle('lordRevealed', boss?.intro > 0.63 && boss.act === 0 && p.hp > 0 && p.z < -117)
  const ring = nearRift(p)
  const encounter = w.rifts[ring]
  const fightingRift = activeRift(encounter) && p.level >= riftLevel(ring, encounter)
  const foesLeft = fightingRift && w.enemies.filter((e) => e.rift === ring && e.hp > 0).length
  const duel = duelObjective(w, p)
  const lesson = !duel && !fightingRift && !boss && !isFighter(w,p) && lessons.goal(p)
  const extra = duel || lesson || (fightingRift
    ? [
        rifts[ring].name,
        encounter.phase === 'opening'
          ? 'Stay in the circle'
          : encounter.wave === 3
          ? 'Defeat ' + rifts[ring].boss
          : foesLeft === 1
          ? '1 enemy left'
          : foesLeft + ' enemies left',
      ]
    : objective(w, p))
  $('#quest').dataset.do = duel ? 'arena' : lesson ? 'tutorial' : fightingRift
    ? 'rifts'
    : buildingAt(p.x) >= 0 || caveAt(p.x) >= 0 || fallAt(p) >= 0
    ? 'map'
    : activeStory(p) && room < 0
    ? 'stories'
    : isFighter(w, p)
    ? 'clans'
    : room < 0 && !boss && (activeQuest(p) || extra?.[0] === 'Village Quests')
    ? 'quests'
    : 'map'
  const zone =
    journeyAt(p)?.region(p) ??
    rifts[ring]?.name ??
    hunts.find((h) => dist(h) < 13)?.place ??
    FALLS[fallAt(p)]?.name ??
    nearby?.name ??
    districtAt(p.x, p.z) ??
    here?.name ??
    (regionAt(p.x, p.z) || null) ??
    (Math.hypot(p.x, p.z) < 6
      ? 'Sanctuary'
      : Math.abs(p.x - river(p.z)) < 4
      ? 'The Silver Run'
      : p.z > 15
      ? 'The Ashwoods'
      : p.x < 0
      ? 'Thornwood'
      : 'The Marches')
  show('#boss', !!boss)
  show('#bossLevel', !!boss)
  if (boss) put('#bossLevel', 'Lv. ' + boss.level)
  if (boss) $('#bossHp').style.width = (boss.hp / boss.maxHp) * 100 + '%'
  put('#zone', boss?.name || zone)
  const seals = w.seals.filter(Boolean).length
  put(
    '#questTitle',
    boss?.hunt != null ? 'World Hunt' : extra?.[0] ?? (seals === 3 ? 'The Black Spire' : 'The Three Seals'),
  )
  const index = SITES.indexOf(here)
  const guardians = w.enemies.filter((e) => e.site === index).length
  put(
    '#goal',
    boss?.hunt != null
      ? 'Slay ' + boss.name
      : extra?.[1] ??
          (seals === 3
            ? 'Slay the Warden'
            : index >= 0 && index < 3 && guardians
            ? guardians + ' guardians left'
            : 'Break the seals  ·  ' + seals + ' / 3'),
  )
  const first = !p.kills && w.time < 18 && Math.hypot(p.x, p.z) < 5
  const drop = w.drops.find((d) => d.owner === me && dist(d) < 3.5)
  const edge = room < 0 && Math.max(Math.abs(p.x), Math.abs(p.z)) > LIMIT - 1
  if (state.departure && performance.now() > state.departure.until) state.departure = null
  const guide = state.guide || state.departure
  const interact = guide ? ['stop', 'Stop walking · ' + guide.name] : p.duel || inArena(p) ? ['arena', p.duel?.phase === 'received' ? 'Review challenge' : p.duel ? 'Duel options' : 'Duels & return'] : interaction(p, w)
  $('#interact').classList.toggle('walking', !!guide)
  show('#interact', !!interact)
  if (interact) put('#interact span', interact[1])
  const usingPad = document.body.classList.contains('usingPad')
  const tip = drop
    ? drop.slot === 'potion' && p.potions === 5
      ? 'Potion belt full'
      : drop.slot === 'scroll' && p.scrolls[drop.tier] >= SCROLL_CAP
      ? 'Scroll stack full'
      : (usingPad ? 'A' : 'R') + '   ·   Collect ' + drop.name
    : edge
    ? 'The mist blocks your way'
    : first
    ? usingPad
      ? 'Left stick   Move    ·    Hold RT   Auto-cast    ·    ↑   Map'
      : 'WASD   Move     ·     Hold 1   Auto-cast     ·     M   Map'
    : ''
  put('#hint', tip)
  show('#hint', !interact && !!tip && $('#tip').hidden)
  if (performance.now() - mapAt > 75) {
    const f = FALLS[fallAt(p)]
    const wash =
      room < 0 ? 0.22 * Math.max(0, 1 - Math.abs(p.x - river(p.z)) / 9) : caveAt(p.x) >= 0 ? 0.12 : 0
    const air = climate(w, p)
    if (room < 0 && air.kind === 'storm' && air.strike > 1 && air.strike < 2.2 && w.time - lastStroke > 5) {
      lastStroke = w.time
      audio.event({ type: 'thunder' })
    }
    const rain =
      room < 0 && ['rain', 'storm'].includes(air.kind)
        ? air.intensity * (air.kind === 'storm' ? 0.5 : 0.31)
        : 0
    audio.rifts(w, p, state.view.yaw)
    riftHud(w, p, state.riftGoal, actions, state.view.yaw)
    audio.water(Math.max(rain, f ? Math.max(wash, 1 - Math.hypot(p.x - f.x + 6, p.z - f.z + 13) / 23) : wash))
    const time = dial(w)
    put(
      '#timeLabel',
      room < 0 && air.kind !== 'clear' ? time.clock.label + ' · ' + skyNames[air.kind] : time.label,
    )
    put('#huntCount', time.count)
    show('#huntCount', !!time.count)
    const compass = ((state.view.yaw * 180) / Math.PI + 360) % 360
    const bearing = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(compass / 45) % 8]
    const elevation = state.view.elevation
    show('#bearing', !boss && (state.vista || Math.abs(state.view.yaw) > 0.001 || elevation > 0))
    const rise = elevation > 0 ? '  ↑' + elevation + '°' : ''
    put('#bearing', bearing + '  ·  ' + String(Math.round(compass) % 360).padStart(3, '0') + '°' + rise)
    drawMap($('#mini'), w, me, false, state.view.yaw)
    mapAt = performance.now()
    refreshPanel()
  }
  if (w.won && state.panel !== 'victory') open('victory')
  else if (!w.won && p.hp <= 0 && !isFighter(w, p) && state.panel !== 'death') open('death')
  else if (p.hp > 0 && !w.won && ['death', 'victory'].includes(state.panel)) open('')
}
function frame(now) {
  requestAnimationFrame(frame)
  const elapsed = (now - frameTime) * 0.001
  const dt = Math.max(0.001, Math.min(0.1, elapsed))
  frameTime = now
  if (document.hidden) return
  control.pollPad(dt)
  if (!state.world) return
  performanceReport.sample(now, !state.panel)
  if (prefs.adaptive && !state.panel) {
    const next = governor.sample(elapsed)
    if (next !== undefined) updateGraphics(next)
  }
  if (now - checkpoint > 2500) {
    persist()
    checkpoint = now
  }
  if (['schools', 'appearance', ...books, 'dialogue', 'street', 'elder'].includes(state.panel) ||
    (state.panel === 'codex' && !$('#panel .studyActor')?.hidden) ||
    (state.panel === 'horizon' && $('#panel .farBoss')))
    state.view.portrait.update(now)
  if (!online() && state.panel) return
  // A cross-city route follows the road back to the local waystone.
  // Never spend a scroll, skip combat or send a travel action from afar.
  if (state.guide?.transfer && self().hp > 0 && self().combat <= 0 && atWaystone(self()))
    guide(state.guide.transfer)
  control.update(dt)
  if (!online()) queue.push(...step(state.world, { me: control.input() }, dt))
  const events = queue.splice(0)
  if (!state.panel && !state.chat) bridge.feedback(events, state.me, now)
  for (const e of events) feedback(e, events)
  state.view.render(state.world, state.me, dt, events, control.hover, online())
  // Overlay data changes with the simulation. Avoid repeating DOM work
  // on every display refresh between packets, especially on ProMotion.
  if (!online() || state.world !== lastHudWorld || events.length || now - hudAt >= 50) {
    hud()
    lastHudWorld = state.world
    hudAt = now
  }
}
let lastHudWorld, hudAt = 0
requestAnimationFrame(frame)
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./vale-worker.js', { scope: './' }).catch(() => {})
}
const route = new URLSearchParams(location.search)
if (route.get('delete') === '1') open('deleteAccount', 'realmGate')
else if (route.get('privacy') === '1') open('privacy', 'realmGate')
else if (invited || hostKey || route.get('online') === '1') open('coop')
else if (route.get('menu') !== '1') open('realmGate')
