import type { DataPath, Diagnostic, JsonObject, JsonValue } from '../types/data';

export function isObject(value: JsonValue | undefined): value is JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function isEmptyValue(value: JsonValue | undefined): boolean {
  return value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);
}

/** Validate before cloning: JSON.stringify would silently drop or coerce invalid data. */
export function copyJson(input: unknown): { value: JsonValue; diagnostics: [] } | { value: null; diagnostics: Diagnostic[] } {
  const diagnostics: Diagnostic[] = [];
  const ancestors = new Set<object>();

  function fail(code: string, message: string, path: DataPath): null {
    diagnostics.push({ code, severity: 'error', message, path });
    return null;
  }

  function copy(value: unknown, path: DataPath, depth: number): JsonValue {
    if (depth > 128) return fail('json.depth', 'JSON 嵌套深度不能超过 128 层。', path);
    if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
    if (typeof value === 'number') {
      return Number.isFinite(value) ? value : fail('json.non_finite', 'JSON 数值必须是有限数。', path);
    }
    if (typeof value !== 'object') return fail('json.type', '只接受 JSON 数据，不接受 undefined、函数、符号或大整数。', path);
    if (ancestors.has(value)) return fail('json.circular', 'JSON 数据不能包含循环引用。', path);
    try {
      const array = Array.isArray(value);
      const prototype: unknown = Object.getPrototypeOf(value);
      if (!array && prototype !== Object.prototype && prototype !== null) {
        return fail('json.type', 'JSON 对象必须是普通对象，不能包含 Date、File 或其他实例。', path);
      }
      if (array && prototype !== Array.prototype) return fail('json.type', 'JSON 数组不能是自定义数组实例。', path);
      ancestors.add(value);
      const output: JsonObject | JsonValue[] = array ? [] : {};
      const keys = Reflect.ownKeys(value);
      if (array && keys.length - 1 !== (value as unknown[]).length) {
        return fail('json.array', 'JSON 数组不能包含空槽、额外属性或符号键。', path);
      }
      for (const key of keys) {
        if (array && key === 'length') continue;
        if (typeof key !== 'string') {
          fail('json.property', 'JSON 对象不能包含符号键。', path);
          continue;
        }
        const location = [...path, array ? Number(key) : key];
        if (array && (!/^(0|[1-9]\d*)$/.test(key) || Number(key) >= (value as unknown[]).length)) {
          fail('json.array', 'JSON 数组只能包含连续的下标。', path);
          continue;
        }
        const descriptor = Object.getOwnPropertyDescriptor(value, key);
        if (!descriptor?.enumerable || !Object.hasOwn(descriptor, 'value')) {
          fail('json.property', 'JSON 属性必须是可枚举的数据属性，不能使用 getter 或 setter。', location);
          continue;
        }
        Object.defineProperty(output, key, {
          value: copy(descriptor.value, location, depth + 1),
          enumerable: true, configurable: true, writable: true,
        });
      }
      return output;
    } catch {
      // Reflection can fail on host objects/proxies; retain the location, not exception text.
      return fail('json.type', '无法读取输入，请提供普通 JSON 数据。', path);
    } finally {
      ancestors.delete(value);
    }
  }

  const value = copy(input, [], 0);
  return diagnostics.length ? { value: null, diagnostics } : { value, diagnostics: [] };
}
