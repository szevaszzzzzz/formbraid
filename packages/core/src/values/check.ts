import { isObject } from '../shared/json';
import { readPath } from './path';
import type { DataPath, Diagnostic, JsonObject, JsonValue } from '../types/data';
import type { Device } from '../types/presentation';
import type { RuleEffect } from '../types/rules';
import type { ValueFieldDefinition } from '../types/values';
import { cloneValue } from './defaults';
import type { ValueBinding, ValueBranch, ValueScope } from './scope';
import { checkFillingRules, hasFieldType, isChoiceValue, valueError } from './validation';

interface CheckOptions {
  filling: boolean;
  custom: boolean;
  device: Device;
  effects?: ReadonlyMap<string, RuleEffect>;
}

function checkCustom(
  definition: ValueFieldDefinition,
  binding: ValueBinding,
  value: JsonValue,
  path: DataPath,
): Diagnostic[] {
  if (!definition.validate) return [];
  // 回调拿到独立副本，不能修改本次校验使用的值快照或下次调用的属性。
  const props = cloneValue({ ...definition.defaultProps, ...binding.node.props } as JsonObject);
  try {
    const result: unknown = definition.validate(cloneValue(value), props);
    if (result === undefined) return [];
    if (typeof result === 'string' && result.trim()) return [valueError('values.custom', result, path, binding.node.id)];
    // 不支持异步校验；防止错误的 async 回调产生未处理的拒绝。
    if (result instanceof Promise) void result.catch(() => {});
    return [valueError('values.custom_result', '字段校验函数应同步返回错误文案或 undefined。', path, binding.node.id)];
  } catch {
    return [valueError('values.custom_exception', '字段校验执行失败，请检查字段配置。', path, binding.node.id)];
  }
}

/** 基础类型始终检查；填写规则根据祖先显隐与终端决定。 */
export function checkValues(
  values: JsonObject,
  scope: ValueScope,
  fields: ReadonlyMap<string, ValueFieldDefinition>,
  options: CheckOptions,
  prefix: DataPath = [],
  parentId?: string,
): Diagnostic[] {
  const errors: Diagnostic[] = [];

  function filling(binding: ValueBinding, value: JsonValue | undefined, path: DataPath) {
    if (!options.filling) return;
    const { node } = binding;
    const effect = options.effects?.get(node.id);
    const visible = effect?.visible === undefined ? binding.devices[options.device]
      : binding.parentDevices[options.device] && effect.visible && (node.view?.devices?.includes(options.device) ?? true);
    if (!visible) return;
    const rules = effect?.required === undefined ? node.validation : { ...node.validation, required: effect.required };
    errors.push(...checkFillingRules(value, rules, path, node.id));
  }

  function inspectObject(object: JsonObject, children: Map<string, ValueBranch>, path: DataPath) {
    for (const [key, value] of Object.entries(object)) {
      const location = [...path, key];
      const branch = children.get(key);
      if (!branch) {
        errors.push(valueError('values.unknown_path', '该业务路径未绑定任何字段。', location, parentId));
        continue;
      }
      const binding = branch.binding;
      if (!binding) {
        if (isObject(value)) inspectObject(value, branch.children, location);
        else errors.push(valueError('values.type', '绑定路径的中间层必须是对象。', location, branch.firstNodeId));
        continue;
      }
      const node = binding.node;
      const validType = node.kind === 'collection'
        ? Array.isArray(value)
        : hasFieldType(node.component, value);
      if (!validType) {
        if (node.component === 'checkbox-group' && Array.isArray(value)) {
          value.forEach((item, index) => {
            if (!isChoiceValue(item)) errors.push(valueError('values.type', '多选项必须是字符串、数值或布尔值。', [...location, index], node.id));
          });
        } else errors.push(valueError('values.type', node.kind === 'collection' ? '子表单值必须是对象数组。' : `值不符合 ${node.component} 的基础类型。`, location, node.id));
        continue;
      }
      if (node.kind === 'collection' && Array.isArray(value)) {
        if (node.props?.maxRows !== undefined && value.length > node.props.maxRows) {
          errors.push(valueError('values.max_rows', `子表单不能超过 ${node.props.maxRows} 行。`, location, node.id));
        }
        value.forEach((row, index) => {
          if (isObject(row) && binding.rows) errors.push(...checkValues(row, binding.rows, fields, options, [...location, index], node.id));
          else errors.push(valueError('values.type', '子表单行必须是 JSON 对象。', [...location, index], node.id));
        });
      } else {
        const definition = fields.get(node.component);
        if (definition && options.custom) errors.push(...checkCustom(definition, binding, value, location));
      }
      filling(binding, value, location);
    }
  }

  inspectObject(values, scope.children, prefix);
  if (options.filling) {
    for (const binding of scope.bindings) {
      const value = readPath(values, binding.path);
      if (!value.found && !value.blocked) filling(binding, undefined, [...prefix, ...binding.path]);
    }
  }
  return errors;
}
