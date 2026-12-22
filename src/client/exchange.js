import { t as tr, message as systemText } from '../i18n/index.js'
import './exchange.css'
import { esc, itemTile } from './expansion.js'
import { gearColors } from '../render/palette.js'
import { scrolls } from '../core/rewards.js'
import { tradeBlock, equipment, duplicate, isEmpty, capacity } from '../core/barter.js'

const button = (action, text, style = 'framed') =>
  `<button type="button" class="${style}" data-trade="${action}">${text}</button>`
function mage(w, p) {
  const duplicate = Object.values(w.players).some((q) => q.id !== p.id && q.name === p.name)
  const suffix = duplicate ? ` <small>· ${p.id.slice(-4).toUpperCase()}</small>` : ''
  return esc(p.name) + suffix
}
const stacks = [
  { id: 'Gold', name: tr('market.gold'), icon: '<span class="tradeCoin" aria-hidden="true">✦</span>' },
  { id: 'Potions', name: tr('market.potions'), icon: itemTile('potion', 0) },
  ...scrolls.map((s, i) => ({
    id: 'Scroll' + i,
    name: ['Recall', 'Passage', 'Hunt'][i],
    icon: `<span class="huntArt" style="background-position:${i * 50}% 100%"></span>`,
  })),
]
const counts = (p) => [p.gold, p.potions, ...p.scrolls]

function roster(w, p) {
  const others = Object.values(w.players).filter((other) => other.id !== p.id)
  if (!others.length)
    return w.publicRealm
      ? `<p class="lore">${tr(
          'market.noOtherMagesAreNearby',
        )}</p><button class="framed" data-do="market">${tr('market.browseMarketplace')}</button>`
      : `<p class="lore">${tr('market.noOtherMagesAreHereYet')}</p><p>${tr(
          'market.inviteAFriendToJoinYou',
        )}</p>
    <button class="framed" data-do="party">${tr('market.yourParty')}</button>`
  return `<small>${tr('market.tradeGoldSuppliesAndSpareGear')}</small>
    <div class="tradeMages">${others
      .map((other) => {
        const reason = tradeBlock(w, p, other)
        return `<div class="row"><span><b>${mage(w, other)}</b>
          <small>${tr('market.level')} ${other.level}${
          other.clan ? ' · ' + esc(w.clans[other.clan]?.name) : ''
        }</small></span>
          ${
            reason
              ? `<small>${systemText(reason)}</small>`
              : `<button class="framed" data-trade="invite" data-target="${other.id}">${tr(
                  'market.inviteToTrade',
                )}</button>`
          }</div>`
      })
      .join('')}</div>
    <small>${tr('market.bothMagesMustConfirmClosingThe')}</small>`
}

function gear(piece) {
  const { slot, tier, rank } = piece
  const { name, description } = equipment[slot][tier]
  return `<span class="tradePiece loot" style="--shine:${gearColors[tier]}" title="${esc(
    systemText(description),
  )}">
    ${itemTile(slot, tier)}<b>${esc(name)}${rank ? ' +' + rank : ''}</b></span>`
}

function editor(w, p, other, offer) {
  const owned = Object.keys(equipment).flatMap((slot) =>
    p[slot + 's']
      .filter((tier) => tier && tier !== p[slot])
      .map((tier) => ({ slot, tier, rank: p.forged[slot][tier] })),
  )
  const inputs = stacks.map(({ id, name, icon }, i) => {
    const max = counts(p)[i]
    return `<label>${icon}<span>${name} <small>× ${max}</small></span>
      <input id="offer${id}" aria-label="${tr('market.offerQuantity', {
      name: name.toLowerCase(),
    })}" inputmode="numeric" min="0" max="${max}"
        type="number" value="${counts(offer)[i]}" ${max ? '' : 'disabled'}></label>`
  })
  const pieces = owned.map((piece) => {
    const { slot, tier, rank } = piece
    const checked = offer.gear.some((g) => g.slot === slot && g.tier === tier)
    const blocked = !w.publicRealm && duplicate(w, other, slot, tier)
    return `<label><input type="checkbox" data-slot="${slot}" data-tier="${tier}" data-rank="${rank}"
      ${checked ? 'checked' : ''} ${blocked ? 'disabled' : ''}>
      ${gear(piece)}${blocked ? `<small>${tr('market.alreadyHeld')}</small>` : ''}</label>`
  })
  return `<div class="tradeStacks">${inputs.join('')}</div>
    ${pieces.length ? `<div class="tradeGear">${pieces.join('')}</div>` : ''}
    <small>${
      pieces.length ? tr('market.forgeRanksGoWithTheGear') : tr('market.unequipANonStarterItemBefore')
    }</small>
    ${
      owned.some((g) => g.tier >= 6)
        ? `<small class="tradeCaution">${tr('market.aQuestWillNotReplaceA')}</small>`
        : ''
    }`
}

