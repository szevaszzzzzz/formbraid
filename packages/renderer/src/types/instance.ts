import type { DataPath, FieldNode, RepeaterNode, Schema, ValueContext, ValuesResult } from '@myformbraid/core';
import type { FieldComponent, FieldDefinition } from './field';
import type { RendererNodeState } from '../state/node-state';

export interface RendererField {
  kind: 'field';
  key: string;
  node: FieldNode;
  definition: FieldDefinition<FieldComponent>;
  state: RendererNodeState;
  parentState?: RendererNodeState;
  path: DataPath;
}

export interface RendererRepeater {
  kind: 'repeater';
  key: string;
  node: RepeaterNode;
  state: RendererNodeState;
  fields: RendererField[];
  createRow(): ValuesResult;
}

export type RendererBinding = RendererField | RendererRepeater;

export interface RendererRow {
  id: string;
  index: number;
  repeater: RendererRepeater;
  fields: RendererField[];
  fieldById: Map<string, RendererField>;
}

export interface RendererInstance {
  schema: Schema;
  context: ValueContext;
  bindings: RendererBinding[];
  fieldById: Map<string, RendererField>;
  repeaters: RendererRepeater[];
  repeaterById: Map<string, RendererRepeater>;
  nextRowId(): string;
}
