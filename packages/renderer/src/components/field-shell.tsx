import { Component } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { Device, Diagnostic, FieldNode, FormSettings } from '@myformbraid/core';
import type { FieldComponent, FieldDefinition, FieldRenderProps } from '../types/field';

interface ControlBoundaryProps {
  children: ReactNode;
  onError?(): void;
  resetKey?: unknown;
}

interface ControlBoundaryState {
  failed: boolean;
  resetKey: unknown;
}

export class ControlBoundary extends Component<ControlBoundaryProps, ControlBoundaryState> {
  state: ControlBoundaryState = { failed: false, resetKey: this.props.resetKey };
  static getDerivedStateFromProps(props: ControlBoundaryProps, state: ControlBoundaryState): Partial<ControlBoundaryState> | null {
    return props.resetKey !== state.resetKey ? { failed: false, resetKey: props.resetKey } : null;
  }
  static getDerivedStateFromError(): Partial<ControlBoundaryState> { return { failed: true }; }
  componentDidCatch() { this.props.onError?.(); }
  render() {
    return this.state.failed ? <span className="formbraid-field-error">字段界面暂不可用。</span> : this.props.children;
  }
}

export function FieldControl({ definition, props }: { definition: FieldDefinition<FieldComponent>; props: FieldRenderProps }) {
  return definition.render(props);
}

interface FieldLayoutProps {
  node: FieldNode;
  definitionLabel: string;
  settings: FormSettings | undefined;
  device: Device;
  id: string;
  labelId: string;
  helpId: string;
  errorId: string;
  required: boolean;
  disabled: boolean;
  textReadOnly: boolean;
  error?: Diagnostic | undefined;
  children: ReactNode;
}

export function FieldLayout({
  node,
  definitionLabel,
  settings,
  device,
  id,
  labelId,
  helpId,
  errorId,
  required,
  disabled,
  textReadOnly,
  error,
  children,
}: FieldLayoutProps) {
  const position = device === 'mobile' ? 'top' : node.label?.position ?? settings?.label?.position ?? 'start';
  const align = node.label?.align ?? settings?.label?.align ?? 'start';
  const width = node.label?.width ?? settings?.label?.width ?? 100;
  const size = settings?.size ?? 'default';
  const label = node.label?.text ?? definitionLabel;
  const isGroup = node.component === 'radio-group' || node.component === 'checkbox-group';
  return (
    <div className="formbraid-field formbraid:group/field" data-label-position={position} data-label-align={align} data-size={size}
      data-invalid={!!error || undefined} data-disabled={disabled || undefined}
      style={{ '--formbraid-label-width': `${width}px` } as CSSProperties}>
      {isGroup ? <div className="formbraid-field-label" id={labelId}>{label}{required && <span aria-hidden="true" className="formbraid-required"> *</span>}</div>
        : <label className="formbraid-field-label" id={labelId} htmlFor={textReadOnly ? undefined : id}>{label}{required && <span aria-hidden="true" className="formbraid-required"> *</span>}</label>}
      <div className="formbraid-field-body">
        {children}
        {node.label?.help && <p id={helpId} className="formbraid-field-help">{node.label.help}</p>}
        {error && <p id={errorId} className="formbraid-field-error" role="alert">{error.message}</p>}
      </div>
    </div>
  );
}
