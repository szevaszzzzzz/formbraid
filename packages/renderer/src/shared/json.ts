import type { JsonObject, JsonValue } from '@myformbraid/core';

/** 仅处理 core 已确认合法、由实例持有的 JSON 数据。 */
export function snapshot<Value extends JsonValue>(value: Value): Value {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(item => snapshot(item)) as Value;
  const output: JsonObject = {};
  for (const [key, item] of Object.entries(value)) {
    Object.defineProperty(output, key, {
      value: snapshot(item),
      enumerable: true, configurable: true, writable: true,
    });
  }
  return output as Value;
}

export function sameValue(left: JsonValue | undefined, right: JsonValue | undefined): boolean {
  if (left === right) return true;
  if (left === null || right === null || typeof left !== 'object' || typeof right !== 'object') return false;
  if (Array.isArray(left) !== Array.isArray(right)) return false;
  const keys = Object.keys(left);
  if (keys.length !== Object.keys(right).length) return false;
  return keys.every(key => Object.hasOwn(right, key) && sameValue(
    (left as JsonObject)[key], (right as JsonObject)[key],
  ));
}
