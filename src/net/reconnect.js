// Only a one-time return request or a saved party key crosses this boundary.
// Gameplay packets, purchases, form data and passwords are never buffered.
export function reconnect(url, request, ready, failed, dial = url => new WebSocket(url)) {
  const delays = [350, 900, 1800, 3600, 7200, 9000, 9000]
  let index = 0, pending, timer, ended = false
  const deadline = setTimeout(fail, 36_000)

  function detach() {
    clearTimeout(timer)
    if (!pending) return
    const ws = pending
    pending = null
    ws.onopen = ws.onmessage = ws.onclose = null
    return ws
  }
  function cancel() {
    ended = true
    clearTimeout(deadline)
    detach()?.close(1000)
  }
  function fail() {
    if (ended) return
    cancel()
    failed()
  }
  function retry() {
    if (ended) return
    detach()?.close(1000)
    if (index >= delays.length) return fail()
    timer = setTimeout(attempt, delays[index++] + Math.floor(Math.random() * 150))
  }
  function attempt() {
    if (ended) return
    try {
      pending = dial(url)
    } catch {
      return retry()
    }
    const ws = pending
    timer = setTimeout(retry, 4000)
    ws.onopen = () => {
      if (pending === ws) ws.send(JSON.stringify(request))
    }
    ws.onclose = event => {
      if (pending !== ws) return
      if (event.code === 1008 || event.code === 1000) fail()
      else retry()
    }
    ws.onmessage = event => {
      if (pending !== ws) return
      let packet
      try {
        packet = JSON.parse(event.data)
      } catch {
        return fail()
      }
      if (packet?.type === 'error' && (packet.reason === 'inUse' || packet.reason === 'saving')) return retry()
      if (packet?.type !== 'welcome' || !packet.world) return fail()
      detach()
      cancel()
      ready(ws, event)
    }
  }
  retry()
  return cancel
}
