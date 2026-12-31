import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/** One plain script instead of a module, so docs/index.html also opens with a double click (file://). */
const plain: Plugin = {
  name: 'plain-script', enforce: 'post', apply: 'build',
  transformIndexHtml: html => html.replace(/<script type="module" crossorigin/g, '<script defer').replace(/<link rel="stylesheet" crossorigin/g, '<link rel="stylesheet"'),
}

export default defineConfig({
  base: './', // relative paths: the build works from any folder
  plugins: [react(), plain],
  build: { target: 'es2022', outDir: 'docs', emptyOutDir: false, modulePreload: false, cssCodeSplit: false, rollupOptions: { output: { format: 'iife', entryFileNames: 'app.js', assetFileNames: '[name][extname]' } } },
})
