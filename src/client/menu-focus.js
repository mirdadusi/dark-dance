// The same dialog hosts every menu. Remember commands across a rebuild,
// never the detached form or its contents.
const controls = 'button, input, select, textarea, a[href], summary, [tabindex]'
// A closed <details> can still report layout boxes for hidden descendants.
const reachable = el =>
  el.tabIndex >= 0 && !el.matches(':disabled') &&
  !el.closest('[inert], details:not([open]) > :not(summary)') &&
  el.getClientRects().length && getComputedStyle(el).visibility === 'visible'

export function menuFocus(panel, home, play) {
  const parents = new Map()
  let launcher
  panel.tabIndex = -1
  document.addEventListener('keydown', event => {
    if (event.key !== 'Tab' || event.defaultPrevented || event.isComposing ||
        event.altKey || event.ctrlKey || event.metaKey || panel.parentElement.hidden) return
    // Include newly revealed options and skip collapsed details. WebKit
    // may otherwise skip buttons entirely with default keyboard settings.
    const items = [...panel.querySelectorAll(controls)].filter(reachable)
    const index = items.indexOf(document.activeElement)
    const next = event.shiftKey ? (index <= 0 ? items.length : index) - 1 : index + 1
    event.preventDefault()
    const target = items[next] ?? items[0] ?? panel
    target.focus()
  })

  return (previous, next, parent) => {
    const active = document.activeElement
    if (!previous) launcher = active.matches('button') ? active : null
    const bookmark = panel.contains(active) && active !== panel &&
      (active.id ? '#' + CSS.escape(active.id) :
        active.dataset.do ? '[data-do="' + CSS.escape(active.dataset.do) + '"]' : null)
    if (previous && parent === previous) parents.set(previous, bookmark)
    const restore = previous === next ? bookmark : parents.get(next)
    parents.delete(next)
    home.inert = play.inert = !!next
    if (!next) {
      parents.clear()
      launcher?.focus({ preventScroll: true })
      launcher = null
      return
    }

    return () => {
      const target = restore && panel.querySelector(restore)
      if (target && reachable(target)) target.focus()
      else panel.focus({ preventScroll: true })
    }
  }
}
