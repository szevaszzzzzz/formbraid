import type { BuiltinFieldNode, ChoiceItem, CustomComponent, Diagnostic, FormSettings, JsonObject, JsonPrimitive, JsonValue } from '@myformbraid/core';
import type { ReactNode } from 'react';

export type FieldComponent = BuiltinFieldNode['component'] | CustomComponent;

export interface FieldRenderProps {
  id: string;
  size: NonNullable<FormSettings['size']>;
  value: JsonValue;
  onChange(value: JsonValue): void;
  onBlur(): void;
  inputRef(element: HTMLElement | null): void;
  readOnly: boolean;
  disabled: boolean;
  required: boolean;
  error: Diagnostic | undefined;
  labelledBy: string;
  describedBy: string | undefined;
  props: JsonObject;
  choices: readonly ChoiceItem[];
}

export interface FieldProperty {
  key: string;
  label: string;
  control: 'text' | 'number' | 'boolean' | 'select';
  options?: { label: string; value: JsonPrimitive }[];
}

/** 追加叶子字段；内置定义在包内使用相同契约。 */
export interface FieldDefinition<Component extends FieldComponent = CustomComponent> {
  component: Component;
  label: string;
  render(props: FieldRenderProps): ReactNode;
  defaultValue: JsonValue;
  defaultProps?: JsonObject;
  validate?: (value: JsonValue, props: JsonObject) => string | undefined;
  properties?: readonly FieldProperty[];
}
