import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const source = (path: string) => fileURLToPath(new URL(`../../packages/${path}`, import.meta.url));

export default defineConfig(({ command, isPreview }) => ({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: command === 'serve' && !isPreview ? [
      { find: /^@myformbraid\/core$/, replacement: source('core/src/index.ts') },
      { find: /^@myformbraid\/renderer$/, replacement: source('renderer/src/index.ts') },
      { find: /^@myformbraid\/renderer\/ui$/, replacement: source('renderer/src/ui.ts') },
      { find: /^@myformbraid\/renderer\/styles\.css$/, replacement: source('renderer/src/style/index.css') },
      { find: /^@myformbraid\/designer$/, replacement: source('designer/src/index.ts') },
      { find: /^@myformbraid\/designer\/styles\.css$/, replacement: source('designer/src/style/index.css') },
    ] : [],
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react-vendor', test: /node_modules[\\/](?:react|react-dom|scheduler)[\\/]/, priority: 30 },
            { name: 'dnd-vendor', test: /node_modules[\\/]@dnd-kit[\\/]/, priority: 20 },
            { name: 'ui-vendor', test: /node_modules[\\/](?:@base-ui(?!.*popover)|@floating-ui)[\\/]/, priority: 10 },
          ],
        },
      },
    },
  },
  server: { host: '0.0.0.0', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
}));
