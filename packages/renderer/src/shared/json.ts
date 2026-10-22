import type { JsonObject, JsonValue } from '@formbraid/core';

/** 仅处理 core 已确认合法、由实例持有的 JSON 数据。 */
export function snapshot<Value extends JsonValue>(value: Value): Value {
  return JSON.parse(JSON.stringify(value)) as Value;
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