function published(title, offer, ready) {
  const quantities = counts(offer)
  return `<section class="tradeSide ${ready ? 'sealed' : ''}">
    <div class="tradeName">${title}<span>${
    ready ? tr('market.confirmed') : tr('market.reviewing')
  }</span></div>
    ${isEmpty(offer) ? `<small>${tr('market.nothingOffered')}</small>` : ''}
    ${stacks
      .map(({ name, icon }, i) =>
        quantities[i] ? `<div class="tradeLine">${icon}${name} <b>× ${quantities[i]}</b></div>` : '',
      )
      .join('')}
    ${offer.gear.map(gear).join('')}</section>`
}

function receipt(offer) {
  const amounts = counts(offer)
  const items = stacks.flatMap(({ name }, i) => (amounts[i] ? [name + ' × ' + amounts[i]] : []))
  for (const { slot, tier, rank } of offer.gear)
    items.push(equipment[slot][tier].name + (rank ? ' +' + rank : ''))
  return esc(items.join(' · ') || tr('market.nothing'))
}

function draft(root) {
  const [gold, potions, ...scrolls] = stacks.map(({ id }) => {
    const input = root.querySelector('#offer' + id)
    return input.validity.valid ? Number(input.value) : NaN
  })
  const gear = [...root.querySelectorAll('input:checked')].map(({ dataset: d }) => ({
    slot: d.slot,
    tier: +d.tier,
    rank: +d.rank,
  }))
  return { gold, potions, scrolls, gear }
}

