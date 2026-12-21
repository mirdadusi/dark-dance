// The cloth, knots and accessible names describe the same ropes. Only
// the server accepts the answer. A different button order at the loom
// lets the player read the knots instead of playing left to right.
function rope(n, loom) {
  const left = n === 3
  const knots = Array.from({ length: n }, (_, i) => {
    const y = 28 + (i - (n - 1) / 2) * 13
    return (
      '<g transform="translate(40 ' +
      y +
      ') rotate(-19)"><path d="M-5 0Q-16 -9 -12 0T-5 0L5 0Q16 9 12 0T5 0" fill="none" stroke="#f3cf86" stroke-width="2"/><rect x="-6" y="-3" width="12" height="6" rx="3" fill="#c38748" stroke="#ffe8ae"/></g>'
    )
  }).join('')
  const pennant =
    '<g transform="translate(40 14) scale(' +
    (left ? -1 : 1) +
    ' 1)"><path d="M0 -3C13 -9 16 6 36 -1L28 9L35 17C21 22 11 8 0 15Z" fill="#b45434" stroke="#e9b46b"/><path d="M4 -2Q13 -2 23 5L18 8L22 15Q13 11 4 12Z" fill="#f3cf91"/></g>'
  return (
    '<svg viewBox="0 0 80 56" aria-hidden="true"><path d="M7 3H73M7 53H73" stroke="#ead79c" opacity=".25"/><path d="M40 1V55" stroke="#aa7037" stroke-width="5"/><path d="M40 2V55" stroke="#ffe5ab" stroke-width="3" stroke-dasharray="3 2"/>' +
    (loom ? knots : pennant) +
    '</svg>'
  )
}

export function rigging(loom, progress) {
  const order = loom ? [2, 3, 1] : [1, 2, 3, 4]
  const choices = order
    .map((n) => {
      const numeral = ['I', 'II', 'III', 'IV'][n - 1]
      const label = loom
        ? n + (n === 1 ? ' knot' : ' knots')
        : 'Line ' + numeral + ' · ' + (n === 3 ? 'west' : 'east')
      return (
        '<button aria-label="' +
        label +
        '" class="framed" data-do="line:' +
        ((loom ? 27 : 23) + n) +
        '" data-tied="' +
        (loom && progress >= n) +
        '">' +
        rope(n, loom) +
        '<span>' +
        (loom && progress >= n ? '✓ ' : '') +
        numeral +
        '</span></button>'
      )
    })
    .join('')
  return (
    '<section class="windKeys" aria-label="' +
    (loom ? 'Loom' : 'West winch') +
    '"><output aria-live="polite">' +
    (loom ? 'Notes woven · ' + progress + ' / 3' : '← West &nbsp; · &nbsp; East →') +
    '</output><div>' +
    choices +
    '</div></section>'
  )
}
