import { t as tr, message as systemText } from '../i18n/index.js'
import './market.css'
import { esc, itemTile } from './expansion.js'
import { gearColors } from '../render/palette.js'
import {
  isGear,
  itemInfo,
  LISTING_DAYS,
  marketBlock,
  MAX_PRICE,
  receiveBlock,
  STALL_SIZE,
  stock,
  validLot,
} from '../core/market-rules.js'

const tabs = { browse: tr('market.browse'), sell: tr('market.sell'), mine: tr('market.myListings') }
const kinds = {
  all: tr('market.allItems'),
  weapon: tr('market.weapons'),
  armor: tr('market.armor'),
  potion: tr('market.potions'),
  scroll: tr('market.scrolls'),
}
const verbs = {
  list: [tr('market.reviewListing'), tr('market.confirmListing')],
  buy: [tr('market.buy'), tr('market.confirmPurchase')],
  cancel: [tr('market.cancel'), tr('market.confirmCancellation')],
  collect: [tr('market.collectReturn')],
}
const key = (item) => item.id ?? [item.slot, item.tier, item.rank].join('-')
const coin = '<i class="marketCoin" aria-hidden="true"></i>'
const gold = (n) => `<span class="marketPrice">${coin}${n.toLocaleString('en-US')} gold</span>`
const shine = (item) => (item.slot === 'potion' ? '#ef937a' : itemInfo(item).color || gearColors[item.tier])
const name = (item) => esc(itemInfo(item).name) + (item.rank ? ' +' + item.rank : '')
const art = ({ slot, tier }) =>
  slot === 'scroll'
    ? `<span class="huntArt" style="background-position:${tier * 50}% 100%"></span>`
    : itemTile(slot, tier)
const options = (values, active) =>
  Object.entries(values)
    .map(([k, v]) => `<option value="${k}" ${k === active ? 'selected' : ''}>${v}</option>`)
    .join('')
const button = (action, text, cls = 'framed', disabled = false) =>
  `<button type="button" class="${cls}" data-market="${action}" ${
    disabled ? 'disabled' : ''
  }>${text}</button>`

function remaining(ms) {
  if (ms <= 0) return tr('market.readyToCollect')
  const minutes = Math.ceil(ms / 60_000)
  if (minutes > 1440) return Math.ceil(minutes / 1440) + ` ${tr('market.daysLeft')}`
  if (minutes > 60) return Math.ceil(minutes / 60) + ` ${tr('market.hoursLeft')}`
  return minutes + ` ${tr('market.minLeft')}`
}

function summary(item) {
  if (!isGear(item.slot)) return systemText(itemInfo(item).description)
  const staff = item.slot === 'weapon'
  const bonus = itemInfo(item).bonus + item.rank * (staff ? 2 : 1)
  const rarity =
    [tr('market.common'), tr('market.uncommon'), tr('market.rare'), tr('market.epic')][item.tier] ||
    tr('market.legendary')
  return `${rarity} · +${bonus} ${staff ? tr('market.spellPower') : tr('market.protection')}`
}

function row(item, selected, now) {
  const expiry = item.expires <= now
  const who = item.mine ? tr('market.yourListing') : esc(item.seller)
  const tag = item.id
    ? expiry
      ? tr('market.heldForYou')
      : who + ' · ' + remaining(item.expires - now)
    : isGear(item.slot)
    ? summary(item)
    : item.count + ` ${tr('market.inYourBag')}`
  return `<button type="button" class="marketItem" data-market="choose" data-key="${key(item)}"
      style="--shine:${shine(item)}" aria-pressed="${selected}">
    ${art(item)}<span><b>${name(item)}${item.id && item.count > 1 ? ' × ' + item.count : ''}</b>
      <small>${tag}</small></span>${
    item.id ? (expiry ? `<strong>${tr('market.return')}</strong>` : gold(item.price)) : ''
  }
    </button>`
}

