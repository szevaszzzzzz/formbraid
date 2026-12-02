import { Button, UiRoot } from '@myformbraid/renderer/ui';
import { useLayoutEffect, useRef, useState } from 'react';
import type { ComponentProps, KeyboardEvent } from 'react';
import { Copy, Redo2, Trash2, Undo2 } from 'lucide-react';
import type { FormDesignerProps } from './types/designer';
import { useDesigner } from './state/use-designer';
import { designerFocusTarget } from './shared/node-focus';
import { DesignerFrame } from './components/designer-frame';
import { FieldPalette } from './components/field-palette';
import { DesignerCanvas } from './components/designer-canvas';
import { CanvasNavigation } from './components/canvas-navigation';
import { DesignerDnd } from './drag/designer-dnd';
import { DesignerInspector } from './components/designer-inspector';
import { Diagnostics } from './components/diagnostics';
import { SchemaDialogs } from './components/schema-dialogs';
import { DesignerPreview } from './components/designer-preview';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip';

function EditorAction({ label, children, ...props }: ComponentProps<typeof Button> & { label: string }) {
  return <Tooltip><TooltipTrigger aria-label={label} render={<Button variant="outline" size="icon" title={label} {...props} />}>{children}</TooltipTrigger>
    <TooltipContent>{label}</TooltipContent></Tooltip>;
}

/** 受控结构与属性编辑；填写值由独立 FormRenderer 实例管理。 */
export function FormDesigner(props: FormDesignerProps) {
  const designer = useDesigner(props);
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const focused = useRef<HTMLElement | null>(null);
  const previousSelection = useRef(designer.selected?.node.id);
  // 结构操作可能更换选中节点或禁用原按钮；同步恢复可继续操作的焦点。
  useLayoutEffect(() => {
    if (designer.selectionPending) return;
    const previous = focused.current;
    const selectionChanged = previousSelection.current !== designer.selected?.node.id;
    previousSelection.current = designer.selected?.node.id;
    if (!previous || (document.activeElement !== document.body && document.activeElement !== previous)) return;
    const inNodeControls = previous.closest('.formbraid-designer-node-actions, [data-node-action-menu]') !== null;
    const movedFromFocusedNode = previous.hasAttribute('data-designer-node') && previous.dataset.designerNode !== designer.selected?.node.id;
    const unavailable = !previous.isConnected || (inNodeControls && previous.matches(':disabled, [aria-disabled="true"]'));
    if (!unavailable && !((inNodeControls || movedFromFocusedNode) && selectionChanged)) return;
    const next = designerFocusTarget(root);
    // 目标可能已被菜单恢复焦点；重复 focus 不会再触发 onFocusCapture。
    focused.current = next ?? null;
    next?.focus({ preventScroll: true });
  });
  if (!designer.schema || designer.configurationErrors.length) return <UiRoot className={props.className} style={props.style}><Diagnostics errors={designer.configurationErrors} /></UiRoot>;
  function shortcut(event: KeyboardEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.altKey || !(event.target instanceof HTMLElement) ||
      event.target.closest('[role="dialog"], input, textarea, select, [role="textbox"], [role="combobox"], [role="spinbutton"], [contenteditable]:not([contenteditable="false"])')) return;
    const command = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    if (command && key === 'z') { event.preventDefault(); event.stopPropagation(); if (event.shiftKey) designer.redo(); else designer.undo(); }
    else if (command && key === 'y') { event.preventDefault(); event.stopPropagation(); designer.redo(); }
    else if (command && key === 'd' && designer.selected) { event.preventDefault(); event.stopPropagation(); designer.copySelected(); }
    else if (!command && (key === 'delete' || key === 'backspace') && designer.selected) { event.preventDefault(); event.stopPropagation(); designer.deleteSelected(); }
  }
  return <DesignerDnd designer={designer} container={root}><DesignerFrame ref={setRoot} className={`formbraid-designer-editor ${props.className ?? ''}`} style={props.style}
    onFocusCapture={event => { if (event.target instanceof HTMLElement) focused.current = event.target; }}
    onKeyDown={shortcut}
    toolbar={<>
      <div className="formbraid-designer-actions" role="group" aria-label="编辑历史">
        <EditorAction label="撤销" disabled={!designer.canUndo} onClick={designer.undo} aria-keyshortcuts="Control+Z Meta+Z"><Undo2 aria-hidden="true" /></EditorAction>
        <EditorAction label="重做" disabled={!designer.canRedo} onClick={designer.redo} aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y"><Redo2 aria-hidden="true" /></EditorAction>
      </div>
      <div className="formbraid-designer-actions" role="group" aria-label="选中组件操作">
        <EditorAction label="复制" disabled={!designer.selected} onClick={designer.copySelected} aria-keyshortcuts="Control+D Meta+D"><Copy aria-hidden="true" /></EditorAction>
        <EditorAction label="删除" disabled={!designer.selected} onClick={designer.deleteSelected} aria-keyshortcuts="Delete Backspace" title="删除节点及子节点，清理相关联动；可撤销恢复。"><Trash2 aria-hidden="true" /></EditorAction>
      </div>
      <div className="formbraid-designer-actions" role="group" aria-label="表单操作">
        <SchemaDialogs designer={designer} />
        <DesignerPreview designer={designer} />
      </div></>}
    canvasTitle={<CanvasNavigation designer={designer} />}
    palette={<FieldPalette designer={designer} />}
    inspector={<DesignerInspector key={designer.selected?.node.id ?? 'root'} designer={designer} />}>
    <DesignerCanvas designer={designer} />
  </DesignerFrame></DesignerDnd>;
}
