export const hueColors = [null, '#3bffc0', '#ff9e22', '#b770ff', '#ff174f', '#7beaff']
export const spellColors = ['#78bcff', '#ff6b25', '#94e9ff', '#cd8dff', '#b3bdff']
export const gearColors = [
  '#dec698',
  '#79db92',
  '#65baff',
  '#c884ff',
  '#51ffc2',
  '#ff7135',
  '#74e6ff',
  '#ffd86a',
]

// Peak just after the release pose. The charge and afterglow have different slopes.
export function castLight(spell, cast) {
  if (!(cast > 0)) return 0
  const peak = spell === 4 ? 0.61 : 0.54
  const x = cast > peak ? (1 - cast) / (1 - peak) : cast / peak
  return x * x * (3 - 2 * x)
}
