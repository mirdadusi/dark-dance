import { languageSelect, localizeShell } from './client/language.js'
import { t as tr, message as systemText, label as localLabel, language, plural, renderNotice } from './i18n/index.js'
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
import './client/grimoire.css'
import { academy, schoolChanged, schoolLink, studyContent, ultimateButton } from './client/grimoire.js'
import { riteOf, rites, trainingAction } from './core/disciplines.js'
import { climate, skyNames, weatherAmount } from './world/climate.js'
import { controlChannel } from './net/control-channel.js'
import { decodeEffects } from './net/packed.js'
import { readState } from './net/stream.js'
import { motionPrediction, castPreview } from './client/prediction.js'
import { reconnect } from './net/reconnect.js'
import { elderTalk, elderJournal, rankSummary, xpLabel, ascentPanel, riverside, riverGoal } from './client/echoes.js'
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
import { planWalk } from './client/walk-planner.js'
import { storyJournal, dialogue } from './client/story-ui.js'
import { activeStory, speakers, speakerAt } from './world/stories.js'
import { passerby, streetPeople } from './world/streets.js'
import './client/styles/base.css'
import './client/gamepad.css'
import { frameReport } from './client/frame-report.js'
import { localProfile } from './client/local-profile.js'
import { diagnosticTiming, snapshot as diagnosticSnapshot } from './client/diagnostic-report.js'
import { diagnosticPanel, mountDiagnostics } from './client/diagnostic-ui.js'
import { adaptiveBuffer, menuClock, weatherQuality } from './render/frame-budget.js'
import { detailControls, detailSummary, graphicsPreferences, mountDetailControls } from './client/graphics-settings.js'
import { adaptiveGraphics, clientBuild, mobileDevice, nativeBridge } from './client/mobile-runtime.js'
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
import { recoveryPanel, mountRecovery } from './client/recovery-ui.js'
import { invited, inviteKey, hostKey, isLocal, publicGame, invitation, backupMage, restoreMage } from './net/online.js'
import { questJournal } from './client/quest-ui.js'
import { activeQuest, villagerAt } from './core/quests.js'
import { createExchange } from './client/exchange.js'
import { isFighter } from './core/siege.js'
import { warPanel, updateWar } from './client/war-ui.js'
import { dial, huntJournal, updateJournal, workshop, scrollCase, passage } from './client/chronicle.js'
import { hunts } from './core/almanac.js'
import { SCROLL_CAP, scrolls } from './core/rewards.js'
import { esc, interaction, objective, equipment, trader, book, refreshBook, atlas, dominion } from './client/expansion.js'
import { districtAt } from './world/plan.js'
import { LIMIT, VILLAGES, INTERIORS, ROOMS, buildingAt, interiorAt, regionAt } from './world/places.js'
import { previewTravel, bindTravelPreview } from './client/travel-preview.js'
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
import './client/touch-layout.css'
import { touchLayout } from './client/touch-layout.js'
import { firstSteps } from './client/first-steps.js'
import { duelObjective, duelPanel, duelKey } from './client/arena-ui.js'
import { inArena } from './world/arena.js'
import { jumpDelay } from './core/leap.js'
import { mountRoster } from './client/roster.js'
import { controls, bindings } from './client/controls.js'
import { menuFocus } from './client/menu-focus.js'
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
let cancelReconnect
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
function decorate(root = document) {
  for (const node of root.querySelectorAll('[data-icon]'))
    node.replaceWith(createElement(icons[node.dataset.icon]))
  for (const el of root.querySelectorAll('[data-tile]')) {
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
localizeShell(document)
const moveFocus = menuFocus($('#panel'), $('#home'), $('#play'))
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
const buffer = adaptiveBuffer()
const performanceReport = frameReport()
const profile = localProfile()
const timing = diagnosticTiming()
const drawingBuffer = $('#realm')
let fromDiagnostics = ''
// The Android shell can span multiple hosted releases. Use only the public
// bundle fingerprint when identifying a web build in a tester's screenshot.
const revision = new URL(import.meta.url).pathname.match(/-([\w-]{8})\.js$/)?.[1]
function recentFrames() {
  const report = performanceReport.read()
  if (!report || !state.world) return ''
  const work = performanceReport.work()
  const { width, height } = $('#realm')
  return `<small id="frameReport">${tr('game.recentPlay')} ` + report.fps + ` ${tr('game.fpsLongestFrame')} ` +
    report.worst + ' ms · ' + width + ' × ' + height + ' px<br>' +
    tr('game.sessionFrames', performanceReport.session()) + '<br>' +
    tr('game.frameTails', performanceReport.tails()) +
    (work ? '<br>' + detailSummary(graphics, work) : '') + '</small>'
}
const graphics = {
  ...graphicsPreferences(prefs), mobile: device.mobile, shadow: prefs.shadow, resolution: prefs.resolution,
  quality: governor.reset(prefs.quality), preset: prefs.quality, adaptive: prefs.adaptive,
}
graphics.bufferQuality = buffer.quality(graphics)
const newMage = () => (prefs.appearance === 'woman' ? 'woman' : 'man')
const state = { panel: '', world: null, me: 'me', code: '', loading: false, view: null }
$('#panel').addEventListener('click', e => {
  if (state.world && state.panel && !state.loading && !document.hidden)
    performanceReport.menuClick(e.timeStamp)
}, true)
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
    name: tr('game.healingPotion'),
    cd: 5,
    description: tr('game.recover55OfYourMaximumHealth'),
    level: 1,
  },
]
const tile = (i) => '<span class="tile" data-tile="' + i + '"></span>'
const cmd = (id, label, style = 'menuBtn') =>
  '<button class="' + style + '" data-do="' + id + '">' + label + '</button>'
const row = (a, b) => '<div class="row"><b>' + a + '</b><span>' + b + '</span></div>'
const lore = (s) => '<p class="lore">' + s + '</p>'
const titleLabel = () => put('#enter', saved ? tr('game.continueJourney') : tr('game.beginJourney'))
function toast(title, desc = '', delay = 2900) {
  clearTimeout(noticeTimer)
  $('#toast').innerHTML = esc(title) + (desc ? '<small>' + esc(desc) + '</small>' : '')
  show('#toast', true)
  noticeTimer = setTimeout(() => show('#toast', false), delay)
}
function updateGraphics(quality) {
  if (quality == null) {
    quality = governor.reset(prefs.quality)
    buffer.reset()
  }
  if (quality !== graphics.quality || graphics.priority !== (prefs.priority ?? 'auto')) buffer.reset()
  Object.assign(graphics, graphicsPreferences(prefs), {
    quality, preset: prefs.quality, adaptive: prefs.adaptive, shadow: prefs.shadow, resolution: prefs.resolution,
  })
  graphics.bufferQuality = buffer.quality(graphics)
  state.view?.resize(state.panel === 'settings')
}
function volume(n, sync = true) {
  prefs.volume = n
  audio.volume(n)
  if (n && sync) audio.start()
  $('#sound').replaceChildren(createElement(n ? Volume2 : VolumeX))
  $('#sound').setAttribute('aria-pressed', String(!!n))
  if ($('#volume')) $('#volume').value = n
  save('settings', prefs)
  if (sync) bridge.save(prefs)
}
const rain = $('.rain')
for (let n = 0; n < 30; n++) {
  const drop = document.createElement('i')
  drop.style.left = Math.random() * 108 + '%'
  drop.style.height = 8 + Math.random() * 18 + 'px'
  drop.style.animationDuration = 1.15 + Math.random() * 1.6 + 's'
  drop.style.animationDelay = -Math.random() * 3 + 's'
  rain.append(drop)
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
    const cost = i === 5 ? tr('game.carried',{count:self().potions}) : tr('game.manaCost',{count:skill.cost})
    $('#tip').innerHTML =
      '<b>' +
      s.name +
      '</b><small>' +
      cost +
      ' &nbsp;·&nbsp; ' +
      skill.cd +
      `${tr('game.sCooldown')}</small>` +
      localLabel(s.description) +
      combo
    show('#tip', true)
  }
  el.onpointerleave = () => show('#tip', false)
  $('#actions').append(el)
  return el
})
decorate()
const touch = device.mobile ? touchLayout({ actions, read, save }) : null
$('#hud').classList.toggle('touchDevice', !!touch)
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
let motion = motionPrediction(), transmit = controlChannel()
const anticipation = castPreview()
const control = controls(state, open, back, spell => {
  const hero = self()
  if (!online() || !hero || hero.hp <= 0 || hero.frozen > 0 || hero.gust || state.world.won) return
  const skill = spellFor(hero, spell)
  if (skill && !hero.cd[spell] && hero.mp >= skill.cost && hero.level >= skill.level)
    anticipation.press(spell, performance.now())
}, () => {
  anticipation.clear()
  sendControls({x:0, z:0, cast:-1})
}, anticipation.cancelUnsent)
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
    (on ? tr('game.overheadView') : tr('game.landscapeView')) + ` ${tr('game.pDragWithTheRightMouse')}`
  if (!initial) {
    save(shared() ? 'realmLandscape' : 'localLandscape', state.vista)
    toast(
      on ? tr('game.landscape') : tr('game.overhead'),
      matchMedia('(pointer:coarse)').matches
        ? tr('game.swipeUpForSkiesPinchTo')
        : tr('game.rightDragUpForSkiesWheel'),
      2600,
    )
  }
}

