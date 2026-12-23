// Run from the checkout or an unpacked source ZIP. Never enumerate player data.
import { readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseAst } from 'vite'

const root = fileURLToPath(new URL('../', import.meta.url))
const output = join(root, 'vault/guide/source-map.md')
const read = (path) => readFileSync(join(root, path), 'utf8')
const skip = new Set(['node_modules', 'build', 'DerivedData', 'xcuserdata', '.gradle', '.idea'])
function files(dir = '') {
  const result = []
  for (const item of readdirSync(join(root, dir), { withFileTypes: true })) {
    const path = dir ? dir + '/' + item.name : item.name
    if (
      item.isDirectory() &&
      !skip.has(item.name) &&
      (dir || ['src', 'public', 'tools', 'mobile', 'tests'].includes(path))
    )
      result.push(...files(path))
    if (
      item.isFile() &&
      (/\.(?:[mc]?js|css|java|swift|sh|py|command|html|xml|plist|xcprivacy|pbxproj)$/.test(path) ||
        (path.startsWith('src/i18n/') && path.endsWith('.json')) ||
        ['Dockerfile', 'compose.yaml', 'Caddyfile.example', 'package.json'].includes(path))
    )
      result.push(path)
  }
  return result
}
function symbols(node, into) {
  if (!node) return
  if (node.type === 'Identifier') into.push(node.name)
  if (node.type === 'ObjectPattern') for (const p of node.properties) symbols(p.value ?? p.argument, into)
  if (node.type === 'ArrayPattern') for (const e of node.elements) symbols(e, into)
}
function inspect(file) {
  const code = read(file)
  const record = { names: [], deps: new Set(), packages: new Set(), lines: code.trimEnd().split('\n').length }
  function add(source) {
    if (!source.startsWith('.')) return record.packages.add(source)
    const target = resolve(root, dirname(file), source.split('?')[0])
    const label = relative(root, target).split(sep).join('/')
    if (label.startsWith('../') || !statSync(target, { throwIfNoEntry: false })?.isFile())
      throw Error(file + ' → missing or external ' + source)
    record.deps.add(label)
  }
  if (/\.[mc]?js$/.test(file)) {
    const ast = parseAst(code)
    for (const node of ast.body) {
      if (node.source) add(node.source.value)
      if (node.type === 'ExportNamedDeclaration') {
        symbols(node.declaration?.id, record.names)
        for (const dec of node.declaration?.declarations || []) symbols(dec.id, record.names)
        for (const spec of node.specifiers) record.names.push(spec.exported.name)
      }
      if (node.type === 'ExportDefaultDeclaration') record.names.push('default')
    }
    if (/\b(?:import|Worker)\s*\(/.test(code)) {
      const visit = (o) => {
        if (!o || typeof o !== 'object') return
        if (o.type === 'ImportExpression' && typeof o.source.value === 'string') add(o.source.value)
        if (o.type === 'NewExpression' && o.callee.name === 'Worker') {
          const url = o.arguments[0]
          if (url?.callee?.name === 'URL' && typeof url.arguments[0]?.value === 'string')
            add(url.arguments[0].value)
        }
        for (const value of Object.values(o)) visit(value)
      }
      visit(ast)
    }
  }
  if (file.endsWith('.css'))
    for (const m of code.matchAll(/(?:@import\s+|url\(\s*)['"]?(\.[^'")\s]+)/g)) add(m[1])
  return record
}
export function sourceGraph() {
  const graph = new Map()
  for (const path of files().sort()) graph.set(path, inspect(path))
  return graph
}
export function reachable(graph, entry) {
  const result = new Set([entry])
  for (const file of result) for (const child of graph.get(file)?.deps || []) result.add(child)
  return result
}
export function runtimeAudit(graph) {
  const files = [...graph.keys()].filter((f) => f.startsWith('src/'))
  const browser = reachable(graph, 'src/main.js'),
    host = reachable(graph, 'server.js')
  const simulation = reachable(graph, 'src/core/sim.js')
  // These operator tools run only from the host terminal.
  const admin = new Set([
    ...reachable(graph, 'src/server/moderate.js'),
    ...reachable(graph, 'src/server/diagnostic-review.js'),
    ...reachable(graph, 'src/server/realm-backup.js'),
    ...reachable(graph, 'src/server/realm-dashboard.js'),
  ])
  const seen = new Set(),
    active = new Set(),
    cycles = []
  function visit(f) {
    if (active.has(f)) {
      const chain = [...active]
      cycles.push([...chain.slice(chain.indexOf(f)), f].join(' → '))
    }
    if (seen.has(f)) return
    seen.add(f)
    active.add(f)
    for (const d of graph.get(f)?.deps || []) visit(d)
    active.delete(f)
  }
  for (const f of files) visit(f)
  const count = (s) => files.filter((f) => s.has(f)).length
  return {
    total: files.length,
    browser: count(browser),
    host: count(host),
    shared: files.filter((f) => browser.has(f) && host.has(f)).length,
    simulation: count(simulation),
    independent: files.filter((f) => admin.has(f) && !browser.has(f) && !host.has(f)),
    unreachable: files.filter((f) => !browser.has(f) && !host.has(f) && !admin.has(f)),
    cycles,
  }
}
const guides = {
  '.': 'Start the browser with index.html, serve it through server.js, then inspect build and launch configuration.',
  src: 'main.js orchestrates the browser. rooms.js orchestrates a server room. Follow their imports one responsibility at a time.',
  'src/client':
    'Inputs, dialogs, maps, marketplace displays and navigation. These modules ask the simulation to act.',
  'src/client/atlas': 'Discovery, journey previews and rehearsals. Compare with real gates in expeditions.',
  'src/client/codex': 'Inspection of existing models, appearances and moves.',
  'src/client/styles': 'Shared screen layout, typography, HUD and touch styling.',
  'src/i18n': 'Resolve a device language and format display text at the UI boundary.',
  'src/i18n/en': 'English fallback and canonical quest data shared by the client and host.',
  'src/i18n/cs': 'Czech catalogs, loaded on demand. Check keys and placeholders with npm run check:i18n.',
  'src/core': 'Authoritative gameplay and pure helpers shared by solo play and rooms.',
  'src/world': 'Where things are, where you may walk, and how to get there.',
  'src/expeditions': 'Region dispatch, shared journals, sentries, cues and persistent state.',
  'src/net': 'Input transport, packet representation and reconstruction of nearby state.',
  'src/server': 'Admission, durable storage, privacy, social features, commerce and output scheduling.',
  'src/audio': 'Turn game events into audible feedback.',
  'src/render': 'Follow view.js into the camera, lighting, scene construction and frame updates.',
  'src/render/actors': 'Procedural modelling, rigging, face detail, equipment and creature materials.',
  'src/render/world': 'Meshes and effects for places. Compare with the walkable footprints in world.',
  'src/render/motion': 'Time, gait and combat state in. Joint or surface adjustments out.',
  'src/render/spells': 'Projectile, spell and impact visuals. Damage belongs to the rules.',
  public: 'Service worker fallback for failed navigations. It does not cache account traffic.',
  tests: 'Node checks, executable specification steps, socket clients, load tools and browser journeys.',
  tools:
    'Build and maintenance commands plus the interactive learning lab. Run through package.json when a script is available.',
  mobile: 'Shared native artwork generation.',
  'mobile/android': 'Android WebView, device options, metadata, packaging and verification.',
  'mobile/ios': 'WKWebView, device options, metadata and build entry point.',
  'mobile/checks': 'Check that all clients target one world.',
}
const link = (file, label = file.split('/').at(-1)) => '[' + label + '](../../' + encodeURI(file) + ')'
export function documentGraph(graph) {
  const groups = Map.groupBy([...graph.keys()], (f) => dirname(f).split(sep).join('/'))
  const users = new Map(),
    tests = new Map()
  for (const [path, { deps }] of graph) {
    const map = path.startsWith('tests/') ? tests : users
    for (const ref of deps) {
      if (!map.has(ref)) map.set(ref, [])
      map.get(ref).push(path)
    }
  }
  const modules = [...graph.keys()].filter((f) => f.startsWith('src/'))
  const count = modules.reduce((n, f) => n + graph.get(f).lines, 0)
  const out = [
    '---',
    'type: note',
    'project: "[[vault/projects/velthrain]]"',
    'area: Engineering',
    'status: active',
    '---',
    '',
    '# Source map',
    '',
    '[Start here](start.md) · [Architecture](architecture.md) · [Generator](../../tools/code-atlas.mjs)',
    '',
    'Generated with `npm run guide:write`. Run `npm run guide:check` after moving a file or changing an export.',
    '',
    graph.size +
      ' source, configuration and test files. The ' +
      modules.length +
      ' files in src contain ' +
      count +
      ' lines. Local imports include re-exports, literal dynamic imports, worker entry URLs and relative stylesheet references. Counts exclude third-party packages. A dash in the checks column means no test imports the file directly. Browser tests also exercise modules through the game.',
    '',
    '## Where to start',
    '',
    '| Question | Open first |',
    '|---|---|',
    ...[
      'src/main.js',
      'src/core/sim.js',
      'src/world/land.js',
      'src/render/view.js',
      'src/rooms.js',
      'src/expeditions/regions.js',
    ].map(
      (f, i) =>
        '| ' +
        [
          'What happens after a tap?',
          'Which rules run each tick?',
          'Can I stand here?',
          'Which objects become visible?',
          'Where does a packet go?',
          'How is a continent registered?',
        ][i] +
        ' | ' +
        link(f) +
        ' |',
    ),
    '',
    '## Directory index',
    '',
    ...[...groups.keys()]
      .map((dir, i) => '[' + (dir === '.' ? 'Root' : dir) + '](#group-' + (i + 1) + ')')
      .join(' · ')
      .split('\n'),
    '',
  ]
  let i = 0
  for (const [dir, paths] of groups) {
    out.push(
      '<a id="group-' + ++i + '"></a>',
      '',
      '## ' + (dir === '.' ? 'Root' : dir),
      '',
      guides[dir] ??
        (dir.startsWith('src/expeditions/')
          ? 'Follow the plan and encounter rules before the map, interface and scenery.'
          : 'Platform project configuration and build metadata.'),
      '',
      '| File | Lines | Local imports / importers¹ | Exports or test subject | Direct check |',
      '|---|---:|---:|---|---|',
    )
    for (const file of paths) {
      const x = graph.get(file),
        refs = tests.get(file) || []
      const detail =
        x.names.map((s) => '`' + s + '`').join(', ') ||
        (file.startsWith('tests/')
          ? [...x.deps]
              .filter((f) => f.startsWith('src/'))
              .slice(0, 3)
              .map((f) => link(f))
              .join(', ')
          : '')
      out.push(
        '| ' +
          link(file) +
          ' | ' +
          x.lines +
          ' | ' +
          x.deps.size +
          ' / ' +
          (users.get(file)?.length || 0) +
          ' | ' +
          (detail || '—') +
          ' | ' +
          (refs.length ? link(refs[0]) + (refs.length > 1 ? ' +' + (refs.length - 1) : '') : '—') +
          ' |',
      )
    }
    out.push('')
  }
  out.push(
    '¹ Importers exclude tests. For every direct edge and check, run `node tools/code-atlas.mjs src/world/land.js` with the desired path.',
    '',
  )
  return out.join('\n')
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const graph = sourceGraph(),
    arg = process.argv[2]
  if (arg === '--audit') console.log(runtimeAudit(graph))
  else if (arg && arg !== '--write') {
    const f = graph.get(arg)
    if (!f) throw Error('Use a path from the source map relative to the project root.')
    for (const [name, items] of [
      ['Imports', f.deps],
      ['Packages', f.packages],
      ['Used by', [...graph.keys()].filter((k) => graph.get(k).deps.has(arg))],
    ]) {
      console.log(name)
      for (const item of items) console.log('  ' + item)
    }
  } else {
    const md = documentGraph(graph)
    if (arg === '--write') writeFileSync(output, md)
    else if (readFileSync(output, 'utf8') !== md)
      throw Error('Source map changed. Run npm run guide:write and review the diff.')
    console.log(graph.size + ' entries checked.')
  }
}
