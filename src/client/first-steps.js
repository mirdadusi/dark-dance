const lessons = [
  [
    'Walk three paces',
    'Move with WASD, the left stick or the thumb pad. Drag an empty part of the world to look around.',
  ],
  [
    'Jump over a low shot',
    'Press Z or tap the double chevron. Try jumping now. At the top of a jump, low arrows and strikes can pass below you. Move clear of explosions and heavy slams.',
  ],
  [
    'Cast a spell',
    'Tap your first spell or press 1. You can practise even without a target. New public mages can train safely within 6 m of Sanctuary’s centre until their first kill. Step beyond the boundary to fight. Holding the button repeats your cast.',
  ],
  [
    'Open the map',
    'Tap the round map or press M. Pick a route to start walking. Moving by hand cancels the route.',
  ],
]
const short = ['Move 3 m', 'Jump · Z or ⇈', 'Cast · 1 or tap', 'Open map · M']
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
      done('First steps complete', 'Find the Cinder Ring in the menu to train with a friend.')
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
      if (index >= 0) return ['First steps · ' + (index + 1) + '/4', short[index]]
      if (offer && Math.hypot(p.x, p.z) < 6 && !p.combat && !p.kills)
        return ['New to the Vale?', 'Try the optional guide']
    },
    panel(cmd, lore) {
      if (index >= 0)
        return (
          '<h3>' +
          lessons[index][0] +
          '</h3>' +
          lore(lessons[index][1]) +
          cmd('resumeSteps', 'Continue guide', 'primary') +
          cmd('skipSteps', 'End guide')
        )
      return (
        lore(
          'Take four short lessons as you explore. Follow the gold objective beneath the map and tap it for help at any time. You can skip or replay the guide from the menu.',
        ) +
        cmd('beginSteps', 'Start guide', 'primary') +
        cmd('skipSteps', 'Explore on my own')
      )
    },
  }
}
