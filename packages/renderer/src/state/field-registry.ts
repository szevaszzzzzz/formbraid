import type { Diagnostic } from '@myformbraid/core';
import type { FieldDefinition, FieldProperty } from '../types/field';
import { rendererError } from '../shared/diagnostics';

function record(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error();
  const prototype: unknown = Object.getPrototypeOf(value);
  if (prototype !== null && prototype !== Object.prototype) throw new Error();
  const result: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(value)) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (typeof key !== 'string' || !descriptor?.enumerable || !Object.hasOwn(descriptor, 'value')) throw new Error();
    result[key] = descriptor.value;
  }
  return result;
}

function array(value: unknown): unknown[] {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype || Reflect.ownKeys(value).length !== value.length + 1) throw new Error();
  return Array.from({ length: value.length }, (_, index) => {
    const descriptor = Object.getOwnPropertyDescriptor(value, index);
    if (!descriptor?.enumerable || !Object.hasOwn(descriptor, 'value')) throw new Error();
    return descriptor.value;
  });
}

function properties(value: unknown): FieldProperty[] {
  const keys = new Set<string>();
  return array(value).map(item => {
    const property = record(item);
    if (Object.keys(property).some(key => !['key', 'label', 'control', 'options'].includes(key)) ||
      typeof property.key !== 'string' || !property.key || typeof property.label !== 'string' || !property.label.trim() ||
      !['text', 'number', 'boolean', 'select'].includes(property.control as string) || keys.has(property.key)) throw new Error();
    keys.add(property.key);
    const values = new Set<unknown>();
    const options = property.options === undefined ? undefined : array(property.options).map(item => {
      const option = record(item);
      const value = option.value;
      if (Object.keys(option).some(key => key !== 'label' && key !== 'value') || typeof option.label !== 'string' ||
        !(value === null || typeof value === 'string' || typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value)))) throw new Error();
      if (values.has(value)) throw new Error();
      values.add(value);
      return { label: option.label, value };
    });
    if ((property.control === 'select') !== (options !== undefined)) throw new Error();
    return { key: property.key, label: property.label, control: property.control as FieldProperty['control'], ...(options ? { options } : {}) };
  });
}

/** 检查渲染定义与属性描述；命名、重复和 JSON 默认数据由 core 继续检查。 */
export function registerFields(input: unknown): { fields: FieldDefinition[]; errors: Diagnostic[] } {
  const fields: FieldDefinition[] = [];
  const errors: Diagnostic[] = [];
  try {
    for (const [index, item] of array(input).entries()) {
      try {
        const definition = record(item);
        if (typeof definition.component !== 'string' || !definition.component.includes(':') ||
          typeof definition.label !== 'string' || !definition.label.trim() || typeof definition.render !== 'function') throw new Error();
        fields.push({
          ...definition,
          ...(Object.hasOwn(definition, 'properties') ? { properties: properties(definition.properties) } : {}),
        } as unknown as FieldDefinition);
      } catch {
        errors.push(rendererError('renderer.registration', '字段定义需要命名空间 component、非空 label、render 函数及合法的属性编辑描述。', ['options', 'fields', index]));
      }
    }
  } catch {
    errors.push(rendererError('renderer.registration', 'fields 必须是不含空槽、额外属性或访问器的普通数组。', ['options', 'fields']));
  }
  return { fields, errors };
}
