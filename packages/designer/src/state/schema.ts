import { createValueContext, parseSchema, walkSchema } from '@myformbraid/core';
import type { Diagnostic, JsonObject, JsonValue, Schema, SchemaNode, WalkContext } from '@myformbraid/core';
import { checkFieldDefinitions } from '@myformbraid/renderer';
import type { FieldDefinition } from '@myformbraid/renderer';
import type { PaletteItem } from './catalog';

export const emptySchema: Schema = { format: 'formbraid', schemaVersion: '1.0.0', nodes: [] };
export interface NodeEntry { node: SchemaNode; parent: SchemaNode | null; scopeId: string | null }
/** index 相对于编辑前的目标 children；根级使用 parentId: null。 */
export interface NodePosition { parentId: string | null; index: number }
export type NodeEdit = (node: SchemaNode) => SchemaNode;

export function designerError(message: string, path: Diagnostic['path'] = []): Diagnostic {
  return { code: 'designer.configuration', severity: 'error', message, path };
}

/** JSON 数据先由 core 检查，再复制注册默认数据；函数保持本实例引用。 */
export function prepareFields(input: unknown): { fields: FieldDefinition[]; errors: Diagnostic[] } {
  const checked = checkFieldDefinitions(input);
  if (checked.errors.length) return checked;
  const values = createValueContext(emptySchema, undefined, { fields: checked.fields });
  if (!values.context) return { fields: [], errors: values.errors };
  return { fields: checked.fields.map(field => ({ ...field,
    defaultValue: JSON.parse(JSON.stringify(field.defaultValue)) as JsonValue,
    ...(field.defaultProps === undefined ? {} : { defaultProps: JSON.parse(JSON.stringify(field.defaultProps)) as JsonObject }),
  })), errors: [] };
}

export function checkSchema(input: unknown, fields: readonly FieldDefinition[]): { schema: Schema | null; errors: Diagnostic[] } {
  const parsed = parseSchema(input, { customFields: fields.map(field => field.component) });
  if (!parsed.schema) return { schema: null, errors: parsed.diagnostics };
  const values = createValueContext(parsed.schema, undefined, { fields });
  return values.context ? { schema: parsed.schema, errors: [] } : { schema: null, errors: values.errors };
}

export function indexNodes(schema: Schema): Map<string, NodeEntry> {
  const result = new Map<string, NodeEntry>();
  walkSchema(schema, (node, context: WalkContext) => result.set(node.id, { node, parent: context.parent, scopeId: context.scopeId }));
  return result;
}

function sameJson(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (left === null || right === null || typeof left !== 'object' || typeof right !== 'object') return false;
  if (Array.isArray(left) !== Array.isArray(right)) return false;
  if (Array.isArray(left)) {
    const other = right as unknown[];
    return left.length === other.length && left.every((item, index) => sameJson(item, other[index]));
  }
  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);
  if (leftKeys.length !== rightKeys.length) return false;
  return leftKeys.every(key => Object.hasOwn(right, key)
    && sameJson((left as Record<string, unknown>)[key], (right as Record<string, unknown>)[key]));
}

/** 在新解析的 Schema 中复用未变动子树与全局配置引用，避免画布无关节点重复渲染。 */
export function reconcileSchema(previous: Schema | null, next: Schema): Schema {
  if (!previous) return next;
  const prevNodes = new Map<string, SchemaNode>();
  walkSchema(previous, node => { prevNodes.set(node.id, node); });
  function reconcileList(items: SchemaNode[], prevList?: SchemaNode[]): SchemaNode[] {
    const mapped = items.map(item => reconcileNode(item));
    if (prevList && prevList.length === mapped.length && mapped.every((item, index) => item === prevList[index])) return prevList;
    return mapped;
  }
  function reconcileNode(node: SchemaNode): SchemaNode {
    const prev = prevNodes.get(node.id);
    if ('children' in node) {
      const prevChildren = prev && 'children' in prev ? prev.children : undefined;
      const children = reconcileList(node.children, prevChildren);
      const candidate = children === node.children ? node : { ...node, children } as SchemaNode;
      if (prev && 'children' in prev && prev.children === children && sameJson(prev, candidate)) return prev;
      return candidate;
    }
    return prev && sameJson(prev, node) ? prev : node;
  }
  const nodes = reconcileList(next.nodes, previous.nodes);
  const settings = sameJson(previous.settings, next.settings) ? previous.settings : next.settings;
  const rules = sameJson(previous.rules, next.rules) ? previous.rules : next.rules;
  if (nodes === previous.nodes && settings === previous.settings && rules === previous.rules && sameJson(previous, next)) return previous;
  return {
    ...next,
    nodes,
    ...(settings !== undefined ? { settings } : {}),
    ...(rules !== undefined ? { rules } : {}),
  };
}

/** 容器选中时添加子节点，叶子选中时添加同级节点。 */
export function insertionTarget(index: ReadonlyMap<string, NodeEntry>, selectedId: string | null): NodeEntry | null {
  const entry = selectedId === null ? undefined : index.get(selectedId);
  if (!entry) return null;
  if ('children' in entry.node) return entry;
  return entry.parent ? index.get(entry.parent.id)! : null;
}

