import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const root = fileURLToPath(new URL('../', import.meta.url));
const packages = ['core', 'renderer', 'designer', 'compat-v3'];

for (const name of packages) {
  const directory = resolve(root, 'packages', name);
  const manifest = JSON.parse(await readFile(resolve(directory, 'package.json'), 'utf8'));
  const external = Object.keys({ ...manifest.dependencies, ...manifest.peerDependencies });
  await build({
    configFile: false,
    root: directory,
    plugins: ['renderer', 'designer'].includes(name) ? [react(), tailwindcss()] : [],
    build: {
      target: 'es2022',
      outDir: 'dist',
      emptyOutDir: false,
      copyPublicDir: false,
      sourcemap: true,
      lib: {
        entry: resolve(directory, name === 'renderer' ? 'src/style-entry.js' : 'src/index.ts'),
        formats: ['es'],
        fileName: 'index',
        cssFileName: 'style',
      },
      rolldownOptions: {
        external: (id) => external.some((dependency) => id === dependency || id.startsWith(`${dependency}/`)),
      },
    },
  });
}
