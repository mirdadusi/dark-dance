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
        codeSplitting: { groups: [{ name: 'three', test: /node_modules\/three\// }] },
      },
    },
    license: { fileName: 'licenses.md' },
  },
})
