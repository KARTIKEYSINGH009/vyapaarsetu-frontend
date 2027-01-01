import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url));
// Build-only config: Figma Make's preview plugins are not part of the UI.
// Components, CSS and assets are the exact v11 zip contents.
export default defineConfig({
  root,
  base: '/figma-app/',
  publicDir: false,
  optimizeDeps: { exclude: ['tinyasr-web'] },
  build: { outDir: path.resolve(root, '../public/figma-app'), emptyOutDir: true, sourcemap: false },
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(root, './src') } },
});
