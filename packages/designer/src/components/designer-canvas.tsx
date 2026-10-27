import { memo, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { Device, Schema, SchemaNode } from '@formbraid/core';
import { FormRenderer } from '@formbraid/renderer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@formbraid/renderer/ui';
import { SortableContext } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { DesignerController } from '../state/use-designer';
import { nodeActionEntry } from '../shared/node-focus';
import { nodeTitle } from '../state/catalog';
import { useCanvasDevice } from '../state/use-canvas-device';
import { projectedSorting, useCanvasList, useCanvasNode, usePlaceholder } from '../drag/use-drag';
import { ComponentIcon } from './component-icon';
import { useDragView } from '../drag/drag-context';
import { NodeChrome } from './node-chrome';

export function DesignerCanvas({ designer }: { designer: DesignerController }) {
  const { active, reason } = useDragView();
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const device = useCanvasDevice(element);
  return <div ref={setElement} className="formbraid-designer-canvas-content formbraid-layout" data-density={designer.schema!.settings?.density ?? 'comfortable'}>
    <CanvasList designer={designer} nodes={designer.schema!.nodes} parent={null} device={device} />
    {active && reason && <p className="formbraid-designer-drop-error" role="status">{reason}</p>}
  </div>;
}

function CanvasList({ designer, nodes, parent, device }: { designer: DesignerController; nodes: SchemaNode[]; parent: SchemaNode | null; device: Device }) {
  const grid = parent?.component === 'grid';
  const title = parent ? nodeTitle(parent, designer.catalog) : '表单';
  const parentId = parent?.id ?? null;
  const drop = useCanvasList(parentId, title, grid);
  const { active, target, reason, placeholderId } = useDragView();
  const previewIndex = active && !reason && target?.parentId === parentId ? target.index : -1;
  const empty = !nodes.some(node => !(active?.kind === 'node' && active.nodeId === node.id && target && !reason)) && previewIndex < 0;
  const entries: { id: string; element: ReactNode }[] = [];
  for (let index = 0; index <= nodes.length; index++) {
    if (previewIndex === index) entries.push({ id: placeholderId, element: <CanvasPlaceholder key={placeholderId} parentId={parentId} index={index} /> });
    const node = nodes[index];
    if (node) entries.push({ id: `node:${node.id}`, element: <CanvasNode key={node.id} designer={designer} node={node} device={device} /> });
  }
  return <SortableContext items={entries.map(entry => entry.id)} strategy={projectedSorting}><ol ref={drop.setNodeRef} data-canvas-list={parentId ?? ''} data-empty={empty}
    className={`formbraid-designer-node-list ${grid ? 'formbraid-designer-grid' : ''}`} aria-label={`${title}的节点`}
    style={grid && parent.props?.gap !== undefined ? { columnGap: parent.props.gap,
      rowGap: `max(${parent.props.gap}px, calc(var(--formbraid-field-gap) + .5rem))` } : undefined}>
    {entries.map(entry => entry.element)}
    {empty && <li className="formbraid-designer-empty"><span className="formbraid-designer-note">{parentId === null ? '将左侧组件拖到此处，开始设计表单。' : '拖拽组件到此处，或选中此容器后点击添加。'}</span></li>}
  </ol></SortableContext>;
}

function CanvasNode({ designer, node, device }: { designer: DesignerController; node: SchemaNode; device: Device }) {
  const title = nodeTitle(node, designer.catalog);
  const selected = designer.selected?.node.id === node.id;
  const drag = useCanvasNode(node);
  const { active, target, reason, width } = useDragView();
  const hidden = active?.kind === 'node' && active.nodeId === node.id && target !== null && !reason;
  const children = 'children' in node ? <CanvasList designer={designer} nodes={node.children} parent={node} device={device} /> : null;
  return <li ref={drag.setNodeRef} data-designer-node={node.id} data-component={node.component} data-selected={selected} data-dragging={drag.isDragging}
    tabIndex={0} aria-label={`选择${title}`} onFocus={event => { if (event.target === event.currentTarget && !selected) designer.select(node.id); }}
    onKeyDown={event => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); nodeActionEntry(event.currentTarget)?.focus(); } }}
    onPointerDown={event => {
      const target = event.target;
      // 触屏主体保留原生滚动；工具栏独立起拖，子节点不会冒泡拖走父节点。
      if (event.pointerType === 'touch' || !(target instanceof Element) || target.closest('[data-designer-node]') !== event.currentTarget ||
        target.closest('.formbraid-designer-node-actions, button, a, input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
      drag.listeners?.onPointerDown?.(event);
    }}
    data-drag-preview-hidden={hidden} inert={hidden} className="formbraid-designer-node" style={{ transform: drag.isDragging ? undefined : CSS.Transform.toString(drag.transform), transition: drag.transition,
      ...(hidden ? { width } : {}),
      ...(node.component === 'grid-column' ? { '--formbraid-designer-span': node.props?.span ?? 24 } : {}) } as CSSProperties}
    onClick={event => { event.stopPropagation(); designer.select(node.id); }}>
    <NodeChrome designer={designer} node={node} selected={selected} drag={drag} />
    {node.component === 'card' ? <Card role="group" aria-label={node.props?.title ?? title}>
      {(node.props?.title || node.props?.description) && <CardHeader>
        {node.props.title && <CardTitle>{node.props.title}</CardTitle>}
        {node.props.description && <CardDescription>{node.props.description}</CardDescription>}
      </CardHeader>}<CardContent>{children}</CardContent>
    </Card> : node.kind === 'collection' ? <div className="formbraid-repeater formbraid-node-list">
      <div className="formbraid-repeater-heading"><span className="formbraid-repeater-label">{node.label?.text ?? '子表单'}</span><span className="formbraid-designer-note">行模板</span></div>
      {children}
    </div> : children ?? <FieldPreview node={node} fields={designer.fields} settings={designer.schema!.settings} device={device} />}
    {(node.state?.visible === false || node.view?.devices?.length === 0) && <span className="formbraid-designer-note">填写时隐藏</span>}
    {node.state?.readOnly && <span className="formbraid-designer-note">填写时只读</span>}
    {node.state?.disabled && <span className="formbraid-designer-note">填写时禁用</span>}
  </li>;
}

function CanvasPlaceholder({ parentId, index }: { parentId: string | null; index: number }) {
  const { active, height, span } = useDragView();
  const placeholder = usePlaceholder();
  return <li ref={placeholder.setNodeRef} className="formbraid-designer-placeholder" data-placeholder-parent={parentId ?? ''} data-placeholder-index={index}
    aria-hidden="true" style={{ height, ...(active?.component === 'grid-column' ? { '--formbraid-designer-span': span } : {}) } as CSSProperties}>
    {active && <><ComponentIcon component={active.component} /><span>{active.title}</span></>}
  </li>;
}

const FieldPreview = memo(function FieldPreview({ node, fields, settings, device }: { node: SchemaNode; fields: DesignerController['fields']; settings: Schema['settings']; device: Device }) {
  return <div inert aria-hidden="true" className="formbraid-designer-field-preview"><FormRenderer key={JSON.stringify([node, settings])} fields={fields}
    schema={previewSchema(settings, node)} device={device} /></div>;
});

/** 画布展示叶子结构与默认值；填写状态、联动及终端效果由完整 renderer 消费 Schema。 */
function previewSchema(settings: Schema['settings'], node: SchemaNode): Schema {
  return { format: 'formbraid', schemaVersion: '1.0.0',
    ...(settings ? { settings } : {}),
    nodes: [{ ...node, state: { visible: true, readOnly: false, disabled: false }, view: { devices: ['desktop', 'mobile'] } }],
  };
}
