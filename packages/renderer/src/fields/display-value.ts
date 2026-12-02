import type { FieldNode, JsonValue } from '@myformbraid/core';

/** 内置字段的只读文案；不访问实例或表单状态。 */
export function displayValue(value: JsonValue | undefined, node: FieldNode): string {
  if (value === undefined || value === null || value === '') return '—';
  if (node.component === 'toggle') return value ? '是' : '否';
  const items = 'choices' in node ? node.choices?.items ?? [] : [];
  const label = (item: JsonValue) => items.find(choice => Object.is(choice.value, item))?.label ?? String(item);
  if (node.component === 'radio-group' || node.component === 'select') return label(value);
  if (node.component === 'checkbox-group' && Array.isArray(value)) return value.length ? value.map(label).join('、') : '—';
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
}
