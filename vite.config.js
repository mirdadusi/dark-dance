import { defineConfig } from 'vite'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'

// Each original and prefiltered variant has its own stable cache key.
const art = new URL('./public/assets/', import.meta.url)
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
const revisions = Object.fromEntries(
  readdirSync(art)
    .filter((name) => name.endsWith('_1k.jpg') || name.endsWith('_512.webp'))
    .map((name) => [
      name,
      createHash('sha256')
        .update(readFileSync(new URL(name, art)))
        .digest('base64url'),
    ]),
)

export default defineConfig({
  // The identical build serves both the local root and a reverse-proxied subdirectory.
  base: './',
  define: { __TILE_REVISIONS__: JSON.stringify(revisions), __GAME_VERSION__: JSON.stringify(version) },
  // The Three.js runtime only loads after entering the world.
  build: {
    // Keep the large stable renderer in a cacheable chunk across world updates.
    chunkSizeWarningLimit: 700,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            // The flat map and the 3D builders both consume these jobs. Keep
            // this dependency free of Three.js on sign-in and privacy routes.
            { name: 'slices', test: /src\/render\/slices\.js$/, priority: 20 },
            { name: 'english', test: /src\/i18n\/en\/.*\.json$/, includeDependenciesRecursively: false },
            {
              name: 'halls',
              includeDependenciesRecursively: false,
              test: /src\/render\/(cinder-ring|world\/(interiors|architecture|city|masonry))\.js$/,
            },
            // Keep the optional glTF parser out of the first render.
            { name: 'three', test: /node_modules\/three\/build\//, includeDependenciesRecursively: false },
            // Isolate the newer city and chamber geometry without pulling
            // any simulation or chart code into the renderer's cache group.
            {
              name: 'districts',
              includeDependenciesRecursively: false,
              test: /src\/expeditions\/(othrys\/othrys-(cities|ironwork|halls|starfall)|mireth\/mireth-(lanterns|cities|cypress)|othrys\/connecting-ports)\.js$/,
            },
            // Animation solvers are shared by existing rigs in all regions.
            { name: 'motion', test: /src\/render\/motion\/(?!film\.js$)[\w-]+\.js$/ },
            // The six existing appearances share one set of face and hair builders.
            {
              name: 'faces',
              includeDependenciesRecursively: false,
              test: /src\/render\/actors\/(mage-court|dark-elf|dwarven-groom|dermis|features|eyes|visages)\.js$/,
            },
            // Cache the self-contained armor builders across changes to the world.
            {
              name: 'armory',
              test: /src\/render\/actors\/(armorer|cuirass|field-harness|plating|shipwreck-gear|avara-regalia|mireth-regalia|othrys-regalia|foundry-regalia|rift-regalia)\.js$/,
            },
          ],
        },
      },
    },
    license: { fileName: 'licenses.md' },
  },
})
