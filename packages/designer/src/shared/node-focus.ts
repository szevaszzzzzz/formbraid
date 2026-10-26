/** 统一画布节点的可见操作入口：完整手柄或窄列菜单按钮。 */
export function nodeActionEntry(node: ParentNode | null | undefined): HTMLElement | null {
  return node?.querySelector<HTMLElement>(':scope > .formbraid-designer-node-actions [data-node-action-entry]') ?? null;
}

/** 始终限制在当前设计器实例；根级选择退回可用的全局操作。 */
export function designerFocusTarget(root: ParentNode | null | undefined): HTMLElement | null {
  return nodeActionEntry(root?.querySelector('[data-designer-node][data-selected="true"]'))
    ?? root?.querySelector<HTMLElement>('.formbraid-designer-actions button:not(:disabled)') ?? null;
}
