import { isCalendarDate } from '../shared/calendar';
import { isEmptyValue } from '../shared/json';
import type { ValidationRules } from '../types/components';
import type { DataPath, Diagnostic, JsonValue } from '../types/data';

type UrlConstructor = {
  new (input: string): unknown;
  canParse?: (input: string) => boolean;
};

const emailPattern = /^[\w+-]+(?:\.[\w+-]+)*@[\da-zA-Z]+(?:[.-][\da-zA-Z]+)*\.[a-zA-Z]{2,}$/u;

function isAbsoluteUrl(value: string): boolean {
  const Url = (globalThis as { URL?: UrlConstructor }).URL;
  if (Url) {
    if (typeof Url.canParse === 'function') return Url.canParse(value);
    try {
      new Url(value);
      return true;
    } catch {
      return false;
    }
  }
  return /^[a-zA-Z][a-zA-Z\d+.-]*:\/\/\S+$/.test(value);
}

export function valueError(code: string, message: string, path: DataPath, nodeId?: string): Diagnostic {
  return { code, severity: 'error', message, path, ...(nodeId === undefined ? {} : { nodeId }) };
}

export function isChoiceValue(value: JsonValue): boolean {
  return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean';
}

/** JSON 合法性在调用此方法前检查。追加字段允许任意 JSON 值。 */
export function hasFieldType(component: string, value: JsonValue): boolean {
  switch (component) {
    case 'text-input':
    case 'text-area':
      return value === null || typeof value === 'string';
    case 'number-input':
      return value === null || typeof value === 'number';
    case 'radio-group':
    case 'select':
      return value === null || isChoiceValue(value);
    case 'checkbox-group':
      return Array.isArray(value) && value.every(isChoiceValue);
    case 'toggle':
      return value === null || typeof value === 'boolean';
    case 'date-picker':
      return value === null || isCalendarDate(value);
    default:
      return true;
  }
}

/** 只处理填写规则；只读、禁用不会使这些规则失效。 */
export function checkFillingRules(
  value: JsonValue | undefined,
  rules: ValidationRules | undefined,
  path: DataPath,
  nodeId: string,
): Diagnostic[] {
  if (!rules) return [];
  if (rules.required && isEmptyValue(value)) {
    return [valueError('values.required', '此项为必填项。', path, nodeId)];
  }
  if (value === undefined || value === null) return [];
  const errors: Diagnostic[] = [];
  // 字符串按 Unicode 码点计数，数组按项数计数。
  const length = typeof value === 'string' ? Array.from(value).length : Array.isArray(value) ? value.length : undefined;
  if (length !== undefined) {
    if (rules.minLength !== undefined && length < rules.minLength) {
      errors.push(valueError('values.min_length', `长度不能少于 ${rules.minLength}。`, path, nodeId));
    }
    if (rules.maxLength !== undefined && length > rules.maxLength) {
      errors.push(valueError('values.max_length', `长度不能超过 ${rules.maxLength}。`, path, nodeId));
    }
  }
  if (typeof value === 'number') {
    if (rules.min !== undefined && value < rules.min) errors.push(valueError('values.min', `数值不能小于 ${rules.min}。`, path, nodeId));
    if (rules.max !== undefined && value > rules.max) errors.push(valueError('values.max', `数值不能大于 ${rules.max}。`, path, nodeId));
  }
  if (typeof value === 'string' && value !== '' && rules.format) {
    const valid = rules.format === 'email' ? emailPattern.test(value) : isAbsoluteUrl(value);
    if (!valid) errors.push(valueError('values.format', rules.format === 'email' ? '请输入有效的邮箱地址。' : '请输入有效的绝对 URL。', path, nodeId));
  }
  return errors;
}
