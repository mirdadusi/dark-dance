import { defineConfig } from 'vite'

export default defineConfig({
  // The identical build serves both the local root and a reverse-proxied subdirectory.
  base: './',
  // The Three.js runtime only loads after entering the world.
  build: {
    // Keep the large stable renderer in a cacheable chunk across world updates.
    chunkSizeWarningLimit: 700,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules\/three\// },
            // Animation solvers are shared by existing rigs in all regions.
            { name: 'motion', test: /src\/render\/motion\/(?!film\.js$)[\w-]+\.js$/ },
            // Cache the self-contained armor builders across changes to the world.
            {
              name: 'armory',
              test: /src\/render\/actors\/(armorer|cuirass|field-harness|plating|shipwreck-gear|avara-regalia|foundry-regalia|rift-regalia)\.js$/,
            },
          ],
        },
      },
    },
    license: { fileName: 'licenses.md' },
  },
})
