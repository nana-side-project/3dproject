import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Relative base so the build works on GitHub Pages (/<repo>/) and locally.
export default defineConfig({
  base: './',
  define: { __BUILD__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ')) },   // shown by ?diag, to tell which build a browser is running
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
    rollupOptions: { input: { main: resolve(__dirname, 'index.html'), robots: resolve(__dirname, 'robots.html'), talk: resolve(__dirname, 'talk.html') },
      // (?play=1's own save in a file of its own: within main it would run after all that main shares with the other two pages. So only
      // three.js and the residents' old models come before it, which read no save: src/play/own-save.ts)
      output: { codeSplitting: { groups: [{ name: 'own-save', test: /src[\\/]play[\\/]own-save/ }] } } },
  },
});
