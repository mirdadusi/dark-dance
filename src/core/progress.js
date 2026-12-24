// Durability belongs to the simulation result. Keep it out of saved worlds
// and player messages, including the text that older clients translate.
const hints = new WeakSet()
const choices = new WeakSet()

export const isPuzzleHint = event => hints.has(event)
export const hasCharacterChoice = events => choices.has(events)
export function recordCharacterChoice(events) {
  choices.add(events)
}

function message(p, name, text) {
  return { type: 'quest', id: p.id, x: p.x, z: p.z, name, message: text }
}

export function questMessage(events, p, name, text) {
  events.push(message(p, name, text))
}

// Only use this for feedback that leaves the puzzle unchanged.
export function puzzleHint(events, p, name, text) {
  const event = message(p, name, text)
  hints.add(event)
  events.push(event)
}
