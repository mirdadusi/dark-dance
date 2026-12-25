// The browser can magnify and pan a page without resizing the layout
// viewport. Keep the camera, label coordinates and WebGL buffer in layout
// pixels. Only the presentation of the game follows the smaller window.
export function fitViewport(width, height, visible) {
  if (!(width > 0 && height > 0 && visible?.scale > 1.001 && visible.width > 0 && visible.height > 0))
    return null
  const scale = Math.min(1, visible.width / width, visible.height / height)
  return {
    x: (visible.pageLeft ?? visible.offsetLeft ?? 0) + (visible.width - width * scale) / 2,
    y: (visible.pageTop ?? visible.offsetTop ?? 0) + (visible.height - height * scale) / 2,
    scale,
  }
}

export function surfacePoint(box, width, height, e) {
  if (!box.width || !box.height) return e
  return {
    clientX: (e.clientX - box.left) * width / box.width,
    clientY: (e.clientY - box.top) * height / box.height,
  }
}

export function playViewport(win, root, playing, stop) {
  const visible = win.visualViewport
  let pending = false, transform = '', box
  let width = win.innerWidth, height = win.innerHeight
  function sync() {
    const resized = width !== win.innerWidth || height !== win.innerHeight
    width = win.innerWidth
    height = win.innerHeight
    box = null
    const fit = fitViewport(width, height, visible)
    const next = fit ? `translate(${fit.x}px, ${fit.y}px) scale(${fit.scale})` : ''
    if (!resized && next === transform) return
    if (playing()) stop()
    if (next === transform) return
    transform = next
    const style = root.ownerDocument.body.style
    if (transform) style.setProperty('--play-frame', transform)
    else style.removeProperty('--play-frame')
  }
  function schedule() {
    if (pending) return
    pending = true
    win.requestAnimationFrame(() => {
      pending = false
      sync()
    })
  }
  function point(e) {
    if (!transform) return e
    // Read the actual client-space origin once after each viewport event.
    // Page offsets and pointer offsets need not use the same origin.
    box ??= root.getBoundingClientRect()
    return surfacePoint(box, width, height, e)
  }
  for (const type of ['resize', 'scroll']) visible?.addEventListener(type, schedule)
  for (const type of ['resize', 'scroll', 'orientationchange', 'pageshow', 'focus'])
    win.addEventListener(type, schedule)
  // A returning tab can expose a different area without a resize or focus
  // event. Refresh the transform and cached aim rectangle before input.
  root.ownerDocument.addEventListener('visibilitychange', () => {
    if (!root.ownerDocument.hidden) sync()
  })

  // Safari gesture events are separate from the pointer stream used by
  // the camera. Leave forms, panel scrolling and zoom outside play alone.
  function keepGesture(e) {
    if (playing() && e.cancelable && (e.type !== 'touchmove' || e.touches.length > 1)) e.preventDefault()
  }
  for (const type of ['gesturestart', 'gesturechange', 'touchmove'])
    root.addEventListener(type, keepGesture, { passive: false, capture: true })
  sync()
  return { point, sync }
}
