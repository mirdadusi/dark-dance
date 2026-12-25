// Generate a self-contained credits file so that the same notices travel with every client.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { strict as assert } from 'node:assert'
import { checkAssets, checkComponents, inventory } from './rights.mjs'

const root = new URL('../', import.meta.url)
const read = file => readFileSync(new URL(file, root), 'utf8').replaceAll('\r\n', '\n').trimEnd()
const { packages, version } = JSON.parse(read('package-lock.json'))
const bundled = new Map([
  ['three', '3D rendering'],
  ['lucide', 'Interface icons, including Feather icons under MIT'],
  ['vite', 'Client preload helpers and build tools'],
  ['ws', 'Server WebSockets'],
  ['@fontsource-variable/cinzel', 'Cinzel'],
  ['@fontsource/cormorant-garamond', 'Cormorant Garamond'],
  ['@fontsource/alegreya-sans', 'Alegreya Sans'],
])
const reviewed = checkAssets(fileURLToPath(root))
checkComponents(packages, inventory, bundled.keys())
assert.deepEqual(JSON.parse(read('package.json')).dependencies, packages[''].dependencies, 'Update the dependency lock')
const licenseText = text => '\n~~~text\n' + text + '\n~~~\n'
const sections = [
  '# Velthrain ' + version + ' · Third-party notices',
  'The project MIT license covers original Velthrain software. The components below retain their own licenses and copyright notices. Keep these notices with redistributed copies.',
  '## What ships with the game',
  'The browser downloads the renderer, icons, fonts, textures and preload helpers. The game archive also includes the server and ws. Android and iOS use system web views to load the same web client.',
]
const rows = []
const notices = []
const devRows = []
for (const [path, pkg] of Object.entries(packages)) {
  if (!path) continue
  const name = path.split('node_modules/').pop()
  assert(pkg.license && pkg.version, 'Check missing license or version for ' + name)
  const link = '[' + name + '](https://www.npmjs.com/package/' + name + '/v/' + pkg.version + ')'
  const row = '| ' + link + ' | ' + pkg.version + ' | ' + pkg.license + ' |'
  if (!bundled.has(name)) {
    devRows.push(row)
    continue
  }
  assert.equal(JSON.parse(read(path + '/package.json')).version, pkg.version, 'Run npm ci before generating notices')
  const role = bundled.get(name)
  rows.push(row + ' ' + role + ' |')
  let text
  if (name === 'vite') {
    const core = read(path + '/LICENSE.md').split('# Licenses of bundled dependencies')
    assert.equal(core.length, 2, 'Review the new Vite license file')
    text = core[0].slice(core[0].indexOf('MIT License')).trimEnd()
  } else {
    text = read(path + '/LICENSE')
  }
  if (name.startsWith('@fontsource')) {
    assert.equal(read('public/licenses/' + name.split('/')[1] + '.txt'), text, 'Update the bundled font license')
  }
  notices.push('### ' + name + ' ' + pkg.version + '\n' + licenseText(text))
}
assert.equal(rows.length, bundled.size, 'Review the bundled dependency list')
sections.push(
  ['| Package | Version | License | Use |', '| --- | --- | --- | --- |', ...rows].join('\n'),
  '## Textures and illustrations',
  'Poly Haven provides the original 1K color and normal maps under [CC0 1.0](https://polyhaven.com/license). Velthrain also ships prefiltered 512 × 512 WebP versions of eight maps for mobile Low.',
)
const textures = new Map([
  ['clay_plaster', 'Clay Plaster'], ['cobblestone_floor_08', 'Cobblestone Floor 08'],
  ['fabric_pattern_05', 'Fabric Pattern 05'], ['forest_ground_04', 'Forest Ground 04'],
  ['grey_roof_tiles', 'Grey Roof Tiles'], ['marble_tiles', 'Marble Tiles'],
  ['rock_wall_08', 'Rock Wall 08'], ['wood_planks', 'Wood Planks'],
])
const names = include => reviewed
  .filter(path => path.startsWith('public/assets/') && include(inventory.assets[path].source))
  .map(path => path.slice('public/assets/'.length)).sort()
const captures = names(source => source === 'capture')
const illustrations = names(source => source === 'illustration')
const images = names(source => textures.has(source))
assert.equal(images.length + captures.length + illustrations.length, names(() => true).length,
  'Review the credit text for the new asset source')
