import { walkSchema } from '@myformbraid/core';
import type { JsonObject, JsonValue, Schema, SchemaNode } from '@myformbraid/core';
import { editNode, indexNodes, insertionError } from './schema';
import type { NodeEntry, NodePosition } from './schema';

/** index 相对于移动前的目标 children；根级使用 parentId: null。 */
export type MovePosition = NodePosition;
export interface StructuralEdit { schema: Schema; selectedId: string | null }
interface PathCopy { from: string[]; to: string[] }

function clone<Value>(value: Value): Value { return JSON.parse(JSON.stringify(value)) as Value; }

function subtree(node: SchemaNode): SchemaNode[] {
  const nodes: SchemaNode[] = [];
  walkSchema({ format: 'formbraid', schemaVersion: '1.0.0', nodes: [node] }, child => nodes.push(child));
  return nodes;
}

function children(schema: Schema, parentId: string | null, index: ReadonlyMap<string, NodeEntry>): SchemaNode[] | undefined {
  if (parentId === null) return schema.nodes;
  const node = index.get(parentId)?.node;
  return node && 'children' in node ? node.children : undefined;
}

/** 返回移动前的列表位置；向后移动需要越过源节点自身的槽位。 */
export function adjacentPosition(schema: Schema, id: string, direction: -1 | 1, index: ReadonlyMap<string, NodeEntry> = indexNodes(schema)): MovePosition | null {
  const source = index.get(id);
  if (!source) return null;
  const parentId = source.parent?.id ?? null;
  const siblings = children(schema, parentId, index)!;
  const position = siblings.findIndex(node => node.id === id);
  if (position + direction < 0 || position + direction >= siblings.length) return null;
  return { parentId, index: position + (direction === 1 ? 2 : -1) };
}

function replaceChildren(schema: Schema, parentId: string | null, nodes: SchemaNode[]): Schema {
  if (parentId === null) return { ...schema, nodes };
  return editNode(schema, parentId, node => 'children' in node ? { ...node, children: nodes } as SchemaNode : node);
}

function withoutNode(schema: Schema, id: string): Schema {
  const entry = indexNodes(schema).get(id)!;
  const parentId = entry.parent?.id ?? null;
  return replaceChildren(schema, parentId, children(schema, parentId, indexNodes(schema))!.filter(node => node.id !== id));
}

/** 拖拽只改变结构，不重新解释根与各子表单行之间的业务数据。 */
export function moveError(schema: Schema, id: string, position: MovePosition, index: ReadonlyMap<string, NodeEntry> = indexNodes(schema)): string | undefined {
  const source = index.get(id);
  const target = position.parentId === null ? null : index.get(position.parentId);
  const siblings = children(schema, position.parentId, index);
  if (!source || target === undefined || !siblings || !Number.isInteger(position.index) || position.index < 0 || position.index > siblings.length) return '移动位置已失效，请重新选择。';
  let ancestor = target;
  while (ancestor) {
    if (ancestor.node.id === id) return '节点不能移入自身或自己的子节点。';
    ancestor = ancestor.parent ? index.get(ancestor.parent.id) ?? null : null;
  }
  const reason = insertionError(target, source.node.component);
  if (reason) return reason;
  const targetScope = target?.node.kind === 'collection' ? target.node.id : target?.scopeId ?? null;
  const nodes = subtree(source.node);
  if (targetScope !== null && nodes.some(node => node.kind === 'collection')) return '包含子表单的节点不能移入子表单行内。';
  if (source.scopeId !== targetScope && nodes.some(node => 'binding' in node)) return '绑定字段只能在同一业务作用域内移动；请在目标作用域添加字段。';
  return undefined;
}

export function moveNode(schema: Schema, id: string, position: MovePosition): Schema {
  const index = indexNodes(schema);
  const reason = moveError(schema, id, position, index);
  if (reason) throw new Error(reason);
  const source = index.get(id)!;
  const parentId = source.parent?.id ?? null;
  const oldIndex = children(schema, parentId, index)!.findIndex(node => node.id === id);
  const destination = position.index - (parentId === position.parentId && oldIndex < position.index ? 1 : 0);
  if (parentId === position.parentId && oldIndex === destination) return schema;
  const removed = withoutNode(schema, id);
  const siblings = [...children(removed, position.parentId, indexNodes(removed))!];
  siblings.splice(destination, 0, source.node);
  return replaceChildren(removed, position.parentId, siblings);
}

function copyName(stem: string, occupied: Set<string>): string {
  let suffix = 1;
  while (occupied.has(`${stem}_copy_${suffix}`)) suffix++;
  const name = `${stem}_copy_${suffix}`;
  occupied.add(name);
  return name;
}

function object(value: JsonValue | undefined): value is JsonObject { return value !== null && typeof value === 'object' && !Array.isArray(value); }
function define(target: JsonObject, key: string, value: JsonValue) { Object.defineProperty(target, key, { value, enumerable: true, configurable: true, writable: true }); }

