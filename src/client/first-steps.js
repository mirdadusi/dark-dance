import { t as tr } from '../i18n/index.js'
const lessons = [
  [tr('ring.walkThreePaces'), tr('ring.moveWithWasdTheLeftStick')],
  [tr('ring.jumpOverALowShot'), tr('ring.pressZOrTapTheDouble')],
  [tr('ring.castASpell'), tr('ring.tapYourFirstSpellOrPress')],
  [tr('ring.openTheMap'), tr('ring.tapTheRoundMapOrPress')],
]
const short = [tr('ring.move3M'), tr('ring.jumpZOr'), tr('ring.cast1OrTap'), tr('ring.openMapM')]
export function firstSteps(read, save, done) {
  let key,
    index = -1,
    origin,
    offer = false
  const choose = (i) => {
    offer = false
    index = i
    save(key, i)
  }
  function advance() {
    if (index < 0) return
    if (index === lessons.length - 1) {
      choose(-1)
      done(tr('ring.firstStepsComplete'), tr('ring.findTheCinderRingInThe'))
    } else choose(index + 1)
  }
  return {
    start(id, p) {
      key = 'steps.' + id
      const value = read(key)
      index = Number.isInteger(value) && lessons[value] ? value : -1
      origin = { x: p.x, z: p.z }
      offer = value == null && p.level === 1 && !p.kills
    },
    begin(p) {
      origin = { x: p.x, z: p.z }
      choose(0)
    },
    skip() {
      choose(-1)
    },
    map() {
      if (index === 3) advance()
    },
    cast() {
      if (index === 2) advance()
    },
    goal(p) {
      if (index === 0 && Math.hypot(p.x - origin.x, p.z - origin.z) >= 3) advance()
      if (index === 1 && p.leap != null) advance()
      if (index >= 0) return [`${tr('ring.firstSteps')} ` + (index + 1) + '/4', short[index]]
      if (offer && Math.hypot(p.x, p.z) < 6 && !p.combat && !p.kills)
        return [tr('ring.newToTheVale'), tr('ring.tryTheOptionalGuide')]
    },
    panel(cmd, lore) {
      if (index >= 0)
        return (
          '<h3>' +
          lessons[index][0] +
          '</h3>' +
          lore(lessons[index][1]) +
          cmd('resumeSteps', tr('ring.continueGuide'), 'primary') +
          cmd('skipSteps', tr('ring.endGuide'))
        )
      return (
        lore(tr('ring.takeFourShortLessonsAsYou')) +
        cmd('beginSteps', tr('ring.startGuide'), 'primary') +
        cmd('skipSteps', tr('ring.exploreOnMyOwn'))
      )
    },
  }
}
