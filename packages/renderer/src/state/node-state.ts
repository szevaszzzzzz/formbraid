import type { Device, RuleEffect, SchemaNode } from '@myformbraid/core';

export interface RendererNodeState {
  visible: Record<Device, boolean>;
  readOnly: boolean;
  disabled: boolean;
  required: boolean;
}

export function isNodeVisible(node: SchemaNode, device: Device): boolean {
  return node.state?.visible !== false && (node.view?.devices?.includes(device) ?? true);
}

/** 布局状态向下约束；子节点不能解除祖先的隐藏、只读或禁用。 */
export function resolveNodeState(node: SchemaNode, parent?: RendererNodeState, effect?: RuleEffect): RendererNodeState {
  const visible = effect?.visible ?? node.state?.visible ?? true;
  return {
    visible: {
      desktop: (parent?.visible.desktop ?? true) && visible && (node.view?.devices?.includes('desktop') ?? true),
      mobile: (parent?.visible.mobile ?? true) && visible && (node.view?.devices?.includes('mobile') ?? true),
    },
    readOnly: parent?.readOnly === true || (effect?.readOnly ?? node.state?.readOnly ?? false),
    disabled: parent?.disabled === true || node.state?.disabled === true,
    required: effect?.required ?? (('validation' in node && node.validation?.required) || false),
  };
}
