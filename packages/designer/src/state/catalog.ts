import type { BuiltinComponent, SchemaNode } from '@myformbraid/core';
import type { FieldDefinition } from '@myformbraid/renderer';

export interface PaletteItem {
  component: SchemaNode['component'];
  label: string;
  group: '布局组件' | '表单组件' | '展示组件' | '扩展组件';
  definition?: FieldDefinition;
}

const builtins: { component: BuiltinComponent; label: string; group: PaletteItem['group'] }[] = [
  { component: 'grid', label: '栅格', group: '布局组件' },
  { component: 'grid-column', label: '栅格列', group: '布局组件' },
  { component: 'card', label: '分组', group: '布局组件' },
  { component: 'repeater', label: '子表单', group: '布局组件' },
  { component: 'text-input', label: '单行文本', group: '表单组件' },
  { component: 'text-area', label: '多行文本', group: '表单组件' },
  { component: 'number-input', label: '数字输入', group: '表单组件' },
  { component: 'radio-group', label: '单选框组', group: '表单组件' },
  { component: 'checkbox-group', label: '多选框组', group: '表单组件' },
  { component: 'select', label: '下拉选择', group: '表单组件' },
  { component: 'toggle', label: '开关', group: '表单组件' },
  { component: 'date-picker', label: '日期选择', group: '表单组件' },
  { component: 'text', label: '静态文本', group: '展示组件' },
  { component: 'divider', label: '分隔线', group: '展示组件' },
];

export function createCatalog(fields: readonly FieldDefinition[]): PaletteItem[] {
  return [...builtins, ...fields.map(definition => ({ component: definition.component, label: definition.label, group: '扩展组件' as const, definition }))];
}

export function nodeTitle(node: SchemaNode, catalog: readonly PaletteItem[]): string {
  if (node.label?.text) return node.label.text;
  if (node.component === 'card' && node.props?.title) return node.props.title;
  return catalog.find(item => item.component === node.component)?.label ?? node.component;
}
