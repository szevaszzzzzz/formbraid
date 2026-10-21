// JSON 数据、路径与诊断

/** 仅保存 JSON 数据；数值是否有限由运行时检查。 */
export type JsonPrimitive = string | number | boolean | null;

export type JsonValue = JsonPrimitive | JsonObject | JsonValue[];

export interface JsonObject {
  [key: string]: JsonValue;
}

/** Schema 绑定使用字面量对象键，不包含数组下标。 */
export type BindingPath = string[];

/** 业务值或诊断的位置，可以包含数组下标。 */
export type DataPath = (string | number)[];

/** 每个命名空间保存一个独立的 JSON 对象。 */
export type Extensions = Record<string, JsonObject>;

export interface Diagnostic {
  code: string;
  severity: 'error' | 'warning';
  message: string;
  path: DataPath;
  nodeId?: string;
}