function empty(tab, filtered) {
  const content = filtered
    ? [
        tr('market.noOffersInThisCategory'),
        tr('market.chooseAnotherItemTypeOrSee'),
        button('all', tr('market.allItems')),
      ]
    : tab === 'sell'
    ? [
        tr('market.yourBagIsEmpty'),
        tr('market.findPotionsScrollsAndSpareEquipment'),
        button('browse', tr('market.browse')),
      ]
    : tab === 'mine'
    ? [
        tr('market.noActiveListings'),
        tr('market.listASpareItemToEarn'),
        button('sell', tr('market.sellAnItem')),
      ]
    : [
        tr('market.beTheFirstToSell'),
        tr('market.offerPotionsScrollsOrSpareGear'),
        button('sell', tr('market.sellAnItem')),
      ]
  return `<div class="marketEmpty">
    <div class="marketDisplay" aria-hidden="true">${art({ slot: 'scroll', tier: 0 })}${itemTile(
    'potion',
    0,
  )}${itemTile('armor', 7)}</div>
    <p class="lore">${content[0]}</p><small>${content[1]}</small>${content[2]}</div>`
}

function receipts(sales) {
  if (!sales.length) return ''
  return `<div class="marketReceipts"><h3>${tr('market.recentSales')}</h3>${sales
    .map((item) => `<div><span>${name(item)} × ${item.count}</span>${gold(item.price)}</div>`)
    .join('')}
    <small>${tr('market.goldGoesStraightToYourPurse')}</small></div>`
}