export function insertionError(target: NodeEntry | null, component: PaletteItem['component']): string | undefined {
  if (target?.node.component === 'grid' && component !== 'grid-column') return '栅格内只能添加栅格列，请先选择一列。';
  if (component === 'grid-column' && target?.node.component !== 'grid') return '栅格列只能添加到栅格内。';
  if (component === 'repeater' && target !== null && (target.scopeId !== null || target.node.kind === 'collection')) return '子表单行内不支持嵌套子表单。';
  return undefined;
}

export function insertionErrorAt(schema: Schema, position: NodePosition, component: PaletteItem['component'], index: ReadonlyMap<string, NodeEntry> = indexNodes(schema)): string | undefined {
  const target = position.parentId === null ? null : index.get(position.parentId);
  const children = target === null ? schema.nodes : target && 'children' in target.node ? target.node.children : undefined;
  if (target === undefined || !children || !Number.isInteger(position.index) || position.index < 0 || position.index > children.length) return '添加位置已失效，请重新选择。';
  return insertionError(target, component);
}

function unique(stem: string, occupied: ReadonlySet<string>): string {
  let index = 1;
  while (occupied.has(`${stem}_${index}`)) index++;
  return `${stem}_${index}`;
}

export function appendNode(schema: Schema, selectedId: string | null, item: PaletteItem): { schema: Schema; id: string } {
  const index = indexNodes(schema);
  const target = insertionTarget(index, selectedId);
  const reason = insertionError(target, item.component);
  if (reason) throw new Error(reason);
  const ids = new Set(index.keys());
  function id(stem: string) { const next = unique(stem, ids); ids.add(next); return next; }
  const scopeId = target?.node.kind === 'collection' ? target.node.id : target?.scopeId ?? null;
  const keys = new Set([...index.values()].filter(entry => entry.scopeId === scopeId && 'binding' in entry.node)
    .map(entry => 'binding' in entry.node ? entry.node.binding.path[0]! : ''));
  const nodeId = id(item.component.replaceAll(':', '-'));
  const binding = { path: [unique(item.component === 'repeater' ? 'items' : 'field', keys)] };
  const base = { id: nodeId, label: { text: item.label } };
  const choices = { items: [{ label: '选项一', value: 'option-1' }, { label: '选项二', value: 'option-2' }] };
  let node: SchemaNode;
  switch (item.component) {
    case 'grid': node = { ...base, kind: 'layout', component: 'grid', children: [0, 1].map(() => ({ id: id('grid-column'), kind: 'layout', component: 'grid-column', props: { span: 12 }, children: [] })) }; break;
    case 'grid-column': node = { ...base, kind: 'layout', component: 'grid-column', props: { span: 12 }, children: [] }; break;
    case 'card': node = { ...base, kind: 'layout', component: 'card', props: { title: '分组' }, children: [] }; break;
    case 'text': node = { ...base, kind: 'display', component: 'text', props: { content: '静态文本' } }; break;
    case 'divider': node = { ...base, kind: 'display', component: 'divider', props: { text: '分隔线' } }; break;
    case 'repeater': node = { ...base, kind: 'collection', component: 'repeater', binding, children: [] }; break;
    case 'text-input': case 'text-area': node = { ...base, kind: 'field', component: item.component, binding, initialValue: '' }; break;
    case 'number-input': case 'date-picker': node = { ...base, kind: 'field', component: item.component, binding, initialValue: null }; break;
    case 'toggle': node = { ...base, kind: 'field', component: 'toggle', binding, initialValue: false }; break;
    case 'radio-group': case 'select': node = { ...base, kind: 'field', component: item.component, binding, choices, initialValue: null }; break;
    case 'checkbox-group': node = { ...base, kind: 'field', component: 'checkbox-group', binding, choices, initialValue: [] }; break;
    default: node = { ...base, kind: 'field', component: item.definition!.component, binding, initialValue: item.definition!.defaultValue };
  }
  if (!target) return { schema: { ...schema, nodes: [...schema.nodes, node] }, id: nodeId };
  return { schema: editNode(schema, target.node.id, container => 'children' in container ? { ...container, children: [...container.children, node] } as SchemaNode : container), id: nodeId };
}

export function editNode(schema: Schema, id: string, edit: NodeEdit): Schema {
  function nodes(input: SchemaNode[]): SchemaNode[] {
    return input.map(node => node.id === id ? edit(node) : 'children' in node ? { ...node, children: nodes(node.children) } as SchemaNode : node);
  }
  return { ...schema, nodes: nodes(schema.nodes) };
}

/** 属性补丁保留未编辑的配置与 extensions，最后仍须由 core 校验整个候选 Schema。 */
export function setProperty(node: SchemaNode, section: 'label' | 'state' | 'props' | 'validation', key: string, value: JsonValue | undefined): SchemaNode {
  const current = (node as unknown as Record<string, JsonObject | undefined>)[section];
  const next = { ...current as JsonObject };
  if (value === undefined) delete next[key];
  else Object.defineProperty(next, key, { value, enumerable: true, configurable: true, writable: true });
  return { ...node, [section]: next } as SchemaNode;
}

/** 生成待校验的候选属性；publish 在向宿主发送前检查完整的节点联合约束。 */
export function setNodeValue(node: SchemaNode, key: 'initialValue' | 'props' | 'choices', value: JsonValue | undefined): SchemaNode {
  const next: Record<string, unknown> = { ...node };
  if (value === undefined) delete next[key]; else next[key] = value;
  return next as unknown as SchemaNode;
}
