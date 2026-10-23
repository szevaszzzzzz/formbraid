import { copyJson, isObject } from '../shared/json';
import { mergeObjects } from './path';
import { parseSchema } from '../schema/parse';
import { evaluateRules } from '../rules/evaluate';
import type { Diagnostic } from '../types/data';
import type {
  ValueContext,
  ValueContextOptions,
  ValueContextResult,
  ValueValidationOptions,
  ValueValidationResult,
  ValuesResult,
} from '../types/values';
import { checkValues } from './check';
import { cloneValue, fillDefaults } from './defaults';
import { registerValueFields } from './fields';
import { compileValueScope, findValueNodeId } from './scope';
import type { ValueScope } from './scope';
import { valueError } from './validation';

function copyValues(input: unknown, scope: ValueScope): ValuesResult {
  const copied = copyJson(input);
  if (copied.diagnostics.length) {
    return {
      values: null,
      errors: copied.diagnostics.map(error => {
        const nodeId = findValueNodeId(scope, error.path);
        return { ...error, ...(nodeId === undefined ? {} : { nodeId }) };
      }),
    };
  }
  if (!isObject(copied.value)) return { values: null, errors: [valueError('values.type', '表单业务值必须是 JSON 对象。', [])] };
  return { values: copied.value, errors: [] };
}

/** 创建固定协议与重置基线，不维护当前填写状态。 */
export function createValueContext(
  input: unknown,
  initialValues: unknown = {},
  options: ValueContextOptions = {},
): ValueContextResult {
  const registered = registerValueFields(options);
  if (registered.errors.length) return { context: null, errors: registered.errors };
  const parsed = parseSchema(input, { customFields: registered.names });
  if (parsed.schema === null) {
    const errors = parsed.diagnostics.map(error => error.path[0] === 'options' && error.path[1] === 'customFields'
      ? { ...error, path: ['options', 'fields', ...error.path.slice(2), 'component'] }
      : error);
    return { context: null, errors };
  }
  const schema = parsed.schema;
  const scope = compileValueScope(schema.nodes);
  const { fields } = registered;
  const raw = copyValues(initialValues, scope);
  if (raw.values === null) return { context: null, errors: raw.errors };
  const structural = checkValues(raw.values, scope, fields, { filling: false, custom: false, device: 'desktop' });
  if (structural.length) return { context: null, errors: structural };
  const defaults = fillDefaults(raw.values, scope, fields);
  if (defaults.length) return { context: null, errors: defaults };
  // 默认值组合后的总嵌套深度也必须符合 JSON 边界。
  const initialized = copyValues(raw.values, scope);
  if (initialized.values === null) return { context: null, errors: initialized.errors };
  const errors = checkValues(initialized.values, scope, fields, { filling: false, custom: true, device: 'desktop' });
  if (errors.length) return { context: null, errors };
  const baseline = initialized.values;

  const context: ValueContext = {
    getInitialValues() {
      return cloneValue(baseline);
    },

    mergeValues(currentValues: unknown, partialValues: unknown): ValuesResult {
      const current = copyValues(currentValues, scope);
      const patch = copyValues(partialValues, scope);
      const inputErrors = [...current.errors, ...patch.errors];
      if (current.values === null || patch.values === null) return { values: null, errors: inputErrors };
      mergeObjects(current.values, patch.values);
      const merged = copyValues(current.values, scope);
      if (merged.values === null) return merged;
      const errors = checkValues(merged.values, scope, fields, { filling: false, custom: true, device: 'desktop' });
      return errors.length ? { values: null, errors } : { values: merged.values, errors: [] };
    },

    validateValues(values: unknown, validationOptions: ValueValidationOptions = {}): ValueValidationResult {
      const configuration = copyJson(validationOptions);
      if (configuration.diagnostics.length) {
        return { valid: false, values: null, errors: configuration.diagnostics.map(error => ({ ...error, path: ['options', ...error.path] })) };
      }
      const config = configuration.value;
      const device = isObject(config) && Object.hasOwn(config, 'device') ? config.device : 'desktop';
      if (!isObject(config) || Object.keys(config).some(key => key !== 'device') || (device !== 'desktop' && device !== 'mobile')) {
        return { valid: false, values: null, errors: [valueError('values.options', '校验选项仅支持 device: desktop / mobile。', ['options'])] };
      }
      const copied = copyValues(values, scope);
      if (copied.values === null) return { valid: false, values: null, errors: copied.errors };
      const effects = evaluateRules(schema, copied.values);
      const errors: Diagnostic[] = checkValues(copied.values, scope, fields, { filling: true, custom: true, device, effects });
      return errors.length
        ? { valid: false, values: null, errors }
        : { valid: true, values: copied.values, errors: [] };
    },
  };
  return { context, errors: [] };
}
