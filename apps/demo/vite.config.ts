import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const source = (path: string) => fileURLToPath(new URL(`../../packages/${path}`, import.meta.url));

export default defineConfig(({ command, isPreview }) => ({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: command === 'serve' && !isPreview ? [
      { find: /^@formbraid\/core$/, replacement: source('core/src/index.ts') },
      { find: /^@formbraid\/renderer$/, replacement: source('renderer/src/index.ts') },
      { find: /^@formbraid\/renderer\/ui$/, replacement: source('renderer/src/ui.ts') },
      { find: /^@formbraid\/renderer\/styles\.css$/, replacement: source('renderer/src/style/index.css') },
      { find: /^@formbraid\/designer$/, replacement: source('designer/src/index.ts') },
      { find: /^@formbraid\/designer\/styles\.css$/, replacement: source('designer/src/style/index.css') },
      { find: /^@formbraid\/compat-v3$/, replacement: source('compat-v3/src/index.ts') },
    ] : [],
  },
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
}));
