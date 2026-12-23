import { diagnosticIssues, validReport } from '../net/diagnostics.js'
import { t, language } from '../i18n/index.js'
import { publicGame, isLocal } from '../net/online.js'
import './styles/diagnostic.css'

const choice = issue => '<option value="' + issue + '">' + t('diagnostic.' + issue) + '</option>'
const policy = './privacy.html' + (language === 'cs' ? '#cs' : '')

export function diagnosticPanel(native) {
  return `<section class="diagnostic">
    <label>${t('diagnostic.issue')}<select id="diagnosticIssue">${diagnosticIssues.map(choice).join('')}</select></label>
    <div id="diagnosticSummary"></div>
    <details><summary>${t('diagnostic.details')}</summary>
      <pre id="diagnosticPayload" tabindex="0"></pre>
      <button class="framed" type="button" id="copyDiagnostics">${t('diagnostic.copy')}</button>
      <small id="diagnosticCopyStatus" role="status"></small>
    </details>
    <p id="diagnosticDisclosure">${t('diagnostic.local')}</p>
    <a href="${policy}" target="${native ? '_self' : '_blank'}" rel="noopener noreferrer">${t('entry.fullPolicy')} ↗</a>
    <div id="diagnosticActions" hidden>
      <label class="pledge"><input type="checkbox" id="diagnosticConsent">${t('diagnostic.consent')}</label>
      <button class="primary" type="button" id="sendDiagnostics" disabled>${t('diagnostic.send')}</button>
    </div>
    <div role="status" id="diagnosticStatus" tabindex="-1"></div>
    <button class="framed" type="button" data-do="back">${t('game.close')}</button>
  </section>`
}

function preview(container, report) {
  const { timeline, graphics, session, timing } = report
  const line = (tag, text) => {
    const node = document.createElement(tag)
    node.textContent = text
    container.append(node)
    return node
  }
  line('small', [report.game, report.revision, report.shell, t('diagnostic.' + report.mode)].join(' · '))
  if (timeline.length) {
    const frames = timeline.reduce((sum, item) => sum + item.frames, 0)
    const ms = timeline.reduce((sum, item) => sum + item.ms, 0)
    line('strong', t('diagnostic.rate', { fps: Math.round(frames * 1000 / ms), seconds: Math.max(1, Math.round(ms / 1000)) }))
    const chart = line('div', '')
    chart.className = 'performanceBars'
    chart.setAttribute('aria-hidden', 'true')
    for (const point of timeline) {
      const bar = document.createElement('i')
      const fps = point.frames * 1000 / point.ms
      bar.style.height = Math.min(100, Math.max(3, fps * 100 / 60)) + '%'
      if (point.stalls) bar.className = 'stall'
      chart.append(bar)
    }
    line('small', t('diagnostic.chart'))
    line('span', t('diagnostic.session', {
      stalls: session.stalls, worst: session.longest, width: graphics.width, height: graphics.height,
    }))
    const tail = value => (value === 1023 ? '≥' : '') + value
    line('small', t('game.frameTails', { seconds: session.seconds, p95: tail(session.p95), p99: tail(session.p99) }))
  }
  line('span', t('diagnostic.load', timing))
  if (report.mode === 'online') line('span', t('diagnostic.gap', timing))
  const menu = session?.menu
  if (menu?.longestFrameMs) line('span', t('diagnostic.menuFrames', menu))
  if (menu?.responses) line('span', t('diagnostic.menuResponse', menu))
}

// Checking availability sends no preview fields. Do not follow redirects
// or put any part of a report, invitation or URL fragment into the URL.
const request = {
  credentials: 'omit', cache: 'no-store', mode: 'same-origin', redirect: 'error', referrerPolicy: 'strict-origin',
}
async function available() {
  if (!isLocal && new URL('./', location.href).href !== publicGame) return false
  try {
    const res = await fetch(new URL('realm-status', location.href), request)
    return res.ok && (await res.json()).diagnostics === true
  } catch {
    return false
  }
}

export async function mountDiagnostics(panel, report) {
  const find = id => panel.querySelector('#' + id)
  const issue = find('diagnosticIssue'), payload = find('diagnosticPayload')
  const consent = find('diagnosticConsent'), send = find('sendDiagnostics')
  const actions = find('diagnosticActions'), status = find('diagnosticStatus')
  const disclosure = find('diagnosticDisclosure')
  const copy = find('copyDiagnostics'), copied = find('diagnosticCopyStatus')
  if (!validReport(report)) {
    status.textContent = t('diagnostic.invalid')
    copy.hidden = true
    return
  }
  preview(find('diagnosticSummary'), report)
  let sending = false
  function redraw() {
    report.issue = issue.value
    payload.textContent = JSON.stringify(report, null, 2)
    copied.textContent = ''
    consent.checked = false
    send.disabled = true
  }
  issue.value = report.issue
  redraw()
  issue.onchange = redraw
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(payload.textContent)
      copied.textContent = t('game.copied')
    } catch {
      const range = document.createRange()
      range.selectNodeContents(payload)
      const selection = window.getSelection()
      selection?.removeAllRanges()
      selection?.addRange(range)
      copied.textContent = t('diagnostic.manualCopy')
    }
  }
  if (!await available() || !actions.isConnected) return
  disclosure.textContent = t('diagnostic.disclosure')
  actions.hidden = false
  consent.onchange = () => { send.disabled = sending || !consent.checked }
  send.onclick = async () => {
    if (sending || !consent.checked || !validReport(report) || !actions.isConnected) return
    const body = payload.textContent
    if (body !== JSON.stringify(report, null, 2)) return
    sending = true
    issue.disabled = send.disabled = consent.disabled = true
    status.textContent = t('diagnostic.sending')
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 12000)
    try {
      const res = await fetch(new URL('diagnostics', location.href), {
        ...request, method: 'POST', headers: { 'Content-Type': 'application/json' },
        body, signal: controller.signal,
      })
      if (res.status === 201) {
        const { id } = await res.json()
        if (typeof id === 'string' && /^[a-f0-9]{16}$/.test(id)) {
          actions.hidden = true
          status.textContent = t('diagnostic.sent', { id })
          return
        }
      }
      status.textContent = t(res.status === 429 ? 'diagnostic.busy' : 'diagnostic.failed')
    } catch {
      status.textContent = t('diagnostic.failed')
    } finally {
      clearTimeout(timeout)
      if (!actions.hidden) {
        sending = false
        issue.disabled = consent.disabled = consent.checked = false
        send.disabled = true
      }
      if (status.isConnected) status.focus()
    }
  }
}
