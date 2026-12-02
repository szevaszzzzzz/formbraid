import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { SchemaNode } from '@myformbraid/core';
import { Button } from '@myformbraid/renderer/ui';
import { ArrowDown, ArrowUp, Copy, CornerUpLeft, Ellipsis, GripVertical, Trash2 } from 'lucide-react';
import type { DesignerController } from '../state/use-designer';
import { designerFocusTarget, nodeActionEntry } from '../shared/node-focus';
import { nodeTitle } from '../state/catalog';
import { adjacentPosition } from '../state/structure';
import { useDragView } from '../drag/drag-context';
import type { useCanvasNode } from '../drag/use-drag';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu';

/** 操作条叠放在节点框外的固定留白中；窄节点将完整操作收入实例内菜单。 */
export function NodeChrome({ designer, node, selected, drag }: {
  designer: DesignerController; node: SchemaNode; selected: boolean; drag: ReturnType<typeof useCanvasNode>;
}) {
  const toolbar = useRef<HTMLDivElement>(null);
  const fullWidth = useRef(0);
  const focusedControl = useRef<HTMLElement | null>(null);
  const [compact, setCompact] = useState(false);
  const [open, setOpen] = useState(false);
  const { active } = useDragView();
  const title = nodeTitle(node, designer.catalog);
  const parent = designer.index.get(node.id)?.parent;
  const actions = [
    { label: `选择${title}的父级`, title: parent ? `选择父级：${nodeTitle(parent, designer.catalog)}` : '选择表单根级', text: '选择父级', icon: CornerUpLeft, disabled: false, run: () => designer.select(parent?.id ?? null) },
    { label: `上移${title}`, title: '上移', text: '上移', icon: ArrowUp, disabled: !selected || adjacentPosition(designer.schema!, node.id, -1, designer.index) === null, run: () => designer.moveAdjacent(node.id, -1) },
    { label: `下移${title}`, title: '下移', text: '下移', icon: ArrowDown, disabled: !selected || adjacentPosition(designer.schema!, node.id, 1, designer.index) === null, run: () => designer.moveAdjacent(node.id, 1) },
    { label: `复制${title}`, title: '复制', text: '复制', icon: Copy, disabled: false, run: () => designer.copy(node.id) },
    { label: `删除${title}`, title: '删除（可撤销）', text: '删除', icon: Trash2, disabled: false, run: () => designer.remove(node.id) },
  ];
  useLayoutEffect(() => {
    const element = toolbar.current;
    const nodeElement = element?.parentElement;
    if (!selected || !element || !nodeElement) return;
    // 仅测量横向可用空间，不能用选中态改变节点高度。
    const update = () => {
      if (!compact) fullWidth.current = element.offsetWidth;
      setCompact(nodeElement.clientWidth < fullWidth.current);
    };
    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(nodeElement);
    return () => observer.disconnect();
  }, [selected, compact]);
  useEffect(() => { if (!selected || active || !compact) setOpen(false); }, [selected, active, compact]);
  useLayoutEffect(() => {
    // 宽度模式切换可能替换刚聚焦的操作控件；把焦点交给同一节点的新入口。
    const previous = focusedControl.current;
    if (selected && !active && previous && !previous.isConnected && document.activeElement === document.body) {
      focusedControl.current = null;
      nodeActionEntry(toolbar.current?.parentElement)?.focus({ preventScroll: true });
    }
  });
  function finalFocus() {
    if (active) return false;
    const root = toolbar.current?.closest('.formbraid-designer-editor');
    return designerFocusTarget(root) ?? false;
  }
  if (!selected) return null;
  // Root 在两种宽度模式间保持挂载，让菜单完成自己的关闭与焦点交接。
  return <DropdownMenu modal={false} open={open && compact && !active} onOpenChange={setOpen}>
    <div ref={toolbar} className="formbraid-designer-node-actions" data-compact={compact} role="toolbar" aria-label={`${title}的组件操作`} onClick={event => event.stopPropagation()}
      onFocusCapture={event => { focusedControl.current = event.target instanceof HTMLElement ? event.target : null; }}>
      {compact ? <DropdownMenuTrigger aria-label={`${title}的更多操作`} title="更多操作" data-node-action-entry
        render={<Button variant="ghost" size="icon-xs" />}><Ellipsis aria-hidden="true" /></DropdownMenuTrigger> : <>
        <Button ref={drag.setActivatorNodeRef} variant="ghost" size="icon-xs" className="formbraid-designer-drag-handle" data-node-action-entry
          {...drag.attributes} {...drag.listeners} aria-label={`拖动${title}`} title="拖动组件；触屏可拖动此手柄；键盘可按空格开始、方向键选位置、空格放下，Escape 取消。"><GripVertical aria-hidden="true" /></Button>
        {actions.map(({ label, title: hint, icon: Icon, disabled, run }) => <Button key={label} variant="ghost" size="icon-xs" aria-label={label} title={hint} disabled={disabled} onClick={run}><Icon aria-hidden="true" /></Button>)}
      </>}
    </div>
    <DropdownMenuContent align="end" finalFocus={finalFocus} data-node-action-menu={node.id} aria-label={`${title}的更多操作`} onClick={event => event.stopPropagation()}>
      <DropdownMenuGroup>
        <DropdownMenuItem ref={compact ? drag.setActivatorNodeRef : undefined} className="formbraid-designer-drag-handle" closeOnClick={false}
          {...drag.attributes} {...drag.listeners} role="menuitem" aria-label={`拖动${title}`}><GripVertical aria-hidden="true" />拖动组件</DropdownMenuItem>
        {actions.map(({ label, text, icon: Icon, disabled, run }) => <DropdownMenuItem key={text} aria-label={label} disabled={disabled} onClick={run}><Icon aria-hidden="true" />{text}</DropdownMenuItem>)}
      </DropdownMenuGroup>
    </DropdownMenuContent>
  </DropdownMenu>;
}
