/** 统一画布节点的可见操作入口：完整手柄或窄列菜单按钮。 */
export function nodeActionEntry(node: ParentNode | null | undefined): HTMLElement | null {
  return node?.querySelector<HTMLElement>(':scope > .formbraid-designer-node-actions [data-node-action-entry]') ?? null;
}

/** 始终限制在当前设计器实例；画布隐藏时退回可见的工作区切换按钮。 */
export function designerFocusTarget(root: ParentNode | null | undefined): HTMLElement | null {
  const entry = nodeActionEntry(root?.querySelector('[data-designer-node][data-selected="true"]'));
  const visible = (element: HTMLElement) => !element.closest('[hidden], [inert]') && element.getClientRects().length > 0;
  if (entry && visible(entry)) return entry;
  return Array.from(root?.querySelectorAll<HTMLElement>('.formbraid-designer-toolbar button:not(:disabled), .formbraid-designer-workspaces button[aria-pressed="true"]') ?? [])
    .find(visible) ?? null;
}