function settingsBody() {
  return (
    languageSelect() + (state.world ? `<button type="button" class="framed" id="applyLanguage" hidden>${tr('locale.apply')}</button>` : '') +
    `<label>${tr('game.mageName')} <input id="name" maxlength="16" spellcheck="false" value="` +
    esc(online() ? self().name : prefs.name) +
    '" ' +
    (online() ? 'disabled' : '') +
    '></label>' +
    (!self() && !saved ? mageChoice(newMage(), tr('game.soloMage'), lineageOf(prefs).id) : '') +
    `<label>${tr('game.volume')} <input type="range" min="0" max="1" step=".01" id="volume" value="` +
    prefs.volume +
    '"></label>' +
    `<label>${tr('game.graphics')} <select id="quality">` +
    [
      [0.75, tr('game.low')],
      [1, tr('game.balanced')],
      [1.25, tr('game.high')],
      [2, tr('game.ultra')],
    ]
      .map(
        ([n, k]) =>
          '<option value="' + n + '" ' + (n === prefs.quality ? 'selected' : '') + '>' + k + '</option>',
      )
      .join('') +
    '</select></label>' +
    [['resolution', tr('game.sceneResolution'), [[75,'75%'],[100,'100%'],[125,'125%']]],
      ['shadow',tr('game.shadowDetail'),[[-1,tr('game.automatic')],[0,tr('game.off')],[1024,tr('game.medium')],[1536,tr('game.high')],[2048,tr('game.ultra')]]]]
      .map(([id,label,choices]) => '<label>'+label+'<select id="'+id+'">'+choices.map(([value,name]) =>
        '<option value="'+value+'" '+(prefs[id]===value?'selected':'')+'>'+name+'</option>').join('')+'</select></label>').join('') +
    `<small>${tr('game.sceneResolutionScalesTheSelectedPreset')}</small>` +
    `<label>${tr('game.adaptiveResolution')} <input type="checkbox" id="adaptive" ` +
    (prefs.adaptive ? 'checked' : '') +
    `></label><small>${tr('game.reduceRenderingWorkDuringSlowdownsAnd')}</small>` +
    (device.mobile ? `<small class="graphicsNote">${tr('game.lowStartup')}</small>` : '') +
    detailControls(graphics) +
    recentFrames() +
    '<small id="clientBuild">' + tr('game.buildInfo', clientBuild(navigator.userAgent)) +
    (revision ? ' · ' + revision : '') + '</small>' +
    cmd('diagnostics', tr('diagnostic.title'), 'framed') +
    (device.native ? cmd('nativeSettings', tr('game.deviceSettingsHaptics'), 'framed') : '') +
    (touch?.settings() ?? '') +
    control.padSettings() +
    cmd('privacy', tr('game.privacySafety'), 'framed') +
    (device.native ? '' : cmd('full', tr('game.toggleFullscreen'), 'framed')) +
    '<br>' +
    cmd('done', tr('game.done'), 'primary')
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
  if (key) {
    timing.pause()
    profile.pause()
  }
  const focusMenu = moveFocus(state.panel, key, returnTo)
  state.panel = key
  backTo = returnTo
  control.reset()
  show('#tip', false)
  show('#veil', !!key)
  $('#home').classList.toggle('realmFirst', gate(key))
  const panel = $('#panel')
  const entered = $('#accountName')?.value
  panel.replaceChildren()
  if (!key) return
  let heading = '',
    body = '',
    mode = ''
  const p = self(),
    w = state.world
  if (key === 'map') lessons.map()
  if (key === 'tutorial') {
    heading = tr('game.firstSteps')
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
    heading = tr('game.privacySafety')
    mode = 'wide'
    body = privacyPanel(shared() ? social.privacy() : null, device.native)
  }
  if (key === 'recovery' || key === 'issueRecovery') {
    heading = tr('entry.recovery')
    mode = 'wide'
    body = recoveryPanel(entered || read('accountName'), key === 'issueRecovery')
  }
  if (key === 'deleteAccount') {
    heading = tr('game.deleteAccount')
    body = deletePanel(shared() ? state.accountName || self().name : read('accountName'), shared())
  }
  if (key === 'deleted') {
    heading = tr('game.accountDeleted')
    body =
      lore(tr('game.yourPublicCharactersAndAccountHave')) +
      cmd('realmGate', tr('game.returnToTheVale'), 'primary')
  }
  if (key === 'reportPlayer' && reportedPlayer) {
    heading = tr('game.reportPlayer')
    body = reportPanel(reportedPlayer)
  }
  if (key === 'market') {
    heading = tr('game.marketplace')
    mode = 'market'
    body = market.html()
  }
  if (key === 'friends') {
    heading = tr('game.friendsRealm')
    mode = 'company'
    body = social.panel()
  }
  if (key === 'coop') {
    heading = tr('game.privateParty')
    mode = 'onlineHall wide'
    const recent = Object.entries(realms())
      .filter(([code]) => /^[A-Z]{5}$/.test(code))
      .sort((a, b) => b[1].at - a[1].at)
    body =
      '<div class="panorama"></div>' +
      lore(
        inviteKey && invited
          ? `${tr('game.youReInvitedToTheVale')} ` + invited
          : tr('game.aPrivatePartyForUpTo'),
      ) +
      (!invited && !hostKey ? cmd('realmGate', tr('game.joinTheAshenVale'), 'framed') : '') +
      conduct(read('conduct') === 1) +
      (recent.length
        ? `<h3>${tr('game.returnToYourWorlds')}</h3><div class="recent">` +
          recent
            .map(
              ([code, m]) =>
                `<button class="row" data-do="resume:${code}"><b>${code} · ${esc(m.name)}</b><span>${tr('game.level')} ${
                  m.level
                } ${tr('game.resume')}</span></button>`,
            )
            .join('') +
          '</div>'
        : '') +
      `<label>${tr('game.mageName')} <input id="name" value="` +
      esc(prefs.onlineName || prefs.name) +
      '" maxlength="16" spellcheck="false"></label>' +
      mageChoice(newMage(), tr('game.newMage'), lineageOf(prefs).id) +
      (inviteKey && invited && !realms()[invited]
        ? `<small>${tr('game.joiningCreatesANewMageIf')}</small><br>`
        : `<small>${tr('game.eachNewWorldStartsYouAt')}</small><br>`) +
      (inviteKey && invited ? '' : cmd('create', tr('game.createParty'), 'primary')) +
      `<h3>${tr('game.joinAParty')}</h3><div class="joinRow"><input id="code" aria-label="${tr('game.partyCode')}" maxlength="5" autocomplete="off" placeholder="${tr('game.code')}">` +
      cmd('join', tr('game.join'), 'framed') +
      '</div>' +
      '<div class="notice" role="status"></div>' +
      `<div class="restore"><input type="file" id="mageFile" accept=".json" hidden><button class="framed" data-do="restoreKey">${tr('game.restoreMageFile')}</button>` +
      `<small>${tr('game.returningOnANewAddressOr')}</small></div>` +
      (isLocal && !hostKey
        ? `<small>${tr('game.theseWorldsStayOnThisComputer')}</small><a class="onlinePortal" href="${publicGame}?online=1">${tr('game.playOnlineAtInspairedTech')}</a>`
        : '')
  }
  if (key === 'settings') {
    mode = 'devicePrefs'
    heading = tr('game.settings')
    body = settingsBody()
  }
  if (key === 'diagnostics') {
    mode = 'wide'
    heading = tr('diagnostic.title')
    body = diagnosticPanel(device.native)
  }
  if (key === 'help') {
    heading = tr('game.howToPlay')
    body =
      lore(
        tr('game.theWardenBindsTheDeadTo'),
      ) +
      `<p><small>${tr('game.useTheSameAshenValeSign')}</small></p>` +
      row('W A S D', tr('game.moveRelativeToCamera')) +
      row(tr('game.controller'), tr('game.openSettingsForGamepadControls')) +
      row('P', tr('game.landscapeOverhead')) +
      row(tr('game.rightDragOrShiftDrag'), tr('game.rotateOrDragUpToSee')) +
      row(tr('game.arrowKeys'), tr('game.lookInLandscapeMoveOverhead')) +
      row('Home', tr('game.faceNorthAndResetTilt')) +
      row(tr('game.leftRightClick'), 'Arc Bolt / Fireball') +
      row('Q &nbsp; / &nbsp; Space &nbsp; / &nbsp; E', 'Frost Nova / Blink / Tempest') +
      row('1 – 5', tr('game.autoAimSpellsInBarOrder')) +
      row('Y / X', tr('game.schoolsOfMagicSignatureSpell')) +
      row('F &nbsp; / &nbsp; R', tr('game.drinkPotionCollectLoot')) +
      row('C &nbsp; / &nbsp; I &nbsp; / &nbsp; K', tr('game.talentsGearSpells')) +
      row(tr('game.mWheel'), tr('game.mapTravelZoom')) +
      row('T &nbsp; / &nbsp; G', tr('game.tradeEnterOrClaimClans')) +
      row('H &nbsp; / &nbsp; B', tr('game.clockBossHuntsScrolls')) +
      row('N', tr('game.riftsRoutesAndSpellMarks')) +
      row('J &nbsp; / &nbsp; V', tr('game.questJournalsPlayerTrade')) +
      row('M → Veilfall', tr('game.waterfallElderAndCave')) +
      row(tr('game.cRank'), tr('game.chooseMastery')) +
      row(tr('game.mCityName'), tr('game.walkToABuilding')) +
      row('T', tr('game.openDoorsTalkOrUseObjects')) +
      row('O &nbsp; / &nbsp; L &nbsp; / &nbsp; Enter', tr('game.friendsMarketplaceChat')) +
      row('U', tr('game.hideOrShowHudOutsideCombat')) +
      row('Esc', tr('game.menu')) +
      `<p><small>${tr('game.holdASpellToRepeatIt')}</small></p>` +
      `<details id="licenses"><summary>${tr('game.licensesCredits')}</summary><div>${tr('game.loading')}</div></details>` +
      cmd('diagnostics', tr('diagnostic.title'), 'framed') +
      cmd('done', tr('game.understood'), 'framed')
  }
  if (key === 'pause') {
    mode = 'pause'
    heading = shared() ? tr('game.realmMenu') : online() ? tr('game.partyMenu') : tr('game.paused')
    body =
      (shared()
        ? cmd('friends', tr('game.friendsRealm')) + cmd('market', tr('game.marketplace')) + cmd('chat', 'Chat')
        : online()
        ? `<p class="notice">${tr('game.thePartyKeepsFightingWhileThis')}</p>` +
          cmd('party', `${tr('game.party')} ` + state.code)
        : '') +
      cmd('done', tr('game.resume2'), 'primary') +
      cmd('restoreView', tr('game.restoreView')) +
      cmd('arena', tr('game.theCinderRingDuels')) +
      cmd('tutorial', tr('game.firstStepsOptionalGuide')) +
      (shared() ? cmd('switchMage', tr('game.switchCharacter')) : '') +
      cmd('map', tr('game.worldMap')) +
      cmd('hunts', tr('game.worldHunts')) +
      cmd('codex', tr('game.combatCodex')) +
      cmd('rifts', tr('game.riftsSpellMarks')) +
      cmd('scrolls', tr('game.travelScrolls')) +
      cmd('quests', tr('game.villageQuests')) +
      (online() ? cmd('trade', tr('game.playerTrade')) : '') +
      cmd('clans', tr('game.clansCastles')) +
      (w.completed && !shared() ? cmd('newCycle', tr('game.nextJourney')) : '') +
      cmd('help', tr('game.howToPlay')) +
      cmd('settings', tr('game.settings')) +
      cmd('home', shared() ? tr('game.signOut') : online() ? tr('game.leaveParty') : tr('game.saveExit'))
  }
  if (key === 'schools') {
    heading = tr('game.schoolsOfMagic')
    mode = 'schools'
    body = academy(p, preview, { solo: !online(), fighter: isFighter(w, p) })
  }
  if (key === 'ascent') {
    heading = tr('game.pathOfTheMage')
    mode = 'wide ascent'
    body = ascentPanel(p)
  }
  if (key === 'pilgrims') {
    heading = tr('game.elderTales')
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
    heading = tr('game.appearance')
    mode = 'appearance'
    body = mirrorPanel(p)
  }
  if (key === 'hero') {
    heading = esc(p.name)
    mode = 'wide'
    const stat = (n, k) => '<div><b>' + n + '</b><small>' + k + '</small></div>'
    body =
      '<div class="stats">' +
      stat(p.level, tr('game.level')) +
      stat(p.power, tr('game.spellPower')) +
      stat(p.defense, tr('game.armor')) +
      stat(p.maxHp, tr('game.health')) +
      stat(p.maxMp, 'Mana') +
      '</div>' +
      '<small>' +
      p.kills +
      ` ${tr('game.slain')} ` +
      p.mpRegen +
      ` ${tr('game.manaPerSecond')}</small>` +
      rankSummary(p) +
      schoolLink(p) +
      mirrorLink(p) +
      `<h3>${tr('game.talents')} ` +
      plural('game.points', p.points) + '</h3>' +
      TALENTS.map(
        ({ name, description }, i) =>
          '<div class="talent"><div><b>' +
          name +
          ' &nbsp; ' +
          p.talents[i] +
          ' / ' +
          talentCap(p.level) +
          '</b><br><small>' +
          localLabel(description) +
          '</small></div><button class="framed" aria-label="' +
          tr('game.raise',{name}) +
          '" data-do="talent:' +
          i +
          '" ' +
          (!p.points || p.talents[i] >= talentCap(p.level) ? 'disabled' : '') +
          '>+</button></div>',
      ).join('') +
      `<p><small>${tr('game.gainOnePointPerLevelEach')}</small></p>` +
      `<p><small>${tr('game.villageTrainingSpellcraft')} ` +
      p.training[0] +
      ` ${tr('game.vigor')} ` +
      p.training[1] +
      ` ${tr('game.attunement')} ` +
      p.training[2] +
      '</small></p>' +
      cmd('gear', tr('game.equipment'), 'framed')
    oldPoints = p.points
  }
  if (key === 'newCycle') {
    heading = tr('game.nextJourney')
    body =
      lore(tr('game.beginAgainWithAStrongerEnemy')) +
      `<p>${tr('game.allEncountersWillResetForEveryone')}</p>` +
      cmd('restart', tr('game.beginAgain'), 'primary') +
      cmd('back', tr('game.cancel'))
  }
  if (key === 'quests') {
    heading = tr('game.villageOaths')
    mode = 'questJournal'
    body = journalTabs(false) + questJournal(p)
  }
  if (key === 'vows') {
    heading = tr('game.oathsOfTheVaults')
    mode = 'questJournal'
    body = journalTabs(3) + vaultJournal(w, p)
  }
  if (key === 'stories') {
    heading = tr('game.cityStories')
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
    heading = tr('game.playerTrade')
    mode = 'exchange'
    body = exchange.html()
  }
  if (key === 'gear') {
    heading = tr('game.equipment')
    mode = 'arsenal'
    body = equipment(p)
  }
  if (key === 'wagon') {
    heading = tr('game.theWayfarer')
    body =
      `<p>${tr('game.aDrySeatAWarmMeal')}</p><p>` +
      p.gold +
      ` ${tr('game.gold')} ` +
      p.potions +
      ` ${tr('game.5Potions')}</p>` +
      cmd('supply:0', tr('game.healingPotion8Gold'), 'framed') +
      cmd('supply:1', tr('game.scrollOfPassage18Gold'), 'framed') +
      '<small class="receipt" role="status"></small>' +
      cmd('done', tr('game.farewell'))
  }
  if (key === 'rifts') {
    heading = tr('game.riftsOfTheVale')
    mode = 'riftPanel'
    body = riftPanel(w, p, selectedRift, tile)
  }
  if (key === 'codex') {
    heading = tr('game.combatCodex')
    mode = 'codex'
    body = codex()
  }
  if (key === 'hunts') {
    heading = tr('game.worldHunts')
    mode = 'huntPanel'
    body = huntJournal(w, p, online()) + cmd('rifts', tr('game.riftsSpellMarks'), 'framed') + cmd('codex', tr('game.combatCodex'), 'framed')
  }
  if (key === 'scrolls') {
    heading = tr('game.travelScrolls')
    mode = 'wide'
    body = scrollCase(p)
  }
  if (key === 'passage') {
    heading = atWaystone(p) ? tr('game.waystones') : 'Scroll of Passage'
    mode = 'wide'
    body = passage(p)
  }
  if (['shop', 'forge', 'scrollShop'].includes(key)) {
    const v = trader(p)
    if (v < 0) return open('')
    heading = tr('game.wares',{name:VILLAGES[v].trader})
    mode = 'wide'
    body =
      workshop(p, v, key) +
      '<small class="receipt" role="status"></small>' +
      `<button class="menuBtn" data-do="quests">${tr('game.villageQuestsJ')}</button>`
  }
  if (key === 'book') {
    heading = tr('game.spellbook')
    mode = 'arsenal'
    body =
      book(p, selected) +
      schoolLink(p) +
      cmd('rifts', `${tr('game.riftMarks')} ` + (weaves[p.attunement]?.name || tr('game.viewCombos')), 'menuBtn')
  }
  if (key === 'clans') {
    heading = tr('game.clansCastles')
    mode = 'clanHall wide'
    body =
      (online() && p.clan ? warPanel(w, p) : '<div class="panorama siegeArt"></div>') +
      dominion(w, p, online())
  }
  if (key === 'party') {
    heading = tr('game.yourParty')
    mode = 'onlineHall wide'
    const note =
      isLocal && !state.publicOrigin
        ? tr('game.thisAddressWorksOnThisComputer')
        : state.invite
        ? tr('game.sendTheFullInvitationLinkPrivately')
        : tr('game.sendThisWorldInvitationToTrusted')
    body =
      '<div class="panorama"></div><div class="code">' +
      state.code +
      '</div><small>' +
      note +
      `</small><div class="joinRow"><input id="invite" readonly aria-label="${tr('game.partyInvite')}" value="` +
      esc(invitation(state)) +
      '">' +
      cmd('copy', tr('game.copyLink'), 'framed') +
      '</div><div id="roster"></div><div class="warActions">' +
      cmd('trade', tr('game.playerTrade'), 'framed') +
      cmd('clans', tr('game.clansCastles'), 'framed') +
      '</div>' +
      '<div class="restore">' +
      cmd('backupKey', tr('game.saveMageFile'), 'framed') +
      `<small>${tr('game.keepThisFilePrivateItRestores')}</small></div>` +
      cmd('home', tr('game.leaveParty'))
  }
  const trip = journeyAt(p)
  if (trip && key === trip.panel) {
    heading = trip.title
    mode = 'logbook'
    body = trip.book(w,p)
  }
  if (key === 'horizon') {
    heading = tr('map.horizon')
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
    heading = tr('game.youHaveFallen')
    body =
      lore(tr('game.theSanctuaryStillRemembersYourName')) +
      (online() ? '<p id="reviveNote"></p>' : '') +
      `<p>${tr('game.returnWithYourGearAndExperience')}</p>` +
      cmd('revive', tr('game.returnToLife'), 'primary') +
      cmd('home', tr('game.mainMenu'))
  }
  if (key === 'victory') {
    heading = tr('game.theValeIsFree')
    body =
      lore(tr('game.theWardenFallsForTheFirst')) +
      `<p>${tr('game.level')} ` +
      p.level +
      ' &nbsp; · &nbsp; ' +
      p.kills +
      ` ${tr('game.slain')} ` +
      `${tr('game.journey')} ${w.cycle + 1}</p><p><small>${tr('game.beginAHarderJourneyWithYour')}` +
      (online() ? ` ${tr('game.thisWillRestartTheWorldFor')}` : '') +
      '</small></p>' +
      cmd('continue', tr('game.keepExploring'), 'primary') +
      cmd('restart', tr('game.nextJourney')) +
      cmd('home', tr('game.mainMenu'))
  }
  panel.className = mode
  panel.innerHTML =
    (['death', 'victory'].includes(key)
      ? ''
      : `<button data-do="back" class="close" aria-label="${tr('game.close')}"><i data-icon="X"></i></button>`) +
    '<h2 id="heading">' +
    heading +
    '</h2><div class="rule"></div>' +
    body
  decorate(panel)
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
        target.textContent = tr('game.couldNotLoadTheNoticesReconnect')
      }
    }
  }
  const locale = panel.querySelector('#language')
  if (locale) {
    const apply = panel.querySelector('#applyLanguage')
    const changeLanguage = () => {
      if (!save('language', locale.value)) return alert(tr('locale.storage'))
      if (key === 'settings') saveSettings()
      if (state.world) {
        if (persist() === false) return
        disconnect()
      }
      location.reload()
    }
    locale.onchange = () => {
      if (apply) apply.hidden = locale.value === language
      else if (locale.value !== language) changeLanguage()
    }
    if (apply) apply.onclick = changeLanguage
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
  if (key === 'diagnostics') {
    mountDiagnostics(panel, diagnosticSnapshot({
      frames: performanceReport, timing, mode: state.world ? online() ? 'online' : 'solo' : 'menu',
      settings: graphics, canvas: drawingBuffer, userAgent: navigator.userAgent, revision,
    }), state.world ? profile : undefined)
  }
  if (key === 'recovery' || key === 'issueRecovery') mountRecovery(panel)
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
    touch?.mount(panel)
    const adaptivePriority = mountDetailControls(panel, graphics, (key, value) => {
      prefs[key] = value
      updateGraphics(graphics.quality)
      save('settings', prefs)
    })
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
        adaptivePriority(prefs.adaptive)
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
        return put('.notice', tr('game.chooseMageFile'))
      if (realms()[key.code] && realms()[key.code].token !== key.token)
        return put('.notice', tr('game.thisBrowserAlreadyRemembersAnotherMage'))
      $('#code').value = key.code
      await connect(false, key.token)
    }
    $('#code').onkeydown = (e) => {
      if (e.key === 'Enter') connect(false)
    }
  }
  focusMenu()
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
      put('#mapGoal', self().combat > 0 ? tr('game.finishCombatToResumeGuidedWalking') : tr('game.goldMarksYourNextStopChoose'))
      return
    }
    if (townMap >= 0 || buildingAt(self().x) >= 0 || caveAt(self().x) >= 0 || floorAt(self().x)) {
      put(
        '#mapGoal',
        townMap >= 0 && townMap < 2
          ? tr('game.followTheStreetToTheMarked')
          : tr('game.chooseADestinationToWalkThere'),
      )
      return
    }
    const inside = interiorAt(self().x) >= 0
    put(
      '#mapGoal',
      inside
        ? isFighter(w, self())
          ? tr('game.goldMarksTheCaptureZone')
          : tr('game.entranceRedMarksEnemies')
        : w.completed
        ? tr('game.theWardenHasFallenExploreThe')
        : w.seals.every(Boolean)
        ? tr('game.defeatTheWardenAtTheBlack')
        : tr('game.breakTheThreeSealsMarkedWith'),
    )
    if (!inside) {
      const free = atWaystone(self())
      const lock = self().combat > 0 || (!free && !self().scrolls[1])
      put(
        '#travelNote',
        self().combat > 0
          ? tr('game.travelAvailableAfterCombat')
          : free
          ? tr('game.freeTravelFromThisWaystone')
          : lock
          ? tr('game.noScrollsWalkToAWaystone')
          : `${tr('game.costs1PassageScroll')} ${tr('game.carried', { count: self().scrolls[1] })}`,
      )
      for (const b of document.querySelectorAll('.route')) b.disabled = lock
    }
  }
  if (state.panel === 'death' && online()) {
    const progress = self().rescue
    put(
      '#reviveNote',
      progress
        ? `${tr('game.allyRevivingYou')} ` + Math.round(progress * 40) + '%'
        : tr('game.anAllyCanReviveYouHere'),
    )
  }
  if (state.panel === 'party') {
    $('#roster').innerHTML = Object.values(w.players)
      .map((p) =>
        row(
          esc(p.name) + (p.clan ? ' · ' + esc(w.clans[p.clan].name) : ''),
          `${tr('game.level')} ` + p.level + ' · ' + Math.ceil(p.hp) + ' HP',
        ),
      )
      .join('')
  }
}
function back() {
  if ($('#deletion[aria-busy="true"], #recoveryForm[aria-busy="true"]')) return
  if ($('#play').classList.contains('unframed')) return $('#play').classList.remove('unframed')
  if (state.chat) return social.minimize()
  if (['death', 'victory'].includes(state.panel)) return
  if (state.panel === 'diagnostics') return open(backTo, fromDiagnostics)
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
    toast(tr('game.savingUnavailable'), tr('game.browserStorageIsFullOrDisabled'))
  }
  return ok
}
function deleted(name) {
  if (name?.toLowerCase() === read('accountName')?.toLowerCase()) {
    try {
      localStorage.removeItem('dd.accountName')
    } catch {}
  }
  if (shared() && name?.toLowerCase() === (state.accountName || self()?.name)?.toLowerCase()) home()
  if (state.panel === 'deleteAccount' || !state.world) open('deleted')
  else toast(tr('game.accountDeleted'), tr('game.yourPublicCharactersAndAccountWere'))
}
function disconnect() {
  cancelReconnect?.()
  cancelReconnect = null
  put('#loadText', tr('shell.enteringTheVale'))
  social.clear()
  market.reset()
  exchange.reset()
  const ws = socket
  socket = null
  ws?.close(1000)
}
function home(message = '') {
  lastHudWorld = null
  performanceReport.reset()
  profile.reset()
  timing.reset()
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
document.addEventListener('input', (event) => {
  if (rendererModule || navigator.connection?.saveData || !event.target.matches('#accountForm input')) return
  loadRenderer().catch(() => { rendererModule = null })
  prepareChart()
})

async function initialize(spawn) {
  if (state.view) return
  const started = performance.now()
  state.loading = true
  show('#loading', true)
  try {
    const chartReady = prepareChart()
    const { createView, observeImages } = await loadRenderer()
    const images = observeImages()
    try {
      const view = await createView($('#realm'), $('#labels'), graphics)
      await Promise.all([chartReady, view.prepare(spawn, images)])
      state.view = view
    } finally {
      images.release()
    }
  } catch (e) {
    console.error(e)
    home()
    open('help')
    put('#heading', tr('game.couldNotOpenTheVale'))
    $('#panel .lore').textContent =
      tr('game.thisGameNeedsAWebgl2')
    throw e
  } finally {
    timing.prepared(performance.now() - started)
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
async function play(w, me, code) {
  lastPrompt = undefined
  stageTravel()
  state.loading = true
  show('#loading', true)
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
  control.fitScreen()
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
  const session = socket
  try {
    await state.view.arrive(w, me, online())
  } catch (error) {
    console.error(error)
    if (session === socket && !cancelReconnect) home(tr('game.couldNotOpenTheVale'))
    return
  }
  // A cut during arrival cancels its renderer work. Keep the reconnect
  // overlay up while the closed socket waits for a new baseline.
  if (session !== socket || !state.world || cancelReconnect) return
  state.loading = false
  show('#loading', false)
  frameTime = performance.now()
  performanceReport.reset()
  profile.reset()
  timing.reset()
  hud()
  if (shared())
    toast(
      `${tr('game.welcome')} ` + self().name,
      matchMedia('(pointer:coarse)').matches
        ? tr('game.swipeToLookAroundPinchTo')
        : tr('game.nForRiftsAndSpellMarks'),
      4300,
    )
  else if (code)
    toast(
      `${tr('game.party')} ` + code,
      state.invite
        ? tr('game.openThePartyPanelToInvite')
        : tr('game.clickThePartyCodeToInvite'),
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
    put('.notice', tr('game.enterTheFiveLetterPartyCode'))
    return
  }
  // Account forms bypass the regular menu click handler. Start audio in
  // the submit gesture so the first in-world action never pays setup cost.
  audio.start()
  await initialize()
  put('.notice', tr('game.contactingTheVale'))
  const url = new URL('party', location.href)
  url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
  if (account) url.searchParams.set('stream', '2')
  const ws = (socket = new WebSocket(url))
  const deadline = setTimeout(() => {
    if (socket === ws && !state.code) home(tr('game.noReplyFromTheServerTry'))
  }, 8000)
  ws.onopen = () => {
    if (socket !== ws) return
    ws.send(
      JSON.stringify(
        account
          ? { ...account, ...mageLook(prefs), stream: 2, packed: 1, reconnect: 1 }
          : {
              type: 'join',
              partyStream: 3,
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
  listen(ws, url, !!account, deadline)
}

function listen(ws, url, citizen, deadline) {
  let ticket
  ws.onmessage = (e) => {
    if (socket !== ws) return
    const m = JSON.parse(e.data)
    if (m.type === 'market') return market.receive(m)
    if (m.type === 'accountDeleted') return deleted(state.accountName || self()?.name)
    if (m.type === 'reported') {
      if (state.panel === 'reportPlayer') back()
      return toast(systemText(m.message))
    }
    if (m.type === 'forget' && m.id === reportedPlayer?.id) back()
    const status = $('#safetyStatus')
    if (
      status &&
      (m.type === 'socialError' || (m.type === 'friends' && state.panel === 'privacy' && m.message))
    ) {
      status.textContent = systemText(m.message)
      status.closest('form').querySelector('[type=submit]').disabled = false
      if (m.type === 'socialError') {
        deletionPending($('#panel'), false)
        return
      }
    }
    if (['friends', 'chat', 'socialError', 'forget'].includes(m.type)) return social.receive(m)
    if (m.type === 'trade') return exchange.receive(m)
    if (m.type === 'error') return home(systemText(m.message))
    if (m.type === 'notice') {
      if (state.panel === 'clans') put('.notice', systemText(m.message))
      else toast(systemText(m.message))
    }
    if (m.type === 'characters') {
      state.accountName = m.accountName
      clearTimeout(deadline)
      return mountRoster($('#panel'), m, data => ws.send(JSON.stringify(data)))
    }
    if (m.type === 'welcome') {
      ticket = m.ticket
      state.accountName = m.accountName
      state.characterSlot = m.characterSlot ?? 0
      clearTimeout(deadline)
      token = m.token
      state.invite = m.invite
      state.publicOrigin = m.publicOrigin
      transmit = controlChannel()
      motion = motionPrediction()
      anticipation.clear()
      motion.snapshot(m.world, m.id, 0, performance.now())
      state.capacity = m.capacity || 4
      play(m.world, m.id, m.code)
    }
    if (m.type === 'state') {
      if (state.loading || document.hidden || state.panel) timing.pause()
      else {
        const received = performance.now()
        timing.received(received)
        if (profile.running) profile.received(received)
      }
      const prev = self(),
        before = state.world
      decodeEffects(m)
      m.world = readState(before, m, state.me)
      state.world = m.world
      motion.snapshot(m.world, state.me, m.ack, performance.now())
      anticipation.receive(m.ack, m.events, state.me)
      const now = self()
      if (isFighter(m.world, now) && !isFighter(before, prev)) open('')
      if (state.panel === 'schools' &&
          (schoolChanged(prev, now) || isFighter(before, prev) !== isFighter(m.world, now)))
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
      // State updates continue through arrival. Old impacts and wind-ups
      // would all play on the first frame and obscure current attacks.
      if (!document.hidden) {
        for (const event of m.events)
          if (!state.loading || !arrivalTransient.has(event.type)) queue.push(event)
      }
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
  ws.onclose = ({ code }) => {
    clearTimeout(deadline)
    if (socket !== ws) return
    const lost = () => home(tr(citizen ? 'game.connectionLostSignBackInTo' : 'game.partyDisconnectedCreateAPartyOr'))
    if (!state.code || !(citizen ? ticket : token) || ![1001, 1006, 1011, 1012, 1013].includes(code))
      return lost()
    // Keep the closed socket installed until the replacement has a fresh
    // baseline. Inputs cannot leak across the two network sessions.
    state.loading = true
    state.guide = state.departure = null
    queue.length = 0
    social.clear()
    market.reset()
    exchange.reset()
    open('')
    state.view?.clearActors()
    put('#loadText', tr('game.reconnecting'))
    show('#loading', true)
    const request = citizen
      ? { type: 'resume', ticket }
      : { type: 'join', code: state.code, token, partyStream: 3 }
    cancelReconnect = reconnect(url, request, (next, welcome) => {
      cancelReconnect = null
      if (socket !== ws) return next.close(1000)
      put('#loadText', tr('shell.enteringTheVale'))
      socket = next
      listen(next, url, citizen)
      next.onmessage(welcome)
    }, lost)
  }
}
// A pressed tab must survive an intervening network update until touch-up.
// Keep focus, scroll position and the WebGL surface across preview changes.
function refreshSchool() {
  const p = self(), r = rites[preview], academy = $('#panel .academy')
  academy.style.setProperty('--flame', r.color)
  for (const button of academy.querySelectorAll('.orderTabs button'))
    button.setAttribute('aria-pressed', String(button.dataset.do === 'see:' + preview))
  academy.querySelector('.study section').innerHTML = studyContent(p, preview,
    { solo: !online(), fighter: isFighter(state.world, p) })
  academy.querySelector('.regalia small').textContent =
    r.title + ' · ' + (riteOf(p) === r ? tr('world.active') : tr('world.preview'))
  const canvas = academy.querySelector('#speaker')
  canvas.ariaLabel = tr('labels.gear.inEquipment', { school: r.title })
  state.view.portrait.show(canvas, 'mage', { ...p, school: r.key })
}
function repaint() {
  if (state.panel === 'schools') return refreshSchool()
  if (state.panel === 'book') return refreshBook($('#panel'), self(), selected)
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
    return toast(goal.name, tr('game.youAreHereUseTTo'))
  planWalk(state, goal, () => toast(tr('game.noClearPath'), tr('game.moveToTheStreetAndTry')))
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
  if (!goal) return toast(tr('game.returnOutside'), tr('game.leaveThroughTheSouthEntranceThen'))
  if (p.combat > 0) return toast(tr('game.finishFightingBeforeUsingAGuide'))
  if (Number.isInteger(goal.town) && !nearTown(p, goal.town)) {
    if (!atWaystone(p)) {
      const from = 1 - goal.town
      if (!nearTown(p, from))
        return toast(tr('game.findAWaystone'), `${tr('game.travelTo')} ` + VILLAGES[goal.town].name + ' first.')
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
const stageTravel = previewTravel(dest => state.view?.prime(dest).catch(error => console.warn('Travel preview', error)))
let lastPrompt
bindTravelPreview($('#panel'), action => stageTravel(action, self()))
function act(action) {
  stageTravel(action, self())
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
  if (id === 'resumeRift' || id === 'resumePlay') return open('')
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
  if (id === 'restoreView' && state.world && state.panel === 'pause') {
    open('')
    control.fitScreen()
    state.view.restoreView()
    return
  }
  if (id === 'diagnostics') {
    fromDiagnostics = backTo
    return open(id, state.panel)
  }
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
      else if (!document.execCommand('copy')) throw new Error(tr('game.manualCopyNeeded'))
      put('[data-do="copy"]', tr('game.copied'))
    } catch {
      put('[data-do="copy"]', tr('game.selected'))
    }
    return
  }
  if (id === 'sound') return volume(prefs.volume ? 0 : 0.45)
  if (id === 'privacy' || id === 'deleteAccount') return open(id, state.panel)
  if (id === 'recovery' || id === 'issueRecovery') return open(id, 'login')
  if (id === 'nativeSettings') {
    if (!bridge.settings()) toast(tr('game.deviceSettingsUnavailable'), tr('game.tryAgainWhenTheGameFinishes'))
    return
  }
  if (id === 'full') {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      $('[data-do=full]').title = tr('game.fullscreenUnavailableInThisBrowser')
    }
    return
  }
  if (id === 'join' || id === 'create') return connect(id === 'create')
  if (id.startsWith('resume:')) {
    $('#code').value = id.split(':')[1]
    return connect(false)
  }
  if (id.startsWith('see:')) {
    if (state.panel !== 'schools' || preview === Number(id.slice(4))) return
    preview = Number(id.slice(4))
    return refreshSchool()
  }
  if (id === 'ultimate') return act(id)
  if (online() && state.panel === 'schools' && /^(school|branch):/.test(id)) {
    const button = e.target.closest('button')
    button.disabled = true
    button.setAttribute('aria-busy', 'true')
    $('#schoolHint').textContent = tr('entry.waitingForTheRealm')
    act(trainingAction(self(), id))
    // The authoritative repaint normally removes this button. If a command
    // was refused or lost, restore the current choices without retrying it.
    setTimeout(() => {
      if (button.isConnected && state.panel === 'schools') refreshSchool()
    }, 3000)
    return
  }
  if (id === 'schools' || id === 'appearance') return open(id, state.panel)
  if (id.startsWith('select:')) {
    if (state.panel !== 'book' || selected === Number(id.slice(7))) return
    selected = Number(id.slice(7))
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
    put('[data-do="confirmLeave"]', tr('game.confirmLeave'))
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
    timing.pause()
    profile.pause()
    persist()
    governor.sample(0)
    buffer.sample(0, graphics)
    if (!online() && !state.panel) open('pause')
    control.reset()
  }
})
function sendControls(input) {
  if (!online() || socket?.readyState !== WebSocket.OPEN || socket.bufferedAmount >= 64000) return
  const now = performance.now()
  if (!transmit(input, now)) return
  const seq = motion.sent(input, now)
  if (input.cast >= 0) anticipation.sent(input.cast, seq)
  socket.send(JSON.stringify({ type: 'input', ...input, seq }))
}
setInterval(() => {
  if (online() && socket?.readyState === WebSocket.OPEN && socket.bufferedAmount < 64000) {
    sendControls(control.input())
  }
}, 1000 / 30)

const arrivalTransient = new Set(['attack', 'cast', 'hit', 'blink', 'fire', 'storm', 'nova', 'slam'])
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
    toast(e.name, systemText(e.message), 2200)
  }
  if (mine && e.type === 'riftReward') {
    state.riftGoal = null
    const detail = '+' + tr('game.coins',{count:e.gold}) + (e.xp ? ' · +' + e.xp + ' XP' : '')
    const mark = weaves[e.rift]
    const tutorial =
      self().attunement === e.rift
        ? SPELLS[mark.primer].name + ' → ' + SPELLS[mark.finisher].name + ' ' + tr('game.within',{time:WEAVE_WINDOW})
        : tr('game.equipInRifts')
    toast(
      e.first ? tr('game.unlock',{name:mark.name}) : tr('game.sealed',{name:e.name}),
      detail + (e.first ? ' · ' + tutorial : ''),
      5800,
    )
  }
  if (mine && $('.receipt') && ['purchase', 'upgrade', 'notice'].includes(e.type)) {
    put('.receipt', renderNotice(e) || e.name + ' · −' + tr('game.coins',{count:e.value}))
    return
  }
  if (mine && e.type === 'notice') {
    if (state.panel === 'clans') put('.notice', renderNotice(e))
    else toast(renderNotice(e))
  }
  // The boss bar and live phase prompt already announce this fight. Keep
  // the centre of the arena clear for the opening wind-up on short screens.
  if (mine && e.type === 'quest' && !state.world.enemies.some(b => (b.northBoss || b.selkaBoss || b.dhoramBoss || b.lethraBoss || b.avaraBoss || b.mirethBoss || b.othrysBoss) && b.name === e.name))
    toast(e.name, systemText(e.message))
  if (e.type === 'war') {
    if (state.panel === 'clans') put('.notice', systemText(e.message))
    if (!['siege', 'challenge'].includes(e.stage))
      toast(
        e.stage === 'victory' ? `${tr('game.siegeWonBy')} ` + state.world.clans[e.winner]?.name : tr('game.clanWar'),
        systemText(e.message),
        3500,
      )
  }
  if (e.type === 'vigil') toast(e.name, systemText(e.message), 5200)
  if (e.type === 'hunt') toast(e.name + ` ${tr('game.hasRisen')}`, hunts[e.hunt].place + ` ${tr('game.openWorldHuntsH')}`, 4400)
  if (e.type === 'hunted') toast(tr('game.defeated',{name:e.name}), tr('game.returnsAtTheNextScheduledHunt'), 3500)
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
      toast(e.name, scrolls[e.scroll].name + ' · ' + tr('game.scrollsLeft',{count:self().scrolls[e.scroll]}), 1600)
  }
  if (e.type === 'claim') toast(e.name, `${tr('game.claimedBy')} ` + state.world.crowns[e.castle]?.name)
  if (mine && e.type === 'dungeon') toast(tr('game.cleared',{name:e.name}), tr('game.legendaryEquipmentEarnedI'), 4600)
  if (mine && e.type === 'wing') toast(tr('game.defeated',{name:e.name}), e.blessing + ' · +' + tr('game.coins',{count:e.gold}), 4200)
  if (e.type === 'spire') toast(tr('game.theWardenHasFallen'), tr('game.theThreeSealsReturnInThree'), 4300)
  if (e.type === 'reborn') toast(e.name, tr('game.theDeadRiseAgain'))
  if (mine && e.type === 'level')
    toast(
      `${tr('game.level')} ` + e.value,
      e.value === 10
        ? tr('game.schoolsOfMagicUnlockedChooseA')
        : e.value === 14 || e.value === 20
        ? tr('game.chooseANewSchoolGiftY')
        : e.value === 2
        ? tr('game.tempestUnlockedSpendYourFirstTalent')
        : milestones.some((m) => m.level === e.value)
        ? tr('game.newMasteryPressCAndOpen')
        : tr('game.newTalentPointAvailableC'),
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
        ? tr('game.addedToYourBelt')
        : e.slot === 'scroll'
        ? tr('game.addedToTravelScrollsB')
        : tr('game.addedToYourEquipmentI'),
      1900,
    )
  if (mine && e.type === 'hit') $('#hurt').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380 })
  if (e.type === 'seal') {
    const reward = events.find((o) => o.type === 'loot' && o.id === state.me && o.slot !== 'potion')
    const next = state.world.seals.every(Boolean)
      ? tr('game.faceTheWardenAtTheBlack')
      : tr('game.aSealHasBeenBroken')
    toast(tr('game.freed',{name:SITES[e.site].name}), (reward ? reward.name + ' · ' : '') + next, 4000)
  }
  if (e.type === 'summon' && close && e.abyss != null && e.act)
    toast(floors[e.abyss].act[e.act], e.act === 2 ? tr('game.dodgeTheSecondWave') : tr('game.watchTheWideningVolley'), 1550)
  if (e.type === 'summon' && close && e.abyss == null)
    toast(
      (state.world.enemies.find((a) => a.id === e.id)?.name || tr('game.theLord')) + ` ${tr('game.callsTheDead')}`,
      tr('game.reinforcementsApproachFromBothSides'),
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
      tr('game.fell',{name:state.world.players[e.id]?.name || tr('game.anAlly')}),
      tr('game.standNearThemFor25'),
    )
  if (e.type === 'revive' && e.ally) toast((state.world.players[e.id]?.name || tr('game.anAlly')) + ` ${tr('game.roseAgain')}`)
  if (e.type === 'restart') {
    open('')
    toast(`${tr('game.journey')} ` + (state.world.cycle + 1), tr('game.theValeGrowsDarker'))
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
  put('#coins', tr('game.coins',{count:p.gold}))
  put('#heroName', p.name)
  const portrait = $('#hero .portrait .tile')
  const icon = likeness(p)
  if (portrait.dataset.appearance !== icon) portrait.dataset.appearance = icon
  put('#xpText', p.level === MAX_LEVEL ? tr('game.maxLevel') : xpLabel(p, threshold))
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
    const label = lock ? `${tr('game.lv')} ` + s.level : cd > 0.1 && i !== 0 ? cap(cd) : ''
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
          ? tr('game.stayInTheCircle')
          : encounter.wave === 3
          ? `${tr('game.defeat')} ` + rifts[ring].boss
          : plural('game.enemies',foesLeft),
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
  if (boss) put('#bossLevel', `${tr('game.lv')} ` + boss.level)
  if (boss) $('#bossHp').style.width = (boss.hp / boss.maxHp) * 100 + '%'
  put('#zone', boss?.name || zone)
  const seals = w.seals.filter(Boolean).length
  put(
    '#questTitle',
    boss?.hunt != null ? tr('game.worldHunt') : extra?.[0] ?? (seals === 3 ? 'The Black Spire' : tr('game.theThreeSeals')),
  )
  const index = SITES.indexOf(here)
  const guardians = w.enemies.filter((e) => e.site === index).length
  put(
    '#goal',
    boss?.hunt != null
      ? `${tr('game.slay')} ` + boss.name
      : extra?.[1] ??
          (seals === 3
            ? tr('game.slayTheWarden')
            : index >= 0 && index < 3 && guardians
            ? plural('game.guardians',guardians)
            : `${tr('game.breakTheSeals')}  ` + seals + ' / 3'),
  )
  const first = !p.kills && w.time < 18 && Math.hypot(p.x, p.z) < 5
  const drop = w.drops.find((d) => d.owner === me && dist(d) < 3.5)
  const edge = room < 0 && Math.max(Math.abs(p.x), Math.abs(p.z)) > LIMIT - 1
  if (state.departure && performance.now() > state.departure.until) state.departure = null
  const guide = state.guide || state.departure
  const interact = guide ? ['stop', `${tr('game.stopWalking')} ` + guide.name] : p.duel || inArena(p) ? ['arena', p.duel?.phase === 'received' ? tr('game.reviewChallenge') : p.duel ? tr('game.duelOptions') : tr('game.duelsReturn')] : interaction(p, w)
  if (interact?.[0] !== lastPrompt) {
    lastPrompt = interact?.[0]
    stageTravel(lastPrompt, p)
  }
  $('#interact').classList.toggle('walking', !!guide)
  show('#interact', !!interact)
  if (interact) put('#interact span', systemText(interact[1]))
  const usingPad = document.body.classList.contains('usingPad')
  const tip = drop
    ? drop.slot === 'potion' && p.potions === 5
      ? tr('game.potionBeltFull')
      : drop.slot === 'scroll' && p.scrolls[drop.tier] >= SCROLL_CAP
      ? tr('game.scrollStackFull')
      : (usingPad ? 'A' : 'R') + `   ${tr('game.collect')} ` + drop.name
    : edge
    ? tr('game.theMistBlocksYourWay')
    : first
    ? usingPad
      ? tr('game.leftStickMoveHoldRtAuto')
      : tr('game.wasdMoveHold1AutoCast')
    : ''
  put('#hint', tip)
  show('#hint', !interact && !!tip && $('#tip').hidden)
  if (performance.now() - mapAt > (graphics.mobile && graphics.quality < 1 ? 150 : 75)) {
    const f = FALLS[fallAt(p)]
    const wash =
      room < 0 ? 0.22 * Math.max(0, 1 - Math.abs(p.x - river(p.z)) / 9) : caveAt(p.x) >= 0 ? 0.12 : 0
    const air = climate(w, p)
    if (room < 0 && air.kind === 'storm' && air.strike > 1 && air.strike < 2.2 && w.time - lastStroke > 5) {
      lastStroke = w.time
      audio.event({ type: 'thunder' })
    }
    const rain = room < 0 ? .5 * weatherAmount(air, 'storm') + .31 * weatherAmount(air, 'rain') : 0
    audio.rifts(w, p, state.view.yaw)
    riftHud(w, p, state.riftGoal, actions, state.view.yaw)
    audio.water(Math.max(rain, f ? Math.max(wash, 1 - Math.hypot(p.x - f.x + 6, p.z - f.z + 13) / 23) : wash))
    const time = dial(w)
    put(
      '#timeLabel',
      room < 0 && air.kind !== 'clear' ? time.clock.label + ' · ' + localLabel(skyNames[air.kind]) : time.label,
    )
    put('#huntCount', time.count)
    show('#huntCount', !!time.count)
    const compass = ((state.view.yaw * 180) / Math.PI + 360) % 360
    const bearing = [tr('shell.n'), tr('game.ne'), tr('game.east'), tr('game.se'), tr('game.south'), tr('game.sw'), tr('game.west'), tr('game.nw')][Math.round(compass / 45) % 8]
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
const coveredStep = menuClock()
let wasInMenu = false
function frame(now) {
  requestAnimationFrame(frame)
  const elapsed = (now - frameTime) * 0.001
  let dt = Math.max(0.001, Math.min(0.1, elapsed))
  frameTime = now
  if (document.hidden) return
  control.pollPad(dt)
  if (!state.world || state.loading) return
  const began = performance.now()
  performanceReport.sample(now, !state.panel, !!state.panel)
  if (prefs.adaptive && !state.panel) {
    // Drop partial windows on return from a menu, preserving the live tier.
    const interval = wasInMenu ? 0 : elapsed
    const settled = !graphics.mobile || graphics.priority !== 'auto' || graphics.bufferQuality >= 0.75
    const next = governor.sample(interval, settled)
    if (next !== undefined) updateGraphics(next)
    else if (buffer.sample(interval, graphics)) updateGraphics(graphics.quality)
  }
  wasInMenu = !!state.panel
  if (now - checkpoint > 2500) {
    persist()
    checkpoint = now
  }
  if (['schools', 'appearance', ...books, 'dialogue', 'street', 'elder'].includes(state.panel) ||
    (state.panel === 'codex' && !$('#panel .studyActor')?.hidden) ||
    (state.panel === 'horizon' && $('#panel .farBoss')))
    state.view.portrait.update(now)
  if (!online() && state.panel) return
  // The local panel, gamepad and network run independently. Keep events
  // queued for the next covered frame so a hit or death is never discarded.
  dt = coveredStep(dt, !!state.panel, graphics)
  if (!dt) return
  const sample = !state.panel && profile.running ? profile.frame(now, began) : undefined
  // A cross-city route follows the road back to the local waystone.
  // Never spend a scroll, skip combat or send a travel action from afar.
  if (state.guide?.transfer && self().hp > 0 && self().combat <= 0 && atWaystone(self()))
    guide(state.guide.transfer)
  control.update(dt)
  if (!online()) queue.push(...step(state.world, { me: control.input() }, dt))
  const events = queue.splice(0)
  if (!state.panel && !state.chat) bridge.feedback(events, state.me, now)
  for (const e of events) feedback(e, events)
  const gesture = anticipation.read(now)
  const pose = online() ? motion.position(now) : undefined
  sample?.scene()
  state.view.render(state.world, state.me, dt, events, control.hover, online(), pose, gesture, sample)
  // The slot highlights on the same frame as the local opening pose.
  // Reserve mana bars and cooldown shading for the host response.
  if (preparing !== gesture?.spell) {
    actions[preparing]?.removeAttribute('data-preparing')
    preparing = gesture?.spell
    actions[preparing]?.setAttribute('data-preparing', '')
  }
  // Overlay data changes with the simulation. Avoid repeating DOM work
  // on every display refresh between packets, especially on ProMotion.
  const low = graphics.mobile && graphics.quality < 1
  if (events.length || now - hudAt >= (low ? 66 : 50) || (!low && (!online() || state.world !== lastHudWorld))) {
    hud()
    lastHudWorld = state.world
    hudAt = now
  }
  if (!state.panel) {
    const finished = performance.now()
    sample?.finish(finished)
    performanceReport.submitted(finished - began, state.view.renderInfo,
      drawingBuffer.width, drawingBuffer.height, weatherQuality(graphics))
  }
}
let lastHudWorld, preparing, hudAt = 0
requestAnimationFrame(frame)
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./vale-worker.js', { scope: './' }).catch(() => {})
}
const route = new URLSearchParams(location.search)
if (route.get('delete') === '1') open('deleteAccount', 'realmGate')
else if (route.get('privacy') === '1') open('privacy', 'realmGate')
else if (invited || hostKey || route.get('online') === '1') open('coop')
else open(route.get('menu') === '1' ? '' : 'realmGate')
// Page load can precede the localized UI. Signal only after mounting the initial route.
document.documentElement.dataset.startup = 'ready'
timing.ready(performance.now())
