import { Component } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { useController } from 'react-hook-form';
import type { Device, JsonObject, JsonValue, Schema } from '@formbraid/core';
import type { FieldRenderProps } from '../types/field';
import type { RendererField } from '../types/instance';
import { fieldError } from '../state/errors';
import { displayValue } from '../fields/display-value';
import { snapshot } from '../shared/json';
import type { useRenderer } from '../state/use-renderer';

class ControlBoundary extends Component<{ children: ReactNode; onError(): void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() {
    return this.state.failed ? <span className="formbraid-field-error">字段界面暂不可用。</span> : this.props.children;
  }
}

function FieldControl({ entry, props }: { entry: RendererField; props: FieldRenderProps }) {
  return entry.definition.render(props);
}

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
  const position = device === 'mobile' ? 'top' : node.label?.position ?? schema.settings?.label?.position ?? 'start';
  const align = node.label?.align ?? schema.settings?.label?.align ?? 'start';
  const width = node.label?.width ?? schema.settings?.label?.width ?? 100;
  const size = schema.settings?.size ?? 'default';
  const label = node.label?.text ?? entry.definition.label;
  const isGroup = node.component === 'radio-group' || node.component === 'checkbox-group';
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
    <div className="formbraid-field formbraid:group/field" data-label-position={position} data-label-align={align} data-size={size}
      data-invalid={!!error || undefined} data-disabled={entry.state.disabled || undefined}
      style={{ '--formbraid-label-width': `${width}px` } as CSSProperties}>
      {isGroup ? <div className="formbraid-field-label" id={labelId}>{label}{required && <span aria-hidden="true" className="formbraid-required"> *</span>}</div>
        : <label className="formbraid-field-label" id={labelId} htmlFor={textReadOnly ? undefined : id}>{label}{required && <span aria-hidden="true" className="formbraid-required"> *</span>}</label>}
      <div className="formbraid-field-body">
        {textReadOnly ? <div className="formbraid-readonly" data-form-size={size} aria-labelledby={labelId} aria-describedby={describedBy}>{displayValue(value, node)}</div>
          : <ControlBoundary onError={() => controller.renderFailed(entry)}><FieldControl entry={entry} props={renderProps} /></ControlBoundary>}
        {node.label?.help && <p id={helpId} className="formbraid-field-help">{node.label.help}</p>}
        {error && <p id={errorId} className="formbraid-field-error" role="alert">{error.message}</p>}
      </div>
    </div>
  );
}
