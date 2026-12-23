// One optional WebGL2 elapsed-time query. Never request a result in the
// frame which issued it, spin, wait on a fence or poll a busy GPU per draw.
export function gpuProfile(gl, record) {
  let ext, query, pending = false, drawing = false, next = 0
  function dispose() {
    if (query && !gl.isContextLost()) gl.deleteQuery(query)
    query = null
  }
  try {
    ext = gl?.getExtension('EXT_disjoint_timer_query_webgl2')
    if (ext) query = gl.createQuery()
  } catch {
    // Some WebViews expose WebGL2 but restrict timing extensions.
    dispose()
  }
  function begin(now) {
    if (!query || now < next) return
    try {
      if (gl.isContextLost()) return dispose()
      if (pending) {
        next = now + 125
        if (!gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) return
        pending = false
        if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) {
          const ns = gl.getQueryParameter(query, gl.QUERY_RESULT)
          if (ns > 0 && Number.isFinite(ns)) record(ns / 1e6)
        }
        next = now + 375
        return
      }
      gl.beginQuery(ext.TIME_ELAPSED_EXT, query)
      drawing = true
    } catch {
      dispose()
    }
  }
  function end() {
    if (!drawing) return
    drawing = false
    try {
      gl.endQuery(ext.TIME_ELAPSED_EXT)
      pending = true
    } catch {
      dispose()
    }
  }
  return { begin, end, dispose }
}
