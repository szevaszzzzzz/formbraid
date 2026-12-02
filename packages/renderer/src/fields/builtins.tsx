import { lazy, Suspense } from 'react';
import type { BuiltinFieldNode } from '@myformbraid/core';
import type { FieldDefinition } from '../types/field';
import { NumberInput, TextArea, TextInput } from './text-fields';
import { CheckboxField, RadioField, SelectField, ToggleField } from './choice-fields';

const DateField = lazy(() => import('./date-field'));

export const builtinFields: readonly FieldDefinition<BuiltinFieldNode['component']>[] = [
  { component: 'text-input', label: '单行文本', defaultValue: '', render: TextInput },
  { component: 'text-area', label: '多行文本', defaultValue: '', render: TextArea },
  { component: 'number-input', label: '数字', defaultValue: null, render: NumberInput },
  { component: 'radio-group', label: '单选', defaultValue: null, render: RadioField },
  { component: 'checkbox-group', label: '多选', defaultValue: [], render: CheckboxField },
  { component: 'select', label: '下拉选择', defaultValue: null, render: SelectField },
  { component: 'toggle', label: '开关', defaultValue: false, render: ToggleField },
  { component: 'date-picker', label: '日期', defaultValue: null, render: props => (
    <Suspense fallback={<span role="status" className="formbraid-muted">正在加载日期控件…</span>}><DateField {...props} /></Suspense>
  ) },
];
