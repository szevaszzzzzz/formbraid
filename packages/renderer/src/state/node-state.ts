import type { Device, SchemaNode } from '@formbraid/core';

export interface RendererNodeState {
  visible: Record<Device, boolean>;
  readOnly: boolean;
  disabled: boolean;
}

export function isNodeVisible(node: SchemaNode, device: Device): boolean {
  return node.state?.visible !== false && (node.view?.devices?.includes(device) ?? true);
}

/** 布局状态向下约束；子节点不能解除祖先的隐藏、只读或禁用。 */
export function resolveNodeState(node: SchemaNode, parent?: RendererNodeState): RendererNodeState {
  return {
    visible: {
      desktop: (parent?.visible.desktop ?? true) && isNodeVisible(node, 'desktop'),
      mobile: (parent?.visible.mobile ?? true) && isNodeVisible(node, 'mobile'),
    },
    readOnly: parent?.readOnly === true || node.state?.readOnly === true,
    disabled: parent?.disabled === true || node.state?.disabled === true,
  };
}
