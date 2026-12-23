// Independent of the module graph so the player can retry even if it fails to load.
// The older Android and iOS shells release their cover when this panel is present.
;(function () {
  const page = document.documentElement
  const panel = document.getElementById('launch')
  if (!panel || page.dataset.startup !== 'loading') return

  let cs = /^cs(-|$)/i.test(navigator.language)
  try {
    const saved = JSON.parse(localStorage.getItem('dd.language'))
    if (saved === 'en' || saved === 'cs') cs = saved === 'cs'
  } catch {
    // Match the game when the browser restricts storage.
  }
  if (cs) {
    panel.lang = 'cs'
    for (const el of panel.querySelectorAll('[data-cs]')) el.textContent = el.dataset.cs
  }
  panel.querySelector('button').addEventListener('click', () => location.reload())

  function unavailable() {
    if (!panel.isConnected || page.dataset.startup !== 'loading') return
    const status = panel.querySelector('[role=status]')
    status.textContent = cs ? status.dataset.errorCs : status.dataset.error
    page.dataset.startup = 'error'
  }
  const main = document.querySelector('script[type=module][src]')
  if (main) main.addEventListener('error', unavailable, { once: true })
  // Match the native deadline. A slower dictionary can still arrive during this window.
  setTimeout(unavailable, 35000)
})()
