// Both the atlas rehearsal and the codex turn the same portrait canvas.
export function turnModel(actor, current) {
  let start
  actor.onpointerdown = (e) => {
    actor.setPointerCapture(e.pointerId)
    start = e.clientX
  }
  actor.onpointermove = (e) => {
    if (!actor.hasPointerCapture(e.pointerId)) return
    current().yaw += (e.clientX - start) * 0.017
    start = e.clientX
  }
  actor.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      current().yaw += e.key === 'ArrowLeft' ? -0.24 : 0.24
    }
  }
}
