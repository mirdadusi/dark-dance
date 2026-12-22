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

const tabs = { browse: 'Browse', sell: 'Sell', mine: 'My listings' }
const kinds = {
  all: 'All items',
  weapon: 'Weapons',
  armor: 'Armor',
  potion: 'Potions',
  scroll: 'Scrolls',
}
const verbs = {
  list: ['Review listing', 'Confirm listing'],
  buy: ['Buy', 'Confirm purchase'],
  cancel: ['Cancel', 'Confirm cancellation'],
  collect: ['Collect return'],
}
const key = (item) => item.id ?? [item.slot, item.tier, item.rank].join('-')
const coin = '<i class="marketCoin" aria-hidden="true"></i>'
const gold = (n) => `<span class="marketPrice">${coin}${n.toLocaleString('en-US')} gold</span>`
const shine = (item) =>
  item.slot === 'potion' ? '#ef937a' : itemInfo(item).color || gearColors[item.tier]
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
  `<button type="button" class="${cls}" data-market="${action}" ${disabled ? 'disabled' : ''}>${text}</button>`

function remaining(ms) {
  if (ms <= 0) return 'Ready to collect'
  const minutes = Math.ceil(ms / 60_000)
  if (minutes > 1440) return Math.ceil(minutes / 1440) + ' days left'
  if (minutes > 60) return Math.ceil(minutes / 60) + ' hours left'
  return minutes + ' min left'
}

function summary(item) {
  if (!isGear(item.slot)) return itemInfo(item).description
  const staff = item.slot === 'weapon'
  const bonus = itemInfo(item).bonus + item.rank * (staff ? 2 : 1)
  const rarity = ['Common', 'Uncommon', 'Rare', 'Epic'][item.tier] || 'Legendary'
  return `${rarity} · +${bonus} ${staff ? 'spell power' : 'armor'}`
}

function row(item, selected, now) {
  const expiry = item.expires <= now
  const who = item.mine ? 'Your listing' : esc(item.seller)
  const tag = item.id
    ? expiry
      ? 'Held for you'
      : who + ' · ' + remaining(item.expires - now)
    : isGear(item.slot)
      ? summary(item)
      : item.count + ' in your bag'
  return `<button type="button" class="marketItem" data-market="choose" data-key="${key(item)}"
      style="--shine:${shine(item)}" aria-pressed="${selected}">
    ${art(item)}<span><b>${name(item)}${item.id && item.count > 1 ? ' × ' + item.count : ''}</b>
      <small>${tag}</small></span>${item.id ? (expiry ? '<strong>Return</strong>' : gold(item.price)) : ''}
    </button>`
}

function empty(tab, filtered) {
  const content = filtered
    ? [
        'No offers in this category',
        'Choose another item type or see the whole market.',
        button('all', 'All items'),
      ]
    : tab === 'sell'
      ? [
          'Your bag is empty',
          'Find potions, scrolls and spare equipment to sell. Equipped gear stays with you.',
          button('browse', 'Browse'),
        ]
      : tab === 'mine'
        ? [
            'No active listings',
            'List a spare item to earn gold, even while you are away.',
            button('sell', 'Sell an item'),
          ]
        : [
            'Be the first to sell',
            'Offer potions, scrolls or spare gear to mages across the realm.',
            button('sell', 'Sell an item'),
          ]
  return `<div class="marketEmpty">
    <div class="marketDisplay" aria-hidden="true">${art({ slot: 'scroll', tier: 0 })}${itemTile('potion', 0)}${itemTile('armor', 7)}</div>
    <p class="lore">${content[0]}</p><small>${content[1]}</small>${content[2]}</div>`
}

function receipts(sales) {
  if (!sales.length) return ''
  return `<div class="marketReceipts"><h3>Recent sales</h3>${sales
    .map((item) => `<div><span>${name(item)} × ${item.count}</span>${gold(item.price)}</div>`)
    .join('')}
    <small>Gold goes straight to your purse.</small></div>`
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
      ? 'Your item returns to your bag. If it is full, collect the item here later.'
      : sell
        ? `The market holds this item for ${LISTING_DAYS} days. Collect unsold items in My listings.`
        : active
          ? 'Sold by ' + esc(item.seller) + ' · ' + remaining(item.expires - now)
          : 'This item is no longer for sale.'
  const form =
    sell && !confirm
      ? `<div class="marketFields">
        ${gear ? '' : `<label>Quantity<input aria-label="Quantity" id="marketCount" type="number" inputmode="numeric" min="1" max="${stockCount}" value="1" required></label>`}
        <label>Total price<input aria-label="Total price" id="marketPrice" type="number" inputmode="numeric" min="1" max="${MAX_PRICE}" placeholder="Gold" required></label>
       </div>`
      : `<div class="marketTotal"><span>Quantity <b>${goods.count}</b></span>${active || sell ? gold(goods.price) : ''}</div>`
  return `<section class="marketDetail" style="--shine:${shine(item)}">
    ${confirm ? '' : button('shelf', '‹ Back', 'marketBack')}
    <div class="marketArt">${art(item)}</div>
    <h3>${name(item)}</h3>
    <small>${summary(item)}</small>
    ${gear ? `<small class="marketStory">${esc(itemInfo(item).description)}</small>` : ''}
    ${form}
    <small>${note}</small>
    ${sell && item.tier >= 6 ? '<small class="marketWarning">A completed quest won’t award this item again.</small>' : ''}
    ${blocked ? `<small class="marketWarning">${esc(blocked)}</small>` : ''}
    <div class="marketActions">
    ${confirm ? button('edit', sell ? 'Edit' : 'Back', 'marketEdit', busy) : ''}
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
      root().querySelector('.marketDesk').innerHTML = button('reload', 'Reload')
      status('No reply. Reload to check your listings and recent sales.')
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
    if (tab === 'sell')
      return ownCount >= STALL_SIZE ? 'Collect returns or cancel an offer with the mage who posted it.' : ''
    if (item.mine && item.expires > now) return ''
    if (!item.mine && p.gold < item.price) return 'You need ' + (item.price - p.gold) + ' more gold.'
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
      if (!pending) status('That item is no longer available.')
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
        <select id="marketKind" aria-label="Item type">${options(kinds, filter)}</select>
        <select id="marketSort" aria-label="Sort listings">${options(
          { new: 'Newest', low: 'Lowest price', high: 'Highest price' },
          order,
        )}</select></div>`
        : `<small class="marketLimit">${accountSpaces} / ${STALL_SIZE} account spaces · ${
            tab === 'sell' ? 'Spare gear only' : 'This character’s offers'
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
    if (m.sold && !root()) toast('Marketplace', m.sold)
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
    if (!snapshot) root().querySelector('.marketDesk').innerHTML = button('reload', 'Reload')
    paint()
    if (m.message || m.sold) status(m.message || m.sold, !!(m.complete || m.sold))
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
          return status('Choose up to ' + item.count + ' and a total price of 1–999,999 gold.')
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
        <div class="marketDesk"><small>Opening the marketplace…</small></div></div>`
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
