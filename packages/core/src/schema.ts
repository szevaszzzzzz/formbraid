import { copyJson, isObject } from './json';
import type { DataPath, Diagnostic, JsonObject, JsonValue } from './types/data';
import type { BuiltinComponent, NodeKind } from './types/nodes';
import type { ParseSchemaOptions, Schema, SchemaExportResult, SchemaResult } from './types/schema';

const builtinKinds: Record<BuiltinComponent, NodeKind> = {
  'text-input': 'field', 'text-area': 'field', 'number-input': 'field',
  'radio-group': 'field', 'checkbox-group': 'field', select: 'field', toggle: 'field', 'date-picker': 'field',
  grid: 'layout', 'grid-column': 'layout', card: 'layout', text: 'display', divider: 'display', repeater: 'collection',
};
const customName = /^[a-z][a-z0-9-]*:[a-z][a-z0-9-]*$/;
type Check = (value: JsonValue, path: DataPath, nodeId?: string) => void;
type Shape = Record<string, Check>;
interface NodeInfo { kind: NodeKind; scopeId: string | null }

/** Tracks literal path segments without joining them or using object prototype keys. */
class BindingScope {
  private children = new Map<string, BindingScope>();
  private owner: string | undefined;
  private firstOwner: string | undefined;

  add(path: string[], id: string): string | undefined {
    let current: BindingScope = this;
    const ancestors: BindingScope[] = [current];
    for (const segment of path) {
      if (current.owner !== undefined) return current.owner;
      let child = current.children.get(segment);
      if (!child) {
        child = new BindingScope();
        current.children.set(segment, child);
      }
      current = child;
      ancestors.push(current);
    }
    if (current.firstOwner !== undefined) return current.firstOwner;
    current.owner = id;
    for (const ancestor of ancestors) ancestor.firstOwner ??= id;
    return undefined;
  }
}

class SchemaChecker {
  readonly diagnostics: Diagnostic[] = [];
  private customFields = new Set<string>();
  private nodes = new Map<string, NodeInfo>();

  private error(code: string, message: string, path: DataPath, nodeId?: string) {
    this.diagnostics.push({ code, severity: 'error', message, path, ...(nodeId === undefined ? {} : { nodeId }) });
  }

  private text: Check = (value, path, id) => {
    if (typeof value !== 'string') this.error('schema.type', '应为字符串。', path, id);
  };
  private name: Check = (value, path, id) => {
    if (typeof value !== 'string' || !value.trim()) this.error('schema.type', '应为非空字符串。', path, id);
  };
  private bool: Check = (value, path, id) => {
    if (typeof value !== 'boolean') this.error('schema.type', '应为布尔值。', path, id);
  };
  private number(min = -Infinity, integer = false, max = Infinity): Check {
    return (value, path, id) => {
      if (typeof value !== 'number' || value < min || value > max || (integer && !Number.isSafeInteger(value))) {
        const message = max === Infinity ? `应为不小于 ${min} 的安全整数。` : `应为 ${min} 至 ${max} 范围内的安全整数。`;
        this.error('schema.range', integer ? message : '数值不在允许范围内。', path, id);
      }
    };
  }
  private positive: Check = (value, path, id) => {
    if (typeof value !== 'number' || value <= 0) this.error('schema.range', '应为大于 0 的数值。', path, id);
  };
  private oneOf(values: readonly string[]): Check {
    return (value, path, id) => {
      if (typeof value !== 'string' || !values.includes(value)) this.error('schema.type', `仅支持：${values.join('、')}。`, path, id);
    };
  }
  private object: Check = (value, path, id) => {
    if (!isObject(value)) this.error('schema.type', '应为 JSON 对象。', path, id);
  };
  private array: Check = (value, path, id) => {
    if (!Array.isArray(value)) this.error('schema.type', '应为数组。', path, id);
  };

