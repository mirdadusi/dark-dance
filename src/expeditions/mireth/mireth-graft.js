// The form is legible in silhouette without relying on colour.
const scars = [
  ['Circle', 'M34 12a17 17 0 1 1-.01 0Z'],
  ['Triangle', 'M34 10L53 44H15Z'],
  ['Fork', 'M34 46V30L17 14M34 30L51 14'],
]
export function graft() {
  return (
    '<div class="scars" role="group" aria-label="Match the seed to the bark">' +
    scars
      .map(
        ([name, d], i) =>
          `<button class="framed" data-do="root:${26 + i}"><svg aria-hidden="true" viewBox="0 0 68 56">
 <path d="M4 28Q10 -3 39 5T63 32T22 50Q1 44 4 28 M10 28Q16 2 40 11T57 34T21 44Q11 39 10 28" fill="none" stroke="#996d43"/>
 <path d="${d}" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="#291905" stroke-width="7"/>
 <path d="${d}" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="#ffdda0" stroke-width="2.8"/></svg>${name}</button>`,
      )
      .join('') +
    '</div>'
  )
}

export function lights(mask) {
  return (
    '<div class="streetLights">' +
    ['Mill', 'Ferry steps']
      .map((name, i) => {
        const lit = mask & (1 << i)
        return `<span class="${lit ? 'lit' : ''}">${lit ? '✦' : '◇'} ${name} · ${
          lit ? 'lit' : 'unlit'
        }</span>`
      })
      .join('') +
    '</div>'
  )
}
