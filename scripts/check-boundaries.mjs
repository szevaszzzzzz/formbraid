import { readdir, readFile, realpath } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSync } from 'vite';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const packages = ['core', 'renderer', 'designer', 'compat-v3'];
const isInternal = name => name === 'myformbraid' || name.startsWith('@myformbraid/');
const rules = [
  { directory: 'packages/core', name: '@myformbraid/core', internal: [], external: [] },
  { directory: 'packages/renderer', name: '@myformbraid/renderer', internal: ['@myformbraid/core'] },
  { directory: 'packages/designer', name: '@myformbraid/designer', internal: ['@myformbraid/core', '@myformbraid/renderer'] },
  { directory: 'packages/formbraid', name: 'myformbraid', internal: ['@myformbraid/core', '@myformbraid/renderer', '@myformbraid/designer'], external: ['react', 'react-dom'] },
  { directory: 'packages/compat-v3', name: '@myformbraid/compat-v3', internal: ['@myformbraid/core'], external: [] },
  { directory: 'apps/demo', name: '@myformbraid/demo', internal: [...packages.map(name => `@myformbraid/${name}`), 'myformbraid'] },
];

function contains(directory, path) {
  const child = relative(directory, path);
  return child === '' || (!isAbsolute(child) && child !== '..' && !child.startsWith(`..${sep}`));
}

async function physicalPath(path) {
  try { return await realpath(path); }
  catch (error) {
    if (error.code !== 'ENOENT' || dirname(path) === path) throw error;
    return resolve(await physicalPath(dirname(path)), relative(dirname(path), path));
  }
}

function packageName(specifier) {
  return specifier.startsWith('@') ? specifier.split('/').slice(0, 2).join('/') : specifier.split('/')[0];
}

async function sourceFiles(directory) {
  const files = [];
  for (const entry of (await readdir(directory, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) files.push(...await sourceFiles(path));
    else if (/\.[cm]?[jt]sx?$/.test(entry.name)) files.push(path);
  }
  return files;
}

function* imports(node) {
  if (!node || typeof node !== 'object') return;
  if (['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration'].includes(node.type) && node.source) {
    yield { node, source: node.source };
  } else if (node.type === 'ImportExpression' || node.type === 'TSImportType') {
    yield { node, source: node.source };
  } else if (node.type === 'TSExternalModuleReference') {
    yield { node, source: node.expression };
  } else if (node.type === 'CallExpression' && (
    (node.callee.type === 'Identifier' && node.callee.name === 'require') ||
    (node.callee.type === 'MemberExpression' && node.callee.object.type === 'Identifier' &&
      node.callee.object.name === 'require' && (node.callee.property.name ?? node.callee.property.value) === 'resolve')
  )) {
    yield { node, source: node.arguments[0] };
  }
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) {
      for (const child of value) yield* imports(child);
    } else if (value && typeof value === 'object') yield* imports(value);
  }
}

export async function checkBoundaries(root = projectRoot) {
  const issues = [];
  const workspaces = new Map();
  let sourceCount = 0;

  function report(path, content, offset, message) {
    const line = content.slice(0, offset).split('\n').length;
    issues.push(`${relative(root, path)}:${line}: ${message}`);
  }

  function allowed(rule, name) {
    if (isInternal(name)) return rule.internal.includes(name);
    if (rule.external) return rule.external.includes(name);
    return rule.name !== '@myformbraid/renderer' || !(name === 'zustand' || name === '@dnd-kit' || name.startsWith('@dnd-kit/'));
  }

  for (const rule of rules) {
    const directory = resolve(root, rule.directory);
    const path = resolve(directory, 'package.json');
    const content = await readFile(path, 'utf8');
    const manifest = JSON.parse(content);
    if (manifest.name !== rule.name) report(path, content, 0, `Expected workspace name ${rule.name}.`);
    const runtime = { ...manifest.dependencies, ...manifest.peerDependencies, ...manifest.optionalDependencies };
    const declared = { ...runtime, ...manifest.devDependencies };
    for (const name of Object.keys(declared)) {
      if ((isInternal(name) || Object.hasOwn(runtime, name)) && !allowed(rule, name)) {
        report(path, content, content.indexOf(JSON.stringify(name)), `${rule.name} -> ${name}: dependency is not allowed.`);
      }
    }
    workspaces.set(rule.name, { ...rule, directory, manifest, runtime });
  }

  for (const workspace of workspaces.values()) {
    for (const path of await sourceFiles(resolve(workspace.directory, 'src'))) {
      sourceCount++;
      const content = await readFile(path, 'utf8');
      const parsed = parseSync(path, content);
      if (parsed.errors.length) {
        for (const error of parsed.errors) report(path, content, error.labels?.[0]?.start ?? 0, `Cannot parse source: ${error.message}`);
        continue;
      }
      for (const { node, source } of imports(parsed.program)) {
        const fail = message => report(path, content, node.start, `${workspace.name}: ${message}`);
        if (source?.type !== 'Literal' || typeof source.value !== 'string') {
          fail('Module imports must use string literals so their dependency can be checked.');
          continue;
        }
        const specifier = source.value;
        if (specifier.startsWith('.') || isAbsolute(specifier) || specifier.startsWith('file:')) {
          let target;
          try { target = specifier.startsWith('file:') ? fileURLToPath(specifier) : resolve(dirname(path), specifier.split(/[?#]/)[0]); }
          catch { fail(`${specifier}: invalid filesystem import.`); continue; }
          const physical = await physicalPath(target);
          if (!contains(workspace.directory, target) || !contains(workspace.directory, physical) || target.split(/[\\/]/).includes('node_modules')) {
            fail(`${specifier}: filesystem imports must stay inside their workspace; use another package's public export.`);
          }
          continue;
        }
        const name = packageName(specifier);
        if (!allowed(workspace, name)) {
          fail(`${specifier}: dependency is not allowed.`);
          continue;
        }
        if (!Object.hasOwn(workspace.runtime, name)) {
          fail(`${specifier}: dependency must be declared in dependencies, peerDependencies or optionalDependencies.`);
        }
        if (isInternal(name)) {
          const target = workspaces.get(name);
          const subpath = specifier === name ? '.' : `.${specifier.slice(name.length)}`;
          if (!target || !Object.hasOwn(target.manifest.exports ?? {}, subpath)) {
            fail(`${specifier}: cross-package imports must use an explicit public export.`);
          }
        }
      }
    }
  }

  return { issues, sourceCount, workspaceCount: workspaces.size };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await checkBoundaries();
  if (result.issues.length) {
    console.error(result.issues.join('\n'));
    process.exitCode = 1;
  } else {
    console.log(`Boundaries OK: ${result.workspaceCount} workspaces, ${result.sourceCount} source files, declared dependencies and public exports.`);
  }
}
