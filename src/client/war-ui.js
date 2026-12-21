import { CASTLES } from '../world/places.js'
import { isFighter, siegeTarget } from '../core/siege.js'
import { esc } from './expansion.js'

const btn = (action, label, style = 'framed') =>
  `<button class="${style}" data-do="war:${action}">${label}</button>`
const timer = (time) =>
  Math.floor(Math.ceil(time) / 60) + ':' + String(Math.ceil(time) % 60).padStart(2, '0')
const side = (clan) =>
  `<span class="warSide"><i class="banner" style="--flag:${clan.color}"></i>${esc(clan.name)}</span>`

export function warPanel(w, p) {
  const { war, clans } = w
  const head = '<div class="panorama siegeArt"></div>'
  const help =
    '<small>Both clans must agree. Attackers hold the glowing gate for 4 seconds, then the throne for 5. Defenders win by holding out for 2 minutes. Only mages who enter the siege can hurt each other.</small>'
  if (war) {
    const { id, attack, defend, castle, phase, caller } = war
    const involved = [attack, defend].includes(p.clan)
    const buttons =
      phase === 'challenge'
        ? p.clan === defend
          ? btn('accept:' + id, 'Accept & defend', 'primary') + btn('cancel:' + id, 'Decline')
          : p.id === caller
            ? btn('cancel:' + id, 'Withdraw challenge')
            : ''
        : isFighter(w, p)
          ? '<button data-do="done" class="framed">Back to battle</button>'
          : involved
            ? btn('rally:' + id, 'Join siege', 'primary')
            : ''
    return (
      head +
      `<div class="warDeck"><h3>${CASTLES[castle].name} · ${phase === 'challenge' ? 'Challenge' : 'Siege'}</h3>
      <div class="warDuel">${side(clans[attack])}<span>⚔</span>${side(clans[defend])}</div>
      <p id="battleInfo"></p>${help}
      <div class="warActions">${buttons}</div>
      ${phase === 'challenge' && involved ? '<small>Accepting transports the challenger and defender to the castle. Leave combat first.</small>' : ''}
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
      return `<div class="rival"><div>${side(c)}<small>${online} online · ${c.wins || 0} wins</small></div>
      <div class="warActions">${choices || '<small>' + (online ? 'No eligible castles' : 'Offline') + '</small>'}</div></div>`
    })
    .join('')
  return (
    head +
    `<div class="warDeck"><h3>Castle siege</h3>${help}
  ${
    challengers
      ? '<p>Choose a rival’s castle or an unclaimed hall to issue a challenge.</p>' + challengers
      : '<p>Invite a friend and have them found a rival clan.</p><button class="framed" data-do="party">Invite friends</button>'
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
      ? 'Challenge sent'
      : 'Defend your colors · G'
    : war.paused
      ? 'Reconnecting · ' + Math.ceil(war.grace) + 's'
      : !fighting
        ? 'Join the siege · G'
        : p.hp <= 0
          ? 'Return in ' + Math.ceil(p.respawn || 0) + 's'
          : war.prep
            ? 'Prepare · ' + Math.ceil(war.prep) + 's'
            : p.frozen
              ? 'Frozen · ' + Math.ceil(p.frozen) + 's'
              : war.contested
                ? target.name + ' contested'
                : (inZone ? 'Holding the ' : attack ? 'Capture the ' : 'Defend the ') +
                  target.name.toLowerCase() +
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
    (challenge ? 'Expires in ' + left : 'Kills ' + war.kills.join(' – ') + ' · ' + left) + ' · ' + status,
  )
  if (!show) return
  put(hud.querySelector('b'), title)
  put(hud.querySelector('span'), status)
  hud.classList.toggle('joined', fighting)
  hud.querySelector('em').style.width = Math.min(100, (100 * war.progress) / target.seconds) + '%'
}
