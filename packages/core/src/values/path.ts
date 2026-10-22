import { isObject } from '../shared/json';
import type { BindingPath, DataPath, JsonObject, JsonValue } from '../types/data';

type PathValue = { found: true; value: JsonValue } | { found: false; blocked: boolean };

/** 仅供内部快照处理；缺失键与显式 null、false、0 等分别处理。 */
export function readPath(source: JsonValue, path: DataPath): PathValue {
  let value = source;
  for (const segment of path) {
    if (typeof segment === 'number') {
      if (!Array.isArray(value)) return { found: false, blocked: true };
      if (!Object.hasOwn(value, segment)) return { found: false, blocked: false };
      value = value[segment]!;
    } else {
      if (!isObject(value)) return { found: false, blocked: true };
      if (!Object.hasOwn(value, segment)) return { found: false, blocked: false };
      value = value[segment]!;
    }
  }
  return { found: true, value };
}

/** 对 __proto__ 等键也按普通数据属性写入。 */
export function defineValue(target: JsonObject, key: string, value: JsonValue): void {
  Object.defineProperty(target, key, {
    value,
    enumerable: true,
    configurable: true,
    writable: true,
  });
}

/** 只写入内部副本；已有的非对象中间值不会被默认值覆盖。 */
export function writePath(target: JsonObject, path: BindingPath, value: JsonValue): boolean {
  if (!path.length) return false;
  let current = target;
  for (const key of path.slice(0, -1)) {
    if (!Object.hasOwn(current, key)) defineValue(current, key, {});
    const next = current[key];
    if (!isObject(next)) return false;
    current = next;
  }
  defineValue(current, path[path.length - 1]!, value);
  return true;
}

/** 对象递归合并，其余值（包括数组）整体替换。两份输入都已通过 JSON 检查。 */
export function mergeObjects(current: JsonObject, patch: JsonObject): void {
  for (const [key, next] of Object.entries(patch)) {
    const previous = Object.hasOwn(current, key) ? current[key] : undefined;
    if (isObject(previous) && isObject(next)) mergeObjects(previous, next);
    else defineValue(current, key, next);
  }
}