  private record(value: JsonValue, path: DataPath, shape: Shape, required: string[] = [], id?: string): JsonObject | null {
    if (!isObject(value)) {
      this.object(value, path, id);
      return null;
    }
    for (const key of required) {
      if (!Object.hasOwn(value, key)) this.error('schema.required', `缺少属性 ${key}。`, [...path, key], id);
    }
    for (const [key, entry] of Object.entries(value)) {
      if (Object.hasOwn(shape, key)) shape[key]!(entry, [...path, key], id);
      else this.error('schema.unknown_property', `不支持属性 ${key}；扩展数据应放在 extensions 中。`, [...path, key], id);
    }
    return value;
  }

  private labelShape(): Shape {
    return { position: this.oneOf(['start', 'top']), align: this.oneOf(['start', 'center', 'end']), width: this.number(0) };
  }
  private label: Check = (value, path, id) => {
    this.record(value, path, { ...this.labelShape(), text: this.text, help: this.text }, ['text'], id);
  };
  private state: Check = (value, path, id) => {
    this.record(value, path, { visible: this.bool, readOnly: this.bool, disabled: this.bool }, [], id);
  };
  private view: Check = (value, path, id) => {
    this.record(value, path, {
      devices: (devices, location) => {
        if (!Array.isArray(devices)) return this.array(devices, location, id);
        devices.forEach((device, index) => this.oneOf(['desktop', 'mobile'])(device, [...location, index], id));
        if (new Set(devices).size !== devices.length) this.error('schema.duplicate', '终端列表不能重复。', location, id);
      },
    }, [], id);
  };
  private settings: Check = (value, path) => {
    this.record(value, path, {
      label: (label, location) => { this.record(label, location, this.labelShape()); },
      density: this.oneOf(['comfortable', 'compact']),
      responsive: (responsive, location) => { this.record(responsive, location, { mobileBreakpoint: this.positive }); },
    });
  };
  private extensions: Check = (value, path, id) => {
    if (!isObject(value)) return this.object(value, path, id);
    for (const [namespace, entry] of Object.entries(value)) {
      this.name(namespace, [...path, namespace], id);
      this.object(entry, [...path, namespace], id);
    }
  };
  private binding: Check = (value, path, id) => {
    this.record(value, path, {
      path: (segments, location) => {
        if (!Array.isArray(segments)) return this.array(segments, location, id);
        if (!segments.length) this.error('schema.binding', '绑定路径至少包含一个字面量键。', location, id);
        segments.forEach((segment, index) => {
          if (typeof segment !== 'string' || !segment.length) this.error('schema.binding', '绑定路径段必须是非空字符串。', [...location, index], id);
        });
      },
    }, ['path'], id);
  };
  private choiceValue: Check = (value, path, id) => {
    if (!['string', 'number', 'boolean'].includes(typeof value)) this.error('schema.type', '选项值只支持字符串、有限数值或布尔值。', path, id);
  };
  private choices: Check = (value, path, id) => {
    this.record(value, path, {
      items: (items, location) => {
        if (!Array.isArray(items)) return this.array(items, location, id);
        const seen = new Set<string>();
        items.forEach((item, index) => {
          const itemPath = [...location, index];
          const option = this.record(item, itemPath, { label: this.text, value: this.choiceValue, disabled: this.bool }, ['label', 'value'], id);
          if (!option || !Object.hasOwn(option, 'value') || !['string', 'number', 'boolean'].includes(typeof option.value)) return;
          const key = `${typeof option.value}:${String(option.value)}`;
          if (seen.has(key)) this.error('schema.choice_duplicate', '同类型的选项值不能重复。', [...itemPath, 'value'], id);
          seen.add(key);
        });
      },
    }, ['items'], id);
  };
  private date: Check = (value, path, id) => {
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const year = Number(value.slice(0, 4));
      const month = Number(value.slice(5, 7));
      const day = Number(value.slice(8));
      const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
      const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
      if (year >= 1 && month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1]!) return;
    }
    this.error('schema.date', '应为 YYYY-MM-DD 格式的有效日历日期（0001 至 9999 年）。', path, id);
  };

  private order(value: JsonObject, low: string, high: string, path: DataPath, id?: string) {
    const min = value[low];
    const max = value[high];
    if (((typeof min === 'number' && typeof max === 'number') || (typeof min === 'string' && typeof max === 'string')) && min > max) {
      this.error('schema.range', `${high} 不能小于 ${low}。`, [...path, high], id);
    }
  }

  private props(component: string, value: JsonValue, path: DataPath, id?: string) {
    if (this.customFields.has(component)) return;
    const placeholder = { placeholder: this.text };
    const shapes: Record<BuiltinComponent, Shape> = {
      'text-input': placeholder,
      'text-area': { ...placeholder, rows: this.number(1, true) },
      'number-input': { ...placeholder, step: this.positive },
      'radio-group': { orientation: this.oneOf(['horizontal', 'vertical']) },
      'checkbox-group': { orientation: this.oneOf(['horizontal', 'vertical']) },
      select: { ...placeholder, clearable: this.bool },
      toggle: { text: this.text },
      'date-picker': { ...placeholder, min: this.date, max: this.date },
      grid: { gap: this.number(0) },
      'grid-column': { span: this.number(1, true, 24) },
      card: { title: this.text, description: this.text },
      text: { content: this.text },
      divider: { text: this.text },
      repeater: { initialRowCount: this.number(0, true), maxRows: this.number(0, true), addLabel: this.text },
    };
    if (!Object.hasOwn(shapes, component)) return;
    const props = this.record(value, path, shapes[component as BuiltinComponent], [], id);
    if (props && component === 'date-picker') this.order(props, 'min', 'max', path, id);
  }

  private validation(component: string, value: JsonValue, path: DataPath, id?: string) {
    const required = { required: this.bool };
    const length = { minLength: this.number(0, true), maxLength: this.number(0, true) };
    const numeric = { min: this.number(), max: this.number() };
    const format = { format: this.oneOf(['email', 'url']) };
    let shape: Shape = required;
    if (component === 'text-input' || component === 'text-area') shape = { ...required, ...length, ...format };
    else if (component === 'number-input') shape = { ...required, ...numeric };
    else if (component === 'checkbox-group' || component === 'repeater') shape = { ...required, ...length };
    else if (this.customFields.has(component)) shape = { ...required, ...length, ...numeric, ...format };
    const rules = this.record(value, path, shape, [], id);
    if (rules) {
      this.order(rules, 'minLength', 'maxLength', path, id);
      this.order(rules, 'min', 'max', path, id);
    }
  }

  private initialValue(component: string, value: JsonValue, path: DataPath, id?: string) {
    if (this.customFields.has(component)) return;
    if (component === 'checkbox-group') {
      if (!Array.isArray(value)) return this.array(value, path, id);
      value.forEach((item, index) => this.choiceValue(item, [...path, index], id));
    } else if (component === 'repeater') {
      if (!Array.isArray(value)) return this.array(value, path, id);
      value.forEach((row, index) => this.object(row, [...path, index], id));
    } else if (value !== null) {
      if (component === 'text-input' || component === 'text-area') this.text(value, path, id);
      else if (component === 'number-input') this.number()(value, path, id);
      else if (component === 'radio-group' || component === 'select') this.choiceValue(value, path, id);
      else if (component === 'toggle') this.bool(value, path, id);
      else if (component === 'date-picker') this.date(value, path, id);
    }
  }

  private checkOptions(options: JsonValue) {
    this.record(options, ['options'], {
      customFields: (value, path) => {
        if (!Array.isArray(value)) return this.array(value, path);
        value.forEach((component, index) => {
          const location = [...path, index];
          if (typeof component !== 'string' || !customName.test(component)) {
            this.error('schema.registration', '自定义字段标识应为小写 namespace:name，每段以字母开头，可含数字或连字符。', location);
          } else if (this.customFields.has(component)) {
            this.error('schema.registration', '自定义字段标识不能重复注册。', location);
          } else this.customFields.add(component);
        });
      },
    });
  }

  private checkNodes(nodes: JsonValue[]) {
    type Frame = { value: JsonValue; path: DataPath; parent: string | null; scope: BindingScope; scopeId: string | null; inRepeater: boolean };
    const frames: Frame[] = [];
    function push(children: JsonValue[], path: DataPath, parent: string | null, scope: BindingScope, scopeId: string | null, inRepeater: boolean) {
      for (let index = children.length - 1; index >= 0; index--) frames.push({ value: children[index]!, path: [...path, index], parent, scope, scopeId, inRepeater });
    }
    push(nodes, ['nodes'], null, new BindingScope(), null, false);
    while (frames.length) {
      const frame = frames.pop()!;
      const { value, path, parent, scope, scopeId, inRepeater } = frame;
      const id = isObject(value) && typeof value.id === 'string' && value.id.trim() ? value.id : undefined;
      const node = this.record(value, path, {
        id: this.name, kind: this.oneOf(['field', 'layout', 'display', 'collection']), component: this.name,
        binding: this.binding, label: this.label, state: this.state, view: this.view, extensions: this.extensions,
        initialValue: () => {}, choices: this.choices, validation: this.object, props: this.object, children: this.array,
      }, ['id', 'kind', 'component'], id);
      if (!node) continue;
      const component = typeof node.component === 'string' ? node.component : '';
      const expected = Object.hasOwn(builtinKinds, component) ? builtinKinds[component as BuiltinComponent] : this.customFields.has(component) ? 'field' : undefined;
      if (!expected) this.error('schema.component', '未知组件；自定义叶子字段需要通过 options.customFields 显式声明。', [...path, 'component'], id);
      else if (node.kind !== expected) this.error('schema.kind', `组件 ${component} 的 kind 必须为 ${expected}。`, [...path, 'kind'], id);
      if (id !== undefined) {
        if (this.nodes.has(id)) this.error('schema.id_duplicate', '节点 ID 必须全表唯一。', [...path, 'id'], id);
        else if (expected) this.nodes.set(id, { kind: expected, scopeId });
      }
      const bound = expected === 'field' || expected === 'collection';
      const container = expected === 'layout' || expected === 'collection';
      const selectable = ['radio-group', 'checkbox-group', 'select'].includes(component);
      for (const key of ['binding', 'initialValue', 'validation', 'choices', 'children']) {
        const allowed = key === 'children' ? container : key === 'choices' ? selectable : bound;
        if (expected && !allowed && Object.hasOwn(node, key)) this.error('schema.property', `组件 ${component} 不支持 ${key}。`, [...path, key], id);
      }
      for (const key of [...(bound ? ['binding'] : []), ...(container ? ['children'] : [])]) {
        if (!Object.hasOwn(node, key)) this.error('schema.required', `组件 ${component} 缺少 ${key}。`, [...path, key], id);
      }
      if (parent === 'grid' && component !== 'grid-column') this.error('schema.children', 'grid 只能直接包含 grid-column。', [...path, 'component'], id);
      if (component === 'grid-column' && parent !== 'grid') this.error('schema.children', 'grid-column 只能作为 grid 的直接子节点。', [...path, 'component'], id);
      if (component === 'repeater' && inRepeater) this.error('schema.repeater_nested', '首版不支持嵌套子表单。', [...path, 'component'], id);
      if (bound && isObject(node.binding) && Array.isArray(node.binding.path) && node.binding.path.length && node.binding.path.every(segment => typeof segment === 'string' && segment.length)) {
        const conflict = scope.add(node.binding.path as string[], id ?? '(无 ID)');
        if (conflict !== undefined) this.error('schema.binding_conflict', `绑定路径与节点 ${conflict} 重复或存在前缀冲突。`, [...path, 'binding', 'path'], id);
      }
      if (Object.hasOwn(node, 'props') && isObject(node.props)) this.props(component, node.props, [...path, 'props'], id);
      if (bound && Object.hasOwn(node, 'validation')) this.validation(component, node.validation!, [...path, 'validation'], id);
      if (bound && Object.hasOwn(node, 'initialValue')) this.initialValue(component, node.initialValue!, [...path, 'initialValue'], id);
      if (component === 'repeater' && isObject(node.props) && typeof node.props.maxRows === 'number') {
        const count = Array.isArray(node.initialValue) ? node.initialValue.length : node.props.initialRowCount ?? 1;
        if (typeof count === 'number' && count > node.props.maxRows) {
          this.error('schema.range', '子表单初始行数不能超过 maxRows。', [...path, Array.isArray(node.initialValue) ? 'initialValue' : 'props', ...(Array.isArray(node.initialValue) ? [] : ['initialRowCount'])], id);
        }
      }
      if (Array.isArray(node.children)) {
        const collection = component === 'repeater';
        push(node.children, [...path, 'children'], component, collection ? new BindingScope() : scope, collection ? id ?? '(无 ID)' : scopeId, inRepeater || collection);
      }
    }
  }

  private checkRules(rules: JsonValue[]) {
    const ids = new Set<string>();
    const assignments = new Map<string, Map<string, number>>();
    const effect: Check = (value, path) => { this.record(value, path, { visible: this.bool, required: this.bool, readOnly: this.bool }); };
    const reference = (value: JsonValue | undefined, path: DataPath) => {
      if (typeof value !== 'string') return;
      const node = this.nodes.get(value);
      if (!node || node.kind !== 'field' || node.scopeId !== null) this.error('schema.rule_reference', '联动只能引用已存在的根作用域叶子字段。', path, node ? value : undefined);
    };
    rules.forEach((value, index) => {
      const path: DataPath = ['rules', index];
      const rule = this.record(value, path, {
        id: this.name, when: this.object, targets: this.array, then: effect, else: effect,
      }, ['id', 'when', 'targets', 'then']);
      if (!rule) return;
      if (typeof rule.id === 'string') {
        if (ids.has(rule.id)) this.error('schema.rule_duplicate', '规则 ID 必须在规则集合内唯一。', [...path, 'id']);
        ids.add(rule.id);
      }
      if (isObject(rule.when)) {
        const condition = this.record(rule.when, [...path, 'when'], {
          fieldId: this.name, operator: this.oneOf(['equals', 'notEquals', 'isEmpty']),
          value: (entry, location) => {
            if (entry !== null) this.choiceValue(entry, location);
          },
        }, ['fieldId', 'operator']);
        if (condition) {
          const hasValue = Object.hasOwn(condition, 'value');
          if (condition.operator === 'isEmpty' && hasValue) this.error('schema.property', 'isEmpty 不接受比较值。', [...path, 'when', 'value']);
          else if ((condition.operator === 'equals' || condition.operator === 'notEquals') && !hasValue) this.error('schema.required', '比较规则缺少 value。', [...path, 'when', 'value']);
          reference(condition.fieldId, [...path, 'when', 'fieldId']);
        }
      }
      const properties = new Set<string>();
      for (const branch of [rule.then, rule.else]) {
        if (isObject(branch)) for (const key of ['visible', 'required', 'readOnly']) if (Object.hasOwn(branch, key)) properties.add(key);
      }
      if (!properties.size) this.error('schema.rule_effect', '规则分支至少应声明一个状态属性。', [...path, 'then']);
      if (Array.isArray(rule.targets)) {
        if (!rule.targets.length) this.error('schema.rule_target', '规则至少需要一个目标字段。', [...path, 'targets']);
        const seen = new Set<string>();
        rule.targets.forEach((target, targetIndex) => {
          const location = [...path, 'targets', targetIndex];
          this.name(target, location);
          reference(target, location);
          if (typeof target !== 'string') return;
          if (seen.has(target)) this.error('schema.rule_target', '同一规则的目标字段不能重复。', location, target);
          seen.add(target);
          const assigned = assignments.get(target) ?? new Map<string, number>();
          assignments.set(target, assigned);
          for (const property of properties) {
            if (assigned.has(property) && assigned.get(property) !== index) this.error('schema.rule_conflict', `目标字段的 ${property} 最多由一条规则控制。`, location, target);
            assigned.set(property, index);
          }
        });
      }
    });
  }

  run(value: JsonValue, options: JsonValue) {
    this.checkOptions(options);
    const root = this.record(value, [], {
      format: (format, path) => { if (format !== 'formbraid') this.error('schema.format', 'format 必须为 formbraid。', path); },
      schemaVersion: (version, path) => { if (version !== '1.0.0') this.error('schema.version', '只支持 schemaVersion 1.0.0。', path); },
      nodes: this.array, metadata: this.object, settings: this.settings, rules: this.array, extensions: this.extensions,
    }, ['format', 'schemaVersion', 'nodes']);
    if (root) {
      if (Array.isArray(root.nodes)) this.checkNodes(root.nodes);
      if (Array.isArray(root.rules)) this.checkRules(root.rules);
    }
  }
}

