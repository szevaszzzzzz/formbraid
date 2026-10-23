import type { BuiltinComponent, SchemaNode } from '@formbraid/core';
import type { FieldDefinition } from '@formbraid/renderer';

export interface PaletteItem {
  component: SchemaNode['component'];
  label: string;
  group: '基础字段' | '布局与展示' | '子表单' | '扩展字段';
  definition?: FieldDefinition;
}

const builtins: { component: BuiltinComponent; label: string; group: PaletteItem['group'] }[] = [
  { component: 'text-input', label: '单行文本', group: '基础字段' },
  { component: 'text-area', label: '多行文本', group: '基础字段' },
  { component: 'number-input', label: '数字输入', group: '基础字段' },
  { component: 'radio-group', label: '单选框组', group: '基础字段' },
  { component: 'checkbox-group', label: '多选框组', group: '基础字段' },
  { component: 'select', label: '下拉选择', group: '基础字段' },
  { component: 'toggle', label: '开关', group: '基础字段' },
  { component: 'date-picker', label: '日期选择', group: '基础字段' },
  { component: 'grid', label: '栅格', group: '布局与展示' },
  { component: 'grid-column', label: '栅格列', group: '布局与展示' },
  { component: 'card', label: '分组', group: '布局与展示' },
  { component: 'text', label: '静态文本', group: '布局与展示' },
  { component: 'divider', label: '分隔线', group: '布局与展示' },
  { component: 'repeater', label: '子表单', group: '子表单' },
];

export function createCatalog(fields: readonly FieldDefinition[]): PaletteItem[] {
  return [...builtins, ...fields.map(definition => ({ component: definition.component, label: definition.label, group: '扩展字段' as const, definition }))];
}

export function nodeTitle(node: SchemaNode, catalog: readonly PaletteItem[]): string {
  if (node.label?.text) return node.label.text;
  if (node.component === 'card' && node.props?.title) return node.props.title;
  return catalog.find(item => item.component === node.component)?.label ?? node.component;
}
