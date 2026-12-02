import { isObject } from '../shared/json';
import { readPath, writePath } from './path';
import type { DataPath, Diagnostic, JsonObject, JsonValue } from '../types/data';
import type { ValueFieldDefinition } from '../types/values';
import type { ValueScope } from './scope';
import { valueError } from './validation';

/** 仅复制已经通过 JSON 检查、且不再对调用方暴露的内部数据。 */
export function cloneValue<Value extends JsonValue>(value: Value): Value {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(item => cloneValue(item)) as Value;
  const output: JsonObject = {};
  for (const [key, item] of Object.entries(value)) {
    Object.defineProperty(output, key, {
      value: cloneValue(item),
      enumerable: true, configurable: true, writable: true,
    });
  }
  return output as Value;
}

/** 默认值只补缺失键，不处理已有值的类型转换。 */
export function fillDefaults(
  values: JsonObject,
  scope: ValueScope,
  fields: ReadonlyMap<string, ValueFieldDefinition>,
  prefix: DataPath = [],
  budget = { generatedRows: 0 },
): Diagnostic[] {
  const errors: Diagnostic[] = [];
  for (const binding of scope.bindings) {
    const node = binding.node;
    let existing = readPath(values, binding.path);
    if (!existing.found && !existing.blocked) {
      let initial: JsonValue;
      if (Object.hasOwn(node, 'initialValue')) {
        initial = node.initialValue!;
      } else if (node.kind === 'collection') {
        const count = node.props?.initialRowCount ?? 1;
        budget.generatedRows += count;
        if (budget.generatedRows > 10_000) {
          errors.push(valueError('values.initial_rows', '一次初始化最多自动生成 10000 行，请显式提供行数据。', [...prefix, ...binding.path], node.id));
          continue;
        }
        initial = Array.from({ length: count }, () => ({}));
      } else {
        const definition = fields.get(node.component);
        if (definition) initial = definition.defaultValue;
        else if (node.component === 'text-input' || node.component === 'text-area') initial = '';
        else if (node.component === 'toggle') initial = false;
        else if (node.component === 'checkbox-group') initial = [];
        else initial = null;
      }
      writePath(values, binding.path, cloneValue(initial));
      existing = readPath(values, binding.path);
    }
    if (existing.found && Array.isArray(existing.value) && binding.rows) {
      existing.value.forEach((row, index) => {
        if (isObject(row) && binding.rows) errors.push(...fillDefaults(row, binding.rows, fields, [...prefix, ...binding.path, index], budget));
      });
    }
  }
  return errors;
}
