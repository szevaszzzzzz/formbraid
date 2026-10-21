import type { DataPath, Diagnostic, Extensions, JsonObject } from './data';
import type { CustomComponent, SchemaNode } from './nodes';
import type { FormSettings } from './presentation';
import type { FormRule } from './rules';

// 表单协议根结构

/** 保存表单定义；实例填写值和运行状态单独维护。 */
export interface Schema {
  format: 'formbraid';
  schemaVersion: '1.0.0';
  nodes: SchemaNode[];
  metadata?: JsonObject;
  settings?: FormSettings;
  rules?: FormRule[];
  extensions?: Extensions;
}

// 解析、导出与遍历契约

/** core 只接收追加字段标识，渲染函数由 renderer 管理。 */
export interface ParseSchemaOptions {
  customFields?: readonly CustomComponent[];
}

export type SchemaResult =
  | {
      schema: Schema;
      diagnostics: Diagnostic[];
    }
  | {
      schema: null;
      diagnostics: Diagnostic[];
    };

export type SchemaExportResult =
  | {
      json: string;
      diagnostics: Diagnostic[];
    }
  | {
      json: null;
      diagnostics: Diagnostic[];
    };

export interface WalkContext {
  path: DataPath;
  parent: SchemaNode | null;

  /** 根作用域为 null，子表单行内使用对应子表单的节点 ID。 */
  scopeId: string | null;
}
