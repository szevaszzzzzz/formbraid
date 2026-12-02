import { execFileSync } from 'node:child_process';
import { copyFile, readFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const root = fileURLToPath(new URL('../', import.meta.url));
const packages = ['core', 'renderer', 'designer', 'formbraid', 'compat-v3'];

// 文件迁移后 tsc 不会删除旧声明；构建前清空全部产物，再强制生成当前源码的声明。
for (const name of packages) {
  await rm(resolve(root, 'packages', name, 'dist'), { recursive: true, force: true });
}
execFileSync(process.execPath, [
  resolve(root, 'node_modules/typescript/bin/tsc'), '-b', '--force',
  ...packages.map(name => resolve(root, 'packages', name)),
], { cwd: root, stdio: 'inherit' });

for (const name of packages) {
  const directory = resolve(root, 'packages', name);
  const manifest = JSON.parse(await readFile(resolve(directory, 'package.json'), 'utf8'));
  const external = Object.keys({ ...manifest.dependencies, ...manifest.peerDependencies });
  const entry = name === 'renderer'
    ? {
      index: resolve(directory, 'src/style/entry.js'),
      ui: resolve(directory, 'src/ui.ts'),
    }
    : name === 'formbraid'
      ? {
        index: resolve(directory, 'src/index.ts'),
        core: resolve(directory, 'src/core.ts'),
        renderer: resolve(directory, 'src/renderer.ts'),
        designer: resolve(directory, 'src/designer.ts'),
        ui: resolve(directory, 'src/ui.ts'),
      }
      : { index: resolve(directory, name === 'designer' ? 'src/style/entry.js' : 'src/index.ts') };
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
        entry,
        formats: ['es'],
        fileName: (_format, entryName) => `${entryName}.js`,
        cssFileName: 'style',
      },
      rolldownOptions: {
        external: (id) => external.some((dependency) => id === dependency || id.startsWith(`${dependency}/`)),
      },
    },
  });
  if (name === 'formbraid') {
    await copyFile(resolve(root, 'packages/designer/dist/style.css'), resolve(directory, 'dist/style.css'));
    await copyFile(resolve(root, 'packages/renderer/dist/style.css'), resolve(directory, 'dist/renderer.css'));
  }
}
