import { t as tr } from '../i18n/index.js'
import { lineageOf, likeness, traits } from '../core/lineage.js'
import { esc } from './expansion.js'
import { mageChoice, mountChoice } from './mage-choice.js'
import './roster.css'

function row(mage, active) {
  return `<button type="button" class="rosterRow" data-mage-slot="${mage.slot}" aria-current="${active}">
    <i class="likeness ${likeness(mage)}"></i>
    <span><b>${esc(mage.name)}</b>
    <span>${tr('entry.level')} ${mage.level} · ${tr('entry.' + lineageOf(mage).id)}</span></span>
    <strong>${active ? tr('entry.resume') : tr('entry.enter')} ›</strong>
  </button>`
}

// The gateway handles Back, Escape and disconnect. Keep only the public
// login name when replacing its form. No saved key, password or bearer token.
export function mountRoster(panel, packet, send) {
  const { accountName, characters, active, limit, message } = packet
  const root = panel.querySelector('.gateway')
  const art = panel.querySelector('.gateArt')
  const current = characters.find((m) => m.slot === active)
  const prior = root.querySelector('#characterName')
  let name = prior?.value ?? ''
  let appearance =
    root.querySelector('[data-appearance][aria-pressed=true]')?.dataset.appearance ?? current.appearance
  let lineage =
    root.querySelector('[data-lineage][aria-pressed=true]')?.dataset.lineage ?? lineageOf(current).id
  function portrait(mage) {
    art.dataset.mage = mage.appearance
    art.dataset.lineageArt = lineageOf(mage).id
  }
  function submit(action) {
    if (root.ariaBusy === 'true') return
    root.ariaBusy = 'true'
    for (const button of root.querySelectorAll('button:not([data-do])')) button.disabled = true
    root.querySelector('.notice').textContent = tr('entry.enteringTheVale')
    send({ type: 'character', ...action })
  }
  function render(create, error = '') {
    root.ariaBusy = 'false'
    const free = characters.length < limit
    const list = characters.map((mage) => row(mage, mage.slot === active)).join('')
    root.innerHTML = `<input type="hidden" id="accountName" value="${esc(accountName)}">
      <div class="rosterTitle">${create ? tr('entry.newCharacter') : tr('entry.yourCharacters')} <span>${
      characters.length
    } / ${limit}</span></div>
      <div role="alert" class="notice">${esc(error)}</div>
      ${
        create
          ? `<form id="newCharacter">
        ${mageChoice(appearance, tr('entry.mage'), lineage)}
        <label>${tr('entry.mageName')}<input id="characterName" required minlength="3" maxlength="16" autocapitalize="off"
          value="${esc(name)}" autocomplete="off" spellcheck="false" placeholder="${tr('entry.316Characters')}"></label>
        <small>${tr('entry.chooseAPermanentPublicNameYou')} <b>${esc(accountName)}</b>.</small>
        <button type="submit" class="primary">${tr('entry.newSlot')}</button>
      </form><button type="button" class="separate" id="cancelCharacter">${tr('entry.backToCharacters')}</button>`
          : `<div class="rosterList">${list}</div>
        ${free ? `<button type="button" id="addCharacter" class="framed">${tr('entry.createCharacter')}</button>` : ''}
        <small>${tr('entry.gearGoldQuestsAndProgressStay')}</small>
        <button type="button" class="separate" data-do="login">${tr('entry.backToSignIn')}</button>`
      }
    `
    panel.scrollTop = 0
    if (!create) {
      portrait(current)
      for (const button of root.querySelectorAll('[data-mage-slot]')) {
        const slot = Number(button.dataset.mageSlot)
        button.onfocus = button.onpointerenter = () => portrait(characters.find((m) => m.slot === slot))
        button.onclick = () => submit({ action: 'enter', slot })
      }
      if (free) root.querySelector('#addCharacter').onclick = () => render(true)
      return
    }
    portrait({ appearance, ...traits(lineage) })
    mountChoice(panel, (look, kind) => {
      appearance = look
      lineage = kind
      portrait({ appearance, ...traits(lineage) })
    })
    const input = root.querySelector('#characterName')
    root.querySelector('#cancelCharacter').onclick = () => {
      name = input.value
      render(false)
    }
    root.querySelector('#newCharacter').onsubmit = (e) => {
      e.preventDefault()
      submit({ action: 'create', name: input.value.trim(), appearance, ...traits(lineage) })
    }
    if (!matchMedia('(pointer:coarse)').matches) input.focus({ preventScroll: true })
  }
  render(!!prior && characters.length < limit, message)
}
