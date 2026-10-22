import { copyJson, isObject } from '../shared/json';
import type { DataPath, Diagnostic, JsonObject } from '../types/data';
import type { CustomComponent } from '../types/nodes';
import type { ValueFieldDefinition } from '../types/values';
import { valueError } from './validation';

interface RegisteredFields {
  fields: Map<string, ValueFieldDefinition>;
  names: CustomComponent[];
  errors: Diagnostic[];
}

/** 注册选项允许同步函数，其余数据仍按 JSON 约定检查。 */
export function registerValueFields(input: unknown): RegisteredFields {
  const result: RegisteredFields = { fields: new Map(), names: [], errors: [] };

  function record(value: unknown, path: DataPath): Record<string, unknown> | null {
    try {
      if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error();
      const prototype: unknown = Object.getPrototypeOf(value);
      if (prototype !== Object.prototype && prototype !== null) throw new Error();
      const output: Record<string, unknown> = Object.create(null);
      for (const key of Reflect.ownKeys(value)) {
        const descriptor = Object.getOwnPropertyDescriptor(value, key);
        if (typeof key !== 'string' || !descriptor?.enumerable || !Object.hasOwn(descriptor, 'value')) throw new Error();
        output[key] = descriptor.value;
      }
      return output;
    } catch {
      result.errors.push(valueError('values.registration', '请提供不含访问器的普通配置对象。', path));
      return null;
    }
  }

  const options = record(input, ['options']);
  if (!options) return result;
  for (const key of Object.keys(options)) {
    if (key !== 'fields') result.errors.push(valueError('values.registration', '不支持此值处理选项。', ['options', key]));
  }
  if (!Object.hasOwn(options, 'fields')) return result;
  const definitions = options.fields;
  try {
    if (!Array.isArray(definitions)) {
      result.errors.push(valueError('values.registration', 'fields 必须是字段定义数组。', ['options', 'fields']));
      return result;
    }
    if (Object.getPrototypeOf(definitions) !== Array.prototype) throw new Error();
    if (Reflect.ownKeys(definitions).length !== definitions.length + 1) throw new Error();
    for (let index = 0; index < definitions.length; index++) {
      const path: DataPath = ['options', 'fields', index];
      const descriptor = Object.getOwnPropertyDescriptor(definitions, index);
      if (!descriptor?.enumerable || !Object.hasOwn(descriptor, 'value')) throw new Error();
      const definition = record(descriptor.value, path);
      if (!definition) continue;
      if (typeof definition.component !== 'string') {
        result.errors.push(valueError('values.registration', '字段定义缺少字符串 component。', [...path, 'component']));
        continue;
      }
      result.names.push(definition.component as CustomComponent);
      if (!Object.hasOwn(definition, 'defaultValue')) {
        result.errors.push(valueError('values.registration', '字段定义必须声明 defaultValue。', [...path, 'defaultValue']));
        continue;
      }
      const initial = copyJson(definition.defaultValue);
      if (initial.diagnostics.length) {
        result.errors.push(...initial.diagnostics.map(error => ({ ...error, path: [...path, 'defaultValue', ...error.path] })));
        continue;
      }
      let props: JsonObject | undefined;
      if (Object.hasOwn(definition, 'defaultProps')) {
        const copied = copyJson(definition.defaultProps);
        if (copied.diagnostics.length) {
          result.errors.push(...copied.diagnostics.map(error => ({ ...error, path: [...path, 'defaultProps', ...error.path] })));
          continue;
        }
        if (!isObject(copied.value)) {
          result.errors.push(valueError('values.registration', 'defaultProps 必须是 JSON 对象。', [...path, 'defaultProps']));
          continue;
        }
        props = copied.value;
      }
      if (Object.hasOwn(definition, 'validate') && typeof definition.validate !== 'function') {
        result.errors.push(valueError('values.registration', 'validate 必须是同步函数。', [...path, 'validate']));
        continue;
      }
      result.fields.set(definition.component, {
        component: definition.component as CustomComponent,
        defaultValue: initial.value,
        ...(props === undefined ? {} : { defaultProps: props }),
        ...(definition.validate === undefined ? {} : { validate: definition.validate as NonNullable<ValueFieldDefinition['validate']> }),
      });
    }
  } catch {
    result.errors.push(valueError('values.registration', 'fields 必须是无空槽、额外属性或访问器的普通数组。', ['options', 'fields']));
  }
  return result;
}