assert.deepEqual([...new Set(images.map(name => name.replace(/_(diff|nor_gl)_(1k\.jpg|512\.webp)$/, '')))], [...textures.keys()])
for (const name of images.filter(name => name.endsWith('_512.webp'))) {
  const path = 'public/assets/' + name
  const source = inventory.assets[path.replace('_512.webp', '_1k.jpg')]
  const variant = inventory.assets[path]
  assert.ok(source && source.source === variant.source && variant.originalSha256 === source.sha256,
    'Rebuild and review the mobile variant for ' + name)
}
sections.push(
  [...textures].map(([slug, name]) =>
    '- [' + name + '](https://polyhaven.com/a/' + slug + ') — ' + images.filter(f => f.startsWith(slug + '_')).join(', ')
  ).join('\n'),
  'The following illustrations were generated for Velthrain using OpenAI image generation. ARTWORK.md records their provenance. The game synthesizes music and effects using Web Audio.',
  illustrations.join(', '),
  'The rift journal uses captures from the game engine. These show the original gates and scenery with the textures credited above. Files include ' + captures.join(', ') + '.',
  'The mage portraits in src/portraits are rendered from the original Velthrain character models.',
  'The Dhoram prism collar and its PrismTilt animation in src/expeditions/dhoram/prism-collar.glb were created for Velthrain using Blender and tools/prism-collar.py. No external model or animation pack was used.',
  'The project crest, rendered portraits and selected previews are listed with source records and SHA-256 digests in tools/asset-rights.json. The inventory records provenance and outstanding reviews. It grants no additional rights to game art or branding.',
  '## Tools and platform dependencies',
  'The table lists the rest of package-lock.json, including build tools, Playwright tests and optional binaries for other platforms. These packages are installed separately for development. They are excluded from the runtime archive. The links point to the exact versions, including their upstream license and notice files.',
  ['| Package | Version | License |', '| --- | --- | --- |', ...devRows].join('\n'),
  '- Node.js and npm run the server and build scripts. Browser testing uses Chromium, Chrome or WebKit.\n' +
  '- [cwebp](https://developers.google.com/speed/webp/docs/cwebp) encodes the lossless mobile textures offline. The optional KTX2 experiment uses [Basis Universal](https://github.com/BinomialLLC/basis_universal) and the Three.js example transcoder. These tools are separate from the game runtime.\n' +
  '- Android uses the platform WebView and Android APIs. Its build uses JDK 17, Android SDK 36, AAPT2, D8, zipalign, apksigner, Python and ZIP. Android App Bundle builds also use [bundletool](https://github.com/google/bundletool) (Apache-2.0) and the JDK jarsigner tool. Xamarin.Android tools are an optional alternative.\n' +
  '- The Apple client uses UIKit and WebKit. Xcode, the iOS SDK, Swift, Apple command-line tools and AppKit for icon generation run separately on the build Mac.\n' +
  '- Optional hosting uses Docker Compose, the Node Alpine image, Caddy or Cloudflare Tunnel (cloudflared). The macOS launchers use zsh and can offer installation through Homebrew. These tools, system libraries and SDKs are supplied separately by their providers.',
  '## License texts for distributed packages',
  ...notices,
  '## Additional WebSocket server credits',
  'The ws concurrency limiter acknowledges [async-limiter](https://github.com/STRML/async-limiter). Its UTF-8 validator credits [Markus Kuhn’s 2005 routine](https://www.cl.cam.ac.uk/~mgk25/ucs/utf8_check.c), used under the CC0 option of his [short code license](https://www.cl.cam.ac.uk/~mgk25/short-license.html).',
  '### async-limiter · MIT\n' + licenseText(read('tools/async-limiter-LICENSE.txt')),
  read('tools/three-credits.md'),
)
const output = sections.map(section => section.trimEnd()).join('\n\n') + '\n'
const file = 'THIRD_PARTY_NOTICES.md'
if (process.argv.includes('--check')) {
  if (read(file) !== output.trimEnd()) throw new Error('Review dependency changes and run npm run notices')
} else {
  writeFileSync(new URL(file, root), output)
}
console.log('Verified ' + rows.length + ' shipped packages, ' + devRows.length + ' tool packages and ' + images.length + ' texture maps.')
console.log('Verified ' + reviewed.length + ' asset paths and digests. Commercial and redistribution decisions remain with the rights holders.')
