import { readdir, readFile, access } from 'node:fs/promises';
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const issues = [];
let documentCount = 0;
let exampleCount = 0;

async function filesIn(directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) result.push(...await filesIn(path));
    else if (extname(path) === '.md') result.push(path);
  }
  return result;
}

for (const path of [resolve(root, 'README.md'), resolve(root, 'AGENTS.md'), resolve(root, 'TODO.md'), ...await filesIn(resolve(root, 'docs'))]) {
  const content = await readFile(path, 'utf8');
  documentCount++;
  let fenced = false;
  let tableWidth;
  for (const [index, line] of content.split('\n').entries()) {
    if (/[\t ]+$/.test(line)) issues.push(`${path}:${index + 1}: trailing whitespace`);
    if (line.startsWith('```')) { fenced = !fenced; tableWidth = undefined; continue; }
    if (fenced) continue;
    if (line.startsWith('|')) {
      const width = line.split(/(?<!\\)\|/).length - 2;
      if (tableWidth !== undefined && width !== tableWidth) issues.push(`${path}:${index + 1}: inconsistent table`);
      tableWidth = width;
    } else tableWidth = undefined;
  }
  if (fenced) issues.push(`${path}: unclosed code fence`);
  for (const match of content.matchAll(/```json\s*\n([\s\S]*?)\n```/g)) {
    try {
      const example = JSON.parse(match[1]);
      exampleCount++;
      if (example.format === 'formbraid' && example.schemaVersion !== '1.0.0') issues.push(`${path}: unexpected schema version`);
    } catch (error) { issues.push(`${path}: ${error.message}`); }
  }
  for (const match of content.matchAll(/\]\(([^\s)]+)\)/g)) {
    const link = match[1];
    if (/^(https?:|mailto:|#)/.test(link)) continue;
    if (link.startsWith('/')) { issues.push(`${path}: non-portable absolute link ${link}`); continue; }
    try { await access(resolve(dirname(path), decodeURIComponent(link.split('#')[0]))); }
    catch { issues.push(`${path}: missing link ${link}`); }
  }
}

const primary = await readFile(resolve(root, 'docs/first-release.md'), 'utf8');
for (const name of ['FormDesigner', 'FormRenderer', 'FieldDefinition', 'getValues()', 'setValues(partialValues)', 'validate()', 'reset()', 'importVForm(json)', 'values: null', 'schema: null', '{values, changedPaths, origin}']) {
  if (!primary.includes(name)) issues.push(`Primary document missing API contract: ${name}`);
}

if (issues.length) { console.error(issues.join('\n')); process.exitCode = 1; }
else console.log(`Docs OK: ${documentCount} documents, ${exampleCount} JSON examples, portable links and primary API contracts.`);
