import { defineConfig } from 'vite'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'

// The same unmodified JPGs ship in web and native builds. Give the web
// renderer a stable revision per file, independent of the app release.
const art = new URL('./public/assets/', import.meta.url)
const revisions = Object.fromEntries(
  readdirSync(art)
    .filter((name) => name.endsWith('_1k.jpg'))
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
  define: { __TILE_REVISIONS__: JSON.stringify(revisions) },
  // The Three.js runtime only loads after entering the world.
  build: {
    // Keep the large stable renderer in a cacheable chunk across world updates.
    chunkSizeWarningLimit: 700,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'halls',
              includeDependenciesRecursively: false,
              test: /src\/render\/(cinder-ring|world\/(interiors|architecture|city|masonry))\.js$/,
            },
            { name: 'three', test: /node_modules\/three\// },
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
