import type { Schema } from '@myformbraid/core';
import type { CSSProperties } from 'react';
import type { FieldDefinition } from '@myformbraid/renderer';

/** Schema 由宿主持有；fields 在实例首次挂载时读取。宿主需分配确定高度，设计器填满并内部滚动。 */
export interface FormDesignerProps {
  schema: unknown;
  onSchemaChange(schema: Schema): void;
  fields?: readonly FieldDefinition[];
  className?: string;
  style?: CSSProperties;
}
