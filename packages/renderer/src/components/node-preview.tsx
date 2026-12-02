import { useId } from 'react';
import type { Device, DividerNode, FieldNode, FormSettings, JsonObject, TextNode } from '@myformbraid/core';
import { builtinFields } from '../fields/builtins';
import type { FieldComponent, FieldDefinition, FieldRenderProps } from '../types/field';
import { snapshot } from '../shared/json';
import { FieldSeparator, Separator } from '../ui/separator';
import { ControlBoundary, FieldControl, FieldLayout } from './field-shell';

const builtinByComponent = new Map<string, FieldDefinition<FieldComponent>>(builtinFields.map(field => [field.component, field]));
const noop = () => {};

export interface NodePreviewProps {
  node: FieldNode | TextNode | DividerNode;
  settings?: FormSettings | undefined;
  device: Device;
  fields?: readonly FieldDefinition[] | undefined;
}

/** 无表单实例与 RHF 状态开销的静态叶子预览，供设计器画布复用渲染器字段外观。 */
export function NodePreview({ node, settings, device, fields }: NodePreviewProps) {
  const id = useId();
  const size = settings?.size ?? 'default';
  const density = settings?.density ?? 'comfortable';
  let content;
  if (node.kind === 'display') {
    content = node.component === 'text'
      ? <p className="formbraid-static-text">{node.props?.content ?? ''}</p>
      : node.props?.text
        ? <FieldSeparator role="separator" aria-orientation="horizontal" aria-label={node.props.text}>{node.props.text}</FieldSeparator>
        : <Separator />;
  } else {
    const definition = builtinByComponent.get(node.component) ?? fields?.find(item => item.component === node.component);
    if (!definition) {
      content = <span className="formbraid-field-error">未注册的字段：{node.component}</span>;
    } else {
      const labelId = `${id}-label`;
      const helpId = `${id}-help`;
      const errorId = `${id}-error`;
      const rawValue = Object.hasOwn(node, 'initialValue') && node.initialValue !== undefined ? node.initialValue : definition.defaultValue;
      const renderProps: FieldRenderProps = {
        id,
        size,
        value: rawValue === undefined ? null : snapshot(rawValue),
        onChange: noop,
        onBlur: noop,
        inputRef: noop,
        readOnly: false,
        disabled: false,
        required: node.validation?.required === true,
        error: undefined,
        labelledBy: labelId,
        describedBy: node.label?.help ? helpId : undefined,
        props: snapshot({ ...definition.defaultProps, ...node.props } as JsonObject),
        choices: 'choices' in node ? (node.choices?.items ?? []).map(item => ({ ...item })) : [],
      };
      content = (
        <FieldLayout node={node} definitionLabel={definition.label} settings={settings} device={device}
          id={id} labelId={labelId} helpId={helpId} errorId={errorId}
          required={renderProps.required} disabled={false} textReadOnly={false}>
          <ControlBoundary resetKey={node}><FieldControl definition={definition} props={renderProps} /></ControlBoundary>
        </FieldLayout>
      );
    }
  }
  return (
    <div className="formbraid-renderer formbraid-layout" data-device={device} data-mode="edit" data-density={density} data-size={size}>
      <div className="formbraid-node-list">{content}</div>
    </div>
  );
}
