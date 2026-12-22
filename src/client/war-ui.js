import { t as tr, label } from '../i18n/index.js'
import { CASTLES } from '../world/places.js'
import { isFighter, siegeTarget } from '../core/siege.js'
import { esc } from './expansion.js'

const btn = (action, label, style = 'framed') =>
  `<button class="${style}" data-do="war:${action}">${label}</button>`
const timer = (time) => Math.floor(Math.ceil(time) / 60) + ':' + String(Math.ceil(time) % 60).padStart(2, '0')
const side = (clan) =>
  `<span class="warSide"><i class="banner" style="--flag:${clan.color}"></i>${esc(clan.name)}</span>`

export function warPanel(w, p) {
  const { war, clans } = w
  const head = '<div class="panorama siegeArt"></div>'
  const help = `<small>${tr('market.bothClansMustAgreeAttackersHold')}</small>`
  if (war) {
    const { id, attack, defend, castle, phase, caller } = war
    const involved = [attack, defend].includes(p.clan)
    const buttons =
      phase === 'challenge'
        ? p.clan === defend
          ? btn('accept:' + id, tr('market.acceptDefend'), 'primary') +
            btn('cancel:' + id, tr('market.decline'))
          : p.id === caller
          ? btn('cancel:' + id, tr('market.withdrawChallenge'))
          : ''
        : isFighter(w, p)
        ? `<button data-do="done" class="framed">${tr('market.backToBattle')}</button>`
        : involved
        ? btn('rally:' + id, tr('market.joinSiege'), 'primary')
        : ''
    return (
      head +
      `<div class="warDeck"><h3>${CASTLES[castle].name} · ${
        phase === 'challenge' ? tr('market.challenge') : tr('market.siege')
      }</h3>
      <div class="warDuel">${side(clans[attack])}<span>⚔</span>${side(clans[defend])}</div>
      <p id="battleInfo"></p>${help}
      <div class="warActions">${buttons}</div>
      ${
        phase === 'challenge' && involved
          ? `<small>${tr('market.acceptingTransportsTheChallengerAndDefender')}</small>`
          : ''
      }
      </div>`
    )
  }
  const contenders = Object.values(clans).filter((c) => c.id !== p.clan)
  const challengers = contenders
    .map((c) => {
      const online = c.members.filter((id) => (w.clanRoster ?? w.players)[id]).length
      const choices = CASTLES.map((castle, i) => {
        const holder = w.crowns[i]?.clan
        return online && (!holder || holder === c.id) ? btn('challenge:' + i + ':' + c.id, castle.name) : ''
      }).join('')
      return `<div class="rival"><div>${side(c)}<small>${online} ${tr('market.online')} ${c.wins || 0} ${tr(
        'market.wins',
      )}</small></div>
      <div class="warActions">${
        choices || '<small>' + (online ? tr('market.noEligibleCastles') : tr('market.offline')) + '</small>'
      }</div></div>`
    })
    .join('')
  return (
    head +
    `<div class="warDeck"><h3>${tr('market.castleSiege')}</h3>${help}
  ${
    challengers
      ? `<p>${tr('market.chooseARivalSCastleOr')}</p>` + challengers
      : `<p>${tr('market.inviteAFriendAndHaveThem')}</p><button class="framed" data-do="party">${tr(
          'market.inviteFriends',
        )}</button>`
  }
  </div>`
  )
}

// Change the text and capture bar independently of the clan form or scroll position.
export function updateWar(w, p) {
  const { war } = w
  const hud = document.querySelector('#battle')
  const fighting = isFighter(w, p)
  const show = war && [war.attack, war.defend].includes(p.clan)
  hud.hidden = !show
  document.querySelector('#locality').hidden = fighting
  if (!war) return
  const attack = p.clan === war.attack
  const challenge = war.phase === 'challenge'
  const target = siegeTarget(war)
  const inZone = Math.hypot(p.x - target.x, p.z - target.z) <= target.radius
  const left = timer(war.remaining)
  const status = challenge
    ? attack
      ? tr('market.challengeSent')
      : tr('market.defendYourColorsG')
    : war.paused
    ? `${tr('market.reconnecting')} ` + Math.ceil(war.grace) + 's'
    : !fighting
    ? tr('market.joinTheSiegeG')
    : p.hp <= 0
    ? `${tr('market.returnIn')} ` + Math.ceil(p.respawn || 0) + 's'
    : war.prep
    ? `${tr('market.prepare')} ` + Math.ceil(war.prep) + 's'
    : p.frozen
    ? `${tr('market.frozen')} ` + Math.ceil(p.frozen) + 's'
    : war.contested
    ? tr('market.contested', { site: label(target.name) })
    : (inZone
        ? `${tr('market.holdingThe')} `
        : attack
        ? `${tr('market.captureThe')} `
        : `${tr('market.defendThe')} `) +
      label(target.name).toLowerCase() +
      ' · ' +
      Math.floor(war.progress) +
      '/' +
      target.seconds +
      's'
  const title = CASTLES[war.castle].name + ' · ' + left
  const put = (el, text) => {
    if (el && el.textContent !== text) el.textContent = text
  }
  put(
    document.querySelector('#battleInfo'),
    (challenge
      ? `${tr('market.expiresIn')} ` + left
      : `${tr('market.kills')} ` + war.kills.join(' – ') + ' · ' + left) +
      ' · ' +
      status,
  )
  if (!show) return
  put(hud.querySelector('b'), title)
  put(hud.querySelector('span'), status)
  hud.classList.toggle('joined', fighting)
  hud.querySelector('em').style.width = Math.min(100, (100 * war.progress) / target.seconds) + '%'
}
