import type { DataPath, JsonObject, JsonValue } from '@myformbraid/core';
import type { RendererField, RendererInstance, RendererRepeater, RendererRow } from '../types/instance';
import { snapshot } from '../shared/json';

export function readValue(values: JsonObject, path: DataPath): JsonValue | undefined {
  let current: JsonValue | undefined = values;
  for (const key of path) {
    if (current === null || typeof current !== 'object' || Array.isArray(current) !== (typeof key === 'number') || !Object.hasOwn(current, key)) return undefined;
    current = (current as JsonObject)[key];
  }
  return current;
}

/** 调用方提供已验证的路径；行下标和字面量对象键分别处理。 */
export function writeValue(values: JsonObject, path: DataPath, value: JsonValue): void {
  let current: JsonObject | JsonValue[] = values;
  path.forEach((key, index) => {
    if (index === path.length - 1) {
      Object.defineProperty(current, key, { value, enumerable: true, configurable: true, writable: true });
    } else {
      if (!Object.hasOwn(current, key)) {
        Object.defineProperty(current, key, { value: typeof path[index + 1] === 'number' ? [] : {}, enumerable: true, configurable: true, writable: true });
      }
      current = (current as JsonObject)[key] as JsonObject | JsonValue[];
    }
  });
}

/** RHF 克隆对象时使用赋值；无原型副本保留 __proto__ 等合法 JSON 键。 */
export function formValue(value: JsonValue): JsonValue {
  if (Array.isArray(value)) return value.map(formValue);
  if (value === null || typeof value !== 'object') return value;
  const result: JsonObject = Object.create(null);
  for (const [key, item] of Object.entries(value)) result[key] = formValue(item);
  return result;
}

export function rowIds(values: Record<string, unknown>, repeater: RendererRepeater): string[] {
  return (values[repeater.key] as string[] | undefined) ?? [];
}

export function repeaterRows(values: Record<string, unknown>, repeater: RendererRepeater): RendererRow[] {
  return rowIds(values, repeater).map((id, index) => {
    const fields = repeater.fields.map(field => ({
      ...field, key: `${repeater.key}_${id}_${field.key}`, path: [...repeater.node.binding.path, index, ...field.node.binding.path],
    }));
    return { id, index, repeater, fields, fieldById: new Map(fields.map(field => [field.node.id, field])) };
  });
}

export function currentFields(values: Record<string, unknown>, instance: RendererInstance): RendererField[] {
  return instance.bindings.flatMap(binding => binding.kind === 'field' ? [binding] : repeaterRows(values, binding).flatMap(row => row.fields));
}

/** 行顺序与字段值都保存在 RHF；稳定内部名称不依赖行下标，不进入业务快照。 */
export function toFormValues(values: JsonObject, instance: RendererInstance, orders = new Map<string, string[]>()): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  function fieldValue(field: RendererField, source: JsonObject) {
    const value = readValue(source, field.node.binding.path);
    if (value !== undefined) result[field.key] = formValue(value);
  }
  for (const binding of instance.bindings) {
    if (binding.kind === 'field') fieldValue(binding, values);
    else {
      const rows = readValue(values, binding.node.binding.path) as JsonObject[];
      const previous = orders.get(binding.key);
      result[binding.key] = previous?.length === rows.length ? [...previous] : rows.map(() => instance.nextRowId());
      for (const row of repeaterRows(result, binding)) {
        for (const field of row.fields) fieldValue(field, rows[row.index]!);
      }
    }
  }
  return result;
}

export function fromFormValues(values: Record<string, unknown>, instance: RendererInstance): JsonObject {
  const result: JsonObject = {};
  function fieldValue(field: RendererField, target: JsonObject) {
    const value = values[field.key];
    if (value !== undefined) writeValue(target, field.node.binding.path, snapshot(value as JsonValue));
  }
  for (const binding of instance.bindings) {
    if (binding.kind === 'field') fieldValue(binding, result);
    else {
      const rows = repeaterRows(values, binding).map(row => {
        const value: JsonObject = {};
        for (const field of row.fields) fieldValue(field, value);
        return value;
      });
      writeValue(result, binding.node.binding.path, rows);
    }
  }
  return result;
}