export function createExchange(state, send, toast, decorate) {
  let session, expires, message, complete, posting, inviting, abandon, viewKey, formKey, reviewTimer
  let summary = ''
  const root = () => document.querySelector('#exchange')
  const side = () => session.players.indexOf(state.me)
  function act(action, details) {
    send({ type: 'trade', action, id: session?.id, rev: session?.rev, ...details })
  }
  function status(text = message) {
    const node = root()?.querySelector('.tradeStatus')
    if (!node) return
    node.textContent = text || ''
    node.classList.toggle('success', !!complete)
  }

  // A local draft is never a confirmed offer. Only allow confirmation of the
  // two versions acknowledged by the server, including the displayed ranks.
  function controls() {
    const el = root()
    if (!el?.querySelector('#offerGold')) return
    const i = side()
    const own = session.offers[i],
      opposite = session.offers[1 - i]
    const players = session.players.map((id) => state.world.players[id])
    const proposal = draft(el)
    const dirty = JSON.stringify(proposal) !== JSON.stringify(own)
    const lock = posting || session.ready[i]
    const invalid =
      dirty &&
      (!counts(proposal).every(Number.isSafeInteger)
        ? tr('market.checkYourQuantities')
        : capacity(players[i], proposal, opposite) ||
          (!state.world.publicRealm && capacity(players[1 - i], opposite, proposal)))
    el.querySelector('fieldset').disabled = !!lock
    el.querySelector('[data-trade=offer]').disabled = !!(lock || !dirty || invalid)
    el.querySelector('[data-trade=confirm]').disabled = !!(
      lock ||
      dirty ||
      reviewTimer ||
      session.offers.every(isEmpty)
    )
    el.querySelector('[data-trade=confirm]').hidden = session.ready[i]
    el.querySelector('[data-trade=withdraw]').hidden = !session.ready[i]
    status(systemText(invalid) || (dirty && !posting ? tr('market.setYourOfferToShareThese') : message))
  }

  function paint() {
    const el = root()
    if (!el) return
    const w = state.world,
      p = w.players[state.me]
    const other = session && w.players[session.players[1 - side()]]
    const key = !state.code
      ? 'solo'
      : !session
      ? roster(w, p)
      : !other
      ? 'waiting'
      : session.id + session.open
    if (key !== viewKey) {
      viewKey = key
      formKey = null
      if (!state.code) el.innerHTML = `<p>${tr('market.joinAMultiplayerWorldToTrade')}</p>`
      else if (!session) el.innerHTML = key
      else if (!other) el.innerHTML = `<p>${tr('market.waitingForTheOtherMage')}</p>`
      else if (!session.open)
        el.innerHTML = `<p class="lore">${
          side() === 0
            ? `${tr('market.waitingFor')} ` + mage(w, other) + ` ${tr('market.toAccept')}`
            : mage(w, other) + ` ${tr('market.invitesYouToTrade')}`
        }</p>
        <small>${tr('market.onlyYourFinalConfirmationCanTransfer')}</small>
        <div class="tradeActions">${side() ? button('accept', tr('market.acceptInvite')) : ''}
        ${button(
          'cancel',
          side() ? tr('market.decline') : tr('market.cancelTrade'),
          'tradeCancel',
        )}</div><small class="tradeTime"></small>`
      else
        el.innerHTML = `<div class="tradeWorkspace">
        <div><h3>${tr('market.yourInventory')}</h3><fieldset aria-label="${tr(
          'market.makeAnOffer',
        )}"></fieldset>
          ${button('offer', tr('market.setOffer'))}</div>
        <div><h3>${tr('market.tradeWith')} ${mage(w, other)}</h3><div class="tradeReview"></div>
          <small class="tradeTerms"></small>
          ${button('confirm', tr('market.confirmTrade'), 'primary')}${button(
          'withdraw',
          tr('market.undoConfirmation'),
        )}</div>
        </div><div class="tradeFooter"><small class="tradeTime"></small>${button(
          'cancel',
          tr('market.cancelTrade'),
          'tradeCancel',
        )}</div>`
      el.insertAdjacentHTML('beforeend', '<div class="tradeStatus" role="status"></div>')
      if (complete) el.insertAdjacentHTML('beforeend', summary)
      status()
    }
    if (!other || !session.open) return
    const i = side()
    // Updating the other side must not discard a half-written number here.
    const signature = JSON.stringify(session.offers[i])
    if (formKey !== signature) {
      el.querySelector('fieldset').innerHTML = editor(w, p, other, session.offers[i])
      formKey = signature
    }
    el.querySelector('.tradeReview').innerHTML =
      published(tr('market.youGive'), session.offers[i], session.ready[i]) +
      published(tr('market.youReceive'), session.offers[1 - i], session.ready[1 - i])
    const terms = el.querySelector('.tradeTerms')
    const gift = !isEmpty(session.offers[i]) && isEmpty(session.offers[1 - i])
    terms.classList.toggle('tradeCaution', gift)
    terms.textContent = gift
      ? tr('market.thisIsAGiftYouWill')
      : tr('market.changingAnOfferClearsBothConfirmations')
    decorate()
    controls()
  }

  function refresh() {
    const el = root()
    if (!el) return
    if (!session || viewKey === 'waiting') paint()
    const timer = el.querySelector('.tradeTime')
    if (timer) {
      const t = Math.max(0, Math.ceil((expires - performance.now()) / 1000))
      timer.textContent =
        `${tr('market.expiresIn')} ` + Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0')
    }
  }

  function receive(m) {
    const old = session
    if (m.complete && old?.open) {
      const i = side()
      summary = `<div class="tradeReceipt">
        <div class="row"><b>${tr('market.given')}</b><span>${receipt(old.offers[i])}</span></div>
        <div class="row"><b>${tr('market.received')}</b><span>${receipt(old.offers[1 - i])}</span></div>
      </div>`
    } else summary = ''
    session = m.trade
    posting = inviting = false
    complete = m.complete
    message = systemText(m.message) || ''
    if (session) {
      expires = performance.now() + session.seconds * 1000
      if (abandon) {
        abandon = false
        act('cancel')
        return
      }
      if (!session.open && side() === 1 && old?.id !== session.id && !root()) {
        const partner = state.world.players[session.players[0]]
        toast(
          tr('market.tradeInvitation'),
          (partner?.name || tr('market.aMage')) + ` ${tr('market.partyTradeV')}`,
          7500,
        )
      }
      if (session.open && old?.open && session.rev !== old.rev) {
        if (old.ready.some(Boolean)) message ||= tr('market.confirmationsClearedCheckBothOffers')
        // A click already in progress must not approve changed terms.
        clearTimeout(reviewTimer)
        reviewTimer = setTimeout(() => {
          reviewTimer = null
          if (session?.open) controls()
        }, 650)
      }
    } else {
      abandon = false
      if (!root() && message && m.message !== 'Trade cancelled.') toast(message)
    }
    document.body.classList.toggle('tradePending', !!session)
    paint()
    status(message)
    refresh()
  }

  document.addEventListener('input', (e) => {
    if (!e.target.closest('#exchange fieldset')) return
    message = ''
    controls()
  })
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('#exchange [data-trade]')
    if (!btn || btn.disabled) return
    const { trade: action, target } = btn.dataset
    if (action === 'invite' && !session && !inviting) {
      inviting = true
      return act('invite', { target })
    }
    if (!session) return
    if (action === 'offer') {
      act(action, { offer: draft(root()) })
      posting = true
      controls()
    } else act(action)
  })

  return {
    html() {
      viewKey = formKey = null
      if (!session) message = ''
      return '<div id="exchange"></div>'
    },
    refresh() {
      if (!viewKey) paint()
      refresh()
    },
    receive,
    leave() {
      if (inviting) abandon = true
      if (session) act('cancel')
    },
    reset() {
      clearTimeout(reviewTimer)
      reviewTimer = null
      summary = ''
      session = viewKey = formKey = message = null
      posting = inviting = abandon = complete = false
      document.body.classList.remove('tradePending')
    },
  }
}
