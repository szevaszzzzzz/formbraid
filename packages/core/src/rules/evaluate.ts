import { walkSchema } from '../schema/walk';
import { isEmptyValue } from '../shared/json';
import type { JsonObject } from '../types/data';
import type { FieldNode } from '../types/nodes';
import type { RuleEffect } from '../types/rules';
import type { Schema } from '../types/schema';
import { readPath } from '../values/path';

/** 使用已解析的 Schema 与合法 JSON 值；只计算本次分支覆盖，不修改输入。 */
export function evaluateRules(schema: Schema, values: JsonObject): ReadonlyMap<string, RuleEffect> {
  const effects = new Map<string, RuleEffect>();
  if (!schema.rules?.length) return effects;
  const fields = new Map<string, FieldNode>();
  walkSchema(schema, (node, context) => {
    if (node.kind === 'field' && context.scopeId === null) fields.set(node.id, node);
  });
  for (const rule of schema.rules) {
    const source = fields.get(rule.when.fieldId)!;
    const read = readPath(values, source.binding.path);
    const value = read.found ? read.value : undefined;
    const matches = rule.when.operator === 'isEmpty' ? isEmptyValue(value)
      : rule.when.operator === 'equals' ? value === rule.when.value : value !== rule.when.value;
    const effect = matches ? rule.then : rule.else;
    if (effect) for (const id of rule.targets) effects.set(id, { ...effects.get(id), ...effect });
  }
  return effects;
}
