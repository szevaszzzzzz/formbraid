import type { DataPath, Device, Diagnostic, JsonObject, ValueValidationResult } from '@myformbraid/core';
import type { CSSProperties } from 'react';
import type { FieldDefinition } from './field';

export interface ValuesChange {
  values: JsonObject;
  changedPaths: DataPath[];
  origin: 'user' | 'hydrate' | 'reset';
}

export type SetValuesResult = { ok: true; errors: [] } | { ok: false; errors: Diagnostic[] };

export interface FormRendererHandle {
  getValues(): JsonObject;
  setValues(partialValues: unknown): SetValuesResult;
  validate(): Promise<ValueValidationResult>;
  reset(): void;
}

export interface FormRendererProps {
  schema: unknown;
  initialValues?: unknown;
  fields?: readonly FieldDefinition[];
  mode?: 'edit' | 'readOnly';
  device?: 'auto' | Device;
  onValuesChange?: (change: ValuesChange) => void;
  className?: string;
  style?: CSSProperties;
}
