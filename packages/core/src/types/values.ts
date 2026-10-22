import type { Diagnostic, JsonObject, JsonValue } from './data';
import type { CustomComponent } from './nodes';
import type { Device } from './presentation';

/** 字段定义中供 core 使用的部分，不包含 React 渲染函数。 */
export interface ValueFieldDefinition {
  component: CustomComponent;
  defaultValue: JsonValue;
  defaultProps?: JsonObject;
  validate?: (value: JsonValue, props: JsonObject) => string | undefined;
}

export interface ValueContextOptions {
  fields?: readonly ValueFieldDefinition[];
}

export interface ValueValidationOptions {
  device?: Device;
}

export type ValuesResult =
  | { values: JsonObject; errors: [] }
  | { values: null; errors: Diagnostic[] };

export type ValueValidationResult =
  | { valid: true; values: JsonObject; errors: [] }
  | { valid: false; values: null; errors: Diagnostic[] };

/** 保存协议和重置基线；当前填写值由调用方管理。 */
export interface ValueContext {
  getInitialValues(): JsonObject;
  mergeValues(currentValues: unknown, partialValues: unknown): ValuesResult;
  validateValues(values: unknown, options?: ValueValidationOptions): ValueValidationResult;
}

export type ValueContextResult =
  | { context: ValueContext; errors: [] }
  | { context: null; errors: Diagnostic[] };
