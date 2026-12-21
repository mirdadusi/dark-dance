// Preserve the two existing save and protocol fields. This is the single
// conversion between a UI choice, a legacy profile and a wire command.
export const lineages = [
  { id: 'human', title: 'Human', prefix: '' },
  { id: 'elf', title: 'Dark elf', prefix: 'elf-' },
  { id: 'dwarf', title: 'Dwarf', prefix: 'dwarf-' },
]
export function lineageOf(profile) {
  return lineages[profile?.dwarf === true ? 2 : profile?.darkElf === true ? 1 : 0]
}
export const traits = (id) => ({ darkElf: id === 'elf', dwarf: id === 'dwarf' })
export function mageLook(profile) {
  return { appearance: profile?.appearance === 'woman' ? 'woman' : 'man', ...traits(lineageOf(profile).id) }
}
export const likeness = (profile) =>
  lineageOf(profile).prefix + (profile?.appearance === 'woman' ? 'woman' : 'man')
const commands = new Map(
  lineages.flatMap(({ id, prefix }) =>
    ['woman', 'man'].map((appearance) => [
      'appearance:' + prefix + appearance,
      Object.freeze({ appearance, ...traits(id) }),
    ]),
  ),
)
export const appearanceChange = (action) => commands.get(action)