function detail(item, now, reviewing, blocked, busy) {
  const sell = !item.id
  const active = item.expires > now
  const action = sell ? 'list' : !item.mine ? 'buy' : active ? 'cancel' : 'collect'
  const confirm = reviewing && reviewing.action === action
  const goods = confirm ? reviewing : item
  const stockCount = sell ? item.count : 0
  const gear = isGear(item.slot)
  const note =
    action === 'cancel'
      ? tr('market.yourItemReturnsToYourBag')
      : sell
      ? `${tr('market.theMarketHoldsThisItemFor')} ${LISTING_DAYS} ${tr('market.daysCollectUnsoldItemsInMy')}`
      : active
      ? `${tr('market.soldBy')} ` + esc(item.seller) + ' · ' + remaining(item.expires - now)
      : tr('market.thisItemIsNoLongerFor')
  const form =
    sell && !confirm
      ? `<div class="marketFields">
        ${
          gear
            ? ''
            : `<label>${tr('market.quantity')}<input aria-label="${tr(
                'market.quantity',
              )}" id="marketCount" type="number" inputmode="numeric" min="1" max="${stockCount}" value="1" required></label>`
        }
        <label>${tr('market.totalPrice')}<input aria-label="${tr(
          'market.totalPrice',
        )}" id="marketPrice" type="number" inputmode="numeric" min="1" max="${MAX_PRICE}" placeholder="${tr(
          'market.gold',
        )}" required></label>
       </div>`
      : `<div class="marketTotal"><span>${tr('market.quantity')} <b>${goods.count}</b></span>${
          active || sell ? gold(goods.price) : ''
        }</div>`
  return `<section class="marketDetail" style="--shine:${shine(item)}">
    ${confirm ? '' : button('shelf', tr('market.back'), 'marketBack')}
    <div class="marketArt">${art(item)}</div>
    <h3>${name(item)}</h3>
    <small>${summary(item)}</small>
    ${gear ? `<small class="marketStory">${esc(systemText(itemInfo(item).description))}</small>` : ''}
    ${form}
    <small>${note}</small>
    ${
      sell && item.tier >= 6
        ? `<small class="marketWarning">${tr('market.aCompletedQuestWonTAward')}</small>`
        : ''
    }
    ${blocked ? `<small class="marketWarning">${esc(systemText(blocked))}</small>` : ''}
    <div class="marketActions">
    ${confirm ? button('edit', sell ? tr('market.edit') : tr('market.back2'), 'marketEdit', busy) : ''}
    ${button(confirm ? 'confirm' : action, verbs[action][confirm ? 1 : 0], 'primary', busy || !!blocked)}
    </div></section>`
}

export function createMarket(state, send, toast, decorate) {
  let tab, filter, order, selected, detailOpen, pending, review, snapshot, signature, timer
  let reviewDelay, responseTimeout
  const root = () => document.querySelector('#market')
  const player = () => state.world.players[state.me]
  const time = () => snapshot.now + performance.now() - snapshot.received
  function sendAction(action, extra) {
    send({ type: 'market', action, nonce: snapshot?.nonce, ...extra })
    if (action === 'close') return
    clearTimeout(responseTimeout)
    // A slow socket can miss an update. Read a fresh snapshot, never retry a purchase.
    responseTimeout = setTimeout(() => {
      if (!root()) return
      reset()
      root().querySelector('.marketDesk').innerHTML = button('reload', tr('market.reload'))
      status(tr('market.noReplyReloadToCheckYour'))
    }, 8000)
  }
  function reset() {
    clearTimeout(responseTimeout)
    tab = 'browse'
    filter = 'all'
    order = 'new'
    snapshot = signature = null
    choose(null)
    pending = false
  }
  function choose(id) {
    clearTimeout(reviewDelay)
    reviewDelay = null
    selected = id
    detailOpen = !!id
    review = null
  }
  function preview(draft) {
    review = draft
    clearTimeout(reviewDelay)
    // A second click already in flight must not confirm the first click.
    reviewDelay = setTimeout(() => {
      reviewDelay = null
      if (review) paint()
    }, 400)
  }
  function status(text = '', ok = false) {
    const node = root()?.querySelector('.marketStatus')
    if (!node) return
    node.textContent = text
    node.classList.toggle('success', ok)
  }
  function items(now) {
    if (tab === 'sell') return stock(player())
    if (tab === 'mine') return snapshot.listings.filter((item) => item.mine)
    const list = snapshot.listings.filter(
      (item) => item.expires > now && (filter === 'all' || item.slot === filter),
    )
    if (order === 'low') list.sort((a, b) => a.price - b.price)
    if (order === 'high') list.sort((a, b) => b.price - a.price)
    return list
  }
  function unavailable(item, p, ownCount, now) {
    const block = marketBlock(state.world, p)
    if (block) return block
    if (tab === 'sell') return ownCount >= STALL_SIZE ? tr('market.collectReturnsOrCancelAnOffer') : ''
    if (item.mine && item.expires > now) return ''
    if (!item.mine && p.gold < item.price)
      return `${tr('market.youNeed')} ` + (item.price - p.gold) + ` ${tr('market.moreGold')}`
    return receiveBlock(state.world, p, item)
  }

  function paint() {
    const el = root()
    if (!el || !snapshot) return
    const now = time()
    const p = player()
    const ownCount = snapshot.listings.filter((s) => s.mine).length
    const accountSpaces = snapshot.accountSpaces ?? ownCount
    const list = items(now)
    let item = list.find((s) => key(s) === selected)
    if (selected && !item) {
      choose(null)
      if (!pending) status(tr('market.thatItemIsNoLongerAvailable'))
    }
    item ||= list[0]
    selected = item && key(item)
    // Keep an unfinished price and selection when someone else buys or sells.
    const desk = el.querySelector('.marketDesk')
    const scroll = desk.querySelector('.marketList')?.scrollTop || 0
    const oldInput = desk.querySelector('#marketPrice')
    const focused = document.activeElement?.id
    const count = desk.querySelector('#marketCount')?.value
    for (const [k, label] of Object.entries(tabs)) {
      const btn = el.querySelector('[data-market="' + k + '"]')
      btn.setAttribute('aria-pressed', tab === k)
      btn.textContent = label + (k === 'mine' && ownCount ? ' · ' + ownCount : '')
      btn.disabled = pending
    }
    el.querySelector('.marketPurse').innerHTML = gold(p.gold)
    const tools =
      tab === 'browse'
        ? `<div class="marketFilters">
        <select id="marketKind" aria-label="${tr('market.itemType')}">${options(kinds, filter)}</select>
        <select id="marketSort" aria-label="${tr('market.sortListings')}">${options(
            { new: tr('market.newest'), low: tr('market.lowestPrice'), high: tr('market.highestPrice') },
            order,
          )}</select></div>`
        : `<small class="marketLimit">${accountSpaces} / ${STALL_SIZE} ${tr('market.accountSpaces')} ${
            tab === 'sell' ? tr('market.spareGearOnly') : tr('market.thisCharacterSOffers')
          }</small>`
    desk.classList.toggle('marketFocus', detailOpen && !!item)
    desk.classList.toggle('marketSplit', !!item)
    desk.innerHTML = `<div class="marketShelf">${tools}
        ${
          item
            ? `<div class="marketList">${list.map((s) => row(s, s === item, now)).join('')}</div>`
            : empty(tab, filter !== 'all')
        }
        ${tab === 'mine' ? receipts(snapshot.sales) : ''}</div>
        ${
          item
            ? detail(
                item,
                now,
                review,
                unavailable(item, p, accountSpaces, now),
                pending || !!(review && reviewDelay),
              )
            : ''
        }`
    if (item) desk.querySelector('.marketList').scrollTop = scroll
    const next = desk.querySelector('#marketPrice')
    if (oldInput && next && oldInput.dataset.key === selected) {
      next.value = oldInput.value
      if (count != null) desk.querySelector('#marketCount').value = count
      if (focused === 'marketPrice' || focused === 'marketCount')
        document.getElementById(focused)?.focus({ preventScroll: true })
    }
    if (next) next.dataset.key = selected
    decorate()
    timer = Math.min(now + 60_000, ...snapshot.listings.filter((s) => s.expires > now).map((s) => s.expires))
  }
  function receive(m) {
    if (m.sold && !root()) toast(tr('market.marketplace'), m.sold)
    if (!root()) return
    if (!pending || m.message) clearTimeout(responseTimeout)
    if (m.listings) snapshot = { ...m, received: performance.now() }
    if (m.message) {
      pending = false
      review = null
      if (m.complete) {
        if (m.complete === 'list') tab = 'mine'
        filter = 'all'
        choose(null)
      }
    }
    if (!snapshot) root().querySelector('.marketDesk').innerHTML = button('reload', tr('market.reload'))
    paint()
    if (m.message || m.sold) status(systemText(m.message || m.sold), !!(m.complete || m.sold))
  }
  document.addEventListener('change', (event) => {
    const field = event.target.closest('#market select')
    if (!field || pending) return
    if (field.id === 'marketKind') filter = field.value
    else order = field.value
    status()
    choose(null)
    paint()
  })
  document.addEventListener('click', (event) => {
    const btn = event.target.closest('#market [data-market]')
    if (!btn || btn.disabled || pending) return
    const action = btn.dataset.market
    status()
    if (action === 'reload') return sendAction('open')
    if (Object.hasOwn(tabs, action) || action === 'all') {
      tab = action === 'all' ? 'browse' : action
      filter = 'all'
      choose(null)
    } else if (action === 'choose') choose(btn.dataset.key)
    else if (action === 'shelf') choose(null)
    else if (action === 'edit') {
      const previous = review
      review = null
      paint()
      if (previous?.action === 'list') {
        const price = root().querySelector('#marketPrice')
        const count = root().querySelector('#marketCount')
        if (price) price.value = previous.price
        if (count) count.value = previous.count
      }
      return
    } else {
      const item = items(time()).find((s) => key(s) === selected)
      if (!item) return paint()
      if (action === 'list') {
        const { slot, tier, rank } = item
        const count = root().querySelector('#marketCount')?.valueAsNumber ?? 1
        const price = root().querySelector('#marketPrice').valueAsNumber
        const draft = { action, slot, tier, rank, count, price }
        if (!validLot(draft) || count > item.count)
          return status(`${tr('market.chooseUpTo')} ` + item.count + ` ${tr('market.andATotalPriceOf1')}`)
        preview(draft)
      } else if (action === 'confirm' && review) {
        pending = true
        sendAction(review.action, review)
      } else if (action === 'collect') {
        pending = true
        sendAction(action, { id: item.id })
      } else if (action === 'buy' || action === 'cancel') {
        preview({ action, id: item.id, price: item.price, count: item.count })
      }
    }
    paint()
  })

  return {
    html() {
      reset()
      sendAction('open')
      return `<div id="market"><div class="marketNav">${Object.entries(tabs)
        .map(([k, v]) => button(k, v, 'marketTab', true))
        .join('')}
        <div class="marketPurse"></div></div><div class="marketStatus" role="status"></div>
        <div class="marketDesk"><small>${tr('market.openingTheMarketplace')}</small></div></div>`
    },
    refresh() {
      if (!snapshot) return
      const p = player()
      const next = [
        p.gold,
        p.potions,
        p.scrolls,
        p.weapon,
        p.armor,
        p.weapons,
        p.armors,
        p.forged.weapon,
        p.forged.armor,
        marketBlock(state.world, p),
        state.world.drops.length,
      ].join('|')
      if (signature !== next || time() >= timer) {
        signature = next
        paint()
      }
    },
    receive,
    leave() {
      sendAction('close')
      reset()
    },
    reset,
  }
}