/** Recover a node ID from data descriptors only, even when JSON validation failed. */
function withNodeIds(input: unknown, diagnostics: Diagnostic[]): Diagnostic[] {
  return diagnostics.map(diagnostic => {
    let value = input;
    let nodeId: string | undefined;
    try {
      for (let index = 0; index + 1 < diagnostic.path.length; index += 2) {
        if (diagnostic.path[index] !== (index === 0 ? 'nodes' : 'children') || typeof diagnostic.path[index + 1] !== 'number') break;
        nodeId = undefined;
        for (const key of diagnostic.path.slice(index, index + 2)) {
          const descriptor = value !== null && typeof value === 'object' ? Object.getOwnPropertyDescriptor(value, key) : undefined;
          value = descriptor && Object.hasOwn(descriptor, 'value') ? descriptor.value : undefined;
        }
        const id = value !== null && typeof value === 'object' ? Object.getOwnPropertyDescriptor(value, 'id') : undefined;
        if (id && Object.hasOwn(id, 'value') && typeof id.value === 'string' && id.value.trim()) nodeId = id.value;
      }
    } catch {
      // Invalid host objects may also reject reflection while locating their node.
    }
    return nodeId === undefined ? diagnostic : { ...diagnostic, nodeId };
  });
}

/** Validate and return an independent JSON snapshot; failed inputs never yield a Schema. */
export function parseSchema(input: unknown, options: ParseSchemaOptions = {}): SchemaResult {
  const json = copyJson(input);
  if (json.diagnostics.length) return { schema: null, diagnostics: withNodeIds(input, json.diagnostics) };
  const config = copyJson(options);
  if (config.diagnostics.length) return { schema: null, diagnostics: config.diagnostics.map(item => ({ ...item, path: ['options', ...item.path] })) };
  const checker = new SchemaChecker();
  checker.run(json.value, config.value);
  return checker.diagnostics.length
    ? { schema: null, diagnostics: checker.diagnostics }
    : { schema: json.value as unknown as Schema, diagnostics: [] };
}

/** Import native JSON text. This does not convert VForm schemas. */
export function importSchema(json: string, options: ParseSchemaOptions = {}): SchemaResult {
  if (typeof json !== 'string') return { schema: null, diagnostics: [{ code: 'json.type', severity: 'error', message: '导入内容必须是 JSON 文本。', path: [] }] };
  let value: unknown;
  try { value = JSON.parse(json); }
  catch { return { schema: null, diagnostics: [{ code: 'json.syntax', severity: 'error', message: 'JSON 文本语法无效。', path: [] }] }; }
  return parseSchema(value, options);
}

/** Revalidate before serializing, preserving all extension namespaces. */
export function exportSchema(input: unknown, options: ParseSchemaOptions = {}): SchemaExportResult {
  const result = parseSchema(input, options);
  return result.schema === null
    ? { json: null, diagnostics: result.diagnostics }
    : { json: JSON.stringify(result.schema, null, 2), diagnostics: [] };
}
