import { useController } from 'react-hook-form';
import type { Device, JsonObject, JsonValue, Schema } from '@myformbraid/core';
import type { FieldRenderProps } from '../types/field';
import type { RendererField } from '../types/instance';
import { fieldError } from '../state/errors';
import { displayValue } from '../fields/display-value';
import { snapshot } from '../shared/json';
import type { useRenderer } from '../state/use-renderer';
import { ControlBoundary, FieldControl, FieldLayout } from './field-shell';

interface FieldViewProps {
  entry: RendererField;
  controller: ReturnType<typeof useRenderer>;
  schema: Schema;
  prefix: string;
  device: Device;
  readOnly: boolean;
  descriptionId?: string | undefined;
}

export function FieldView({ entry, controller, schema, prefix, device, readOnly, descriptionId }: FieldViewProps) {
  const { field } = useController({ control: controller.form.control, name: entry.key });
  const node = entry.node;
  if (!entry.state.visible[device]) return null;
  const error = controller.errors.find(error => fieldError(error, entry));
  const id = `${prefix}-${entry.key}`;
  const labelId = `${id}-label`;
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const describedBy = [descriptionId, node.label?.help ? helpId : '', error ? errorId : ''].filter(Boolean).join(' ') || undefined;
  const required = entry.state.required;
  const value = field.value as JsonValue | undefined;
  const effectiveReadOnly = readOnly || entry.state.readOnly;
  const textReadOnly = effectiveReadOnly && !node.component.includes(':');
  const size = schema.settings?.size ?? 'default';
  const renderProps: FieldRenderProps = {
    id,
    size,
    value: value === undefined ? null : snapshot(value),
    onChange: value => controller.change(entry, value),
    onBlur: () => { field.onBlur(); controller.blur(entry); },
    inputRef: element => {
      field.ref(element);
      if (element) controller.inputs.current.set(entry.key, element);
      else controller.inputs.current.delete(entry.key);
    },
    readOnly: effectiveReadOnly,
    disabled: entry.state.disabled,
    required,
    error,
    labelledBy: labelId,
    describedBy,
    props: snapshot({ ...entry.definition.defaultProps, ...node.props } as JsonObject),
    choices: 'choices' in node ? (node.choices?.items ?? []).map(item => ({ ...item })) : [],
  };
  return (
    <FieldLayout node={node} definitionLabel={entry.definition.label} settings={schema.settings} device={device}
      id={id} labelId={labelId} helpId={helpId} errorId={errorId}
      required={required} disabled={entry.state.disabled} textReadOnly={textReadOnly} error={error}>
      {textReadOnly ? <div className="formbraid-readonly" data-form-size={size} aria-labelledby={labelId} aria-describedby={describedBy}>{displayValue(value, node)}</div>
        : <ControlBoundary onError={() => controller.renderFailed(entry)}><FieldControl definition={entry.definition} props={renderProps} /></ControlBoundary>}
    </FieldLayout>
  );
}