/** 只处理已校验的行初始数据；缺失键与显式 null / false / 0 分开。 */
function read(row: JsonObject, path: readonly string[]): JsonValue | undefined {
  let value: JsonValue = row;
  for (const key of path) {
    if (!object(value) || !Object.hasOwn(value, key)) return undefined;
    value = value[key]!;
  }
  return value;
}

function write(row: JsonObject, path: readonly string[], value: JsonValue) {
  let current = row;
  for (const key of path.slice(0, -1)) {
    if (!Object.hasOwn(current, key)) define(current, key, {});
    const next = current[key];
    if (!object(next)) throw new Error('初始行数据与复制路径冲突。');
    current = next;
  }
  define(current, path.at(-1)!, clone(value));
}

function remove(row: JsonObject, path: readonly string[]) {
  const key = path[0]!;
  if (!Object.hasOwn(row, key)) return;
  if (path.length === 1) { delete row[key]; return; }
  const child = row[key];
  if (object(child)) {
    remove(child, path.slice(1));
    if (!Object.keys(child).length) delete row[key];
  }
}

function editInitialRows(schema: Schema, scopeId: string | null, edit: (row: JsonObject) => void): Schema {
  if (scopeId === null) return schema;
  return editNode(schema, scopeId, node => {
    if (node.kind !== 'collection' || node.initialValue === undefined) return node;
    return { ...node, initialValue: node.initialValue.map(row => { const next = clone(row); edit(next); return next; }) };
  });
}

export function copyNode(schema: Schema, id: string): StructuralEdit {
  const index = indexNodes(schema);
  const entry = index.get(id);
  if (!entry) throw new Error('要复制的节点已不存在。');
  const ids = new Set(index.keys());
  const idMap = new Map(subtree(entry.node).map(node => [node.id, copyName(node.id, ids)]));
  const keys = new Set([...index.values()].filter(item => item.scopeId === entry.scopeId && 'binding' in item.node)
    .map(item => 'binding' in item.node ? item.node.binding.path[0]! : ''));
  const heads = new Map<string, string>();
  const paths: PathCopy[] = [];
  const copied = clone(entry.node);
  // 此处临时把被复制子树视为根；子表单内部的新行作用域保留原业务路径。
  walkSchema({ ...schema, nodes: [copied] }, (node, context) => {
    node.id = idMap.get(node.id)!;
    if ('binding' in node && context.scopeId === null) {
      const from = node.binding.path;
      const head = from[0]!;
      if (!heads.has(head)) heads.set(head, copyName(head, keys));
      const to = [heads.get(head)!, ...from.slice(1)];
      node.binding = { path: to };
      paths.push({ from, to });
    }
  });
  const parentId = entry.parent?.id ?? null;
  const siblings = [...children(schema, parentId, index)!];
  siblings.splice(siblings.findIndex(node => node.id === id) + 1, 0, copied);
  let next = replaceChildren(schema, parentId, siblings);
  next = editInitialRows(next, entry.scopeId, row => {
    for (const path of paths) { const value = read(row, path.from); if (value !== undefined) write(row, path.to, value); }
  });
  if (schema.rules) {
    const ruleIds = new Set(schema.rules.map(rule => rule.id));
    const rules = schema.rules.flatMap(rule => {
      const targets = rule.targets.filter(target => idMap.has(target)).map(target => idMap.get(target)!);
      if (!targets.length) return [];
      return [{ ...clone(rule), id: copyName(rule.id, ruleIds), targets,
        when: { ...rule.when, fieldId: idMap.get(rule.when.fieldId) ?? rule.when.fieldId } }];
    });
    next = { ...next, rules: [...schema.rules, ...rules] };
  }
  return { schema: next, selectedId: copied.id };
}

export function deleteNode(schema: Schema, id: string): StructuralEdit {
  const index = indexNodes(schema);
  const entry = index.get(id);
  if (!entry) throw new Error('要删除的节点已不存在。');
  const deleted = new Set(subtree(entry.node).map(node => node.id));
  const paths = [...index.values()].filter(item => deleted.has(item.node.id) && item.scopeId === entry.scopeId && 'binding' in item.node)
    .map(item => 'binding' in item.node ? item.node.binding.path : []);
  const siblings = children(schema, entry.parent?.id ?? null, index)!;
  const position = siblings.findIndex(node => node.id === id);
  let next = withoutNode(schema, id);
  next = editInitialRows(next, entry.scopeId, row => paths.forEach(path => remove(row, path)));
  if (schema.rules) next = { ...next, rules: schema.rules.flatMap(rule => {
    const targets = rule.targets.filter(target => !deleted.has(target));
    return deleted.has(rule.when.fieldId) || !targets.length ? [] : [{ ...rule, targets }];
  }) };
  return { schema: next, selectedId: siblings[position + 1]?.id ?? siblings[position - 1]?.id ?? entry.parent?.id ?? null };
}
