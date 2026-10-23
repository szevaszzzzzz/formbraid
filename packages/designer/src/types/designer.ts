import type { Schema } from '@formbraid/core';
import type { CSSProperties } from 'react';
import type { FieldDefinition } from '@formbraid/renderer';

/** Schema 由宿主持有；fields 在实例首次挂载时读取。 */
export interface FormDesignerProps {
  schema: unknown;
  onSchemaChange(schema: Schema): void;
  fields?: readonly FieldDefinition[];
  className?: string;
  style?: CSSProperties;
}
